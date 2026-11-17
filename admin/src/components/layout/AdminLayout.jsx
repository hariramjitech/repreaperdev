import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  FileText,
  Dumbbell,
  Swords,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Server,
  Zap,
  Building2,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { RoleBadge } from '../ui/Badge';

const navItems = [
  { path: '/', label: 'Executive Pulse', icon: LayoutDashboard },
  { path: '/arena', label: 'Battle Arena & Ops', icon: Swords },
  { path: '/users', label: 'Member Roster', icon: Users },
  { path: '/xp-control', label: 'XP & Progression', icon: Zap },
  { path: '/exercises', label: 'Movement Arsenal', icon: Dumbbell },
  { path: '/moderation', label: 'Safety Moderation', icon: ShieldAlert },
  { path: '/audit-trail', label: 'Statutory Ledger', icon: FileText },
  { path: '/system', label: 'Cluster Diagnostics', icon: Server },
];

const GYM_BRANCHES = [
  'SLAM Flagship — Main Floor (All)',
  'SLAM Performance Lab — OMR',
  'SLAM Conditioning — Indiranagar',
  'SLAM Powerhouse — Koramangala',
];

export const AdminLayout = () => {
  const { dbUser, clerkUser, role, signOut } = useAdminAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState(GYM_BRANCHES[0]);
  const [branchDropdown, setBranchDropdown] = useState(false);

  const displayName = dbUser?.firstName
    ? `${dbUser.firstName} ${dbUser.lastName || ''}`.trim()
    : clerkUser?.firstName
    ? `${clerkUser.firstName} ${clerkUser.lastName || ''}`.trim()
    : 'Admin';

  const userEmail = dbUser?.email || clerkUser?.primaryEmailAddress?.emailAddress || '';

  return (
    <div className="min-h-screen flex flex-col bg-[#07080a] text-zinc-100 font-sans selection:bg-red-600/30">
      {/* Top Enterprise Command Bar */}
      <header className="sticky top-0 z-40 bg-[#0c0e12]/95 backdrop-blur-md border-b border-zinc-800/80 px-4 lg:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-zinc-400 hover:text-white rounded-lg bg-zinc-800/60"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-red-600 to-rose-950 shadow-md shadow-red-600/25 border border-red-500/40">
              <span className="font-brand font-black text-white text-sm tracking-tighter">RR</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-brand font-black text-white tracking-wider text-sm lg:text-base">
                REPREAPER
              </span>
              <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] font-mono font-bold uppercase border border-zinc-700 tracking-wider">
                CORE
              </span>
            </div>
          </div>

          {/* Facility / Branch Selector for SLAM Gyms */}
          <div className="relative hidden md:block pl-3 border-l border-zinc-800">
            <button
              onClick={() => setBranchDropdown(!branchDropdown)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 text-xs text-zinc-300 font-medium transition-colors cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5 text-red-500" />
              <span>{selectedBranch}</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
            </button>

            {branchDropdown && (
              <div className="absolute top-full left-3 mt-1 w-64 rounded-xl bg-[#12151c] border border-zinc-800 shadow-2xl p-1.5 z-50">
                {GYM_BRANCHES.map((b) => (
                  <button
                    key={b}
                    onClick={() => {
                      setSelectedBranch(b);
                      setBranchDropdown(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                      selectedBranch === b
                        ? 'bg-red-600/15 text-red-400 font-semibold'
                        : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <span>{b}</span>
                    {selectedBranch === b && <span className="w-1.5 h-1.5 rounded-full bg-red-500" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Admin Profile */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-right">
            <div className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5 justify-end">
              <span>{displayName}</span>
            </div>
            {userEmail && (
              <div className="text-[11px] text-zinc-500 font-mono">
                {userEmail}
              </div>
            )}
          </div>

          <RoleBadge role={role} />

          <button
            onClick={signOut}
            title="Sign Out of Console"
            className="p-2 text-zinc-400 hover:text-red-400 hover:bg-zinc-800/80 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area with Fixed Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 bg-[#0a0c10] border-r border-zinc-800/80 p-4 shrink-0">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 font-bold px-3 mb-2 flex items-center justify-between">
            <span>Franchise Ops</span>
            <span className="text-[9px] text-red-500 font-bold">ENTERPRISE</span>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-red-600/15 text-red-400 border border-red-500/30 font-semibold shadow-sm shadow-red-600/10'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-auto pt-6 border-t border-zinc-800/80 space-y-3">
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              <span className="flex items-center gap-2">
                <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                Athlete Client App
              </span>
              <span className="font-mono text-[10px] text-zinc-500">:5173</span>
            </a>

            <div className="p-3 rounded-lg bg-zinc-900/70 border border-zinc-800/70 text-[11px] text-zinc-400 space-y-1">
              <div className="flex items-center justify-between text-zinc-300 font-semibold text-xs">
                <span>SLAM Fitness Platform</span>
                <span className="text-emerald-400 font-mono text-[10px]">v2.6 PRO</span>
              </div>
              <p className="text-[10px] text-zinc-500 leading-tight">
                Production-grade franchise governance, training telemetry, and athletic progression.
              </p>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 w-72 bg-[#0c0e12] border-r border-zinc-800 p-4 flex flex-col z-10">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800 mb-4">
                <span className="font-brand font-bold text-white tracking-wider">COMMAND CONSOLE</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/'}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                          isActive
                            ? 'bg-red-600/15 text-red-400 border border-red-500/30 font-semibold'
                            : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>

              <div className="mt-auto pt-4 border-t border-zinc-800">
                <a
                  href="http://localhost:5173"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-300"
                >
                  <span>Launch Main App</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#07080a]">
          <div className="max-w-7xl mx-auto space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
