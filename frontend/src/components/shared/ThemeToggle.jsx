import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/utils';

export function ThemeToggle({ showLabel = false, className }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-surface-2 hover:bg-surface-3 text-ink-2 hover:text-ink transition-colors cursor-pointer shrink-0',
        showLabel ? 'min-h-[38px] px-3 py-1.5 text-xs font-medium' : 'w-9 h-9',
        className
      )}
    >
      {isDark ? (
        <>
          <Sun className="w-4 h-4 text-amber-400 shrink-0" />
          {showLabel && <span>Light mode</span>}
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-ink-2 shrink-0" />
          {showLabel && <span>Dark mode</span>}
        </>
      )}
    </button>
  );
}

export default ThemeToggle;
