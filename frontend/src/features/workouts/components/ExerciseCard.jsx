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
  // Live Epley 1RM Estimate from highest completed working set
  const estimated1RM = useMemo(() => {
    let best = 0;
    for (const set of exercise.sets || []) {
      if (set.isCompleted && set.type !== 'WARMUP' && set.weightKg > 0 && set.reps > 0) {
        // Epley formula: w * (1 + r / 30)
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
    <div className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] overflow-hidden">
      {/* Exercise Card Header */}
      <div className="p-3.5 sm:p-4 border-b border-[#2E2E2E] bg-[#1A1A1A] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-[8px] bg-[#E10600]/15 border border-[#E10600]/30 flex items-center justify-center text-[#E10600] shrink-0">
            <Dumbbell className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
              {exercise.canonicalName || exercise.name || 'Exercise'}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[4px] bg-[#0B0B0B] border border-[#2E2E2E] text-neutral-300">
                {exercise.equipmentRequired || exercise.equipment || 'BARBELL'}
              </span>
              {exercise.movementPattern && (
                <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-[4px] bg-[#0B0B0B] border border-[#2E2E2E] text-neutral-400">
                  {exercise.movementPattern}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls & Estimated 1RM */}
        <div className="flex items-center gap-2 shrink-0">
          {estimated1RM > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] bg-[#0B0B0B] border border-[#2E2E2E] text-amber-300 text-xs font-semibold tabular-nums">
              <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
              <span>1RM {estimated1RM}kg</span>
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
              title="Barbell Plate Calculator"
              className="min-h-[40px] px-2.5 rounded-[8px] bg-[#0B0B0B] hover:bg-[#292929] border border-[#2E2E2E] text-neutral-200 hover:text-white flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Disc className="w-4 h-4 text-[#E10600]" />
              <span className="hidden sm:inline">Plates</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onRemoveExercise(exerciseIndex)}
            title="Remove exercise"
            aria-label="Remove exercise"
            className="min-w-[40px] min-h-[40px] rounded-[8px] text-neutral-400 hover:text-red-400 hover:bg-red-950/30 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Set Table Column Headers */}
      <div className="flex items-center gap-1.5 sm:gap-3 px-3 sm:px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400 border-b border-[#2E2E2E] bg-[#0B0B0B]/50">
        <div className="w-8 text-center shrink-0">Set</div>
        <div className="w-14 sm:w-20 text-center shrink-0 hidden xs:block">Prev</div>
        <div className="flex-1 min-w-[68px] text-center">Weight (kg)</div>
        <div className="flex-1 min-w-[60px] text-center">Reps</div>
        <div className="w-14 text-center shrink-0 hidden sm:block">RPE</div>
        <div className="w-12 text-center shrink-0">Done</div>
        <div className="w-8 shrink-0" />
      </div>

      {/* Set Rows Collection */}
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

      {/* Add Set Footer Button */}
      <div className="p-3 border-t border-[#2E2E2E] bg-[#0B0B0B]/40 flex justify-center">
        <button
          type="button"
          onClick={() => onAddSet(exerciseIndex)}
          className="w-full sm:w-auto px-6 min-h-[44px] rounded-[8px] bg-[#0B0B0B] hover:bg-[#292929] border border-[#2E2E2E] text-white text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#E10600]" />
          <span>Add set</span>
        </button>
      </div>
    </div>
  );
}

export default ExerciseCard;
