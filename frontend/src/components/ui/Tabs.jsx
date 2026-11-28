import React from 'react';
import { cn } from '../../lib/utils';

export const Tabs = ({ items = [], value, onChange, variant = 'underline', className }) => {
  if (variant === 'segmented') {
    return (
      <div
        role="tablist"
        className={cn(
          'inline-flex items-center gap-1 p-1 bg-surface-2 border border-line rounded-xl overflow-x-auto no-scrollbar max-w-full',
          className
        )}
      >
        {items.map((item) => {
          const active = item.value === value;
          const Icon = item.icon;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.value)}
              className={cn(
                'min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer',
                active
                  ? 'bg-surface text-ink shadow-[var(--shadow-card)] border border-line'
                  : 'text-ink-2 hover:text-ink border border-transparent'
              )}
            >
              {Icon && <Icon className={cn('w-3.5 h-3.5 shrink-0', active && 'text-brand')} />}
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded text-[11px] tabular-nums',
                    active ? 'bg-surface-2 text-ink' : 'text-muted'
                  )}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-1 border-b border-line overflow-x-auto no-scrollbar',
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'min-h-[44px] px-3.5 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer -mb-px',
              active
                ? 'border-brand text-ink font-semibold'
                : 'border-transparent text-ink-2 hover:text-ink hover:border-line-strong'
            )}
          >
            {Icon && (
              <Icon className={cn('w-4 h-4', active ? 'text-brand' : 'text-muted')} />
            )}
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span className="text-xs text-muted tabular-nums">({item.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
