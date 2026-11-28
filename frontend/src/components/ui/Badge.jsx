import React from 'react';
import { cn } from '../../lib/utils';

const BADGE_VARIANTS = {
  neutral: 'bg-[#16161A] text-neutral-300 border-[#2A2A30]',
  red: 'bg-[#E10600]/12 text-[#FF5752] border-[#E10600]/35',
  solidRed: 'bg-[#E10600] text-white border-transparent',
  success: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/30',
  warning: 'bg-amber-500/12 text-amber-300 border-amber-500/30',
  info: 'bg-sky-500/12 text-sky-300 border-sky-500/30',
};

export const Badge = ({ children, variant = 'neutral', className }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[5px] border text-[11px] font-semibold uppercase tracking-wider leading-tight whitespace-nowrap',
      BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
      className
    )}
  >
    {children}
  </span>
);

export default Badge;
