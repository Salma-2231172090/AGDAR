import { useEffect, useRef, useState } from 'react';
import { ar } from 'date-fns/locale/ar';
import { enGB } from 'date-fns/locale/en-GB';
import { CalendarDays } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatDmyDate, formatDmyInput, isoDateToLocalDate, localDateToIsoDate, parseDmyDate } from './dateDisplay';
import { toWesternDigits } from '@/features/numberFormat';

type InstallmentDateFieldProps = {
  value: string;
  onChange: (value: string) => void;
  locale: 'ar' | 'en';
  dir: 'rtl' | 'ltr';
  label: string;
  hint: string;
  openCalendarLabel: string;
  monthLabel: string;
  yearLabel: string;
  nextMonthLabel: string;
  previousMonthLabel: string;
};

const startMonth = new Date(1900, 0, 1);
const endMonth = new Date(2100, 11, 31);

export function InstallmentDateField({
  value,
  onChange,
  locale,
  dir,
  label,
  hint,
  openCalendarLabel,
  monthLabel,
  yearLabel,
  nextMonthLabel,
  previousMonthLabel,
}: InstallmentDateFieldProps) {
  const [dateText, setDateText] = useState(() => formatDmyDate(value));
  const [open, setOpen] = useState(false);
  const openSource = useRef<'input' | 'keyboard' | 'trigger'>('trigger');
  const lastSyncedValue = useRef(value);
  const selectedDate = isoDateToLocalDate(value);

  useEffect(() => {
    if (value === lastSyncedValue.current) return;
    lastSyncedValue.current = value;
    setDateText(formatDmyDate(value));
  }, [value]);

  function setPickedDate(date: Date) {
    const isoDate = localDateToIsoDate(date);
    lastSyncedValue.current = isoDate;
    setDateText(formatDmyDate(isoDate));
    onChange(isoDate);
    setOpen(false);
  }

  function updateText(text: string) {
    const formatted = formatDmyInput(text);
    const isoDate = parseDmyDate(formatted);
    lastSyncedValue.current = isoDate;
    setDateText(formatted);
    onChange(isoDate);
    if (isoDate) setOpen(false);
  }

  return (
    <div className="field">
      <label htmlFor="input-installment-final-date">{label}</label>
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) openSource.current = 'trigger';
        }}
      >
        <PopoverAnchor asChild>
          <div className="final-date-control">
            <input
              id="input-installment-final-date"
              className="final-date-input"
              type="text"
              lang="en-GB"
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
              placeholder="DD/MM/YYYY"
              pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"
              maxLength={10}
              value={dateText}
              onClick={() => {
                if (!open) {
                  openSource.current = 'input';
                  setOpen(true);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  openSource.current = 'keyboard';
                  setOpen(true);
                }
              }}
              onChange={(event) => updateText(event.target.value)}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls="installment-final-date-calendar"
              aria-describedby="installment-final-date-hint"
              data-testid="input-installment-final-date"
              required
            />
            <PopoverTrigger asChild>
              <button
                className="final-date-picker-button"
                type="button"
                aria-label={openCalendarLabel}
                title={openCalendarLabel}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-controls="installment-final-date-calendar"
                onPointerDown={() => { openSource.current = 'trigger'; }}
                data-testid="button-open-final-date-picker"
              >
                <CalendarDays size={18} aria-hidden="true" />
              </button>
            </PopoverTrigger>
          </div>
        </PopoverAnchor>
        <PopoverContent
          id="installment-final-date-calendar"
          className="final-date-calendar-popover"
          align={dir === 'rtl' ? 'end' : 'start'}
          side="bottom"
          sideOffset={6}
          collisionPadding={12}
          dir={dir}
          onOpenAutoFocus={(event) => {
            if (openSource.current === 'input') event.preventDefault();
          }}
          data-testid="calendar-installment-final-date"
        >
          <Calendar
            mode="single"
            captionLayout="dropdown"
            startMonth={startMonth}
            endMonth={endMonth}
            defaultMonth={selectedDate ?? new Date()}
            selected={selectedDate}
            onSelect={(date) => {
              if (date) setPickedDate(date);
            }}
            locale={locale === 'ar' ? ar : enGB}
            dir={dir}
            labels={{
              labelMonthDropdown: () => monthLabel,
              labelYearDropdown: () => yearLabel,
              labelNext: () => nextMonthLabel,
              labelPrevious: () => previousMonthLabel,
              labelDayButton: (date, modifiers) => {
                const formattedDate = new Intl.DateTimeFormat(
                  locale === 'ar' ? 'ar-KW-u-nu-latn' : 'en-GB',
                  { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
                ).format(date);
                const todayLabel = locale === 'ar' ? 'اليوم' : 'Today';
                const selectedLabel = locale === 'ar' ? 'محدد' : 'selected';
                return [
                  modifiers.today ? todayLabel : '',
                  formattedDate,
                  modifiers.selected ? selectedLabel : '',
                ].filter(Boolean).join(locale === 'ar' ? '، ' : ', ');
              },
            }}
            formatters={{
              formatMonthDropdown: (month) => new Intl.DateTimeFormat(locale === 'ar' ? 'ar-KW' : 'en-GB', { month: 'long' }).format(month),
              formatYearDropdown: (year) => toWesternDigits(String(year.getFullYear())),
            }}
            className="final-date-calendar"
            data-testid="calendar-installment-final-date-grid"
          />
        </PopoverContent>
      </Popover>
      <small id="installment-final-date-hint" className="field-hint">{hint}</small>
    </div>
  );
}
