import { CalendarCheck, HandCoins, Stethoscope, Users, type LucideIcon } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { useSummary } from '../../hooks/useDashboard';
import { formatMoney, formatNumber } from '../../lib/format';
import type { DateRange, Metric } from '../../lib/types';
import { ChangeBadge } from '../ui/Badges';
import { ErrorState, Skeleton } from '../ui/States';

interface KpiDef {
  key: 'patients' | 'appointments' | 'doctors' | 'transactions';
  label: string;
  icon: LucideIcon;
  color: string;
  iconBg: string;
  format: (n: number) => string;
}

const KPIS: KpiDef[] = [
  { key: 'patients', label: 'All Patients', icon: Users, color: '#2563eb', iconBg: 'bg-blue-600', format: formatNumber },
  { key: 'appointments', label: 'Appointments', icon: CalendarCheck, color: '#ea580c', iconBg: 'bg-orange-600', format: formatNumber },
  { key: 'doctors', label: 'Total Doctors', icon: Stethoscope, color: '#7e22ce', iconBg: 'bg-purple-700', format: formatNumber },
  { key: 'transactions', label: 'Transactions', icon: HandCoins, color: '#db2777', iconBg: 'bg-pink-600', format: formatMoney },
];

export function KpiCards({ range }: { range: DateRange }) {
  const query = useSummary(range);

  if (query.isError) {
    return (
      <div className="rounded-2xl border border-line bg-white">
        <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {KPIS.map((k) =>
        query.isPending ? <KpiSkeleton key={k.key} /> : <KpiCard key={k.key} def={k} metric={query.data[k.key]} />,
      )}
    </div>
  );
}

function KpiCard({ def, metric }: { def: KpiDef; metric: Metric }) {
  const Icon = def.icon;
  const data = metric.trend.map((v, i) => ({ i, v }));
  const gradientId = `kpi-${def.key}`;
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white pt-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="flex items-start justify-between px-4">
        <div className="flex items-center gap-3">
          <span className={`flex h-10 w-10 items-center justify-center rounded-full text-white ${def.iconBg}`}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
          </span>
          <div>
            <p className="text-[12px] font-medium text-muted">{def.label}</p>
            <p className="text-[19px] leading-tight font-bold text-ink">{def.format(metric.value)}</p>
          </div>
        </div>
        <ChangeBadge pct={metric.changePct} />
      </div>
      <div className="mt-1 h-12" aria-hidden>
        {data.length > 1 && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={def.color} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={def.color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={def.color}
                strokeWidth={1.6}
                fill={`url(#${gradientId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

function KpiSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-14" />
        </div>
      </div>
      <Skeleton className="mt-4 h-10 w-full" />
    </div>
  );
}
