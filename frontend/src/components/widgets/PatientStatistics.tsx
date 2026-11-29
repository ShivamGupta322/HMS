import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { usePatientStats } from '../../hooks/useDashboard';
import { formatDay } from '../../lib/format';
import type { DateRange } from '../../lib/types';
import { Card, CardHeader, HeaderButton } from '../ui/Card';
import { QueryState, Skeleton } from '../ui/States';

const NEW = '#1d5fa8';
const OLD = '#bcd2ea';

export function PatientStatistics({ range }: { range: DateRange }) {
  const query = usePatientStats(range);

  return (
    <Card className="min-h-[330px]">
      <CardHeader title="Patients Statistics" action={<HeaderButton>View All</HeaderButton>} />
      <QueryState
        query={query}
        isEmpty={(d) => d.totals.patientVisits === 0}
        emptyMessage="No patient visits in the selected dates"
        loading={<Skeleton className="mx-5 mb-5 h-[240px]" />}
      >
        {(data) => {
          const rows = data.days.map((d) => ({ ...d, label: formatDay(d.date, false) }));
          return (
            <div className="flex flex-1 flex-col px-5 pb-4">
              <div className="flex items-center justify-between text-[12px]">
                <p className="font-semibold text-ink">
                  Total No of Patients : {data.totals.patientVisits}
                  <span className="ml-2 font-medium text-muted">({data.totals.uniquePatients} unique)</span>
                </p>
                <div className="flex items-center gap-4 text-muted">
                  <Legend color={NEW} label={`New Patients (${data.totals.newPatients})`} />
                  <Legend color={OLD} label={`Old Patients (${data.totals.oldPatients})`} />
                </div>
              </div>
              <div className="mt-3 h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rows} barCategoryGap={rows.length > 20 ? '15%' : '35%'} margin={{ top: 6, right: 4, bottom: 0, left: -18 }}>
                    <CartesianGrid vertical={false} stroke="#eef1f6" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      interval="preserveStartEnd"
                      minTickGap={8}
                    />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#6b7280' }} />
                    <Tooltip
                      cursor={{ fill: 'rgba(29,95,168,0.06)' }}
                      contentStyle={{ borderRadius: 10, border: '1px solid #e8ecf3', fontSize: 12 }}
                    />
                    <Bar dataKey="newPatients" name="New patients" stackId="p" fill={NEW} maxBarSize={22} />
                    <Bar dataKey="oldPatients" name="Old patients" stackId="p" fill={OLD} radius={[5, 5, 0, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        }}
      </QueryState>
    </Card>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}
