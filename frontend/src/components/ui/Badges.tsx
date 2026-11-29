import type { AppointmentStatus } from '../../lib/types';
import { formatChange } from '../../lib/format';

const DEPARTMENT_COLORS: Record<string, string> = {
  Cardiology: 'bg-sky-50 text-sky-700',
  Neurology: 'bg-teal-50 text-teal-700',
  Dermatology: 'bg-emerald-50 text-emerald-700',
  Orthopedics: 'bg-orange-50 text-orange-700',
  Urology: 'bg-lime-50 text-lime-700',
  Radiology: 'bg-indigo-50 text-indigo-700',
  'ENT Surgery': 'bg-fuchsia-50 text-fuchsia-700',
};

export function DepartmentBadge({ name }: { name: string }) {
  return (
    <span className={`inline-block rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${DEPARTMENT_COLORS[name] ?? 'bg-slate-100 text-slate-700'}`}>
      {name}
    </span>
  );
}

const STATUS: Record<AppointmentStatus, { label: string; cls: string }> = {
  PENDING: { label: 'Pending', cls: 'bg-amber-50 text-amber-700' },
  IN_PROGRESS: { label: 'Inprogress', cls: 'bg-violet-100 text-violet-700' },
  COMPLETED: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-700' },
  CANCELLED: { label: 'Cancelled', cls: 'bg-rose-50 text-rose-700' },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const s = STATUS[status];
  return <span className={`inline-block rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${s.cls}`}>{s.label}</span>;
}

export function AvailabilityBadge({ available }: { available: boolean }) {
  return available ? (
    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">Available</span>
  ) : (
    <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10.5px] font-semibold text-rose-600">Unavailable</span>
  );
}

/** "+20%" (green) / "-15%" (red) / "New" when the previous period was 0. */
export function ChangeBadge({ pct }: { pct: number | null }) {
  const cls =
    pct === null ? 'bg-sky-50 text-sky-700' : pct > 0 ? 'bg-emerald-50 text-emerald-700' : pct < 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-600';
  return (
    <span
      title={pct === null ? 'Previous period was 0, so a % change is not defined' : 'vs previous period of the same length'}
      className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${cls}`}
    >
      {formatChange(pct)}
    </span>
  );
}
