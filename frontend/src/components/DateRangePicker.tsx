import { CalendarDays } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { daysInRange, PRESETS, todayIso } from '../lib/dates';
import { formatDay } from '../lib/format';
import type { DateRange } from '../lib/types';

const MAX_DAYS = 366;

export function DateRangePicker({ value, onChange }: { value: DateRange; onChange: (r: DateRange) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setDraft(value), [value, open]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const error = !draft.from || !draft.to
    ? 'Pick both dates'
    : draft.from > draft.to
      ? 'Start date must be on or before end date'
      : daysInRange(draft) > MAX_DAYS
        ? `Range can be at most ${MAX_DAYS} days`
        : null;

  const apply = (r: DateRange) => {
    onChange(r);
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[12.5px] font-semibold text-ink shadow-sm hover:bg-slate-50"
      >
        <CalendarDays className="h-4 w-4 text-slate-500" />
        {formatDay(value.from)} - {formatDay(value.to)}
      </button>

      {open && (
        <div role="dialog" aria-label="Choose date range" className="absolute right-0 z-30 mt-2 w-[320px] rounded-xl border border-line bg-white p-4 shadow-xl">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => apply(p.range())}
                className="rounded-md border border-line px-2 py-1 text-[11px] font-semibold hover:border-brand hover:text-brand"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="text-[11px] font-semibold text-muted">
              From
              <input
                type="date"
                value={draft.from}
                max={todayIso()}
                onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))}
                className="mt-1 w-full rounded-md border border-line px-2 py-1.5 text-xs text-ink"
              />
            </label>
            <label className="text-[11px] font-semibold text-muted">
              To
              <input
                type="date"
                value={draft.to}
                onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))}
                className="mt-1 w-full rounded-md border border-line px-2 py-1.5 text-xs text-ink"
              />
            </label>
          </div>

          {error && <p className="mt-2 text-[11px] font-medium text-rose-600">{error}</p>}

          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-md px-3 py-1.5 text-xs font-semibold text-muted hover:bg-slate-50">
              Cancel
            </button>
            <button
              type="button"
              disabled={!!error}
              onClick={() => apply(draft)}
              className="rounded-md bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
