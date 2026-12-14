import React from 'react';

export const PageHeader = ({
  eyebrow,
  icon: Icon,
  title,
  count,
  countLabel,
  description,
  actions,
}) => (
  <div className="flex flex-col gap-4 pb-5 border-b border-zinc-800/80 sm:flex-row sm:items-end sm:justify-between">
    <div className="space-y-1">
      {eyebrow && (
        <div className="flex items-center gap-2 text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-zinc-500">
          <span className="h-px w-4 bg-red-600" />
          <span>{eyebrow}</span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight flex items-center gap-2.5">
          {Icon && <Icon className="w-5 h-5 text-red-500 shrink-0" />}
          <span>{title}</span>
        </h1>
        {Number.isFinite(count) && count > 0 && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-zinc-900 text-zinc-300 border border-zinc-800 tabular-nums">
            {count.toLocaleString()}
            {countLabel ? ` ${countLabel}` : ''}
          </span>
        )}
      </div>
      {description && <p className="text-xs sm:text-sm text-zinc-400">{description}</p>}
    </div>

    {actions && <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">{actions}</div>}
  </div>
);
