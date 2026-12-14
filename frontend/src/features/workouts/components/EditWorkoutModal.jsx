import React from 'react';
import {
  AlertCircle,
  Loader2,
  Edit3,
  X,
  Plus,
  Save,
  Dumbbell,
} from 'lucide-react';

export function EditWorkoutModal({
  isOpen,
  editForm,
  setEditForm,
  editError,
  savingEdit,
  onClose,
  onSave,
  onUpdateSet,
  onAddSet,
  onRemoveSet,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
      <div className="rr-modal w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Edit3 className="w-4 h-4 text-ink-2 shrink-0" />
            <h2 className="text-base sm:text-lg font-semibold text-ink truncate">Edit workout</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSave} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {editError && (
            <div className="p-3 rr-alert-danger rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{editError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1">
                Title
              </label>
              <input
                type="text"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                required
                maxLength={80}
                className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1">
                Duration (minutes)
              </label>
              <input
                type="number"
                min="1"
                max="1440"
                value={editForm.durationMinutes}
                onChange={(e) => setEditForm({ ...editForm, durationMinutes: e.target.value })}
                className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1">
                Session RPE (1-10)
              </label>
              <select
                value={editForm.perceivedRpe || 8}
                onChange={(e) => setEditForm({ ...editForm, perceivedRpe: Number(e.target.value) })}
                className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
              >
                {[6, 7, 8, 9, 10].map((r) => (
                  <option key={r} value={r}>
                    RPE {r} {r === 8 ? '(Moderate)' : r === 9 ? '(Hard)' : r === 10 ? '(Max)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1">
                Notes
              </label>
              <input
                type="text"
                placeholder="Optional notes..."
                value={editForm.notes}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                maxLength={1000}
                className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-line">
            <h3 className="text-xs font-semibold text-ink flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-brand" />
              Exercises &amp; Sets
            </h3>

            {editForm.exercises.length === 0 ? (
              <p className="text-xs text-ink-2 bg-surface-2 p-4 rounded-lg border border-line">
                No exercises logged in this workout.
              </p>
            ) : (
              editForm.exercises.map((ex, exIdx) => (
                <div
                  key={exIdx}
                  className="bg-surface-2 border border-line rounded-xl p-3.5 sm:p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs sm:text-sm text-ink">{ex.exerciseName}</span>
                    <button
                      type="button"
                      onClick={() => onAddSet(exIdx)}
                      className="min-h-[34px] px-2 text-xs text-ink-2 hover:text-ink flex items-center gap-1 font-medium cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-brand" />
                      <span>Add set</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {ex.sets.map((set, sIdx) => (
                      <div
                        key={sIdx}
                        className="flex flex-wrap items-center gap-2 bg-surface p-2.5 rounded-lg border border-line"
                      >
                        <span className="w-6 text-center text-xs font-mono font-semibold text-muted">
                          #{sIdx + 1}
                        </span>

                        <select
                          value={set.setType || 'WORKING'}
                          onChange={(e) => onUpdateSet(exIdx, sIdx, 'setType', e.target.value)}
                          aria-label={`Set ${sIdx + 1} type`}
                          className="min-h-[36px] bg-input border border-line-strong rounded-md px-1.5 py-1 text-[11px] font-semibold text-ink-2"
                        >
                          <option value="WORKING">Work</option>
                          <option value="WARMUP">Warmup</option>
                          <option value="DROPSET">Drop</option>
                        </select>

                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max="500"
                            step="0.5"
                            value={set.weightKg}
                            onChange={(e) => onUpdateSet(exIdx, sIdx, 'weightKg', e.target.value)}
                            className="w-20 min-h-[36px] bg-input border border-line-strong rounded-md px-2 py-1 text-xs text-ink text-center font-mono"
                          />
                          <span className="text-xs text-muted">kg</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={set.repsCompleted}
                            onChange={(e) => onUpdateSet(exIdx, sIdx, 'repsCompleted', e.target.value)}
                            className="w-16 min-h-[36px] bg-input border border-line-strong rounded-md px-2 py-1 text-xs text-ink text-center font-mono"
                          />
                          <span className="text-xs text-muted">reps</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <select
                            value={set.rpe ?? 8}
                            onChange={(e) => onUpdateSet(exIdx, sIdx, 'rpe', e.target.value)}
                            className="min-h-[36px] bg-input border border-line-strong rounded-md px-2 py-1 text-xs text-ink font-mono"
                          >
                            {[6, 7, 8, 9, 10].map((r) => (
                              <option key={r} value={r}>
                                RPE {r}
                              </option>
                            ))}
                          </select>
                        </div>

                        <label className="flex items-center gap-1.5 text-xs text-ink-2 cursor-pointer ml-auto min-h-[36px] px-1">
                          <input
                            type="checkbox"
                            checked={set.isCompleted}
                            onChange={(e) => onUpdateSet(exIdx, sIdx, 'isCompleted', e.target.checked)}
                            className="accent-red-600 rounded w-4 h-4"
                          />
                          <span>Done</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => onRemoveSet(exIdx, sIdx)}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-brand-ink p-1 cursor-pointer"
                          title="Remove set"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 border-t border-line flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-semibold text-ink transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="w-full sm:w-auto min-h-[42px] px-5 py-2 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {savingEdit ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditWorkoutModal;
