import React from 'react';
import { cn } from '../../lib/utils';

export const Tabs = ({ items = [], value, onChange, variant = 'underline', className }) => {
  if (variant === 'segmented') {
    return (
      <div
        role="tablist"
        className={cn(
          'inline-flex items-center gap-1 p-1 bg-[#141414] border border-[#2E2E2E] rounded-[8px] overflow-x-auto no-scrollbar max-w-full',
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
                'min-h-[38px] px-3.5 py-1.5 rounded-[6px] text-xs font-semibold tracking-wide transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer',
                active
                  ? 'bg-[#E10600] text-white'
                  : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
              )}
            >
              {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded-[4px] text-[10px] tabular-nums',
                    active ? 'bg-black/25 text-white' : 'bg-[#1F1F1F] text-neutral-400'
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
        'flex items-center gap-1 sm:gap-2 border-b border-[#2E2E2E] overflow-x-auto no-scrollbar',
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
              'min-h-[44px] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer -mb-px',
              active
                ? 'border-[#E10600] text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            )}
          >
            {Icon && (
              <Icon className={cn('w-3.5 h-3.5', active ? 'text-[#E10600]' : 'text-neutral-500')} />
            )}
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span className="text-[11px] text-neutral-400 tabular-nums">({item.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
