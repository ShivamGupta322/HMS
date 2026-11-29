import { Bell, Command, Languages, LogOut, Maximize, Search, Sun } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../lib/auth';
import { Avatar } from '../ui/Avatar';

export function Topbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between gap-4 border-b border-line bg-white/90 px-6 backdrop-blur">
      <label className="flex w-full max-w-[300px] items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm">
        <Search className="h-4 w-4 text-muted" />
        <input placeholder="Search Keyword" className="w-full bg-transparent text-[13px] outline-none placeholder:text-slate-400" />
        <span className="flex h-5 w-5 items-center justify-center rounded bg-brand text-white">
          <Command className="h-3 w-3" />
        </span>
      </label>

      <div className="flex items-center gap-4 text-slate-600">
        <IconButton label="Full screen" onClick={() => document.documentElement.requestFullscreen?.()}>
          <Maximize className="h-4 w-4" />
        </IconButton>
        <IconButton label="Language">
          <Languages className="h-4 w-4" />
        </IconButton>
        <IconButton label="Notifications">
          <span className="relative">
            <Bell className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-rose-500" />
          </span>
        </IconButton>
        <IconButton label="Theme">
          <Sun className="h-4 w-4" />
        </IconButton>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="flex items-center gap-2 rounded-full"
          >
            <Avatar name={user?.name ?? 'Admin'} size="sm" />
          </button>
          {menuOpen && (
            <div role="menu" className="absolute right-0 mt-2 w-60 rounded-xl border border-line bg-white p-2 shadow-lg">
              <div className="px-2 py-1.5">
                <p className="text-sm font-semibold">{user?.name}</p>
                <p className="text-xs text-muted">{user?.email}</p>
                <p className="mt-1 text-xs font-medium text-brand">{user?.hospital.name}</p>
              </div>
              <button
                role="menuitem"
                type="button"
                onClick={logout}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" /> Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function IconButton({ children, label, onClick }: { children: React.ReactNode; label: string; onClick?: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="rounded-md p-1 hover:bg-slate-100">
      {children}
    </button>
  );
}
