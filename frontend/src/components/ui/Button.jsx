import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

const VARIANTS = {
  primary:
    'bg-[#E10600] hover:bg-[#C40500] active:bg-[#A80400] text-white border border-transparent shadow-sm shadow-black/40',
  secondary:
    'bg-[#1F1F1F] hover:bg-[#292929] active:bg-[#181818] text-white border border-[#2E2E2E] hover:border-[#424242]',
  outline:
    'bg-transparent hover:bg-white/[0.06] active:bg-white/[0.03] text-white border border-white/20 hover:border-white/40',
  ghost:
    'bg-transparent hover:bg-white/[0.06] active:bg-white/[0.03] text-neutral-300 hover:text-white border border-transparent',
  danger:
    'bg-red-950/60 hover:bg-[#E10600] text-red-200 hover:text-white border border-red-500/40 hover:border-[#E10600]',
};

const SIZES = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs rounded-[8px] gap-1.5',
  md: 'min-h-[44px] px-4 py-2.5 text-sm rounded-[8px] gap-2',
  lg: 'min-h-[48px] px-6 py-3 text-sm rounded-[8px] gap-2',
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
          'inline-flex items-center justify-center font-semibold tracking-tight transition-colors duration-150 select-none cursor-pointer',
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
