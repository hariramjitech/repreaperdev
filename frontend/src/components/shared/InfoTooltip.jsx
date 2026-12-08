import React, { useId, useState } from 'react';
import { Info } from 'lucide-react';

export function InfoTooltip({ label, children, align = 'right' }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const alignClass = align === 'left' ? 'left-0' : align === 'center' ? 'left-1/2 -translate-x-1/2' : 'right-0';

  return (
    <span className="relative inline-flex align-middle">
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((current) => !current)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted hover:text-ink hover:bg-surface-2 cursor-pointer"
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className={`absolute z-50 bottom-full mb-2 ${alignClass} w-64 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface px-3 py-2 text-left text-xs leading-relaxed text-ink shadow-lg`}
        >
          {children}
        </span>
      )}
    </span>
  );
}

export default InfoTooltip;
