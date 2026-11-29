import { CalendarDays, Check, Clock, Download, FlaskConical } from 'lucide-react';
import { icons } from '../../assets/icons';
import { useAppointmentRequests, useDoctors, usePatientRecords, usePatientReports } from '../../hooks/useDashboard';
import { formatDate, formatTime } from '../../lib/format';
import type { DateRange } from '../../lib/types';
import { Avatar } from '../ui/Avatar';
import { AvailabilityBadge, DepartmentBadge } from '../ui/Badges';
import { Card, CardHeader, HeaderButton } from '../ui/Card';
import { QueryState } from '../ui/States';

export function AppointmentRequests({ range }: { range: DateRange }) {
  const query = useAppointmentRequests(range);
  return (
    <Card className="min-h-[330px]">
      <CardHeader title="Appointment Request" action={<HeaderButton>All Appointments</HeaderButton>} />
      <QueryState query={query} isEmpty={(d) => d.data.length === 0} emptyMessage="No pending requests received in the selected dates">
        {(data) => (
          <ul className="divide-y divide-line/70 px-5 pb-3">
            {data.data.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={a.patient.name} square />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-ink">{a.patient.name}</p>
                  <p className="flex items-center gap-2 text-[10.5px] text-muted">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" />
                      {formatDate(a.scheduledAt)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatTime(a.scheduledAt)}
                    </span>
                  </p>
                </div>
                <DepartmentBadge name={a.department.name} />
                <div className="flex gap-2">
                  <RequestAction label={`Decline request from ${a.patient.name}`}>
                    <img src={icons.xboxX} alt="" width={14} height={14} className="h-3.5 w-3.5" />
                  </RequestAction>
                  <RequestAction label={`Accept request from ${a.patient.name}`}>
                    <Check className="h-3.5 w-3.5 text-slate-700" strokeWidth={2.2} />
                  </RequestAction>
                </div>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Card>
  );
}

export function PatientReports({ range }: { range: DateRange }) {
  const query = usePatientReports(range);
  return (
    <Card className="min-h-[300px]">
      <CardHeader title="Patient Reports" action={<HeaderButton>View All</HeaderButton>} />
      <QueryState query={query} isEmpty={(d) => d.data.length === 0} emptyMessage="No reports in the selected dates">
        {(data) => (
          <ul className="space-y-1 px-5 pb-3">
            {data.data.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-1.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-50 text-sky-600">
                  <FlaskConical className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-ink">{r.patient.name}</p>
                  <p className="text-[10.5px] text-muted">
                    {r.type} · {formatDate(r.createdAt)}
                  </p>
                </div>
                <RoundIcon label={`Download ${r.type} report for ${r.patient.name}`} square>
                  <Download className="h-3.5 w-3.5" />
                </RoundIcon>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Card>
  );
}

export function DoctorsList({ range }: { range: DateRange }) {
  const query = useDoctors(range);
  return (
    <Card className="min-h-[300px]">
      <CardHeader title="Doctors" action={<HeaderButton>View All</HeaderButton>} />
      <QueryState query={query} isEmpty={(d) => d.data.length === 0} emptyMessage="No doctors on staff in the selected dates">
        {(data) => (
          <ul className="space-y-1 px-5 pb-3">
            {data.data.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-1.5">
                <Avatar name={d.name} src={d.avatarUrl} square />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-ink">{d.name}</p>
                  <p className="text-[10.5px] text-muted">
                    {d.department.name} · {d.appointmentsInRange} appts
                  </p>
                </div>
                <AvailabilityBadge available={d.isAvailable} />
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Card>
  );
}

export function PatientRecord({ range }: { range: DateRange }) {
  const query = usePatientRecords(range);
  return (
    <Card className="min-h-[300px]">
      <CardHeader title="Patient Record" action={<HeaderButton>View All</HeaderButton>} />
      <QueryState query={query} isEmpty={(d) => d.data.length === 0} emptyMessage="No patients seen in the selected dates">
        {(data) => (
          <div className="scroll-thin overflow-x-auto px-5 pb-4">
            <table className="w-full min-w-[460px] text-left text-[12px]">
              <thead>
                <tr className="bg-slate-50 text-[11px] text-muted">
                  <Th className="rounded-l-lg">Patient Name</Th>
                  <Th>Diagnosis</Th>
                  <Th>Department</Th>
                  <Th className="rounded-r-lg">Last Visit</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {data.data.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2.5 font-semibold text-ink">{p.name}</td>
                    <td className="px-3 py-2.5 text-slate-600">{p.diagnosis ?? '—'}</td>
                    <td className="px-3 py-2.5">
                      <DepartmentBadge name={p.department.name} />
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{formatDate(p.lastVisit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
    </Card>
  );
}

export function Th({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-3 py-2 font-semibold ${className}`}>{children}</th>;
}

/** Decline / accept buttons in Appointment Request: 32px light-grey rounded squares, as in the design. */
function RequestAction({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 transition-colors hover:bg-slate-200"
    >
      {children}
    </button>
  );
}

function RoundIcon({ children, label, square = false }: { children: React.ReactNode; label: string; square?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex h-7 w-7 items-center justify-center border border-line text-slate-500 hover:bg-slate-50 ${square ? 'rounded-md' : 'rounded-full'}`}
    >
      {children}
    </button>
  );
}
