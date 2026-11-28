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
        'relative border-b border-[#242429] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4',
        className
      )}
    >
      <div className="min-w-0">
        {kicker && (
          <div className="inline-flex items-center gap-2 mb-2.5 px-2.5 py-1 rounded-[5px] bg-[#E10600]/10 border border-[#E10600]/25">
            {Icon ? (
              <Icon className="w-3.5 h-3.5 text-[#E10600] shrink-0" />
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-[#E10600]" />
            )}
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FF4D47]">
              {kicker}
            </span>
          </div>
        )}
        <h1 className="font-brand text-2xl sm:text-3xl font-bold text-white tracking-[-0.02em] uppercase">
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
