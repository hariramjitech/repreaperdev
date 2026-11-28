import React from 'react';
import { cn } from '../../lib/utils';

export const StatCard = ({
  label,
  value,
  sublabel,
  icon: Icon,
  highlight = false,
  className,
}) => (
  <div
    className={cn(
      'bg-surface border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 shadow-[var(--shadow-card)]',
      highlight ? 'border-brand/40' : 'border-line',
      className
    )}
  >
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-muted">
        {label}
      </span>
      {Icon && (
        <Icon
          className={cn(
            'w-4 h-4 shrink-0',
            highlight ? 'text-brand' : 'text-muted'
          )}
        />
      )}
    </div>
    <div className="font-mono text-2xl sm:text-[1.75rem] font-bold text-ink tabular-nums tracking-tight leading-none">
      {value}
    </div>
    {sublabel && (
      <div className="text-xs text-muted leading-snug">{sublabel}</div>
    )}
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action, className }) => (
  <div
    className={cn(
      'bg-surface border border-line rounded-xl p-8 sm:p-12 text-center flex flex-col items-center justify-center shadow-[var(--shadow-card)]',
      className
    )}
  >
    {Icon && (
      <div className="w-11 h-11 rounded-xl bg-surface-2 border border-line flex items-center justify-center mb-4">
        <Icon className="w-5 h-5 text-ink-2" />
      </div>
    )}
    <h3 className="font-brand text-base sm:text-lg font-bold text-ink">{title}</h3>
    {description && (
      <p className="text-sm text-ink-2 mt-1.5 max-w-md leading-relaxed">{description}</p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Skeleton = ({ className }) => (
  <div className={cn('skeleton', className)} />
);

export default StatCard;
