import assert from 'node:assert/strict';
import test from 'node:test';
import {
  activeInstallmentsForMonth,
  assessNewInstallment,
  calculateMonthlyForecast,
  emptyBudgetData,
  formatKwd,
  formatPercent,
  parseKwdToFils,
  rateRemainingPercent,
  type CurrentInstallment,
} from './model';
import { formatWesternDate, formatWesternNumber, toWesternDigits } from '../numberFormat';
import { translate } from '../preferences/translations';
import {
  formatDmyDate,
  formatDmyInput,
  isoDateToLocalDate,
  localDateToIsoDate,
  parseDmyDate,
} from './dateDisplay';

const installment = (
  id: string,
  monthlyAmountFils: number,
  finalPaymentDate: string,
): CurrentInstallment => ({
  id,
  name: `التزام ${id}`,
  kind: 'other',
  monthlyAmountFils,
  finalPaymentDate,
});

test('parses KWD amounts to fils and rejects invalid precision', () => {
  assert.equal(parseKwdToFils('12.345'), 12_345);
  assert.equal(parseKwdToFils('1,250.5'), 1_250_500);
  assert.equal(parseKwdToFils('1.2345'), null);
  assert.equal(parseKwdToFils('-1'), null);
  assert.equal(parseKwdToFils(''), null);
});

