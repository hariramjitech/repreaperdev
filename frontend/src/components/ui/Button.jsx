import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

const VARIANTS = {
  primary:
    'bg-brand hover:bg-brand-hover text-white border border-transparent shadow-[var(--shadow-brand)]',
  secondary:
    'bg-surface-2 hover:bg-surface-3 text-ink border border-line hover:border-line-strong',
  outline:
    'bg-transparent hover:bg-surface-2 text-ink border border-line-strong hover:border-muted',
  ghost:
    'bg-transparent hover:bg-surface-2 text-ink-2 hover:text-ink border border-transparent',
  danger:
    'bg-transparent hover:bg-brand text-brand-ink hover:text-white border border-line-strong hover:border-transparent',
};

const SIZES = {
  xs: 'min-h-[34px] px-3 py-1.5 text-xs rounded-md gap-1.5',
  sm: 'min-h-[38px] px-3.5 py-2 text-xs rounded-lg gap-1.5',
  md: 'min-h-[42px] px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'min-h-[46px] px-5 py-2.5 text-sm rounded-lg gap-2',
};

export const Button = React.forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled = false,
      className,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={cn(
          'inline-flex items-center justify-center font-semibold transition-colors duration-150 select-none cursor-pointer',
          'disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none',
          'active:scale-[0.99]',
          VARIANTS[variant] || VARIANTS.primary,
          SIZES[size] || SIZES.md,
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
