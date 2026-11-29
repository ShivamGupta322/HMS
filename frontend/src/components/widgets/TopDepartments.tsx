import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useTopDepartments } from '../../hooks/useDashboard';
import { formatMoney, formatNumber } from '../../lib/format';
import type { DateRange } from '../../lib/types';
import { ChangeBadge } from '../ui/Badges';
import { Card, CardHeader, HeaderButton } from '../ui/Card';
import { QueryState, Skeleton } from '../ui/States';

const COLORS = ['#3b82f6', '#14b8a6', '#7e22ce', '#f97316', '#facc15', '#3f51b5', '#ec4899'];

export function TopDepartments({ range }: { range: DateRange }) {
  const query = useTopDepartments(range);
  return (
    <Card className="min-h-[300px]">
      <CardHeader title="Top Departments" action={<HeaderButton>All Departments</HeaderButton>} />
      <QueryState
        query={query}
        isEmpty={(d) => d.totalAppointments === 0}
        emptyMessage="No appointments in the selected dates"
        loading={<Skeleton className="mx-5 mb-5 h-[220px]" />}
      >
        {(data) => (
          <div className="flex flex-1 flex-col px-5 pb-4">
            <div className="flex items-center gap-4">
              <div className="relative h-[170px] w-[170px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.departments}
                      dataKey="appointments"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                      cornerRadius={4}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {data.departments.map((d, i) => (
                        <Cell key={d.id} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, _name, item) => [
                        `${value} appts · ${formatMoney((item.payload as { revenue: number }).revenue)}`,
                        (item.payload as { name: string }).name,
                      ]}
                      contentStyle={{ borderRadius: 10, border: '1px solid #e8ecf3', fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-[10.5px] font-medium text-muted">Appointments</p>
                  <p className="text-lg font-bold text-ink">{formatNumber(data.totalAppointments)}</p>
                </div>
              </div>
              <ul className="min-w-0 flex-1 space-y-1.5">
                {data.departments.map((d, i) => (
                  <li key={d.id} className="flex items-center gap-2 text-[11.5px]">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="flex-1 truncate text-slate-700">{d.name}</span>
                    <span className="font-semibold text-ink">{d.appointments}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-line p-3">
              <div>
                <p className="text-[15px] font-bold text-ink">{formatMoney(data.totalRevenue)}</p>
                <p className="text-[10.5px] text-muted">Revenue Generated</p>
              </div>
              <div>
                <p className="flex items-center gap-2 text-[15px] font-bold text-ink">
                  {formatNumber(data.previousPeriodAppointments)}
                  <ChangeBadge pct={data.appointmentsChangePct} />
                </p>
                <p className="text-[10.5px] text-muted">Appointments previous period</p>
              </div>
            </div>
          </div>
        )}
      </QueryState>
    </Card>
  );
}
