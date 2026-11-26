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
      'bg-[#1F1F1F] border rounded-[12px] p-4 sm:p-5 flex flex-col justify-between gap-2',
      highlight ? 'border-[#E10600]/50' : 'border-[#2E2E2E]',
      className
    )}
  >
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-neutral-400 uppercase tracking-wider">
        {label}
      </span>
      {Icon && (
        <Icon className={cn('w-4 h-4 shrink-0', highlight ? 'text-[#E10600]' : 'text-neutral-400')} />
      )}
    </div>
    <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight">
      {value}
    </div>
    {sublabel && <div className="text-xs text-neutral-400">{sublabel}</div>}
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action, className }) => (
  <div
    className={cn(
      'bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-8 sm:p-12 text-center flex flex-col items-center justify-center',
      className
    )}
  >
    {Icon && (
      <div className="w-12 h-12 rounded-[8px] bg-[#141414] border border-[#2E2E2E] flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-neutral-400" />
      </div>
    )}
    <h3 className="text-base sm:text-lg font-semibold text-white">{title}</h3>
    {description && (
      <p className="text-sm text-neutral-400 mt-1.5 max-w-md leading-relaxed">{description}</p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Skeleton = ({ className }) => (
  <div className={cn('animate-pulse bg-[#262626] rounded-[8px]', className)} />
);

export default StatCard;
