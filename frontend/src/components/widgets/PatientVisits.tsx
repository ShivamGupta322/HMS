import { Mars, Venus } from 'lucide-react';
import { useGenderSplit } from '../../hooks/useDashboard';
import { formatChange } from '../../lib/format';
import type { DateRange, GenderSlice } from '../../lib/types';
import { Card, CardHeader, HeaderButton } from '../ui/Card';
import { QueryState, Skeleton } from '../ui/States';

const MALE = '#1d5fa8';
const FEMALE = '#7e22ce';

/** Gender split, drawn as the two-ring tick gauge from the design. */
export function PatientVisits({ range }: { range: DateRange }) {
  const query = useGenderSplit(range);
  return (
    <Card className="min-h-[300px]">
      <CardHeader title="Patient Visits" action={<HeaderButton>View All</HeaderButton>} />
      <QueryState
        query={query}
        isEmpty={(d) => d.total === 0}
        emptyMessage="No patient visits in the selected dates"
        loading={<Skeleton className="mx-5 mb-5 h-[220px]" />}
      >
        {(data) => (
          <div className="flex flex-1 flex-col px-5 pb-4">
            <div className="relative mx-auto w-full max-w-[220px]">
              <Gauge male={data.male.percentage} female={data.female.percentage} />
              <div className="absolute inset-x-0 bottom-1 text-center">
                <p className="text-[11px] font-medium text-muted">All Patients</p>
                <p className="text-xl font-bold text-ink">{data.total}</p>
              </div>
            </div>
            <div className="mt-3 space-y-3">
              <GenderRow label="Male" icon={<Mars className="h-4 w-4" />} color={MALE} slice={data.male} />
              <GenderRow label="Female" icon={<Venus className="h-4 w-4" />} color={FEMALE} slice={data.female} />
            </div>
          </div>
        )}
      </QueryState>
    </Card>
  );
}

function GenderRow({ label, icon, color, slice }: { label: string; icon: React.ReactNode; color: string; slice: GenderSlice }) {
  const change = slice.changePct;
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-full text-white" style={{ background: color }}>
        {icon}
      </span>
      <div className="flex-1">
        <p className="text-[12.5px] font-semibold text-ink">
          {label} <span className="font-medium text-muted">({slice.count})</span>
        </p>
        <p className="text-[10.5px] text-muted">
          <span className={change === null ? 'text-sky-600' : change >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
            {formatChange(change)}
          </span>{' '}
          vs previous period
        </p>
      </div>
      <p className="text-[15px] font-bold text-ink">{slice.percentage}%</p>
    </div>
  );
}

/** Semicircle of tick marks: outer ring = male share, inner ring = female share. */
function Gauge({ male, female }: { male: number; female: number }) {
  const W = 220;
  const cx = W / 2;
  const cy = 112;
  const ring = (rOuter: number, rInner: number, count: number, pct: number, color: string) =>
    Array.from({ length: count }, (_, i) => {
      const angle = Math.PI - (i / (count - 1)) * Math.PI; // left -> right
      const on = (i + 0.5) / count <= pct / 100;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return (
        <line
          key={i}
          x1={cx + rInner * cos}
          y1={cy - rInner * sin}
          x2={cx + rOuter * cos}
          y2={cy - rOuter * sin}
          stroke={on ? color : '#e5e9f2'}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
      );
    });

  return (
    <svg viewBox={`0 0 ${W} 120`} className="w-full" role="img" aria-label={`Male ${male}%, female ${female}%`}>
      {ring(100, 86, 46, male, MALE)}
      {ring(78, 66, 36, female, FEMALE)}
    </svg>
  );
}