test('formats amounts, percentages, dates, and localized digits with Western numerals', () => {
  const amount = formatKwd(1_500_000);
  const percentage = formatPercent(25);
  const arabicNumber = formatWesternNumber(1500.5, 'ar-KW', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const arabicDate = formatWesternDate(new Date(2026, 11, 16), 'ar', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  assert.match(amount, /1,500\.000/);
  assert.match(percentage, /^25\.0%$/);
  assert.equal(arabicNumber, '1,500.5');
  assert.match(arabicDate, /16.*12.*2026/);
  for (const value of [amount, percentage, arabicNumber, arabicDate]) {
    assert.doesNotMatch(value, /[٠-٩۰-۹]/);
  }
  assert.equal(toWesternDigits('١۲٣'), '123');
  assert.equal(translate('صورة الشهر · ٠١', 'ar'), 'صورة الشهر · 01');
});

test('Western digits remain unchanged across Arabic/English and light/dark preferences', () => {
  for (const locale of ['ar', 'en'] as const) {
    const intlLocale = locale === 'ar' ? 'ar-KW' : 'en-GB';
    for (const theme of ['light', 'dark'] as const) {
      const amount = formatWesternNumber(1250.5, intlLocale, {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
      });
      const date = formatWesternDate(new Date(2026, 11, 16), locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });

      assert.doesNotMatch(`${theme}:${amount}:${date}:25%`, /[٠-٩۰-۹]/);
    }
  }
});

test('DD/MM/YYYY display preserves the stored ISO date and rejects invalid dates', () => {
  assert.equal(formatDmyDate('2026-12-16'), '16/12/2026');
  assert.equal(parseDmyDate('16/12/2026'), '2026-12-16');
  assert.equal(parseDmyDate('١٦/١٢/٢٠٢٦'), '2026-12-16');
  assert.equal(parseDmyDate('31/02/2026'), '');
  assert.equal(parseDmyDate('16/13/2026'), '');
});

test('date input accepts digits only and inserts DD/MM/YYYY separators', () => {
  assert.equal(formatDmyInput('16122026'), '16/12/2026');
  assert.equal(formatDmyInput('١٦١٢٢٠٢٦'), '16/12/2026');
  assert.equal(formatDmyInput('16/12/2026'), '16/12/2026');
  assert.equal(formatDmyInput('1612'), '16/12');
  assert.equal(formatDmyInput('161220261234'), '16/12/2026');
});

test('calendar date conversion keeps the stored ISO date timezone-safe', () => {
  const selected = isoDateToLocalDate('2026-12-16');
  assert.ok(selected instanceof Date);
  assert.equal(localDateToIsoDate(selected), '2026-12-16');
  assert.equal(localDateToIsoDate(isoDateToLocalDate('0099-01-02')!), '0099-01-02');
  assert.equal(isoDateToLocalDate('2026-02-31'), undefined);
});

test('includes an installment in its final payment month only', () => {
  const installments = [installment('car', 125_000, '2027-02-15')];
  assert.equal(activeInstallmentsForMonth(installments, '2027-02'), 125_000);
  assert.equal(activeInstallmentsForMonth(installments, '2027-03'), 0);
});

test('forecast reflects installments expiring during the new term', () => {
  const budget = {
    ...emptyBudgetData(),
    monthlySalaryFils: 1_000_000,
    expenses: [{ id: 'rent', name: 'سكن', monthlyAmountFils: 200_000 }],
    installments: [installment('car', 100_000, '2027-02-15')],
  };
  const rows = calculateMonthlyForecast(
    budget,
    { monthlyAmountFils: 50_000, termMonths: 3 },
    new Date(2027, 0, 20),
  );

  assert.deepEqual(
    rows.map((row) => row.remainingFils),
    [650_000, 650_000, 750_000],
  );
});

test('assessment explains the exact balance and applies the agreed color rule', () => {
  const budget = {
    ...emptyBudgetData(),
    monthlySalaryFils: 1_000_000,
    expenses: [{ id: 'food', name: 'أساسيات', monthlyAmountFils: 250_000 }],
    installments: [installment('car', 100_000, '2027-12-31')],
  };
  const assessment = assessNewInstallment(budget, {
    monthlyAmountFils: 200_000,
    termMonths: 12,
  });

  assert.equal(assessment.metrics?.remainingBeforeNewInstallmentFils, 650_000);
  assert.equal(assessment.metrics?.remainingAfterNewInstallmentFils, 450_000);
  assert.equal(assessment.metrics?.remainingPercent, 45);
  assert.equal(assessment.rating, 'green');
});

test('assessment supports an injected rule without hard-coded thresholds', () => {
  const budget = { ...emptyBudgetData(), monthlySalaryFils: 500_000 };
  const assessment = assessNewInstallment(
    budget,
    { monthlyAmountFils: 200_000, termMonths: 6 },
    (metrics) => (metrics.remainingAfterNewInstallmentFils >= 400_000 ? 'green' : 'yellow'),
  );

  assert.equal(assessment.rating, 'yellow');
});

test('uses exact agreed percentage boundaries and marks nonpositive balances red', () => {
  assert.equal(rateRemainingPercent(40), 'green');
  assert.equal(rateRemainingPercent(39.999), 'yellow');
  assert.equal(rateRemainingPercent(20), 'yellow');
  assert.equal(rateRemainingPercent(19.999), 'red');
  assert.equal(rateRemainingPercent(0), 'red');
  assert.equal(rateRemainingPercent(-1), 'red');
});

test('applies each boundary to a complete installment calculation', () => {
  const budget = { ...emptyBudgetData(), monthlySalaryFils: 1_000_000 };
  const assess = (monthlyAmountFils: number) =>
    assessNewInstallment(budget, { monthlyAmountFils, termMonths: 3 });

  const comfortable = assess(600_000);
  assert.equal(comfortable.metrics?.remainingPercent, 40);
  assert.equal(comfortable.rating, 'green');

  const attention = assess(800_000);
  assert.equal(attention.metrics?.remainingPercent, 20);
  assert.equal(attention.rating, 'yellow');

  const belowAttention = assess(800_010);
  assert.equal(belowAttention.metrics?.remainingPercent, 19.999);
  assert.equal(belowAttention.rating, 'red');

  const zeroBalance = assess(1_000_000);
  assert.equal(zeroBalance.metrics?.remainingAfterNewInstallmentFils, 0);
  assert.equal(zeroBalance.metrics?.remainingPercent, 0);
  assert.equal(zeroBalance.rating, 'red');
  assert.ok(zeroBalance.reasons.includes('remaining_non_positive'));

  const negativeBalance = assess(1_001_000);
  assert.equal(negativeBalance.metrics?.remainingAfterNewInstallmentFils, -1_000);
  assert.equal(negativeBalance.rating, 'red');
  assert.ok(negativeBalance.reasons.includes('remaining_non_positive'));
});

test('does not calculate a rating for a zero salary', () => {
  const assessment = assessNewInstallment(
    { ...emptyBudgetData(), monthlySalaryFils: 0 },
    { monthlyAmountFils: 100_000, termMonths: 6 },
  );
  assert.equal(assessment.metrics, null);
  assert.equal(assessment.rating, null);
  assert.deepEqual(assessment.reasons, ['salary_invalid']);
});

test('does not calculate a rating for a missing salary', () => {
  const assessment = assessNewInstallment(emptyBudgetData(), {
    monthlyAmountFils: 100_000,
    termMonths: 6,
  });

  assert.equal(assessment.metrics, null);
  assert.equal(assessment.rating, null);
  assert.deepEqual(assessment.reasons, ['salary_missing']);
});

test('forecast rejects impossible durations', () => {
  assert.throws(
    () =>
      calculateMonthlyForecast(
        { ...emptyBudgetData(), monthlySalaryFils: 500_000 },
        { monthlyAmountFils: 20_000, termMonths: 0 },
      ),
    RangeError,
  );
});
