import type {
  BudgetData,
  CurrentInstallment,
  Expense,
  InstallmentKind,
  InstallmentOption,
  WhatIfOption,
} from './model';
import { emptyBudgetData } from './model';
import { requireSupabaseClient } from '@/lib/supabase';

type SettingsRow = {
  monthly_salary_fils: number | string | null;
  new_installment_amount_fils: number | string | null;
  new_installment_term_months: number | null;
};

type ExpenseRow = {
  id: string;
  name: string;
  monthly_amount_fils: number | string;
};

type InstallmentRow = {
  id: string;
  name: string;
  kind: InstallmentKind;
  monthly_amount_fils: number | string;
  final_payment_date: string;
};

type WhatIfRow = {
  id: string;
  name: string;
  monthly_amount_fils: number | string;
  term_months: number;
};

type ExpenseInput = Omit<Expense, 'id'> & { id?: string };
type InstallmentInput = Omit<CurrentInstallment, 'id'> & { id?: string };
type WhatIfInput = Omit<WhatIfOption, 'id'> & { id?: string };

function amountFromDatabase(value: number | string | null): number | null {
  if (value === null) return null;
  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error('تحتوي البيانات المحفوظة على مبلغ غير صالح.');
  }
  return amount;
}

function requiredAmountFromDatabase(value: number | string): number {
  const amount = amountFromDatabase(value);
  if (amount === null || amount <= 0) {
    throw new Error('تحتوي البيانات المحفوظة على مبلغ غير صالح.');
  }
  return amount;
}

function requireUuid() {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('المتصفح لا يدعم إنشاء معرّف آمن للسجل.');
  }
  return globalThis.crypto.randomUUID();
}

function requireNoError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function loadBudgetData(): Promise<BudgetData> {
  const client = requireSupabaseClient();
  const [settingsResult, expensesResult, installmentsResult, optionsResult] =
    await Promise.all([
      client.from('budget_settings').select('*').maybeSingle(),
      client.from('expenses').select('*').order('created_at'),
      client.from('installments').select('*').order('created_at'),
      client.from('what_if_options').select('*').order('created_at'),
    ]);

  requireNoError(settingsResult.error);
  requireNoError(expensesResult.error);
  requireNoError(installmentsResult.error);
  requireNoError(optionsResult.error);

  const settings = settingsResult.data as SettingsRow | null;
  const newAmount = settings
    ? amountFromDatabase(settings.new_installment_amount_fils)
    : null;
  const newTerm = settings?.new_installment_term_months ?? null;

  if ((newAmount === null) !== (newTerm === null)) {
    throw new Error('بيانات القسط المحفوظة غير مكتملة.');
  }

  return {
    monthlySalaryFils: settings
      ? amountFromDatabase(settings.monthly_salary_fils)
      : null,
    newInstallment:
      newAmount !== null && newTerm !== null
        ? { monthlyAmountFils: requiredAmountFromDatabase(newAmount), termMonths: newTerm }
        : null,
    expenses: ((expensesResult.data ?? []) as ExpenseRow[]).map((row) => ({
      id: row.id,
      name: row.name,
      monthlyAmountFils: requiredAmountFromDatabase(row.monthly_amount_fils),
    })),
    installments: ((installmentsResult.data ?? []) as InstallmentRow[]).map((row) => ({
      id: row.id,
      name: row.name,
      kind: row.kind,
      monthlyAmountFils: requiredAmountFromDatabase(row.monthly_amount_fils),
      finalPaymentDate: row.final_payment_date,
    })),
    whatIfOptions: ((optionsResult.data ?? []) as WhatIfRow[]).map((row) => ({
      id: row.id,
      name: row.name,
      monthlyAmountFils: requiredAmountFromDatabase(row.monthly_amount_fils),
      termMonths: row.term_months,
    })),
  };
}

export async function saveBudgetSettings(
  salaryFils: number | null,
  option: InstallmentOption | null,
) {
  const client = requireSupabaseClient();
  const { error } = await client.from('budget_settings').upsert(
    {
      monthly_salary_fils: salaryFils,
      new_installment_amount_fils: option?.monthlyAmountFils ?? null,
      new_installment_term_months: option?.termMonths ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );
  requireNoError(error);
}

export async function saveExpense(input: ExpenseInput): Promise<Expense> {
  const client = requireSupabaseClient();
  const id = input.id ?? requireUuid();
  const { data, error } = await client
    .from('expenses')
    .upsert(
      { id, name: input.name, monthly_amount_fils: input.monthlyAmountFils },
      { onConflict: 'id' },
    )
    .select('id, name, monthly_amount_fils')
    .single();
  requireNoError(error);
  const row = data as ExpenseRow;
  return {
    id: row.id,
    name: row.name,
    monthlyAmountFils: requiredAmountFromDatabase(row.monthly_amount_fils),
  };
}

export async function removeExpense(id: string) {
  const { error } = await requireSupabaseClient().from('expenses').delete().eq('id', id);
  requireNoError(error);
}

export async function saveInstallment(
  input: InstallmentInput,
): Promise<CurrentInstallment> {
  const client = requireSupabaseClient();
  const id = input.id ?? requireUuid();
  const { data, error } = await client
    .from('installments')
    .upsert(
      {
        id,
        name: input.name,
        kind: input.kind,
        monthly_amount_fils: input.monthlyAmountFils,
        final_payment_date: input.finalPaymentDate,
      },
      { onConflict: 'id' },
    )
    .select('id, name, kind, monthly_amount_fils, final_payment_date')
    .single();
  requireNoError(error);
  const row = data as InstallmentRow;
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    monthlyAmountFils: requiredAmountFromDatabase(row.monthly_amount_fils),
    finalPaymentDate: row.final_payment_date,
  };
}

export async function removeInstallment(id: string) {
  const { error } = await requireSupabaseClient()
    .from('installments')
    .delete()
    .eq('id', id);
  requireNoError(error);
}

export async function saveWhatIfOption(input: WhatIfInput): Promise<WhatIfOption> {
  const client = requireSupabaseClient();
  const id = input.id ?? requireUuid();
  const { data, error } = await client
    .from('what_if_options')
    .upsert(
      {
        id,
        name: input.name,
        monthly_amount_fils: input.monthlyAmountFils,
        term_months: input.termMonths,
      },
      { onConflict: 'id' },
    )
    .select('id, name, monthly_amount_fils, term_months')
    .single();
  requireNoError(error);
  const row = data as WhatIfRow;
  return {
    id: row.id,
    name: row.name,
    monthlyAmountFils: requiredAmountFromDatabase(row.monthly_amount_fils),
    termMonths: row.term_months,
  };
}

export async function removeWhatIfOption(id: string) {
  const { error } = await requireSupabaseClient()
    .from('what_if_options')
    .delete()
    .eq('id', id);
  requireNoError(error);
}

export { emptyBudgetData };
