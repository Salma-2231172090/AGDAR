import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  emptyBudgetData,
  type BudgetData,
  type CurrentInstallment,
  type Expense,
  type InstallmentOption,
  type WhatIfOption,
} from './model';
import {
  loadBudgetData,
  removeExpense as deleteExpenseRecord,
  removeInstallment as deleteInstallmentRecord,
  removeWhatIfOption as deleteWhatIfRecord,
  saveBudgetSettings,
  saveExpense as saveExpenseRecord,
  saveInstallment as saveInstallmentRecord,
  saveWhatIfOption as saveWhatIfRecord,
} from './budgetRepository';
import { useAuth } from '@/features/auth/AuthProvider';

type ExpenseInput = Omit<Expense, 'id'> & { id?: string };
type InstallmentInput = Omit<CurrentInstallment, 'id'> & { id?: string };
type WhatIfInput = Omit<WhatIfOption, 'id'> & { id?: string };

type BudgetSessionValue = BudgetData & {
  loading: boolean;
  loadError: string | null;
  saving: boolean;
  saveError: string | null;
  reload: () => Promise<void>;
  setMonthlySalary: (amountFils: number | null) => Promise<void>;
  saveExpense: (expense: ExpenseInput) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  saveInstallment: (installment: InstallmentInput) => Promise<void>;
  removeInstallment: (id: string) => Promise<void>;
  setNewInstallment: (option: InstallmentOption | null) => Promise<void>;
  saveWhatIfOption: (option: WhatIfInput) => Promise<void>;
  removeWhatIfOption: (id: string) => Promise<void>;
  clearSession: () => void;
};

const BudgetSessionContext = createContext<BudgetSessionValue | null>(null);

