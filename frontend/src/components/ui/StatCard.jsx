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
      'relative overflow-hidden bg-gradient-to-b from-[#19191D] to-[#121215] border rounded-[12px] p-4 sm:p-5 flex flex-col justify-between gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]',
      highlight ? 'border-[#E10600]/45' : 'border-[#26262B]',
      className
    )}
  >
    {highlight && (
      <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#E10600] via-[#FF3B36] to-transparent" />
    )}
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
        {label}
      </span>
      {Icon && (
        <div
          className={cn(
            'w-7 h-7 rounded-[7px] flex items-center justify-center border shrink-0',
            highlight
              ? 'bg-[#E10600]/12 border-[#E10600]/30 text-[#E10600]'
              : 'bg-[#121215] border-[#26262B] text-neutral-400'
          )}
        >
          <Icon className="w-3.5 h-3.5" />
        </div>
      )}
    </div>
    <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-tight">
      {value}
    </div>
    {sublabel && <div className="text-xs text-neutral-400 leading-snug">{sublabel}</div>}
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action, className }) => (
  <div
    className={cn(
      'bg-gradient-to-b from-[#16161A] to-[#111114] border border-[#26262B] rounded-[12px] p-8 sm:p-12 text-center flex flex-col items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]',
      className
    )}
  >
    {Icon && (
      <div className="w-12 h-12 rounded-[10px] bg-[#1E1E23] border border-[#2E2E35] flex items-center justify-center mb-4">
        <Icon className="w-5 h-5 text-neutral-300" />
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
  <div className={cn('animate-pulse bg-[#222228] rounded-[8px]', className)} />
);

export default StatCard;
