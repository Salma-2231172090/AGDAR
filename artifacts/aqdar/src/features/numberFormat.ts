export type AppLocale = 'ar' | 'en';

const westernDigitMap: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

/** Normalize digits in already-formatted strings without changing their value. */
export function toWesternDigits(value: string | number | bigint): string {
  return String(value).replace(/[٠-٩۰-۹]/g, (digit) => westernDigitMap[digit]);
}

/** Format a number in the requested language while always using 0–9 digits. */
export function formatWesternNumber(
  value: number,
  locale: string,
  options: Intl.NumberFormatOptions = {},
): string {
  return toWesternDigits(
    new Intl.NumberFormat(locale, { ...options, numberingSystem: 'latn' }).format(value),
  );
}

/** Format a date in Arabic or English with Gregorian dates and Western digits. */
export function formatWesternDate(
  date: Date,
  locale: AppLocale,
  options: Intl.DateTimeFormatOptions = {},
): string {
  const dateLocale = locale === 'ar' ? 'ar-KW-u-ca-gregory' : 'en-GB-u-ca-gregory';
  return toWesternDigits(
    new Intl.DateTimeFormat(dateLocale, {
      ...options,
      calendar: 'gregory',
      numberingSystem: 'latn',
    }).format(date),
  );
}
