import { addDays, parseDate, toIsoDate } from './format.ts';

export type RecurrenceKind = 'NONE' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';

export const RECURRENCE_OPTIONS: { key: RecurrenceKind; label: string }[] = [
  { key: 'NONE', label: 'Tek sefer' },
  { key: 'WEEKLY', label: 'Her hafta' },
  { key: 'BIWEEKLY', label: '2 haftada bir' },
  { key: 'MONTHLY', label: 'Ayda bir' },
];

export const RECURRENCE_COUNTS = [2, 3, 4, 6, 8] as const;

const MONTH_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

/**
 * ISO tarihe ay ekler; ay sonu taşmasını engeller (ör. 31 Ocak + 1 ay → 28/29 Şubat, + 2 ay → 31 Mart).
 */
export function addMonthsSafe(iso: string, months: number): string {
  const start = parseDate(iso);
  const targetYear = start.getFullYear();
  const targetMonthIndex = start.getMonth() + months;
  const normalizedYear = targetYear + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(normalizedYear, normalizedMonth + 1, 0).getDate();
  const day = Math.min(start.getDate(), lastDayOfTargetMonth);
  return toIsoDate(new Date(normalizedYear, normalizedMonth, day));
}

/**
 * Tekrarlayan manuel randevu için ISO tarih listesi üretir (ilk randevu dahil).
 */
export function buildRecurrenceDates(startDate: string, kind: RecurrenceKind, count: number): string[] {
  if (kind === 'NONE') return [startDate];
  const n = Math.max(1, Math.min(12, Math.floor(count)));
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    if (i === 0) {
      out.push(startDate);
    } else if (kind === 'WEEKLY') {
      out.push(addDays(startDate, i * 7));
    } else if (kind === 'BIWEEKLY') {
      out.push(addDays(startDate, i * 14));
    } else {
      out.push(addMonthsSafe(startDate, i));
    }
  }
  return out;
}

/** Örn. "2 Oca, 9 Oca, 16 Oca, 23 Oca" */
export function recurrenceDatesPreview(dates: string[]): string {
  return dates
    .map((iso) => {
      const d = parseDate(iso);
      return `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
    })
    .join(', ');
}
