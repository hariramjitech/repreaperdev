import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { UserButton } from '@clerk/react';
import { useAuthContext } from '../../features/auth/context/useAuthContext';
import NotificationBell from './NotificationBell';
import QuickJumpPalette from './QuickJumpPalette';
import ThemeToggle from '../shared/ThemeToggle';
import BrandLogo from '../shared/BrandLogo';
import { formatRankLabel } from '../../constants/progression';
import { preloadRoute } from '../../routes/routeLoaders';
import {
  Flame,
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
  Trophy,
  Award,
  Search,
  Calculator,
} from 'lucide-react';

function SidebarLink({ path, icon: Icon, label, active, onSelect }) {
  return (
    <Link
      to={path}
      onClick={onSelect}
      onMouseEnter={() => preloadRoute(path)}
      onFocus={() => preloadRoute(path)}
      aria-current={active ? 'page' : undefined}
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
  const currentLocationKey = `${location.pathname}${location.search}`;
  const [openForLocation, setOpenForLocation] = useState(null);
  const mobileMenuOpen = openForLocation === currentLocationKey;
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);

  useEffect(() => {
    if (!isSignedIn) return;
    const onGlobalKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [isSignedIn]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpenForLocation(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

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
    { label: 'Nutrition', path: '/nutrition', icon: Utensils },
    { label: 'Exercises', path: '/exercises', icon: BookOpen },
  ];

  const competeLinks = [
    { label: 'Competitions', path: '/competitions', icon: Trophy },
    { label: 'Progress',     path: '/overload',     icon: TrendingUp },
    { label: 'Community',    path: '/feed',         icon: MessageSquare },
  ];

  const mobileMoreLinks = [
    { label: 'Compete',      path: '/competitions',                  icon: Trophy },
    { label: 'Leaderboards', path: '/competitions?tab=leaderboards', icon: Award },
    { label: 'Progress',     path: '/overload',                      icon: TrendingUp },
    { label: 'Community',    path: '/feed',                          icon: MessageSquare },
    { label: 'Calculator',   path: '/nutrition/analytics',           icon: Calculator },
    { label: 'Workouts',     path: '/workouts',                      icon: Dumbbell },
  ];

  const isActive = (path) => {
    if (path === '/workouts'     && location.pathname.startsWith('/workouts'))     return true;
    if (path === '/overload'     && location.pathname.startsWith('/overload'))     return true;
    if (path === '/exercises'    && location.pathname.startsWith('/exercises'))    return true;
    if (path === '/nutrition'    && location.pathname.startsWith('/nutrition'))    return true;
    if (path === '/competitions' && location.pathname.startsWith('/competitions')) return true;
    if (path === '/leaderboards' && location.pathname.startsWith('/leaderboards')) return true;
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
      : formatRankLabel(rank, 'E-Rank Trainee');
  const displayLevel =
    isMaxedBlood && profile?.blood > 0
      ? `Blood Lv ${profile?.bloodLevel || 1}`
      : `Lv ${level || 1}`;
  const closeMobileMenu = () => setOpenForLocation(null);

  return (
    <>
      {useSidebar && (
        <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col bg-surface border-r border-line">
          <div className="h-[60px] px-4 flex items-center justify-between gap-3 border-b border-line shrink-0">
            <Link to="/dashboard" className="flex items-center min-w-0 rounded-md focus-visible:outline-offset-4">
              <BrandLogo iconSize={22} wordmarkClassName="h-5" />
            </Link>
            <div className="flex items-center gap-1.5 shrink-0">
              <ThemeToggle />
              <NotificationBell align="left" />
            </div>
          </div>

          <div className="px-3 pt-3 shrink-0">
            <button
              type="button"
              onClick={() => setQuickJumpOpen(true)}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface-2/70 hover:bg-surface-2 border border-line text-xs text-muted hover:text-ink transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5" />
                <span>Quick jump…</span>
              </span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-surface border border-line text-muted">
                ⌘K
              </kbd>
            </button>
          </div>

          <nav aria-label="Sidebar navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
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
              <GroupLabel>Compete &amp; Track</GroupLabel>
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

      {location.pathname !== '/' && !location.pathname.startsWith('/workouts/active') && (
        <header
          className={`${
            useSidebar ? 'lg:hidden' : ''
          } sticky top-0 z-50 w-full bg-surface/95 backdrop-blur-md border-b border-line`}
        >
          <div className="max-w-7xl mx-auto px-4 h-[56px] flex items-center justify-between gap-3">
            <Link to={isSignedIn ? '/dashboard' : '/'} className="flex items-center shrink-0">
              <BrandLogo iconSize={24} wordmarkClassName="h-6" />
            </Link>

            <div className="flex items-center gap-2">
              {isSignedIn && (
                <button
                  type="button"
                  onClick={() => setQuickJumpOpen(true)}
                  aria-label="Quick jump"
                  className="p-2 rounded-lg text-ink-2 hover:text-ink hover:bg-surface-2 transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}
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
                  onClick={() => setOpenForLocation((prev) => (prev === currentLocationKey ? null : currentLocationKey))}
                  aria-label="Toggle menu"
                  aria-expanded={mobileMenuOpen}
                  className="w-9 h-9 flex items-center justify-center rounded-lg bg-surface-2 border border-line text-ink cursor-pointer"
                >
                  {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                </button>
              )}
            </div>
          </div>

          <AnimatePresence>
            {isSignedIn && mobileMenuOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  onClick={closeMobileMenu}
                  className="fixed inset-x-0 top-[56px] bottom-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
                />
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="relative z-50 border-t border-line bg-surface px-4 py-4 space-y-3 max-h-[82dvh] overflow-y-auto shadow-2xl"
                >
                <Link
                  to="/profile"
                  onClick={closeMobileMenu}
                  className="min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm font-medium text-ink bg-surface-2 border border-line"
                >
                  <span className="flex items-center gap-3">
                    <User className="w-4 h-4 text-brand" />
                    <span>
                      {displayRank} · <span className="text-muted tabular-nums">{displayLevel}</span>
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-muted" />
                </Link>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1 mb-2">
                    Explore
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {mobileMoreLinks.map((link) => {
                      const Icon = link.icon;
                      const basePath = link.path.split('?')[0];
                      const active = link.path.includes('?')
                        ? isActive(basePath) && location.search.includes('leaderboards')
                        : isActive(basePath) && !location.search.includes('leaderboards');
                      return (
                        <Link
                          key={link.path}
                          to={link.path}
                          onClick={closeMobileMenu}
                          className={`min-h-[44px] px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-sm border transition-colors ${
                            active
                              ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-ink font-semibold'
                              : 'bg-surface-2/60 border-line text-ink-2 hover:text-ink hover:bg-surface-2'
                          }`}
                        >
                          <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-brand' : 'text-muted'}`} />
                          <span className="truncate">{link.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {isAdmin && (
                  <Link
                    to="/admin/catalog"
                    onClick={closeMobileMenu}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm text-ink-2 hover:text-ink bg-surface-2/60 border border-line"
                  >
                    <Shield className="w-4 h-4 text-muted" />
                    <span>Admin Catalogue</span>
                  </Link>
                )}

                <div className="pt-2 border-t border-line">
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileMenu();
                      signOut();
                    }}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center gap-3 text-sm text-ink-2 hover:text-ink hover:bg-surface-2/60 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign out</span>
                  </button>
                </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </header>
      )}
      {isSignedIn && (
        <QuickJumpPalette
          isOpen={quickJumpOpen}
          onClose={() => setQuickJumpOpen(false)}
        />
      )}
    </>
  );
};

export default Navbar;
