import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

/**
 * ConfirmModal — replaces all window.confirm() calls across the app.
 * Props:
 *   isOpen: boolean
 *   onConfirm: () => void
 *   onCancel: () => void
 *   title: string
 *   message: string | ReactNode
 *   confirmLabel?: string  (default "Confirm")
 *   cancelLabel?: string   (default "Cancel")
 *   variant?: 'danger' | 'warning' | 'default'
 *   isLoading?: boolean
 */
export function ConfirmModal({
  isOpen,
  onConfirm,
  onCancel,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  isLoading = false,
}) {
  if (!isOpen) return null;

  const confirmClass =
    variant === 'danger'
      ? 'bg-[#E10600] hover:bg-[#C40500] text-white shadow-lg shadow-red-950/40'
      : variant === 'warning'
      ? 'bg-amber-600 hover:bg-amber-500 text-white'
      : 'bg-neutral-700 hover:bg-neutral-600 text-white';

  return (
    <div
      className="fixed inset-0 z-[9000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div
        className="bg-[#141414] border border-white/[0.1] rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4 animate-in zoom-in-95 slide-in-from-bottom-3 duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              variant === 'danger' ? 'bg-red-950/50 border border-red-500/30' :
              variant === 'warning' ? 'bg-amber-950/50 border border-amber-500/30' :
              'bg-neutral-800 border border-white/10'
            }`}>
              <AlertTriangle className={`w-4.5 h-4.5 ${
                variant === 'danger' ? 'text-red-400' :
                variant === 'warning' ? 'text-amber-400' :
                'text-neutral-400'
              }`} />
            </div>
            <h3 id="confirm-modal-title" className="text-sm font-bold text-white font-brand uppercase tracking-wide leading-tight">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-neutral-500 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message */}
        {message && (
          <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed pl-11.5">
            {message}
          </p>
        )}

        {/* Actions */}
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 min-h-[44px] rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-white/10 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 min-h-[44px] rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 active:scale-95 ${confirmClass}`}
          >
            {isLoading ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
