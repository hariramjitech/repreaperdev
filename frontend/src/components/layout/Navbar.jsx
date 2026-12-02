import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UserButton } from '@clerk/react';
import { useAuthContext } from '../../features/auth/context/useAuthContext';
import NotificationBell from './NotificationBell';
import ThemeToggle from '../shared/ThemeToggle';
import BrandLogo from '../shared/BrandLogo';
import { formatRankLabel } from '../../constants/progression';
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
  ChevronRight,
} from 'lucide-react';

function SidebarLink({ path, icon: Icon, label, active, onSelect }) {
  return (
    <Link
      to={path}
      onClick={onSelect}
      className={`relative flex items-center gap-3 min-h-[40px] px-3 py-2 rounded-lg text-sm transition-all ${
        active
          ? 'bg-[var(--accent-soft)] text-ink font-semibold border border-[var(--accent-border)]'
          : 'text-ink-2 hover:text-ink hover:bg-surface-2/70 font-medium border border-transparent'
      }`}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-brand"
        />
      )}
      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-brand' : 'text-muted'}`} />
      <span className="truncate">{label}</span>
    </Link>
  );
}

function GroupLabel({ children }) {
  return (
    <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
      {children}
    </p>
  );
}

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
    { label: 'Workouts',  path: '/workouts',  icon: Dumbbell },
    { label: 'Progress',  path: '/overload',  icon: TrendingUp },
    { label: 'Nutrition', path: '/nutrition', icon: Utensils },
    { label: 'Exercises', path: '/exercises', icon: BookOpen },
  ];

  const competeLinks = [
    { label: 'Competitions', path: '/competitions', icon: Shield },
    { label: 'Leaderboards', path: '/leaderboards', icon: Trophy },
    { label: 'Community',    path: '/feed',         icon: MessageSquare },
  ];

  const isActive = (path) => {
    if (path === '/workouts'     && location.pathname.startsWith('/workouts'))     return true;
    if (path === '/overload'     && location.pathname.startsWith('/overload'))     return true;
    if (path === '/competitions' && location.pathname.startsWith('/competitions')) return true;
    if (path === '/exercises'    && location.pathname.startsWith('/exercises'))    return true;
    if (path === '/nutrition'    && location.pathname.startsWith('/nutrition'))    return true;
    if (path === '/admin/catalog'&& location.pathname.startsWith('/admin'))        return true;
    return location.pathname === path;
  };

  const isAdmin =
    role === 'ADMIN' ||
    role === 'SUPER_ADMIN' ||
    profile?.role === 'ADMIN' ||
    profile?.role === 'SUPER_ADMIN';

  const isMaxedBlood = Boolean(profile?.isXpMaxed);
  const displayRank =
    isMaxedBlood && profile?.bloodRank && profile.bloodRank !== 'NONE'
      ? formatRankLabel(profile.bloodRank, 'Sanguine Initiate')
      : formatRankLabel(rank, 'Trainee');
  const displayLevel =
    isMaxedBlood && profile?.blood > 0
      ? `Blood Lv ${profile?.bloodLevel || 1}`
      : `Level ${level || 1}`;
  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <>
      {useSidebar && (
        <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-60 flex-col bg-surface border-r border-line">
          <div className="h-[60px] px-4 flex items-center justify-between border-b border-line shrink-0">
            <Link to="/dashboard" className="flex items-center">
              <BrandLogo iconSize={24} wordmarkClassName="h-6" />
            </Link>
            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <NotificationBell align="left" />
            </div>
          </div>

          <nav aria-label="Sidebar navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
            <div>
              <GroupLabel>Training</GroupLabel>
              <div className="space-y-0.5">
                {trainingLinks.map((l) => (
                  <SidebarLink
                    key={l.path}
                    {...l}
                    active={isActive(l.path)}
                    onSelect={closeMobileMenu}
                  />
                ))}
              </div>
            </div>

            <div>
              <GroupLabel>Compete</GroupLabel>
              <div className="space-y-0.5">
                {competeLinks.map((l) => (
                  <SidebarLink
                    key={l.path}
                    {...l}
                    active={isActive(l.path)}
                    onSelect={closeMobileMenu}
                  />
                ))}
              </div>
            </div>

            {isAdmin && (
              <div>
                <GroupLabel>Admin</GroupLabel>
                <div className="space-y-0.5">
                  <SidebarLink
                    path="/admin/catalog"
                    icon={Shield}
                    label="Catalogue"
                    active={isActive('/admin/catalog')}
                    onSelect={closeMobileMenu}
                  />
                </div>
              </div>
            )}
          </nav>

          <div className="p-3 border-t border-line shrink-0 space-y-1.5">
            <div className="flex items-center gap-2.5 p-2 rounded-lg bg-surface-2/60 border border-line">
              <div className="shrink-0 flex items-center">
                <UserButton afterSignOutUrl="/" />
              </div>
              <Link
                to="/profile"
                className="flex-1 min-w-0 flex items-center justify-between gap-2 group"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-ink truncate group-hover:text-brand-ink transition-colors">
                    {displayRank}
                  </div>
                  <div className="text-[11px] text-muted tabular-nums">{displayLevel}</div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-muted group-hover:text-ink shrink-0" />
              </Link>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-ink-2 hover:text-ink hover:bg-surface-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </aside>
      )}

      {location.pathname !== '/' && (
        <header
          className={`${
            useSidebar ? 'lg:hidden' : ''
          } sticky top-0 z-30 w-full bg-surface/95 backdrop-blur-md border-b border-line`}
        >
          <div className="max-w-7xl mx-auto px-4 h-[56px] flex items-center justify-between gap-3">
            <Link to={isSignedIn ? '/dashboard' : '/'} className="flex items-center shrink-0">
              <BrandLogo iconSize={24} wordmarkClassName="h-6" />
            </Link>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              {isSignedIn && <NotificationBell />}

              {!isSignedIn && (
                <>
                  <Link
                    to="/login"
                    className="text-sm font-medium text-ink-2 hover:text-ink px-3 py-1.5 transition-colors"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="min-h-[36px] px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-lg transition-colors flex items-center"
                  >
                    Sign up
                  </Link>
                </>
              )}

              {isSignedIn && (
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-label="Toggle menu"
                  className="w-9 h-9 flex items-center justify-center rounded-lg bg-surface-2 border border-line text-ink cursor-pointer"
                >
                  {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                </button>
              )}
            </div>
          </div>

          {isSignedIn && mobileMenuOpen && (
            <div className="border-t border-line bg-surface px-4 py-4 space-y-1 max-h-[80dvh] overflow-y-auto">
              <Link
                to="/profile"
                onClick={closeMobileMenu}
                className="min-h-[46px] px-3.5 py-2.5 rounded-lg flex items-center justify-between text-sm font-medium text-ink bg-surface-2 border border-line mb-3"
              >
                <span className="flex items-center gap-3">
                  <User className="w-4 h-4 text-brand" />
                  <span>
                    {displayRank} · <span className="text-muted tabular-nums">{displayLevel}</span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-muted" />
              </Link>

              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1 mb-1">
                Training
              </p>
              {trainingLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={closeMobileMenu}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg flex items-center gap-3 text-sm transition-colors ${
                      active
                        ? 'bg-surface-2 text-ink font-semibold'
                        : 'text-ink-2 hover:text-ink hover:bg-surface-2/60'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-brand' : 'text-muted'}`} />
                    <span>{link.label}</span>
                  </Link>
                );
              })}

              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1 mt-3 mb-1">
                Compete
              </p>
              {competeLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={closeMobileMenu}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg flex items-center gap-3 text-sm transition-colors ${
                      active
                        ? 'bg-surface-2 text-ink font-semibold'
                        : 'text-ink-2 hover:text-ink hover:bg-surface-2/60'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-brand' : 'text-muted'}`} />
                    <span>{link.label}</span>
                  </Link>
                );
              })}

              {isAdmin && (
                <>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1 mt-3 mb-1">
                    Admin
                  </p>
                  <Link
                    to="/admin/catalog"
                    onClick={closeMobileMenu}
                    className="min-h-[44px] px-3.5 py-2 rounded-lg flex items-center gap-3 text-sm text-ink-2 hover:text-ink hover:bg-surface-2/60"
                  >
                    <Shield className="w-4 h-4 text-muted" />
                    <span>Catalogue</span>
                  </Link>
                </>
              )}

              <div className="pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu();
                    signOut();
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg flex items-center gap-3 text-sm text-ink-2 hover:text-ink hover:bg-surface-2/60 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </header>
      )}
    </>
  );
};

export default Navbar;
