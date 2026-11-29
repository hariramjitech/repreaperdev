import React from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Dumbbell,
  Utensils,
  Layers,
  Swords,
  Users,
  ExternalLink,
  ShieldCheck,
  Bell,
  Search,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import { useAdminAuth } from '../../context/useAdminAuth';
import { ATHLETE_APP_URL } from '../../config/env';

const navItems = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/exercises', label: 'Exercises', icon: Dumbbell },
  { path: '/foods', label: 'Foods & Nutrition', icon: Utensils },
  { path: '/templates', label: 'Routine Splits', icon: Layers },
  { path: '/arena', label: 'Battle Arena', icon: Swords },
  { path: '/users', label: 'Users & Athletes', icon: Users },
  { path: '/governance', label: 'Governance', icon: ShieldCheck },
];

export const AdminLayout = () => {
  const { dbUser, clerkUser, signOut } = useAdminAuth();

  const userDisplayName = dbUser?.firstName
    ? `${dbUser.firstName} ${dbUser.lastName || ''}`.trim()
    : clerkUser?.firstName
    ? `${clerkUser.firstName} ${clerkUser.lastName || ''}`.trim()
    : 'Admin';

  const userRole = dbUser?.role || 'ATHLETE';

  return (
    <div className="min-h-screen bg-obsidian-shell text-zinc-100 font-sans selection:bg-red-600/30">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-[248px] flex-col border-r border-white/[0.07] bg-obsidian-sidebar lg:flex">
        <Link to="/" className="h-[72px] flex items-center gap-3 px-6 border-b border-white/[0.07]">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-reaper-red text-sm font-black text-white shadow-[0_8px_24px_-8px_rgba(225,6,0,0.8)]">
            RR
          </div>
          <div>
            <div className="text-[15px] font-black tracking-[0.12em] text-white">REPREAPER</div>
            <div className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.22em] text-zinc-500">Management suite</div>
          </div>
        </Link>

        <nav className="flex-1 px-3 py-5">
          <div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-600">Workspace</div>
          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `group flex h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-semibold transition-all ${
                      isActive
                        ? 'bg-surface-hover text-white shadow-[inset_3px_0_0_var(--color-reaper-red)]'
                        : 'text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200'
                    }`
                  }
                >
                  <Icon className="h-[18px] w-[18px]" />
                  <span className="flex-1">{item.label}</span>
                  <ChevronRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                </NavLink>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-white/[0.07] p-3">
          <div className="mb-2 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.6)]" />
              Platform operational
            </div>
            <div className="mt-1.5 text-[10px] text-zinc-600">All core services connected</div>
          </div>
          <a
            href={ATHLETE_APP_URL}
            target="_blank"
            rel="noreferrer"
            className="flex h-10 items-center justify-center gap-2 rounded-lg border border-white/[0.08] text-xs font-semibold text-zinc-400 transition hover:border-red-500/30 hover:bg-red-500/[0.06] hover:text-white"
          >
            Open Athlete App
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-40 flex h-[72px] items-center justify-between border-b border-white/[0.07] bg-obsidian-shell/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <Link to="/" className="flex h-9 w-9 items-center justify-center rounded-lg bg-reaper-red text-xs font-black text-white">RR</Link>
            <span className="text-sm font-black tracking-[0.12em]">REPREAPER</span>
          </div>

          <div className="hidden lg:block">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-600">Control center</div>
          </div>

          <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-1 xl:flex">
            {navItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `flex h-8 items-center gap-2 rounded-lg px-2.5 text-[11px] font-semibold ${isActive ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-200'}`
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/users" aria-label="Search users" className="hidden h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] text-zinc-500 hover:text-white sm:flex">
              <Search className="h-4 w-4" />
            </Link>
            <Link to="/arena" aria-label="View competitions" className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] text-zinc-500 hover:text-white">
              <Bell className="h-4 w-4" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-red-500" />
            </Link>
            <div className="ml-1 flex items-center gap-2.5 border-l border-white/[0.08] pl-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div className="hidden text-left sm:block">
                <div className="max-w-36 truncate text-xs font-semibold text-zinc-200">{userDisplayName}</div>
                <div className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-red-400">
                  {userRole.replace('_', ' ')}
                </div>
              </div>
              <button
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                title="Sign out"
                className="flex h-9 items-center justify-center gap-2 rounded-lg border border-white/[0.08] px-2.5 text-zinc-400 transition hover:border-red-500/30 hover:bg-red-500/[0.06] hover:text-white"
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

      <nav className="fixed bottom-0 left-0 right-0 z-50 grid h-[68px] grid-cols-5 border-t border-white/[0.08] bg-obsidian-sidebar/95 px-1 backdrop-blur-xl lg:hidden">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[9px] font-semibold ${isActive ? 'text-red-400' : 'text-zinc-600'}`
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
