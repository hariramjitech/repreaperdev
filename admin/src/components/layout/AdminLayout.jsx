import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Dumbbell,
  Utensils,
  Layers,
  Swords,
  Users,
  ExternalLink,
  ShieldCheck,
  Search,
  ChevronRight,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/useAdminAuth';
import { ATHLETE_APP_URL } from '../../config/env';

const navItems = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/exercises', label: 'Exercises', icon: Dumbbell },
  { path: '/foods', label: 'Foods & Nutrition', icon: Utensils },
  { path: '/templates', label: 'Routine Splits', icon: Layers },
  { path: '/arena', label: 'Competitions', icon: Swords },
  { path: '/users', label: 'Users & Athletes', icon: Users },
  { path: '/governance', label: 'Governance', icon: ShieldCheck },
];

export const AdminLayout = () => {
  const { dbUser, clerkUser, signOut } = useAdminAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleHeaderSearchClick = () => {
    if (location.pathname === '/users') {
      const input = document.getElementById('users-search-input');
      if (input) input.focus();
    } else {
      navigate('/users?focusSearch=1');
    }
  };

  const userDisplayName = dbUser?.firstName
    ? `${dbUser.firstName} ${dbUser.lastName || ''}`.trim()
    : clerkUser?.firstName
    ? `${clerkUser.firstName} ${clerkUser.lastName || ''}`.trim()
    : 'Admin';

  const userRole = dbUser?.role || 'ATHLETE';
  const hasAthleteAppLink = Boolean(ATHLETE_APP_URL && ATHLETE_APP_URL !== '/');

  return (
    <div className="min-h-screen bg-obsidian-shell text-zinc-100 font-sans selection:bg-red-600/30">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-60 flex-col border-r border-zinc-800/80 bg-obsidian-sidebar lg:flex">
        <Link to="/" className="h-16 flex items-center gap-3 px-5 border-b border-zinc-800/80">
          <img
            src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
            alt="RepReaper"
            className="h-8 w-8 object-contain shrink-0"
            style={{ clipPath: 'inset(0 0 11.2% 0)' }}
          />
          <div>
            <div className="text-sm font-bold tracking-wide text-white">RepReaper</div>
            <div className="text-[11px] font-medium text-zinc-400">Admin Console</div>
          </div>
        </Link>

        <nav className="flex-1 px-3 py-5">
          <div className="mb-2 px-3 text-[11px] font-medium text-zinc-500">Workspace</div>
          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `group flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-surface-hover text-white shadow-[inset_3px_0_0_var(--color-reaper-red)]'
                        : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
                    }`
                  }
                >
                  <Icon className="h-[17px] w-[17px]" />
                  <span className="flex-1">{item.label}</span>
                  <ChevronRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                </NavLink>
              );
            })}
          </div>
        </nav>

        {hasAthleteAppLink && (
          <div className="border-t border-zinc-800/80 p-3">
            <a
              href={ATHLETE_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="flex h-10 items-center justify-center gap-2 rounded-lg border border-zinc-800 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900 hover:text-white"
            >
              Open Athlete App
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-zinc-800/80 bg-obsidian-shell/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <Link to="/" className="flex items-center gap-2">
              <img
                src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
                alt="RepReaper"
                className="h-7 w-7 object-contain shrink-0"
                style={{ clipPath: 'inset(0 0 11.2% 0)' }}
              />
              <span className="text-sm font-bold text-white">RepReaper Admin</span>
            </Link>
          </div>

          <div className="hidden lg:block">
            <span className="text-xs font-medium text-zinc-400">Administration</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleHeaderSearchClick}
              aria-label="Search users"
              title="Search users"
              className="hidden h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 sm:flex transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
            <div className="ml-1 flex items-center gap-2.5 border-l border-zinc-800 pl-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/25 bg-red-600/10 text-red-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div className="hidden text-left sm:block">
                <div className="max-w-36 truncate text-xs font-semibold text-zinc-200">{userDisplayName}</div>
                <div className="mt-0.5 text-[10px] font-semibold text-red-400">
                  {userRole.replace('_', ' ')}
                </div>
              </div>
              <button
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                title="Sign out"
                className="flex h-9 items-center justify-center gap-2 rounded-lg border border-zinc-800 px-2.5 text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-900 hover:text-white cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden text-xs font-semibold sm:inline">Sign out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setMobileMenuOpen(false);
          }}
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-10 flex w-64 flex-col border-r border-zinc-800 bg-obsidian-sidebar">
            <div className="h-16 flex items-center justify-between px-4 border-b border-zinc-800/80">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5">
                <img
                  src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
                  alt="RepReaper"
                  className="h-7 w-7 object-contain shrink-0"
                  style={{ clipPath: 'inset(0 0 11.2% 0)' }}
                />
                <span className="text-sm font-bold text-white">RepReaper Admin</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-900 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors ${
                        isActive
                          ? 'bg-surface-hover text-white shadow-[inset_3px_0_0_var(--color-reaper-red)]'
                          : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
                      }`
                    }
                  >
                    <Icon className="h-[17px] w-[17px]" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            {hasAthleteAppLink && (
              <div className="border-t border-zinc-800/80 p-3">
                <a
                  href={ATHLETE_APP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-10 items-center justify-center gap-2 rounded-lg border border-zinc-800 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-900 hover:text-white"
                >
                  Open Athlete App
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </aside>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 border-t border-zinc-800/80 bg-obsidian-sidebar/95 px-1 backdrop-blur-xl lg:hidden">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'}`
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              <span>{item.label === 'Foods & Nutrition' ? 'Nutrition' : item.label === 'Routine Splits' ? 'Splits' : item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
