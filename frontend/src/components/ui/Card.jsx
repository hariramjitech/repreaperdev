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
    sm:   'p-4',
    md:   'p-5 sm:p-6',
    lg:   'p-6 sm:p-8',
  };

  return (
    <div
      className={cn(
        'relative bg-surface border border-line rounded-xl shadow-[var(--shadow-card)] transition-all duration-150',
        interactive && 'hover:border-line-strong hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5 cursor-pointer',
        accent && 'border-l-[3px] border-l-brand',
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
  <h3 className={cn('text-base sm:text-lg font-semibold text-ink tracking-tight', className)}>
    {children}
  </h3>
);

export const CardDescription = ({ children, className }) => (
  <p className={cn('text-sm text-ink-2 mt-1 leading-relaxed', className)}>
    {children}
  </p>
);

export default Card;
