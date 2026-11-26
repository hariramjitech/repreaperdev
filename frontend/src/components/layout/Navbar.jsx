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
      {/* Desktop Left Sidebar (Signed-in App Shell) */}
      {useSidebar && (
        <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-60 flex-col bg-[#0F0F0F] border-r border-[#1F1F1F]">
          {/* Brand Header */}
          <div className="h-16 px-5 flex items-center justify-between border-b border-[#1F1F1F] shrink-0">
            <Link to="/dashboard" className="flex items-center gap-2.5 group">
              <img
                src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
                alt="RepReaper"
                width="26"
                height="26"
                className="w-6 h-6 object-contain"
              />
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

          {/* Navigation Groups */}
          <nav aria-label="Sidebar Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
            <div>
              <p className="px-3 mb-2 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                Training
              </p>
              <div className="space-y-0.5">
                {trainingLinks.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link.path);
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      className={`px-3 py-2 rounded-[7px] flex items-center gap-2.5 text-[13px] transition-colors ${
                        active
                          ? 'bg-[#1A1A1A] text-white font-medium'
                          : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E10600]' : 'text-neutral-500'}`} />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="px-3 mb-2 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                Compete
              </p>
              <div className="space-y-0.5">
                {competeLinks.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link.path);
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      className={`px-3 py-2 rounded-[7px] flex items-center gap-2.5 text-[13px] transition-colors ${
                        active
                          ? 'bg-[#1A1A1A] text-white font-medium'
                          : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E10600]' : 'text-neutral-500'}`} />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {isAdmin && (
              <div>
                <p className="px-3 mb-2 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                  Admin
                </p>
                <a
                  href={import.meta.env.VITE_ADMIN_URL || 'http://localhost:5174'}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-[7px] flex items-center gap-2.5 text-[13px] text-neutral-400 hover:text-white hover:bg-white/[0.04] transition-colors"
                >
                  <Shield className="w-4 h-4 text-[#E10600] shrink-0" />
                  <span>Admin Portal</span>
                </a>
              </div>
            )}
          </nav>

          {/* Bottom User Footer */}
          <div className="p-3 border-t border-[#1F1F1F] shrink-0">
            <div className="flex items-center justify-between gap-2 px-2 py-2 rounded-[8px] bg-[#141414] border border-[#222222]">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      userButtonAvatarBox: 'w-7 h-7 rounded-[6px] shrink-0',
                    },
                  }}
                />
                <Link to="/profile" className="min-w-0 group">
                  <div className="text-xs font-medium text-white truncate group-hover:text-[#E10600] transition-colors">
                    {displayRank}
                  </div>
                  <div className="text-[11px] text-neutral-500 tabular-nums truncate">
                    {displayLevel}
                  </div>
                </Link>
              </div>
              <button
                onClick={signOut}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 text-neutral-500 hover:text-white rounded-[6px] hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Top Bar (Public/Landing on all viewports, Mobile Header when signed in) */}
      <header
        className={`sticky top-0 z-50 w-full bg-[#0B0B0B]/95 backdrop-blur-md border-b border-[#1F1F1F] ${
          useSidebar ? 'lg:hidden' : ''
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <Link to={isSignedIn ? '/dashboard' : '/'} className="flex items-center gap-2.5 shrink-0">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper"
              width="26"
              height="26"
              className="w-6 h-6 object-contain shrink-0"
            />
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
            <nav aria-label="Public Navigation" className="hidden md:flex items-center gap-6 text-sm text-neutral-400">
              <Link to="/competitions" className="hover:text-white transition-colors">
                Arena
              </Link>
              <Link to="/leaderboards" className="hover:text-white transition-colors">
                Leaderboards
              </Link>
              <Link to="/about" className="hover:text-white transition-colors">
                About
              </Link>
            </nav>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {isSignedIn ? (
              <>
                <NotificationBell />
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      userButtonAvatarBox: 'w-7 h-7 rounded-[6px] shrink-0',
                    },
                  }}
                />
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  aria-label="Toggle Navigation Menu"
                  className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-300 hover:text-white rounded-[8px] cursor-pointer"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-2 text-sm font-medium text-neutral-300 hover:text-white transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 bg-[#E10600] hover:bg-[#C40500] text-white text-sm font-medium rounded-[7px] transition-colors"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && isSignedIn && (
          <div className="lg:hidden bg-[#0B0B0B] border-b border-[#1F1F1F] px-4 py-4 space-y-1 max-h-[calc(100vh-3.5rem)] overflow-y-auto pb-8">
            <Link
              to="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] px-3 py-2.5 rounded-[8px] flex items-center justify-between text-sm font-medium text-neutral-200 hover:bg-[#141414]"
            >
              <span className="flex items-center gap-3">
                <User className="w-4 h-4 text-neutral-400" />
                <span>Profile ({displayRank} · {displayLevel})</span>
              </span>
            </Link>

            {allLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`min-h-[44px] px-3 py-2.5 rounded-[8px] flex items-center gap-3 text-sm transition-colors ${
                    active ? 'bg-[#161616] text-white font-medium' : 'text-neutral-400 hover:text-white'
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
              className="w-full min-h-[44px] px-3 py-2.5 rounded-[8px] flex items-center gap-3 text-sm text-neutral-400 hover:text-white text-left cursor-pointer"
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
