import { formatWesternDate, formatWesternNumber } from '../numberFormat';

export const FILS_PER_KWD = 1_000;

export const RATING_THRESHOLDS = {
  comfortableMinPercent: 40,
  attentionMinPercent: 20,
} as const;

export const RATING_BANDS: Record<
  RatingBand,
  { label: string; className: string; explanation: string }
> = {
  green: {
    label: 'مريح',
    className: 'rating-green',
    explanation: `المتبقي ${RATING_THRESHOLDS.comfortableMinPercent}٪ أو أكثر من الراتب.`,
  },
  yellow: {
    label: 'انتبه',
    className: 'rating-yellow',
    explanation: `المتبقي ${RATING_THRESHOLDS.attentionMinPercent}٪ أو أكثر وأقل من ${RATING_THRESHOLDS.comfortableMinPercent}٪ من الراتب.`,
  },
  red: {
    label: 'خطر',
    className: 'rating-red',
    explanation: `المتبقي أقل من ${RATING_THRESHOLDS.attentionMinPercent}٪ من الراتب أو يساوي صفرًا أو أقل.`,
  },
};

export type Expense = {
  id: string;
  name: string;
  monthlyAmountFils: number;
};

export type InstallmentKind =
  | 'personal-finance'
  | 'vehicle'
  | 'housing'
  | 'card'
  | 'other';

export type CurrentInstallment = {
  id: string;
  name: string;
  kind: InstallmentKind;
  monthlyAmountFils: number;
  finalPaymentDate: string;
};

export type InstallmentOption = {
  monthlyAmountFils: number;
  termMonths: number;
};

export type WhatIfOption = InstallmentOption & {
  id: string;
  name: string;
};

export type BudgetData = {
  monthlySalaryFils: number | null;
  expenses: Expense[];
  installments: CurrentInstallment[];
  newInstallment: InstallmentOption | null;
  whatIfOptions: WhatIfOption[];
};

export type RatingBand = 'green' | 'yellow' | 'red';

export type AssessmentMetrics = {
  monthlySalaryFils: number;
  monthlyExpensesFils: number;
  currentInstallmentsFils: number;
  remainingBeforeNewInstallmentFils: number;
  proposedInstallmentFils: number;
  remainingAfterNewInstallmentFils: number;
  remainingPercent: number;
  termMonths: number;
};

export type AssessmentRule = (metrics: AssessmentMetrics) => RatingBand;

export type AssessmentReasonCode =
  | 'salary_missing'
  | 'salary_invalid'
  | 'expenses_exceed_salary'
  | 'current_commitments_exceed_income'
  | 'new_installment_exceeds_remaining'
  | 'remaining_positive'
  | 'remaining_non_positive';

export type InstallmentAssessment = {
  metrics: AssessmentMetrics | null;
  reasons: AssessmentReasonCode[];
  rating: RatingBand | null;
};

export type MonthlyForecastRow = {
  month: string;
  monthLabel: string;
  currentInstallmentsFils: number;
  proposedInstallmentFils: number;
  remainingFils: number | null;
  remainingPercent: number | null;
  rating: RatingBand | null;
};

export function emptyBudgetData(): BudgetData {
  return {
    monthlySalaryFils: null,
    expenses: [],
    installments: [],
    newInstallment: null,
    whatIfOptions: [],
  };
}

export function parseKwdToFils(value: string): number | null {
  const normalized = value.trim().replaceAll(',', '');
  if (!normalized || !/^\d+(?:\.\d{1,3})?$/.test(normalized)) {
    return null;
  }

  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount < 0) {
    return null;
  }

  const fils = Math.round(amount * FILS_PER_KWD);
  return Number.isSafeInteger(fils) ? fils : null;
}

