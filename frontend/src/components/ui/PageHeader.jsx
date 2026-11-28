import React from 'react';
import { cn } from '../../lib/utils';

export const PageHeader = ({
  title,
  description,
  actions,
  className,
}) => {
  return (
    <div
      className={cn(
        'border-b border-line pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4',
        className
      )}
    >
      <div className="min-w-0">
        <h1 className="font-brand text-2xl sm:text-3xl font-bold text-ink tracking-tight">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-ink-2 mt-1 max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </div>
  );
};

export default PageHeader;
