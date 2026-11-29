import { ChevronDown, ChevronLeft } from 'lucide-react';
import { icons } from '../../assets/icons';

interface NavItem {
  label: string;
  icon: string;
  active?: boolean;
  expandable?: boolean;
}

const NAV: NavItem[] = [
  { label: 'Dashboard', icon: icons.dashboard, active: true },
  { label: 'Patient management', icon: icons.patientManagement, expandable: true },
  { label: 'OPD management', icon: icons.opdManagement, expandable: true },
  { label: 'IPD management', icon: icons.ipdManagement, expandable: true },
  { label: 'Hospital operations', icon: icons.hospitalOperations, expandable: true },
  { label: 'Administration', icon: icons.administration, expandable: true },
  { label: 'Invoices', icon: icons.invoices },
  { label: 'Settings', icon: icons.settings },
];

/** Static sidebar (only the dashboard is built). Collapses to icons only. */
export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside
      className={`relative hidden shrink-0 flex-col border-r border-line bg-white transition-[width] duration-200 lg:flex ${
        collapsed ? 'w-[76px]' : 'w-[240px]'
      }`}
    >
      <div className={`flex h-[68px] items-center gap-1 ${collapsed ? 'justify-center px-0' : 'px-6'}`}>
        <img src={icons.hmsLogo} srcSet={`${icons.hmsLogo2x} 2x`} alt="HMS 360" width={30} height={32} className="shrink-0" />
        {!collapsed && (
          <div className="flex items-start leading-tight">
            <div>
              <p className="text-[22px] font-extrabold tracking-tight text-navy-900">HMS 360</p>
              <p className="text-[8px] font-semibold tracking-[0.18em] text-muted uppercase">Hospital Management</p>
            </div>
            <img src={icons.registered} alt="" width={10} height={10} className="mt-1 ml-0.5" />
          </div>
        )}
      </div>

      <nav className={`mt-4 flex-1 overflow-hidden ${collapsed ? 'px-3' : 'px-4'}`} aria-label="Main">
        <p className={`mb-2 px-2 text-[10px] font-semibold tracking-wider text-muted uppercase ${collapsed ? 'text-center' : ''}`}>
          Menu
        </p>
        <ul className="space-y-1">
          {NAV.map(({ label, icon, active, expandable }) => (
            <li key={label}>
              <a
                href="#"
                aria-current={active ? 'page' : undefined}
                aria-label={collapsed ? label : undefined}
                title={collapsed ? label : undefined}
                onClick={(e) => e.preventDefault()}
                className={`flex items-center gap-2.5 rounded-lg py-2 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                  collapsed ? 'justify-center px-0' : 'px-3'
                } ${active ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                <img src={icon} alt="" width={16} height={16} className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="flex-1">{label}</span>}
                {!collapsed && expandable && <ChevronDown className="h-3.5 w-3.5 opacity-60" />}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <button
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
        className="absolute top-1/2 -right-3 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-white text-slate-500 shadow-sm hover:text-ink"
      >
        <ChevronLeft className={`h-3.5 w-3.5 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
      </button>
    </aside>
  );
}
