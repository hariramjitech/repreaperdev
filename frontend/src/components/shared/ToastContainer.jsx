import React from 'react';
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useToast } from '../../hooks/useToast';

const ICONS = {
  success: <CheckCircle2 className="w-4 h-4 text-[var(--success-ink)] shrink-0" />,
  error:   <XCircle className="w-4 h-4 text-brand shrink-0" />,
  warning: <AlertTriangle className="w-4 h-4 text-[var(--warn-ink)] shrink-0" />,
  info:    <Info className="w-4 h-4 text-ink-2 shrink-0" />,
};

const BORDER = {
  success: 'border-[var(--success-border)]',
  error:   'border-[var(--danger-border)]',
  warning: 'border-[var(--warn-border)]',
  info:    'border-line-strong',
};

export function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed top-16 right-3 sm:right-5 z-[9999] flex flex-col gap-2 max-w-[min(360px,calc(100vw-24px))] pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="alert"
          className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl bg-surface border ${BORDER[toast.type] || 'border-line-strong'} shadow-[var(--shadow-elevated)]`}
        >
          <span className="mt-0.5">{ICONS[toast.type] || ICONS.info}</span>
          <div className="flex-1 min-w-0">
            {toast.title && (
              <p className="text-xs font-semibold text-ink leading-tight mb-0.5">
                {toast.title}
              </p>
            )}
            <p className="text-xs text-ink-2 leading-relaxed">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => removeToast(toast.id)}
            aria-label="Dismiss notification"
            className="w-5 h-5 flex items-center justify-center rounded text-muted hover:text-ink hover:bg-surface-2 transition-colors cursor-pointer shrink-0 mt-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export default ToastContainer;
