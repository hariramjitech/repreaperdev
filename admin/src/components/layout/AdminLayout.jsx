import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShieldAlert,
  FileText,
  Activity,
  Dumbbell,
  Sparkles,
  LogOut,
  ChevronRight,
  ExternalLink,
  Menu,
  X,
  Server,
  Zap,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { RoleBadge } from '../ui/Badge';
import { adminApi } from '../../services/api';

const navItems = [
  { path: '/', label: 'Command Overview', icon: LayoutDashboard },
  { path: '/users', label: 'User Directory', icon: Users },
  { path: '/xp-control', label: 'XP & Progression', icon: Zap },
  { path: '/moderation', label: 'Safety Moderation', icon: ShieldAlert },
  { path: '/audit-trail', label: 'Audit Trail Logs', icon: FileText },
  { path: '/system', label: 'System Diagnostics', icon: Server },
  { path: '/exercises', label: 'Exercise Database', icon: Dumbbell },
];

export const AdminLayout = () => {
  const { dbUser, role, isSuperAdmin, signOut } = useAdminAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sysHealth, setSysHealth] = useState({ status: 'CHECKING', uptime: 0 });
  const location = useLocation();

  useEffect(() => {
    let mounted = true;
    async function checkHealth() {
      try {
        const res = await adminApi.getHealth();
        if (mounted && res) {
          setSysHealth(res);
        }
      } catch (err) {
        if (mounted) {
          setSysHealth({ status: 'OFFLINE' });
        }
      }
    }
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#08090a] text-zinc-100 font-sans selection:bg-red-600/30">
      {/* Top Universal URL & Command Bar */}
      <header className="sticky top-0 z-40 bg-[#0e1115]/95 backdrop-blur-md border-b border-zinc-800/80 px-4 lg:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-zinc-400 hover:text-white rounded-lg bg-zinc-800/60"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-red-600 to-rose-900 shadow-lg shadow-red-600/20 border border-red-500/40">
              <span className="font-brand font-black text-white text-base tracking-tighter">RR</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-brand font-extrabold text-white tracking-wider text-sm lg:text-base">
                  REPREAPER
                </span>
                <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 text-[10px] font-mono font-bold tracking-widest uppercase border border-red-500/30">
                  CORE
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 font-mono hidden sm:block">
                Autonomous Admin & Platform Infrastructure
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Route Pill (Accessible via URL) */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900/90 border border-zinc-800 text-xs font-mono text-zinc-400">
          <span className="text-red-500 font-bold">URI:</span>
          <span className="text-zinc-200">{location.pathname}</span>
        </div>

        {/* Right Admin Status & User */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Health Pill */}
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                sysHealth.status === 'ONLINE' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span className="text-zinc-300 font-mono text-[11px] hidden sm:inline">
              API {sysHealth.status === 'ONLINE' ? 'LIVE' : 'SYNCING'}
            </span>
          </div>

          {/* User Profile Info */}
          <div className="flex items-center gap-3 pl-2 border-l border-zinc-800">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-semibold text-zinc-200">
                {dbUser?.firstName || 'Master Admin'} {dbUser?.lastName || ''}
              </div>
              <div className="flex justify-end mt-0.5">
                <RoleBadge role={role} />
              </div>
            </div>

            <button
              onClick={signOut}
              title="Sign Out of Admin Console"
              className="p-2 text-zinc-400 hover:text-red-400 hover:bg-zinc-800/80 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area with Fixed Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 bg-[#0c0e12] border-r border-zinc-800/80 p-4 shrink-0">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 font-bold px-3 mb-2">
            Navigation Modules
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
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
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

            <div className="p-3 rounded-lg bg-gradient-to-b from-zinc-900/80 to-zinc-950 border border-zinc-800/60 text-[11px] text-zinc-400 space-y-1">
              <div className="flex items-center justify-between text-zinc-300 font-medium">
                <span>Security Level</span>
                <span className="text-red-400 font-mono font-bold">L-4 CLASSIFIED</span>
              </div>
              <p className="text-[10px] text-zinc-500 leading-tight">
                All administrative mutations are written to the immutable Mongo audit ledger.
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
                        `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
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
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#090b0e]">
          <div className="max-w-7xl mx-auto space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
