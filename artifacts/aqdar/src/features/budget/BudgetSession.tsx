import {
  createContext,
  useCallback,
  useContext,
  useMemo,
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

type ExpenseInput = Omit<Expense, 'id'> & { id?: string };
type InstallmentInput = Omit<CurrentInstallment, 'id'> & { id?: string };
type WhatIfInput = Omit<WhatIfOption, 'id'> & { id?: string };

type BudgetSessionValue = BudgetData & {
  setMonthlySalary: (amountFils: number | null) => void;
  saveExpense: (expense: ExpenseInput) => void;
  removeExpense: (id: string) => void;
  saveInstallment: (installment: InstallmentInput) => void;
  removeInstallment: (id: string) => void;
  setNewInstallment: (option: InstallmentOption | null) => void;
  saveWhatIfOption: (option: WhatIfInput) => void;
  removeWhatIfOption: (id: string) => void;
  clearSession: () => void;
};

const BudgetSessionContext = createContext<BudgetSessionValue | null>(null);

function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

export function BudgetSessionProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<BudgetData>(emptyBudgetData);

  const setMonthlySalary = useCallback((amountFils: number | null) => {
    setData((current) => ({ ...current, monthlySalaryFils: amountFils }));
  }, []);

  const saveExpense = useCallback((input: ExpenseInput) => {
    setData((current) => {
      const expense: Expense = { ...input, id: input.id ?? makeId() };
      const exists = current.expenses.some((item) => item.id === expense.id);
      return {
        ...current,
        expenses: exists
          ? current.expenses.map((item) => (item.id === expense.id ? expense : item))
          : [...current.expenses, expense],
      };
    });
  }, []);

  const removeExpense = useCallback((id: string) => {
    setData((current) => ({
      ...current,
      expenses: current.expenses.filter((item) => item.id !== id),
    }));
  }, []);

  const saveInstallment = useCallback((input: InstallmentInput) => {
    setData((current) => {
      const installment: CurrentInstallment = {
        ...input,
        id: input.id ?? makeId(),
      };
      const exists = current.installments.some(
        (item) => item.id === installment.id,
      );
      return {
        ...current,
        installments: exists
          ? current.installments.map((item) =>
              item.id === installment.id ? installment : item,
            )
          : [...current.installments, installment],
      };
    });
  }, []);

  const removeInstallment = useCallback((id: string) => {
    setData((current) => ({
      ...current,
      installments: current.installments.filter((item) => item.id !== id),
    }));
  }, []);

  const setNewInstallment = useCallback(
    (option: InstallmentOption | null) => {
      setData((current) => ({ ...current, newInstallment: option }));
    },
    [],
  );

  const saveWhatIfOption = useCallback((input: WhatIfInput) => {
    setData((current) => {
      const option: WhatIfOption = { ...input, id: input.id ?? makeId() };
      const exists = current.whatIfOptions.some((item) => item.id === option.id);
      return {
        ...current,
        whatIfOptions: exists
          ? current.whatIfOptions.map((item) =>
              item.id === option.id ? option : item,
            )
          : [...current.whatIfOptions, option],
      };
    });
  }, []);

  const removeWhatIfOption = useCallback((id: string) => {
    setData((current) => ({
      ...current,
      whatIfOptions: current.whatIfOptions.filter((item) => item.id !== id),
    }));
  }, []);

  const clearSession = useCallback(() => {
    setData(emptyBudgetData());
  }, []);

  const value = useMemo(
    () => ({
      ...data,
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
