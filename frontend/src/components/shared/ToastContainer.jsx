import React from 'react';
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useToast } from '../../hooks/useToast';

const ICONS = {
  success: <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 shrink-0" />,
  error: <XCircle className="w-4.5 h-4.5 text-red-400 shrink-0" />,
  warning: <AlertTriangle className="w-4.5 h-4.5 text-amber-400 shrink-0" />,
  info: <Info className="w-4.5 h-4.5 text-blue-400 shrink-0" />,
};

const BORDER = {
  success: 'border-emerald-500/30',
  error: 'border-red-500/40',
  warning: 'border-amber-500/30',
  info: 'border-blue-500/30',
};

export function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed top-20 right-3 sm:right-5 z-[9999] flex flex-col gap-2.5 max-w-[min(360px,calc(100vw-24px))] pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="alert"
          className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-2xl bg-[#1F1F1F]/95 backdrop-blur-xl border ${BORDER[toast.type] || 'border-white/10'} shadow-2xl shadow-black/70 animate-in slide-in-from-right-5 fade-in duration-300`}
        >
          <span className="mt-0.5">{ICONS[toast.type] || ICONS.info}</span>
          <div className="flex-1 min-w-0">
            {toast.title && (
              <p className="text-xs font-bold text-white font-brand uppercase tracking-wider leading-tight mb-0.5">
                {toast.title}
              </p>
            )}
            <p className="text-xs text-neutral-300 leading-relaxed">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => removeToast(toast.id)}
            aria-label="Dismiss notification"
            className="w-5 h-5 flex items-center justify-center rounded-full text-neutral-500 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 mt-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

export default ToastContainer;
