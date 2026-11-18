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
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';

const navItems = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/exercises', label: 'Exercises', icon: Dumbbell },
  { path: '/foods', label: 'Foods & Nutrition', icon: Utensils },
  { path: '/templates', label: 'Routine Splits', icon: Layers },
  { path: '/arena', label: 'Battle Arena', icon: Swords },
  { path: '/users', label: 'Users & Athletes', icon: Users },
];

export const AdminLayout = () => {
  const { dbUser, clerkUser } = useAdminAuth();

  const userDisplayName = dbUser?.firstName
    ? `${dbUser.firstName} ${dbUser.lastName || ''}`.trim()
    : clerkUser?.firstName
    ? `${clerkUser.firstName} ${clerkUser.lastName || ''}`.trim()
    : 'Admin';

  const userRole = dbUser?.role || 'ATHLETE';

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0c10] text-zinc-100 font-sans selection:bg-red-600/30">
      {/* Sleek, Minimal Gym Admin Header */}
      <header className="sticky top-0 z-40 bg-[#0e1117]/95 backdrop-blur-md border-b border-zinc-800/80 px-4 sm:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6 sm:gap-8">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-red-600 text-white font-brand font-black text-sm tracking-tighter shadow-md shadow-red-600/25 group-hover:bg-red-500 transition-colors">
              RR
            </div>
            <div className="flex items-center gap-2">
              <span className="font-brand font-extrabold text-white tracking-wider text-sm sm:text-base">
                REPREAPER
              </span>
              <span className="text-[10px] font-mono font-bold uppercase text-red-400 tracking-wider px-1.5 py-0.5 rounded bg-red-500/10 border border-red-500/20">
                PORTAL
              </span>
            </div>
          </Link>

          {/* Minimal Clean Nav Links */}
          <nav className="flex items-center gap-1 sm:gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-zinc-800 text-white shadow-sm border border-zinc-750'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border border-transparent'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Right Info */}
        <div className="flex items-center gap-3">
          <a
            href="http://localhost:5173"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 transition-colors"
          >
            <span>Athlete App</span>
            <ExternalLink className="w-3 h-3 text-zinc-500" />
          </a>

          <div className="flex items-center gap-2.5 pl-3 border-l border-zinc-800">
            <div className="w-7 h-7 rounded-lg bg-red-600/15 border border-red-500/30 text-red-400 flex items-center justify-center font-bold text-xs">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-zinc-200 leading-tight">
                {userDisplayName}
              </div>
              <div className="text-[10px] font-mono font-medium text-red-400 uppercase tracking-wider">
                {userRole.replace('_', ' ')}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
};
