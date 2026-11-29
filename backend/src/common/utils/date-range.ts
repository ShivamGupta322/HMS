/**
 * Date-range helpers. All API dates are calendar days (YYYY-MM-DD) and are
 * interpreted in UTC. `from` and `to` are both inclusive, so a range is turned
 * into the half-open interval [from 00:00, (to + 1 day) 00:00).
 */
export const DAY_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_RANGE_DAYS = 7;
export const MAX_RANGE_DAYS = 366;

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export interface ResolvedRange {
  /** Inclusive start, 00:00 UTC. */
  start: Date;
  /** Exclusive end: the day after `to`, 00:00 UTC. */
  end: Date;
  /** Number of calendar days in the range. */
  days: number;
  from: string;
  to: string;
}

export interface RangeWithPrevious extends ResolvedRange {
  /** The period of the same length that ends the day before `from`. */
  previous: ResolvedRange;
}

/** Parses a strict YYYY-MM-DD string. Returns null for anything else, e.g. 2025-02-30. */
export function parseIsoDay(value: string): Date | null {
  if (typeof value !== 'string' || !ISO_DAY.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  // Reject roll-overs such as 2025-02-30 -> 2025-03-02.
  return toIsoDay(date) === value ? date : null;
}

export function toIsoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function build(start: Date, days: number): ResolvedRange {
  const end = addDays(start, days);
  return { start, end, days, from: toIsoDay(start), to: toIsoDay(addDays(end, -1)) };
}

/**
 * Resolves optional `from`/`to` query values into a concrete range plus the
 * previous period of the same length. Missing values default to the last
 * DEFAULT_RANGE_DAYS days ending today. Values are expected to be validated
 * already (see DateRangeQueryDto); this throws if they are not.
 */
export function resolveRange(from?: string, to?: string, now: Date = new Date()): RangeWithPrevious {
  const toDate = to ? parseIsoDay(to) : startOfUtcDay(now);
  const fromDate = from ? parseIsoDay(from) : addDays(toDate ?? startOfUtcDay(now), -(DEFAULT_RANGE_DAYS - 1));
  if (!toDate || !fromDate) throw new Error('Invalid date range');
  if (fromDate > toDate) throw new Error('`from` must be on or before `to`');

  const days = Math.round((toDate.getTime() - fromDate.getTime()) / DAY_MS) + 1;
  const current = build(fromDate, days);
  const previous = build(addDays(fromDate, -days), days);
  return { ...current, previous };
}

/** Every calendar day in the range, as YYYY-MM-DD. */
export function eachDay(range: ResolvedRange): string[] {
  return Array.from({ length: range.days }, (_, i) => toIsoDay(addDays(range.start, i)));
}