export function BudgetSessionProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [data, setData] = useState<BudgetData>(emptyBudgetData);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const dataRef = useRef<BudgetData>(emptyBudgetData());
  const activeUserId = useRef(userId);
  const pendingWrites = useRef(0);
  const loadSequence = useRef(0);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());
  activeUserId.current = userId;

  const reload = useCallback(async () => {
    const requestId = ++loadSequence.current;
    const isCurrentRequest = () =>
      requestId === loadSequence.current && activeUserId.current === userId;

    if (!userId) {
      dataRef.current = emptyBudgetData();
      setData(emptyBudgetData());
      setLoadedUserId(null);
      setLoadError('لا توجد جلسة حساب نشطة لتحميل البيانات.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    setSaveError(null);
    dataRef.current = emptyBudgetData();
    setData(emptyBudgetData());
    setLoadedUserId(null);

    try {
      const loaded = await loadBudgetData();
      if (!isCurrentRequest()) return;
      dataRef.current = loaded;
      setData(loaded);
      setLoadedUserId(userId);
    } catch {
      if (isCurrentRequest()) {
        setLoadError('تعذر تحميل بيانات الميزانية من الحساب. تحقق من الاتصال ثم أعد المحاولة.');
      }
    } finally {
      if (isCurrentRequest()) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void reload();
    return () => {
      loadSequence.current += 1;
    };
  }, [reload]);

  const commit = useCallback(
    (operation: (current: BudgetData) => Promise<BudgetData>) => {
      if (!userId) return Promise.reject(new Error('لا توجد جلسة حساب نشطة.'));

      pendingWrites.current += 1;
      setSaving(true);
      setSaveError(null);

      const task = writeQueue.current.then(async () => {
        if (loading || loadError || loadedUserId !== userId) {
          throw new Error('لم تكتمل قراءة بيانات الحساب بعد.');
        }
        const next = await operation(dataRef.current);
        if (activeUserId.current !== userId) {
          throw new Error('تغيّرت جلسة الحساب قبل اكتمال الحفظ.');
        }
        dataRef.current = next;
        setData(next);
        setLoadedUserId(userId);
        return next;
      });
      writeQueue.current = task.then(
        () => undefined,
        () => undefined,
      );

      return task
        .then(() => undefined)
        .catch((error: unknown) => {
          setSaveError('تعذر حفظ التغيير في حسابك. لم نعرضه كأنه حُفظ؛ حاول مرة أخرى.');
          throw error;
        })
        .finally(() => {
          pendingWrites.current = Math.max(0, pendingWrites.current - 1);
          setSaving(pendingWrites.current > 0);
        });
    },
    [userId, loading, loadError, loadedUserId],
  );

  const setMonthlySalary = useCallback(
    (amountFils: number | null) =>
      commit(async (current) => {
        const next = { ...current, monthlySalaryFils: amountFils };
        await saveBudgetSettings(next.monthlySalaryFils, next.newInstallment);
        return next;
      }),
    [commit],
  );

  const saveExpense = useCallback(
    (input: ExpenseInput) =>
      commit(async (current) => {
        const expense = await saveExpenseRecord(input);
        const exists = current.expenses.some((item) => item.id === expense.id);
        return {
          ...current,
          expenses: exists
            ? current.expenses.map((item) => (item.id === expense.id ? expense : item))
            : [...current.expenses, expense],
        };
      }),
    [commit],
  );

  const removeExpense = useCallback(
    (id: string) =>
      commit(async (current) => {
        await deleteExpenseRecord(id);
        return { ...current, expenses: current.expenses.filter((item) => item.id !== id) };
      }),
    [commit],
  );

  const saveInstallment = useCallback(
    (input: InstallmentInput) =>
      commit(async (current) => {
        const installment = await saveInstallmentRecord(input);
        const exists = current.installments.some((item) => item.id === installment.id);
        return {
          ...current,
          installments: exists
            ? current.installments.map((item) =>
                item.id === installment.id ? installment : item,
              )
            : [...current.installments, installment],
        };
      }),
    [commit],
  );

  const removeInstallment = useCallback(
    (id: string) =>
      commit(async (current) => {
        await deleteInstallmentRecord(id);
        return {
          ...current,
          installments: current.installments.filter((item) => item.id !== id),
        };
      }),
    [commit],
  );

  const setNewInstallment = useCallback(
    (option: InstallmentOption | null) => {
      return commit(async (current) => {
        const next = { ...current, newInstallment: option };
        await saveBudgetSettings(next.monthlySalaryFils, next.newInstallment);
        return next;
      });
    },
    [commit],
  );

  const saveWhatIfOption = useCallback(
    (input: WhatIfInput) =>
      commit(async (current) => {
        const option = await saveWhatIfRecord(input);
        const exists = current.whatIfOptions.some((item) => item.id === option.id);
        return {
          ...current,
          whatIfOptions: exists
            ? current.whatIfOptions.map((item) => (item.id === option.id ? option : item))
            : [...current.whatIfOptions, option],
        };
      }),
    [commit],
  );

  const removeWhatIfOption = useCallback(
    (id: string) =>
      commit(async (current) => {
        await deleteWhatIfRecord(id);
        return {
          ...current,
          whatIfOptions: current.whatIfOptions.filter((item) => item.id !== id),
        };
      }),
    [commit],
  );

  const clearSession = useCallback(() => {
    const empty = emptyBudgetData();
    dataRef.current = empty;
    setData(empty);
    setLoadedUserId(null);
  }, []);

  const value = useMemo(
    () => ({
      ...(loadedUserId === userId ? data : emptyBudgetData()),
      loading,
      loadError,
      saving,
      saveError,
      reload,
      setMonthlySalary,
      saveExpense,
      removeExpense,
      saveInstallment,
      removeInstallment,
      setNewInstallment,
      saveWhatIfOption,
      removeWhatIfOption,
      clearSession,
    }),
    [
      data,
      loadedUserId,
      userId,
      loading,
      loadError,
      saving,
      saveError,
      reload,
      setMonthlySalary,
      saveExpense,
      removeExpense,
      saveInstallment,
      removeInstallment,
      setNewInstallment,
      saveWhatIfOption,
      removeWhatIfOption,
      clearSession,
    ],
  );

  return (
    <BudgetSessionContext.Provider value={value}>
      {children}
    </BudgetSessionContext.Provider>
  );
}

export function useBudgetSession(): BudgetSessionValue {
  const value = useContext(BudgetSessionContext);
  if (!value) {
    throw new Error(
      'useBudgetSession must be used inside BudgetSessionProvider.',
    );
  }
  return value;
}
