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
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0D0D10]/95 backdrop-blur-xl border-t border-white/[0.08] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom,8px))] flex items-center justify-around select-none shadow-[0_-12px_30px_rgba(0,0,0,0.75)]"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.path);

        return (
          <Link
            key={item.path}
            to={item.path}
            aria-label={item.label}
            className={`relative flex-1 min-h-[50px] flex flex-col items-center justify-center gap-1 rounded-[10px] text-[11px] font-medium transition-all active:scale-95 cursor-pointer ${
              active ? 'text-white font-semibold' : 'text-neutral-400 hover:text-white'
            }`}
          >
            {active && (
              <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-[2.5px] bg-[#E10600] rounded-b-full shadow-[0_2px_10px_rgba(225,6,0,0.7)]" />
            )}
            <div
              className={`px-3 py-1 rounded-[8px] transition-colors ${
                active ? 'bg-[#E10600]/12' : 'bg-transparent'
              }`}
            >
              <Icon className={`w-4.5 h-4.5 ${active ? 'text-[#E10600]' : 'text-neutral-400'}`} />
            </div>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default MobileBottomNav;
