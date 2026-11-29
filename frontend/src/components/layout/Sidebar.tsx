import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ClipboardList,
  BedDouble,
  FileText,
  LayoutGrid,
  Settings,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';

interface NavItem {
  label: string;
  icon: LucideIcon;
  active?: boolean;
  expandable?: boolean;
}

const NAV: NavItem[] = [
  { label: 'Dashboard', icon: LayoutGrid, active: true },
  { label: 'Patient management', icon: Users, expandable: true },
  { label: 'OPD management', icon: ClipboardList, expandable: true },
  { label: 'IPD management', icon: BedDouble, expandable: true },
  { label: 'Hospital operations', icon: Building2, expandable: true },
  { label: 'Administration', icon: ShieldCheck, expandable: true },
  { label: 'Invoices', icon: FileText },
  { label: 'Settings', icon: Settings },
];

/** Static sidebar (only the dashboard is built). */
export function Sidebar() {
  return (
    <aside className="relative hidden w-[240px] shrink-0 flex-col border-r border-line bg-white lg:flex">
      <div className="flex h-[68px] items-center gap-2 px-6">
        <Logo />
        <div className="leading-tight">
          <p className="text-[22px] font-extrabold tracking-tight text-navy-900">HMS 360</p>
          <p className="text-[8px] font-semibold tracking-[0.18em] text-muted uppercase">Hospital Management</p>
        </div>
      </div>

      <nav className="mt-4 flex-1 px-4" aria-label="Main">
        <p className="mb-2 px-2 text-[10px] font-semibold tracking-wider text-muted uppercase">Menu</p>
        <ul className="space-y-1">
          {NAV.map(({ label, icon: Icon, active, expandable }) => (
            <li key={label}>
              <a
                href="#"
                aria-current={active ? 'page' : undefined}
                onClick={(e) => e.preventDefault()}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                  active ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                <span className="flex-1">{label}</span>
                {expandable && <ChevronDown className="h-3.5 w-3.5 opacity-60" />}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <button
        type="button"
        aria-label="Collapse sidebar"
        className="absolute top-1/2 -right-3 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-white text-slate-500 shadow-sm"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>
    </aside>
  );
}

function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
      <path d="M9 4h5v6h6v5h-6v6H9v-6H3v-5h6z" fill="#0f1f4b" />
      <circle cx="21" cy="5" r="3" fill="#0f1f4b" />
    </svg>
  );
}
