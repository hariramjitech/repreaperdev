import React, { useState } from 'react';
import { Plus, Trash2, X, Search } from 'lucide-react';
import ExercisePickerModal from '../ExercisePickerModal';

export function EditRoutineModal({
  editDraft,
  setEditDraft,
  exercisesList,
  savingEdit,
  error,
  onClose,
  onSave,
  onUpdateDay,
  onUpdateExercise,
  onAddDay,
  onRemoveDay,
  onAddExercise,
}) {
  const [pickerTarget, setPickerTarget] = useState(null); // { dayIndex, exerciseIndex?: number }
  if (!editDraft) return null;

  return (
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
      <div className="rr-modal w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-semibold text-ink">Edit routine</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={savingEdit}
            aria-label="Close editor"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSave} className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {error && (
            <div className="p-3 rounded-lg rr-alert-danger text-xs">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-ink-2">
              Routine name
              <input
                required
                minLength={2}
                maxLength={80}
                value={editDraft.name}
                onChange={(event) => setEditDraft((current) => ({ ...current, name: event.target.value }))}
                className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-2">
              Description
              <input
                maxLength={500}
                value={editDraft.description}
                onChange={(event) => setEditDraft((current) => ({ ...current, description: event.target.value }))}
                className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
              />
            </label>
          </div>

          <div className="space-y-4">
            {editDraft.schedule.map((day, dayIndex) => (
              <section key={day.dayNumber} className="rounded-xl border border-line bg-surface-2 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    aria-label={`Day ${day.dayNumber} name`}
                    required
                    maxLength={60}
                    value={day.dayName}
                    onChange={(event) => onUpdateDay(dayIndex, { dayName: event.target.value })}
                    className="flex-1 min-h-[40px] bg-input border border-line-strong rounded-lg px-3 text-sm text-ink focus:outline-none focus:border-brand"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveDay(dayIndex)}
                    disabled={editDraft.schedule.length <= 1}
                    aria-label={`Remove ${day.dayName}`}
                    title="Remove day"
                    className="min-h-[40px] min-w-[40px] rounded-lg text-muted hover:text-brand-ink disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 mx-auto" />
                  </button>
                </div>

                <div className="space-y-2">
                  {day.exercises.map((exercise, exerciseIndex) => (
                    <div key={`${day.dayNumber}-${exerciseIndex}`} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
                      <button
                        type="button"
                        onClick={() => setPickerTarget({ dayIndex, exerciseIndex })}
                        title="Click to change exercise"
                        className="col-span-2 sm:col-span-2 min-h-[40px] bg-input border border-line-strong hover:border-brand rounded-lg px-2.5 text-xs text-ink text-left flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="truncate font-medium">
                          {exercise.exerciseName ||
                            exercisesList.find((item) => String(item._id) === exercise.exerciseId)?.canonicalName ||
                            'Select Exercise'}
                        </span>
                        <Search className="w-3.5 h-3.5 text-muted shrink-0" />
                      </button>
                      <input
                        aria-label="Sets"
                        type="number"
                        min="1"
                        max="12"
                        value={exercise.targetSets ?? ''}
                        onChange={(event) => {
                          const raw = event.target.value;
                          onUpdateExercise(dayIndex, exerciseIndex, {
                            targetSets: raw === '' ? '' : Math.max(1, Math.min(12, Number(raw) || 1)),
                          });
                        }}
                        onBlur={() => {
                          if (!exercise.targetSets || Number(exercise.targetSets) < 1) {
                            onUpdateExercise(dayIndex, exerciseIndex, { targetSets: 3 });
                          }
                        }}
                        className="min-h-[40px] bg-input border border-line-strong rounded-lg px-2 text-xs text-ink"
                      />
                      <input
                        aria-label="Minimum reps"
                        type="number"
                        min="1"
                        max="100"
                        value={exercise.targetRepsMin ?? ''}
                        onChange={(event) => {
                          const raw = event.target.value;
                          onUpdateExercise(dayIndex, exerciseIndex, {
                            targetRepsMin: raw === '' ? '' : Math.max(1, Math.min(100, Number(raw) || 1)),
                          });
                        }}
                        onBlur={() => {
                          if (!exercise.targetRepsMin || Number(exercise.targetRepsMin) < 1) {
                            onUpdateExercise(dayIndex, exerciseIndex, { targetRepsMin: 8 });
                          }
                        }}
                        className="min-h-[40px] bg-input border border-line-strong rounded-lg px-2 text-xs text-ink"
                      />
                      <input
                        aria-label="Maximum reps"
                        type="number"
                        min="1"
                        max="100"
                        value={exercise.targetRepsMax ?? ''}
                        onChange={(event) => {
                          const raw = event.target.value;
                          onUpdateExercise(dayIndex, exerciseIndex, {
                            targetRepsMax: raw === '' ? '' : Math.max(1, Math.min(100, Number(raw) || 1)),
                          });
                        }}
                        onBlur={() => {
                          const minReps = Math.max(1, Number(exercise.targetRepsMin) || 1);
                          if (!exercise.targetRepsMax || Number(exercise.targetRepsMax) < minReps) {
                            onUpdateExercise(dayIndex, exerciseIndex, { targetRepsMax: Math.max(12, minReps) });
                          }
                        }}
                        className="min-h-[40px] bg-input border border-line-strong rounded-lg px-2 text-xs text-ink"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDay(dayIndex, {
                            exercises: day.exercises
                              .filter((_, index) => index !== exerciseIndex)
                              .map((item, index) => ({ ...item, orderIndex: index })),
                          })
                        }
                        aria-label={`Remove ${exercise.exerciseName}`}
                        title="Remove exercise"
                        className="min-h-[40px] min-w-[40px] rounded-lg text-muted hover:text-brand-ink cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 mx-auto" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => setPickerTarget({ dayIndex })}
                    className="min-h-[38px] px-3 rounded-lg border border-line bg-surface text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add exercise
                  </button>
                </div>
              </section>
            ))}

            <button
              type="button"
              onClick={onAddDay}
              disabled={editDraft.schedule.length >= 7}
              className="min-h-[40px] px-3 rounded-lg border border-line bg-surface-2 text-xs font-medium text-ink-2 hover:text-ink disabled:opacity-40 flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add day
            </button>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={savingEdit}
              className="min-h-[42px] px-4 rounded-lg border border-line bg-surface-2 text-xs font-semibold text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="min-h-[42px] px-5 rounded-lg bg-brand hover:bg-brand-hover text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              {savingEdit ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>

      <ExercisePickerModal
        isOpen={Boolean(pickerTarget)}
        onClose={() => setPickerTarget(null)}
        onSelectExercise={(selected) => {
          if (!pickerTarget) return;
          if (typeof pickerTarget.exerciseIndex === 'number') {
            onUpdateExercise(pickerTarget.dayIndex, pickerTarget.exerciseIndex, {
              exerciseId: String(selected._id || selected.id),
              exerciseName: selected.canonicalName || selected.name || 'Exercise',
            });
          } else {
            onAddExercise(pickerTarget.dayIndex, selected);
          }
          setPickerTarget(null);
        }}
      />
    </div>
  );
}

export default EditRoutineModal;
