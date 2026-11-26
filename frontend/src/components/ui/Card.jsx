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
        'bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] transition-colors duration-150',
        interactive && 'hover:border-[#424242] hover:bg-[#242424]',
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
