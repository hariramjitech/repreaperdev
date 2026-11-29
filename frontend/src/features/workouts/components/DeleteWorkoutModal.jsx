import React from 'react';
import { Loader2, Trash2 } from 'lucide-react';

export function DeleteWorkoutModal({
  isOpen,
  workout,
  deleting,
  deleteError,
  onCancel,
  onConfirm,
}) {
  if (!isOpen || !workout) return null;

  return (
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
      <div className="rr-modal w-full max-w-md p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg rr-alert-danger flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-ink font-brand">
              Delete workout?
            </h3>
            <p className="text-xs text-muted">This cannot be undone.</p>
          </div>
        </div>

        <div className="p-4 rr-alert-danger rounded-xl space-y-2 text-xs leading-relaxed">
          <p className="font-semibold">
            Delete "{workout.title || 'Workout Session'}"?
          </p>
          <ul className="list-disc pl-4 space-y-1">
            <li>This workout will be permanently removed from your history.</li>
            {workout.xpAwarded > 0 && (
              <li>
                <strong>+{workout.xpAwarded} XP</strong> earned from this workout will be deducted.
              </li>
            )}
            <li>Personal records from this workout will be recalculated.</li>
          </ul>
        </div>

        {deleteError && (
          <p className="text-xs rr-alert-danger p-2.5 rounded-lg">
            {deleteError}
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-semibold text-ink transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="w-full sm:w-auto min-h-[42px] px-5 py-2 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {deleting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteWorkoutModal;
