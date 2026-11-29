import type { DateRange } from './types';

const DAY = 24 * 60 * 60 * 1000;

/** Today's calendar day as YYYY-MM-DD, using UTC to match how the API buckets days. */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function shiftDay(iso: string, days: number): string {
  return new Date(new Date(`${iso}T00:00:00Z`).getTime() + days * DAY).toISOString().slice(0, 10);
}

export function lastNDays(n: number): DateRange {
  const to = todayIso();
  return { from: shiftDay(to, -(n - 1)), to };
}

export function daysInRange({ from, to }: DateRange): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY) + 1;
}

export const PRESETS: { label: string; range: () => DateRange }[] = [
  { label: 'Today', range: () => lastNDays(1) },
  { label: 'Last 7 days', range: () => lastNDays(7) },
  { label: 'Last 14 days', range: () => lastNDays(14) },
  { label: 'Last 30 days', range: () => lastNDays(30) },
  { label: 'Last 60 days', range: () => lastNDays(60) },
];