export function formatKwd(fils: number): string {
  return formatWesternNumber(fils / FILS_PER_KWD, 'ar-KW', {
    style: 'currency',
    currency: 'KWD',
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}

export function formatPercent(percent: number): string {
  return `${formatWesternNumber(percent, 'ar-KW', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  })}%`;
}

export function totalMonthlyExpenses(expenses: Expense[]): number {
  return expenses.reduce((total, expense) => total + expense.monthlyAmountFils, 0);
}

export function activeInstallmentsForMonth(
  installments: CurrentInstallment[],
  month: string,
): number {
  const firstDayOfMonth = `${month}-01`;
  return installments.reduce(
    (total, installment) =>
      installment.finalPaymentDate >= firstDayOfMonth
        ? total + installment.monthlyAmountFils
        : total,
    0,
  );
}

export function rateRemainingPercent(remainingPercent: number): RatingBand {
  if (remainingPercent <= 0) {
    return 'red';
  }
  if (remainingPercent >= RATING_THRESHOLDS.comfortableMinPercent) {
    return 'green';
  }
  if (remainingPercent >= RATING_THRESHOLDS.attentionMinPercent) {
    return 'yellow';
  }
  return 'red';
}

export function assessNewInstallment(
  budget: BudgetData,
  option: InstallmentOption,
  rule?: AssessmentRule,
): InstallmentAssessment {
  if (budget.monthlySalaryFils === null) {
    return { metrics: null, reasons: ['salary_missing'], rating: null };
  }
  if (budget.monthlySalaryFils <= 0) {
    return { metrics: null, reasons: ['salary_invalid'], rating: null };
  }

  const monthlyExpensesFils = totalMonthlyExpenses(budget.expenses);
  const currentInstallmentsFils = activeInstallmentsForMonth(
    budget.installments,
    currentMonthKey(),
  );
  const remainingBeforeNewInstallmentFils =
    budget.monthlySalaryFils - monthlyExpensesFils - currentInstallmentsFils;
  const remainingAfterNewInstallmentFils =
    remainingBeforeNewInstallmentFils - option.monthlyAmountFils;
  const remainingPercent =
    (remainingAfterNewInstallmentFils / budget.monthlySalaryFils) * 100;

  const metrics: AssessmentMetrics = {
    monthlySalaryFils: budget.monthlySalaryFils,
    monthlyExpensesFils,
    currentInstallmentsFils,
    remainingBeforeNewInstallmentFils,
    proposedInstallmentFils: option.monthlyAmountFils,
    remainingAfterNewInstallmentFils,
    remainingPercent,
    termMonths: option.termMonths,
  };

  const reasons: AssessmentReasonCode[] = [];
  if (monthlyExpensesFils > budget.monthlySalaryFils) {
    reasons.push('expenses_exceed_salary');
  }
  if (
    monthlyExpensesFils + currentInstallmentsFils >
    budget.monthlySalaryFils
  ) {
    reasons.push('current_commitments_exceed_income');
  }
  if (option.monthlyAmountFils > remainingBeforeNewInstallmentFils) {
    reasons.push('new_installment_exceeds_remaining');
  }
  if (remainingAfterNewInstallmentFils <= 0) {
    reasons.push('remaining_non_positive');
  } else {
    reasons.push('remaining_positive');
  }

  return {
    metrics,
    reasons,
    rating: rule ? rule(metrics) : rateRemainingPercent(remainingPercent),
  };
}

export function calculateMonthlyForecast(
  budget: BudgetData,
  option: InstallmentOption,
  startDate = new Date(),
): MonthlyForecastRow[] {
  if (
    !Number.isInteger(option.termMonths) ||
    option.termMonths < 1 ||
    option.termMonths > 600
  ) {
    throw new RangeError('مدة القسط يجب أن تكون عددًا صحيحًا بين شهر و600 شهر.');
  }

  const monthlyExpensesFils = totalMonthlyExpenses(budget.expenses);
  return Array.from({ length: option.termMonths }, (_, index) => {
    const monthDate = new Date(
      startDate.getFullYear(),
      startDate.getMonth() + index,
      1,
    );
    const month = currentMonthKey(monthDate);
    const currentInstallmentsFils = activeInstallmentsForMonth(
      budget.installments,
      month,
    );
    const proposedInstallmentFils = option.monthlyAmountFils;
    const remainingFils =
      budget.monthlySalaryFils === null
        ? null
        : budget.monthlySalaryFils -
          monthlyExpensesFils -
          currentInstallmentsFils -
          proposedInstallmentFils;
    const remainingPercent =
      budget.monthlySalaryFils === null || budget.monthlySalaryFils <= 0
        ? null
        : ((remainingFils ?? 0) / budget.monthlySalaryFils) * 100;

    return {
      month,
      monthLabel: formatWesternDate(monthDate, 'ar', {
        month: 'long',
        year: 'numeric',
      }),
      currentInstallmentsFils,
      proposedInstallmentFils,
      remainingFils,
      remainingPercent,
      rating:
        remainingPercent === null ? null : rateRemainingPercent(remainingPercent),
    };
  });
}

export function currentMonthKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}
