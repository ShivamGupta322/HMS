import { Languages, LogOut, Search } from 'lucide-react';
import { useState } from 'react';
import { icons } from '../../assets/icons';
import { useAuth } from '../../lib/auth';
import { Avatar } from '../ui/Avatar';

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.();
}

export function Topbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between gap-4 border-b border-line bg-white/90 px-6 backdrop-blur">
      <label className="flex w-full max-w-[300px] items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm">
        <Search className="h-4 w-4 text-muted" />
        <input placeholder="Search Keyword" className="w-full bg-transparent text-[13px] outline-none placeholder:text-slate-400" />
        <img src={icons.searchShortcut} alt="" width={22} height={22} className="shrink-0" />
      </label>

      <div className="flex items-center gap-3 text-slate-600">
        <IconButton label="Full screen" onClick={toggleFullscreen}>
          <img src={icons.fullscreen} alt="" width={16} height={16} />
        </IconButton>
        <IconButton label="Language">
          <Languages className="h-4 w-4" />
        </IconButton>
        <button type="button" aria-label="Notifications" title="Notifications" className="rounded-lg">
          <img src={icons.notification} alt="" width={32} height={32} />
        </button>
        <IconButton label="Theme">
          <img src={icons.theme} alt="" width={16} height={16} />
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
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100"
    >
      {children}
    </button>
  );
}
