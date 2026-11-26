import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthContext } from '../../features/auth/context/AuthContext';
import {
  Flame,
  Dumbbell,
  Trophy,
  Utensils,
  Shield,
} from 'lucide-react';

export const MobileBottomNav = () => {
  const { isSignedIn } = useAuthContext();
  const location = useLocation();

  if (!isSignedIn) return null;

  const hiddenRoutes = ['/', '/login', '/register', '/forgot-password', '/onboarding', '/workouts/active'];
  if (hiddenRoutes.includes(location.pathname)) return null;

  const isActive = (path) => {
    if (path === '/workouts' && location.pathname.startsWith('/workouts')) return true;
    if (path === '/competitions' && location.pathname.startsWith('/competitions')) return true;
    if (path === '/nutrition' && location.pathname.startsWith('/nutrition')) return true;
    if (path === '/leaderboards' && location.pathname.startsWith('/leaderboards')) return true;
    return location.pathname === path;
  };

  const navItems = [
    { label: 'Home', path: '/dashboard', icon: Flame },
    { label: 'Workouts', path: '/workouts', icon: Dumbbell },
    { label: 'Arena', path: '/competitions', icon: Shield },
    { label: 'Nutrition', path: '/nutrition', icon: Utensils },
    { label: 'Ranks', path: '/leaderboards', icon: Trophy },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0B0B]/95 backdrop-blur-md border-t border-[#2E2E2E] px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom,8px))] flex items-center justify-around select-none"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.path);

        return (
          <Link
            key={item.path}
            to={item.path}
            aria-label={item.label}
            className={`relative flex-1 min-h-[50px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors active:scale-95 cursor-pointer ${
              active ? 'text-white font-semibold' : 'text-neutral-400 hover:text-white'
            }`}
          >
            {active && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[2px] bg-[#E10600] rounded-b-sm" />
            )}
            <Icon className={`w-5 h-5 ${active ? 'text-[#E10600]' : 'text-neutral-400'}`} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default MobileBottomNav;
