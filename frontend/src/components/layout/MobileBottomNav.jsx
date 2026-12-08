import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthContext } from '../../features/auth/context/useAuthContext';
import { Flame, Dumbbell, TrendingUp, Utensils, Trophy } from 'lucide-react';
import { preloadRoute } from '../../routes/routeLoaders';

export const MobileBottomNav = () => {
  const { isSignedIn } = useAuthContext();
  const location = useLocation();

  if (!isSignedIn) return null;

  const hiddenRoutes = ['/', '/login', '/register', '/forgot-password', '/onboarding', '/workouts/active', '/terms', '/privacy-policy', '/about'];
  if (hiddenRoutes.some((r) => (r === '/' ? location.pathname === '/' : location.pathname.startsWith(r)))) return null;

  const isActive = (path) => {
    if (path === '/workouts'     && location.pathname.startsWith('/workouts'))     return true;
    if (path === '/overload'     && location.pathname.startsWith('/overload'))     return true;
    if (path === '/nutrition'    && location.pathname.startsWith('/nutrition'))    return true;
    if (path === '/competitions' && location.pathname.startsWith('/competitions')) return true;
    return location.pathname === path;
  };

  const navItems = [
    { label: 'Home',     path: '/dashboard',    icon: Flame },
    { label: 'Workouts', path: '/workouts',     icon: Dumbbell },
    { label: 'Food',     path: '/nutrition',    icon: Utensils },
    { label: 'Compete',  path: '/competitions', icon: Trophy },
    { label: 'Progress', path: '/overload',     icon: TrendingUp },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-line flex items-center select-none"
      style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom, 8px))' }}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.path);

        return (
          <Link
            key={item.path}
            to={item.path}
            onMouseEnter={() => preloadRoute(item.path)}
            onFocus={() => preloadRoute(item.path)}
            onTouchStart={() => preloadRoute(item.path)}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={`relative flex-1 min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
              active ? 'text-ink font-semibold' : 'text-muted hover:text-ink'
            }`}
          >
            {active && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-brand rounded-b" />
            )}
            <Icon className={`w-[18px] h-[18px] ${active ? 'text-brand' : ''}`} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default MobileBottomNav;
