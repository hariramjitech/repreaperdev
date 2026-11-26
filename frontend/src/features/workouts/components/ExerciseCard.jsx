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
    <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl overflow-hidden shadow-xl transition-all duration-200">
      {/* Exercise Card Header */}
      <div className="p-3.5 sm:p-4 border-b border-white/5 bg-[#121212]/80 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-red-950/40 border border-red-500/20 flex items-center justify-center text-[#E10600] shrink-0">
            <Dumbbell className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white tracking-wide truncate">
              {exercise.canonicalName || exercise.name || 'Exercise'}
            </h3>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">
                {exercise.equipmentRequired || exercise.equipment || 'BARBELL'}
              </span>
              {exercise.movementPattern && (
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-neutral-900 border border-white/5 text-neutral-400">
                  {exercise.movementPattern}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls & Estimated 1RM */}
        <div className="flex items-center gap-2 shrink-0">
          {estimated1RM > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/40 border border-amber-500/20 text-amber-300 font-mono text-xs font-bold">
              <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
              <span>Est. 1RM: {estimated1RM}kg</span>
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
              className="h-8 px-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center gap-1.5 font-mono text-xs transition-colors cursor-pointer"
            >
              <Disc className="w-3.5 h-3.5 text-red-500" />
              <span className="hidden sm:inline">Plates</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onRemoveExercise(exerciseIndex)}
            title="Remove exercise"
            className="w-8 h-8 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-950/30 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Set Table Column Headers */}
      <div className="flex items-center gap-1.5 sm:gap-3 px-3.5 py-2.5 text-xs font-medium text-neutral-400 border-b border-white/5 bg-neutral-950/40">
        <div className="w-8 text-center shrink-0">Set</div>
        <div className="w-16 sm:w-20 text-center shrink-0">Prev</div>
        <div className="flex-1 min-w-[68px] text-center">Weight</div>
        <div className="flex-1 min-w-[60px] text-center">Reps</div>
        <div className="w-12 sm:w-14 text-center shrink-0 hidden sm:block">RPE</div>
        <div className="min-w-[48px] w-12 text-center shrink-0">Done</div>
        <div className="w-7 shrink-0" />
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
      <div className="p-3 border-t border-white/5 bg-[#0B0B0B]/40 flex justify-center">
        <button
          type="button"
          onClick={() => onAddSet(exerciseIndex)}
          className="w-full sm:w-auto px-6 min-h-[44px] rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-white/10 hover:border-white/20 text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
        >
          <Plus className="w-4 h-4 text-[#E10600]" />
          <span>Add Set</span>
        </button>
      </div>
    </div>
  );
}

export default ExerciseCard;
