import { useIsFetching } from '@tanstack/react-query';
import { useState } from 'react';
import { DateRangePicker } from '../components/DateRangePicker';
import { Sidebar } from '../components/layout/Sidebar';
import { Topbar } from '../components/layout/Topbar';
import { KpiCards } from '../components/widgets/KpiCards';
import { LatestAppointments } from '../components/widgets/LatestAppointments';
import { AppointmentRequests, DoctorsList, PatientRecord, PatientReports } from '../components/widgets/ListWidgets';
import { PatientStatistics } from '../components/widgets/PatientStatistics';
import { PatientVisits } from '../components/widgets/PatientVisits';
import { TopDepartments } from '../components/widgets/TopDepartments';
import { useAuth } from '../lib/auth';
import { lastNDays } from '../lib/dates';
import type { DateRange } from '../lib/types';

const SIDEBAR_KEY = 'hms.sidebarCollapsed';

export function DashboardPage() {
  const { user } = useAuth();
  // One date range for the whole page; every widget takes it as a prop and
  // has it in its query key, so changing it refreshes them all.
  const [range, setRange] = useState<DateRange>(() => lastNDays(7));
  const fetching = useIsFetching();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem(SIDEBAR_KEY) === '1');

  const toggleSidebar = () =>
    setSidebarCollapsed((c) => {
      localStorage.setItem(SIDEBAR_KEY, c ? '0' : '1');
      return !c;
    });

  return (
    // Fixed to the viewport: only <main> scrolls, and it stops at the last card.
    <div className="flex h-full overflow-hidden">
      <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="scroll-thin relative flex-1 overflow-y-auto px-6 py-5">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-[22px] font-bold text-ink">Welcome, {user?.name ?? 'Admin'}</h1>
              <p className="text-[12.5px] text-muted">
                {user?.hospital.name} · Showing data for the selected dates
                {fetching > 0 && <span className="ml-2 text-brand">Refreshing…</span>}
              </p>
            </div>
            <DateRangePicker value={range} onChange={setRange} />
          </div>

          <div className="space-y-5">
            <KpiCards range={range} />

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="xl:col-span-5">
                <AppointmentRequests range={range} />
              </div>
              <div className="xl:col-span-7">
                <PatientStatistics range={range} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              <PatientReports range={range} />
              <PatientVisits range={range} />
              <DoctorsList range={range} />
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="xl:col-span-5">
                <TopDepartments range={range} />
              </div>
              <div className="xl:col-span-7">
                <PatientRecord range={range} />
              </div>
            </div>

            <LatestAppointments range={range} />
          </div>
        </main>
      </div>
    </div>
  );
}
