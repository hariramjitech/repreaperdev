import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Flame,
  Dumbbell,
  TrendingUp,
  Utensils,
  BookOpen,
  Trophy,
  Award,
  MessageSquare,
  User,
  BarChart3,
  CornerDownLeft,
  X,
} from 'lucide-react';

const QUICK_ROUTES = [
  { label: 'Dashboard', hint: 'Overview, daily goals & rank', path: '/dashboard', icon: Flame, keywords: 'home overview xp goals' },
  { label: 'Workouts & Routines', hint: 'Start a workout or pick a split', path: '/workouts', icon: Dumbbell, keywords: 'train log gym routine split' },
  { label: 'Active Workout', hint: 'Jump to live session logger', path: '/workouts/active', icon: Dumbbell, keywords: 'live timer sets reps' },
  { label: 'Progressive Overload', hint: '1RM trends, volume & targets', path: '/overload', icon: TrendingUp, keywords: 'strength analytics 1rm pr' },
  { label: 'Nutrition Log', hint: 'Log meals, macros & water', path: '/nutrition', icon: Utensils, keywords: 'food calories protein water diet' },
  { label: 'Nutrition Analytics', hint: 'Weekly macro & calorie trends', path: '/nutrition/analytics', icon: BarChart3, keywords: 'charts calories macros history' },
  { label: 'Exercise Library', hint: 'Browse exercises & muscle map', path: '/exercises', icon: BookOpen, keywords: 'library muscles form demo' },
  { label: 'Competitions', hint: 'Join challenges & submit entries', path: '/competitions', icon: Trophy, keywords: 'arena battle challenge' },
  { label: 'Leaderboards', hint: 'Global, weekly & Blood rankings', path: '/competitions?tab=leaderboards', icon: Award, keywords: 'rank top athletes' },
  { label: 'Community Feed', hint: 'Squads, kudos & training updates', path: '/feed', icon: MessageSquare, keywords: 'social squad friends posts' },
  { label: 'Athlete Profile', hint: 'Stats, badges & account settings', path: '/profile', icon: User, keywords: 'account settings badges' },
];

export function QuickJumpPalette({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_ROUTES;
    return QUICK_ROUTES.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    );
  }, [query]);

  const handleClose = () => {
    setQuery('');
    setActiveIndex(0);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 10);
    return () => clearTimeout(timer);
  }, [isOpen]);

  const handleSelect = (item) => {
    handleClose();
    navigate(item.path);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      handleClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
      return;
    }
    if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      handleSelect(filtered[activeIndex]);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Quick navigation"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={handleClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-lg rounded-2xl bg-surface border border-line-strong shadow-2xl overflow-hidden"
          >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-line">
          <Search className="w-4 h-4 text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Jump to workouts, nutrition, overload, exercises..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-muted outline-none"
          />
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close quick jump"
            className="p-1 rounded-md text-muted hover:text-ink hover:bg-surface-2 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              No matching pages for &ldquo;{query}&rdquo;
            </p>
          ) : (
            <ul className="space-y-0.5">
              {filtered.map((item, idx) => {
                const Icon = item.icon;
                const selected = idx === activeIndex;
                return (
                  <li key={item.path}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(item)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent-soft)] text-ink border border-[var(--accent-border)]'
                          : 'text-ink-2 hover:bg-surface-2/70 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${selected ? 'text-brand' : 'text-muted'}`} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{item.label}</p>
                          <p className="text-xs text-muted truncate">{item.hint}</p>
                        </div>
                      </div>
                      {selected && (
                        <CornerDownLeft className="w-3.5 h-3.5 text-brand shrink-0" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-line bg-surface-2/50 text-[11px] text-muted">
          <span>Use ↑ ↓ to navigate, Enter to open</span>
          <span>ESC to close</span>
        </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default QuickJumpPalette;
