import React from 'react';
import { cn } from '../../lib/utils';

export const Input = React.forwardRef(
  ({ label, error, hint, className, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'w-full min-h-[44px] px-3.5 py-2.5 bg-[#0C0C0E] border rounded-[8px] text-sm text-white placeholder:text-neutral-500 transition-colors',
            'focus:outline-none focus:border-[#E10600] focus:bg-[#0F0F12]',
            error ? 'border-red-500' : 'border-[#28282E] hover:border-[#3A3A42]',
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-red-400 font-medium">{error}</p>}
        {hint && !error && <p className="text-xs text-neutral-400">{hint}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export const Select = React.forwardRef(
  ({ label, error, className, id, children, ...props }, ref) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label htmlFor={selectId} className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'w-full min-h-[44px] px-3.5 py-2.5 bg-[#0C0C0E] border rounded-[8px] text-sm text-white transition-colors',
            'focus:outline-none focus:border-[#E10600]',
            error ? 'border-red-500' : 'border-[#28282E] hover:border-[#3A3A42]',
            className
          )}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs text-red-400 font-medium">{error}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';

export default Input;
