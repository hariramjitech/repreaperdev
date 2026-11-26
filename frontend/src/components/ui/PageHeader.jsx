import React from 'react';
import { cn } from '../../lib/utils';

export const PageHeader = ({
  kicker,
  icon: Icon,
  title,
  description,
  actions,
  className,
}) => {
  return (
    <div
      className={cn(
        'border-b border-[#2E2E2E] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4',
        className
      )}
    >
      <div className="min-w-0">
        {kicker && (
          <div className="flex items-center gap-2 mb-2">
            {Icon && <Icon className="w-4 h-4 text-[#E10600] shrink-0" />}
            <span className="text-xs font-semibold uppercase tracking-wider text-[#E10600]">
              {kicker}
            </span>
          </div>
        )}
        <h1 className="font-brand text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight uppercase">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-neutral-400 mt-1.5 max-w-2xl leading-relaxed">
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
