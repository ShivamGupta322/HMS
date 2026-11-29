import { ChevronLeft, ChevronRight, MoreVertical } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppointments } from '../../hooks/useDashboard';
import { formatSlot, titleCase } from '../../lib/format';
import type { AppointmentStatus, DateRange } from '../../lib/types';
import { Avatar } from '../ui/Avatar';
import { StatusBadge } from '../ui/Badges';
import { Card, CardHeader } from '../ui/Card';
import { QueryState, RowsSkeleton } from '../ui/States';
import { Th } from './ListWidgets';

const STATUSES: (AppointmentStatus | '')[] = ['', 'PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export function LatestAppointments({ range }: { range: DateRange }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<AppointmentStatus | ''>('');
  const query = useAppointments(range, page, status || undefined);

  // Back to page 1 whenever the filters change.
  useEffect(() => setPage(1), [range, status]);

  const meta = query.data?.meta;

  return (
    <Card>
      <CardHeader
        title="Latest Appointments"
        action={
          <label className="flex items-center gap-2 text-[11px] font-semibold text-muted">
            Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AppointmentStatus | '')}
              className="rounded-lg border border-line bg-white px-2 py-1 text-[11px] font-semibold text-ink"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s ? titleCase(s) : 'All'}
                </option>
              ))}
            </select>
          </label>
        }
      />
      <QueryState
        query={query}
        isEmpty={(d) => d.data.length === 0}
        emptyMessage={status ? `No ${titleCase(status).toLowerCase()} appointments in the selected dates` : 'No appointments in the selected dates'}
        loading={<RowsSkeleton rows={5} />}
      >
        {(data) => (
          <div className={`scroll-thin overflow-x-auto px-5 transition-opacity ${query.isFetching ? 'opacity-60' : ''}`}>
            <table className="w-full min-w-[820px] text-left text-[12px]">
              <thead>
                <tr className="bg-slate-50 text-[11px] text-muted">
                  <Th className="rounded-l-lg">Patient ID</Th>
                  <Th>Patient Name</Th>
                  <Th>Session Type</Th>
                  <Th>Doctor Name</Th>
                  <Th>Status</Th>
                  <Th>Date &amp; Time</Th>
                  <Th className="relative rounded-r-lg">
                    <span className="sr-only">Actions</span>
                  </Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {data.data.map((a) => (
                  <tr key={a.id}>
                    <td className="px-3 py-2.5 text-slate-600">{a.patient.code}</td>
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-2 font-semibold text-ink">
                        <Avatar name={a.patient.name} size="sm" />
                        {a.patient.name}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{titleCase(a.sessionType)}</td>
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-2 text-slate-700">
                        <Avatar name={a.doctor.name} src={a.doctor.avatarUrl} size="sm" square />
                        {a.doctor.name}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">{formatSlot(a.scheduledAt, a.endsAt)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button type="button" aria-label="Appointment actions" className="rounded p-1 text-slate-400 hover:bg-slate-100">
                        <MoreVertical className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>

      {meta && meta.total > 0 && (
        <footer className="flex items-center justify-between px-5 py-3 text-[11.5px] text-muted">
          <span>
            Showing {(meta.page - 1) * meta.limit + 1}–{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
          </span>
          <div className="flex items-center gap-2">
            <PageButton label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-3.5 w-3.5" />
            </PageButton>
            <span className="font-semibold text-ink">
              {meta.page} / {meta.totalPages}
            </span>
            <PageButton label="Next page" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
              <ChevronRight className="h-3.5 w-3.5" />
            </PageButton>
          </div>
        </footer>
      )}
    </Card>
  );
}

function PageButton({ children, label, disabled, onClick }: { children: React.ReactNode; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-ink hover:bg-slate-50 disabled:opacity-40"
    >
      {children}
    </button>
  );
}
