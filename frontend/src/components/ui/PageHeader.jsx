import React from 'react';
import { cn } from '../../lib/utils';

export const PageHeader = ({
  icon: Icon,
  eyebrow,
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
        {eyebrow && (
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-brand-ink mb-1.5">
            <span className="w-3 h-[2px] bg-brand rounded-full" />
            <span>{eyebrow}</span>
          </div>
        )}
        <div className="flex items-center gap-3">
          {Icon && (
            <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-brand shrink-0">
              <Icon className="w-[18px] h-[18px]" />
            </div>
          )}
          <h1 className="font-display text-2xl sm:text-[30px] font-bold text-ink tracking-tight leading-tight">
            {title}
          </h1>
        </div>
        {description && (
          <p className="text-sm text-ink-2 mt-1.5 max-w-2xl leading-relaxed">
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
