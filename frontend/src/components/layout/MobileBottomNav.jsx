import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthContext } from '../../features/auth/context/AuthContext';
import { useAiCoach } from '../../features/ai/context/AiCoachContext';
import {
  Flame,
  Dumbbell,
  Trophy,
  Utensils,
  Skull
} from 'lucide-react';

export const MobileBottomNav = () => {
  const { isSignedIn } = useAuthContext();
  const { openAiCoach } = useAiCoach();
  const location = useLocation();

  // Only display for signed-in athletes inside the application
  if (!isSignedIn) return null;

  // Do not show on landing page, auth pages, onboarding, or during active workout recording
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
    { label: 'Coach', action: openAiCoach, isAction: true },
    { label: 'Nutrition', path: '/nutrition', icon: Utensils },
    { label: 'Ranks', path: '/leaderboards', icon: Trophy },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0B0B]/95 backdrop-blur-2xl border-t border-white/[0.08] px-2 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom,12px))] shadow-[0_-12px_36px_rgba(0,0,0,0.85)] flex items-center justify-around select-none"
    >
      {navItems.map((item) => {
        if (item.isAction) {
          return (
            <button
              key="action-coach"
              onClick={item.action}
              aria-label="Summon Grim Reaper AI Coach"
              className="flex-1 min-h-[48px] flex flex-col items-center justify-center gap-0.5 group active:scale-90 transition-transform cursor-pointer"
            >
              <div className="relative -mt-3.5 w-11 h-11 rounded-full bg-gradient-to-b from-[#E10600] to-[#7A0400] border-2 border-red-500/60 shadow-lg shadow-red-950/80 flex items-center justify-center group-hover:scale-105 group-active:scale-95 transition-all">
                {/* Subtle pulse aura */}
                <span className="absolute inset-0 rounded-full bg-red-600/30 animate-ping -z-10" />
                <Skull className="w-5 h-5 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-red-200 mt-0.5">
                Coach
              </span>
            </button>
          );
        }

        const Icon = item.icon;
        const active = isActive(item.path);

        return (
          <Link
            key={item.path}
            to={item.path}
            aria-label={item.label}
            className={`flex-1 min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono uppercase tracking-wider transition-all active:scale-95 cursor-pointer ${
              active
                ? 'text-white font-bold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <div className="relative">
              <Icon
                className={`w-5 h-5 transition-transform ${
                  active ? 'text-[#E10600] scale-110 drop-shadow-[0_0_8px_rgba(225,6,0,0.5)]' : 'text-neutral-400'
                }`}
              />
            </div>
            <span className={active ? 'text-white font-bold' : 'text-neutral-400'}>
              {item.label}
            </span>
            {active && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#E10600] shadow-[0_0_6px_#E10600] -mt-0.5" />
            )}
          </Link>
        );
      })}
    </nav>
  );
};

export default MobileBottomNav;
