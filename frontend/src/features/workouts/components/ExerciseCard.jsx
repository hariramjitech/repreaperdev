import React, { useMemo } from 'react';
import { Dumbbell, Plus, Trash2, Disc, TrendingUp } from 'lucide-react';
import SetRow from './SetRow';

export function ExerciseCard({
  exercise,
  exerciseIndex,
  onUpdateSet,
  onToggleSetComplete,
  onAddSet,
  onRemoveSet,
  onRemoveExercise,
  onOpenPlates,
  onStartRestTimer,
}) {
  const estimated1RM = useMemo(() => {
    let best = 0;
    for (const set of exercise.sets || []) {
      if (set.isCompleted && set.type !== 'WARMUP' && set.weightKg > 0 && set.reps > 0) {
        const epley = Math.round(set.weightKg * (1 + set.reps / 30) * 10) / 10;
        if (epley > best) best = epley;
      }
    }
    return best;
  }, [exercise.sets]);

  const isBarbell =
    (exercise.equipment || exercise.equipmentRequired || '').toUpperCase().includes('BARBELL') ||
    (exercise.canonicalName || exercise.name || '').toLowerCase().includes('barbell');

  return (
    <div className="bg-surface border border-line rounded-xl overflow-hidden shadow-[var(--shadow-card)]">
      {/* Header */}
      <div className="p-3.5 sm:p-4 border-b border-line bg-surface-2 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-lg rr-alert-danger flex items-center justify-center shrink-0">
            <Dumbbell className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-ink tracking-tight truncate">
              {exercise.canonicalName || exercise.name || 'Exercise'}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface border border-line text-ink-2">
                {(exercise.equipmentRequired || exercise.equipment || 'BARBELL').replaceAll('_', ' ')}
              </span>
              {exercise.movementPattern && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface border border-line text-muted">
                  {exercise.movementPattern.replaceAll('_', ' ')}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {estimated1RM > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg rr-alert-warn text-xs font-semibold tabular-nums">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Est. 1RM {estimated1RM}kg</span>
            </div>
          )}

          {isBarbell && onOpenPlates && (
            <button
              type="button"
              onClick={() => {
                const highestWeight = Math.max(
                  ...((exercise.sets || []).map((s) => Number(s.weightKg) || 0)),
                  60
                );
                onOpenPlates(highestWeight);
              }}
              title="Plate Calculator"
              className="min-h-[38px] px-2.5 rounded-lg bg-surface hover:bg-surface-3 border border-line text-ink-2 hover:text-ink flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
            >
              <Disc className="w-4 h-4 text-brand" />
              <span className="hidden sm:inline">Plates</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onRemoveExercise(exerciseIndex)}
            title="Remove exercise"
            aria-label="Remove exercise"
            className="min-w-[38px] min-h-[38px] rounded-lg text-muted hover:text-brand-ink hover:bg-surface-3 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Column Headers */}
      <div className="flex items-center gap-1.5 sm:gap-3 px-3 sm:px-4 py-2 text-xs font-medium text-muted border-b border-line bg-surface-2/50">
        <div className="w-8 text-center shrink-0">Set</div>
        <div className="w-14 sm:w-20 text-center shrink-0 hidden xs:block">Prev</div>
        <div className="flex-1 min-w-[68px] text-center">Weight (kg)</div>
        <div className="flex-1 min-w-[60px] text-center">Reps</div>
        <div className="w-14 text-center shrink-0 hidden sm:block">RPE</div>
        <div className="w-12 text-center shrink-0">Done</div>
        <div className="w-8 shrink-0" />
      </div>

      {/* Sets */}
      <div className="p-2 sm:p-3 space-y-2">
        {(exercise.sets || []).map((set, setIndex) => (
          <SetRow
            key={set.id || `set-${exerciseIndex}-${setIndex}`}
            set={set}
            setIndex={setIndex}
            exerciseIndex={exerciseIndex}
            onUpdateSet={onUpdateSet}
            onToggleComplete={onToggleSetComplete}
            onRemoveSet={onRemoveSet}
            onStartRestTimer={onStartRestTimer}
          />
        ))}
      </div>

      <div className="p-3 border-t border-line bg-surface-2/40 flex justify-center">
        <button
          type="button"
          onClick={() => onAddSet(exerciseIndex)}
          className="w-full sm:w-auto px-5 min-h-[40px] rounded-lg bg-surface hover:bg-surface-2 border border-line text-ink text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 text-brand" />
          <span>Add set</span>
        </button>
      </div>
    </div>
  );
}

export default ExerciseCard;
