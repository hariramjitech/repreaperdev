import React from 'react';
import { Clock, Edit3, Play, Save, Trash2 } from 'lucide-react';
import { getRoutineExercises } from '../../utils/routineSessionDate';

export function RoutineCard({
  routine,
  variant = 'owned',
  loadingExercises,
  deletingRoutineId,
  savingDraft,
  onEdit,
  onDelete,
  onSaveTemplate,
  onStart,
}) {
  const exercises = getRoutineExercises(routine);
  const isTemplateCard = variant === 'template';

  return (
    <div className="bg-surface border border-line hover:border-line-strong rounded-xl p-5 flex flex-col justify-between transition-colors group shadow-[var(--shadow-card)]">
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-start gap-1.5 min-w-0">
            <h3 className="text-base font-bold text-ink group-hover:text-brand transition-colors">
              {routine.name}
            </h3>
            {!isTemplateCard && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(routine)}
                  disabled={loadingExercises}
                  aria-label={`Edit ${routine.name}`}
                  title="Edit routine"
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-muted hover:text-ink hover:bg-surface-2 disabled:opacity-50 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                {!routine.isTemplate && (
                  <button
                    type="button"
                    onClick={() => onDelete(routine)}
                    disabled={deletingRoutineId === routine._id}
                    aria-label={`Delete ${routine.name}`}
                    title="Delete routine"
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-muted hover:text-brand-ink hover:bg-surface-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
          {isTemplateCard ? (
            <span className="text-[11px] px-2 py-0.5 rounded bg-surface-2 border border-line text-muted shrink-0">
              Template
            </span>
          ) : (
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-2 border border-line text-muted shrink-0 flex items-center gap-1">
              <Clock className="w-3 h-3 text-brand" />
              {routine.estimatedDurationMinutes ? `${routine.estimatedDurationMinutes}m` : '45m'}
            </span>
          )}
        </div>

        <p className="text-xs text-ink-2 line-clamp-2 mb-4 leading-relaxed">
          {routine.description || (isTemplateCard ? 'Shared training template.' : 'Custom workout routine.')}
        </p>

        <div className="space-y-1.5 mb-5 bg-surface-2 p-3 rounded-lg border border-line">
          <div className="text-xs text-muted font-medium mb-1 flex items-center justify-between">
            <span>Exercises</span>
            <span>{exercises.length}</span>
          </div>
          {exercises.slice(0, 4).map((ex, i) => (
            <div
              key={i}
              className="text-xs text-ink flex items-center justify-between py-1 border-b border-line last:border-b-0"
            >
              <span className="truncate pr-2">{ex.exerciseName || ex.canonicalName || 'Exercise'}</span>
              <span className="font-mono text-[11px] text-muted shrink-0">
                {ex.targetSets}×{ex.targetRepsMin || 8}
              </span>
            </div>
          ))}
          {!isTemplateCard && exercises.length > 4 && (
            <div className="text-xs text-muted pt-1 font-mono">
              +{exercises.length - 4} more
            </div>
          )}
        </div>
      </div>

      {!isTemplateCard && Array.isArray(routine.schedule) && routine.schedule.filter((d) => !d.isRestDay).length > 1 && (
        <div className="mb-3 space-y-1.5">
          <div className="text-xs font-medium text-muted">Days:</div>
          <div className="flex flex-wrap gap-1.5">
            {routine.schedule.filter((d) => !d.isRestDay).map((day) => (
              <button
                key={day.dayNumber}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onStart(routine, day.dayNumber);
                }}
                className="px-2.5 py-1 rounded-md bg-surface-2 hover:bg-brand border border-line text-ink-2 hover:text-white font-mono text-[11px] font-medium transition-colors cursor-pointer"
              >
                Day {day.dayNumber}: {day.dayName || `Day ${day.dayNumber}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {isTemplateCard ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onSaveTemplate(routine)}
            disabled={savingDraft}
            className="flex-1 min-h-[40px] px-3 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {savingDraft ? 'Saving...' : 'Save routine'}
          </button>
          <button
            type="button"
            onClick={() => onStart(routine)}
            aria-label={`Start ${routine.name}`}
            title="Start template"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-line bg-surface-2 hover:bg-surface-3 text-ink cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
          </button>
        </div>
      ) : (
        <button
          onClick={() => onStart(routine)}
          className="w-full min-h-[42px] px-4 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Start routine</span>
        </button>
      )}
    </div>
  );
}

export default RoutineCard;
