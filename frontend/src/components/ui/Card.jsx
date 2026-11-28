import React from 'react';
import { cn } from '../../lib/utils';

export const Card = ({
  children,
  className,
  interactive = false,
  accent = false,
  padding = 'md',
  ...props
}) => {
  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  return (
    <div
      className={cn(
        'relative bg-gradient-to-b from-[#19191D] to-[#121215] border border-[#26262B] rounded-[12px] shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_10px_28px_-14px_rgba(0,0,0,0.7)] transition-all duration-150',
        interactive && 'hover:border-[#3F3F46] hover:from-[#1E1E23] hover:to-[#151519]',
        accent && 'border-l-2 border-l-[#E10600]',
        paddings[padding] ?? paddings.md,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className }) => (
  <div className={cn('flex items-start justify-between gap-4 mb-4', className)}>{children}</div>
);

export const CardTitle = ({ children, className }) => (
  <h3 className={cn('text-base sm:text-lg font-semibold text-white tracking-tight', className)}>
    {children}
  </h3>
);

export const CardDescription = ({ children, className }) => (
  <p className={cn('text-xs sm:text-sm text-neutral-400 mt-1 leading-relaxed', className)}>
    {children}
  </p>
);

export default Card;
