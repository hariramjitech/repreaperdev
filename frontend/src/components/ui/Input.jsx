import React from 'react';
import { cn } from '../../lib/utils';

export const Input = React.forwardRef(
  ({ label, error, hint, className, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-ink-2">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'w-full min-h-[42px] px-3.5 py-2 bg-input border rounded-lg text-sm text-ink placeholder:text-muted transition-colors',
            'focus:outline-none focus:border-brand',
            error ? 'border-red-500' : 'border-line-strong hover:border-muted',
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-brand-ink font-medium">{error}</p>}
        {hint && !error && <p className="text-xs text-muted">{hint}</p>}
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
          <label htmlFor={selectId} className="block text-xs font-medium text-ink-2">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'w-full min-h-[42px] px-3.5 py-2 bg-input border rounded-lg text-sm text-ink transition-colors',
            'focus:outline-none focus:border-brand',
            error ? 'border-red-500' : 'border-line-strong hover:border-muted',
            className
          )}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs text-brand-ink font-medium">{error}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';

export default Input;
