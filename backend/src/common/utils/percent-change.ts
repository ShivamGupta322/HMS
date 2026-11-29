/**
 * Percentage change from `previous` to `current`, rounded to 1 decimal.
 *
 *   previous = 0, current = 0  -> 0      (nothing changed)
 *   previous = 0, current > 0  -> null   (growth from zero is undefined, not +100% or Infinity;
 *                                         the UI shows "New" instead of a number)
 *   otherwise                  -> (current - previous) / previous * 100
 */
export function percentChange(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;
  if (previous === 0) return current === 0 ? 0 : null;
  const change = ((current - previous) / Math.abs(previous)) * 100;
  return Math.round(change * 10) / 10;
}

/** Share of `part` in `total` as a percentage rounded to 1 decimal (0 when total is 0). */
export function percentOf(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}
