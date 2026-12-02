import React from 'react';
import { cn } from '../../lib/utils';

const BADGE_VARIANTS = {
  neutral: 'bg-surface-2 text-ink-2 border-line',
  red:     'bg-[var(--accent-soft)] text-brand-ink border-[var(--accent-border)]',
  solidRed:'bg-brand text-white border-transparent',
  success: 'rr-alert-success',
  warning: 'rr-alert-warn',
  info:    'bg-surface-2 text-ink border-line-strong',
};

export const Badge = ({ children, variant = 'neutral', className }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium leading-tight whitespace-nowrap',
      BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
      className
    )}
  >
    {children}
  </span>
);

export default Badge;
