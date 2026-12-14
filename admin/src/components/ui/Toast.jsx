import React from 'react';
import { Check, AlertCircle, X } from 'lucide-react';

export const Toast = ({ toast, onDismiss }) => {
  if (!toast) return null;
  const isError = typeof toast === 'object' && toast.type === 'error';
  const message = typeof toast === 'string' ? toast : toast.text;

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`fixed bottom-20 lg:bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-zinc-950/95 backdrop-blur-md border text-xs font-medium shadow-2xl shadow-black/70 animate-fade ${
        isError ? 'border-red-500/50 text-red-200' : 'border-zinc-700/90 text-zinc-100'
      }`}
    >
      {isError ? (
        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
      ) : (
        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
      )}
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
