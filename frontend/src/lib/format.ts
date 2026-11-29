const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-05-25" -> "25 May 2025" (dates from the API are UTC calendar days). */
export function formatDay(iso: string, withYear = true): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return withYear ? `${d} ${MONTHS[m - 1]} ${y}` : `${d} ${MONTHS[m - 1]}`;
}

/** Timestamp -> "12 Jul 2025" in the viewer's local time. */
export function formatDate(ts: string): string {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatTime(ts: string): string {
  return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

/** "17 Jun 2025, 09:00 AM to 10:00 AM" */
export function formatSlot(start: string, end: string): string {
  return `${formatDate(start)}, ${formatTime(start)} to ${formatTime(end)}`;
}

export function formatMoney(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

export function formatChange(pct: number | null): string {
  if (pct === null) return 'New';
  return `${pct > 0 ? '+' : ''}${pct}%`;
}

export function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
