import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UserButton } from '@clerk/react';
import { useAuthContext } from '../../features/auth/context/AuthContext';
import NotificationBell from './NotificationBell';
import {
  Flame,
  Trophy,
  Shield,
  Dumbbell,
  BookOpen,
  MessageSquare,
  LogOut,
  Menu,
  X,
  Utensils,
  TrendingUp,
  User,
  Play,
  ArrowUpRight,
} from 'lucide-react';

export const Navbar = () => {
  const { isSignedIn, rank, level, signOut, profile, role } = useAuthContext();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const authRoutes = ['/login', '/register', '/forgot-password'];
  if (authRoutes.some((route) => location.pathname.startsWith(route))) {
    return null;
  }

  const publicRoutes = ['/', '/terms', '/privacy-policy', '/about', '/onboarding'];
  const isPublicOrLanding = publicRoutes.some((r) =>
    r === '/' ? location.pathname === '/' : location.pathname.startsWith(r)
  );
  const useSidebar = isSignedIn && !isPublicOrLanding;

  const trainingLinks = [
    { label: 'Dashboard', path: '/dashboard', icon: Flame },
    { label: 'Workouts', path: '/workouts', icon: Dumbbell },
    { label: 'Overload', path: '/overload', icon: TrendingUp },
    { label: 'Nutrition', path: '/nutrition', icon: Utensils },
    { label: 'Exercises', path: '/exercises', icon: BookOpen },
  ];

  const competeLinks = [
    { label: 'Arena', path: '/competitions', icon: Shield },
    { label: 'Leaderboards', path: '/leaderboards', icon: Trophy },
    { label: 'Feed', path: '/feed', icon: MessageSquare },
  ];

  const allLinks = [...trainingLinks, ...competeLinks];

  const isActive = (path) => {
    if (path === '/workouts' && location.pathname.startsWith('/workouts')) return true;
    if (path === '/overload' && location.pathname.startsWith('/overload')) return true;
    if (path === '/competitions' && location.pathname.startsWith('/competitions')) return true;
    if (path === '/exercises' && location.pathname.startsWith('/exercises')) return true;
    if (path === '/nutrition' && location.pathname.startsWith('/nutrition')) return true;
    return location.pathname === path;
  };

  const isAdmin =
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN' ||
    profile?.role === 'ADMIN' ||
    profile?.role === 'SUPER_ADMIN';

  const displayRank = profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : rank || 'Trainee';
  const displayLevel = profile?.blood > 0 ? `Blood Lvl ${profile?.bloodLevel || 1}` : `Level ${level || 1}`;

  return (
    <>
      {/* Desktop Left Command Rail (Signed-in App Shell) */}
      {useSidebar && (
        <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col bg-[#0D0D0F] border-r border-[#222227]">
          {/* Brand Header */}
          <div className="h-16 px-5 flex items-center justify-between border-b border-[#1E1E23] shrink-0">
            <Link to="/dashboard" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-[8px] bg-[#16161A] border border-[#2A2A32] flex items-center justify-center group-hover:border-[#E10600]/50 transition-colors">
                <img
                  src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
                  alt="RepReaper"
                  width="22"
                  height="22"
                  className="w-5 h-5 object-contain"
                />
              </div>
              <img
                src="/brand/RepReaper_Wordmark_White_600x150.png"
                alt="RepReaper"
                width="104"
                height="26"
                className="h-4 w-auto object-contain opacity-95 group-hover:opacity-100"
              />
            </Link>
            <NotificationBell />
          </div>

          {/* Quick-Start Training CTA */}
          <div className="px-4 pt-4 pb-2 shrink-0">
            <Link
              to="/workouts"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-[9px] bg-[#E10600] hover:bg-[#C90500] text-white text-xs font-semibold tracking-wide flex items-center justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_-6px_rgba(225,6,0,0.45)] transition-all active:scale-[0.99]"
            >
              <span className="flex items-center gap-2">
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Session</span>
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
            </Link>
          </div>

          {/* Navigation Groups */}
          <nav aria-label="Sidebar Navigation" className="flex-1 overflow-y-auto px-3 py-3 space-y-6">
            <div>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
                Training
              </p>
              <div className="space-y-1">
                {trainingLinks.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link.path);
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      className={`relative px-3 py-2.5 rounded-[8px] flex items-center gap-3 text-[13px] transition-all ${
                        active
                          ? 'bg-[#19191E] text-white font-semibold border border-[#2C2C34] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                          : 'text-neutral-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#E10600]" />
                      )}
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E10600]' : 'text-neutral-500'}`} />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
                Compete
              </p>
              <div className="space-y-1">
                {competeLinks.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link.path);
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      className={`relative px-3 py-2.5 rounded-[8px] flex items-center gap-3 text-[13px] transition-all ${
                        active
                          ? 'bg-[#19191E] text-white font-semibold border border-[#2C2C34] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                          : 'text-neutral-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#E10600]" />
                      )}
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E10600]' : 'text-neutral-500'}`} />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {isAdmin && (
              <div>
                <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
                  Admin
                </p>
                <a
                  href={import.meta.env.VITE_ADMIN_URL || 'http://localhost:5174'}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2.5 rounded-[8px] flex items-center justify-between text-[13px] text-neutral-400 hover:text-white hover:bg-white/[0.04] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <Shield className="w-4 h-4 text-[#E10600] shrink-0" />
                    <span>Admin Portal</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-neutral-500" />
                </a>
              </div>
            )}
          </nav>

          {/* Bottom Athlete Card */}
          <div className="p-3 border-t border-[#1E1E23] shrink-0">
            <div className="flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-[10px] bg-gradient-to-b from-[#17171B] to-[#121215] border border-[#25252C]">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      userButtonAvatarBox: 'w-8 h-8 rounded-[7px] shrink-0',
                    },
                  }}
                />
                <Link to="/profile" className="min-w-0 group">
                  <div className="text-xs font-semibold text-white truncate group-hover:text-[#E10600] transition-colors">
                    {displayRank}
                  </div>
                  <div className="text-[11px] font-mono text-neutral-400 tabular-nums truncate">
                    {displayLevel}
                  </div>
                </Link>
              </div>
              <button
                onClick={signOut}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 text-neutral-500 hover:text-white rounded-[7px] hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Top Bar (Public/Landing on all viewports, Mobile Header when signed in) */}
      <header
        className={`sticky top-0 z-50 w-full bg-[#0B0B0B]/85 backdrop-blur-xl border-b border-white/[0.07] ${
          useSidebar ? 'lg:hidden' : ''
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to={isSignedIn ? '/dashboard' : '/'} className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-8 h-8 rounded-[8px] bg-[#16161A] border border-[#282830] flex items-center justify-center group-hover:border-[#E10600]/50 transition-colors">
              <img
                src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
                alt="RepReaper"
                width="22"
                height="22"
                className="w-5 h-5 object-contain shrink-0"
              />
            </div>
            <img
              src="/brand/RepReaper_Wordmark_White_600x150.png"
              alt="RepReaper"
              width="108"
              height="27"
              className="h-4 w-auto object-contain shrink-0"
            />
          </Link>

          {/* Public Desktop Nav */}
          {!isSignedIn && (
            <nav aria-label="Public Navigation" className="hidden md:flex items-center gap-1 p-1 rounded-[9px] bg-[#141417] border border-[#24242A] text-xs font-medium text-neutral-400">
              <Link to="/competitions" className="px-3.5 py-1.5 rounded-[6px] hover:text-white hover:bg-white/[0.04] transition-colors">
                Arena
              </Link>
              <Link to="/leaderboards" className="px-3.5 py-1.5 rounded-[6px] hover:text-white hover:bg-white/[0.04] transition-colors">
                Leaderboards
              </Link>
              <Link to="/about" className="px-3.5 py-1.5 rounded-[6px] hover:text-white hover:bg-white/[0.04] transition-colors">
                About
              </Link>
            </nav>
          )}

          <div className="flex items-center gap-2.5 shrink-0">
            {isSignedIn ? (
              <>
                <NotificationBell />
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      userButtonAvatarBox: 'w-8 h-8 rounded-[7px] shrink-0',
                    },
                  }}
                />
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  aria-label="Toggle Navigation Menu"
                  className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-300 hover:text-white rounded-[8px] bg-[#141417] border border-[#26262C] cursor-pointer"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-xs sm:text-sm font-medium text-neutral-300 hover:text-white transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 bg-[#E10600] hover:bg-[#C90500] text-white text-xs sm:text-sm font-semibold rounded-[8px] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_6px_16px_-4px_rgba(225,6,0,0.45)] transition-all"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && isSignedIn && (
          <div className="lg:hidden bg-[#0D0D0F]/98 backdrop-blur-xl border-b border-[#242429] px-4 py-4 space-y-1.5 max-h-[calc(100vh-4rem)] overflow-y-auto pb-8">
            <Link
              to="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[46px] px-3.5 py-2.5 rounded-[10px] flex items-center justify-between text-sm font-medium text-neutral-200 bg-[#151519] border border-[#25252C] mb-2"
            >
              <span className="flex items-center gap-3">
                <User className="w-4 h-4 text-[#E10600]" />
                <span>{displayRank} · <span className="font-mono text-neutral-400">{displayLevel}</span></span>
              </span>
              <ArrowUpRight className="w-4 h-4 text-neutral-500" />
            </Link>

            {allLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-[9px] flex items-center gap-3 text-sm transition-colors ${
                    active
                      ? 'bg-[#19191E] text-white font-semibold border border-[#2C2C34]'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#E10600]' : 'text-neutral-500'}`} />
                  <span>{link.label}</span>
                </Link>
              );
            })}

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                signOut();
              }}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[9px] flex items-center gap-3 text-sm text-neutral-400 hover:text-white hover:bg-white/[0.04] text-left cursor-pointer mt-2"
            >
              <LogOut className="w-4 h-4 text-neutral-500" />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </header>
    </>
  );
};

export default Navbar;
