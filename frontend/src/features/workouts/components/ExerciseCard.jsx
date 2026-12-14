import React, { useMemo, useState } from 'react';
import { Dumbbell, Plus, Trash2, Disc, TrendingUp, Video } from 'lucide-react';
import SetRow from './SetRow';
import ExerciseDemoMedia from '../../exercises/components/ExerciseDemoMedia';
import InfoTooltip from '../../../components/shared/InfoTooltip';
import { getExerciseMetadata } from '../../../utils/exerciseFormatters';
import { formatVolume, formatWeight, getWeightUnitLabel } from '../../../utils/formatters';
import { computeSetVolumeKg } from '../utils/workoutCalculations';

export function ExerciseCard({
  exercise,
  exerciseIndex,
  preferredUnits = 'METRIC_KG',
  onUpdateSet,
  onToggleSetComplete,
  onAddSet,
  onRemoveSet,
  onRemoveExercise,
  onOpenPlates,
  onStartRestTimer,
  onToggleSides,
}) {
  const [showDemo, setShowDemo] = useState(false);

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

  const meta = getExerciseMetadata(exercise);
  const unitLabel = getWeightUnitLabel(preferredUnits);
  const isUnilateral = String(exercise.laterality || '').toUpperCase() === 'UNILATERAL';
  const sidesMultiplier = isUnilateral ? (exercise.sidesMultiplier === 1 ? 1 : 2) : 1;

  const exerciseVolumeKg = useMemo(() => {
    let vol = 0;
    for (const set of exercise.sets || []) {
      vol += computeSetVolumeKg(set, exercise, { excludeWarmup: true });
    }
    return Math.round(vol);
  }, [exercise]);

  const detailTags = [
    meta.exerciseType,
    meta.mechanics,
    meta.force,
    exercise.primaryMuscle,
  ].filter(Boolean);

  return (
    <div className="bg-surface border border-line rounded-xl overflow-hidden shadow-[var(--shadow-card)]">
      {/* Header */}
      <div className="p-3.5 sm:p-4 border-b border-line bg-surface-2 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {exercise.imageDemoUrl ? (
            <button
              type="button"
              onClick={() => setShowDemo((v) => !v)}
              title="Toggle form demo"
              className="w-10 h-10 rounded-lg border border-line overflow-hidden bg-surface shrink-0 cursor-pointer"
            >
              <img
                src={exercise.imageDemoUrl}
                alt=""
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </button>
          ) : (
            <div className="w-9 h-9 rounded-lg bg-surface border border-line flex items-center justify-center text-ink-2 shrink-0">
              <Dumbbell className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              {meta.exerciseCode && (
                <span className="px-1.5 py-0.5 rounded bg-surface border border-line text-[10px] font-mono font-semibold text-muted shrink-0">
                  {meta.exerciseCode}
                </span>
              )}
              <h3 className="text-sm sm:text-base font-semibold text-ink tracking-tight truncate">
                {exercise.canonicalName || exercise.name || 'Exercise'}
              </h3>
            </div>
            <p className="text-[11px] text-muted uppercase tracking-wide mt-0.5 truncate">
              {meta.equipment}
              {meta.movementPattern ? ` · ${meta.movementPattern}` : ''}
              {exerciseVolumeKg > 0 ? ` · ${formatVolume(exerciseVolumeKg, preferredUnits)}` : ''}
            </p>
            {detailTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 mt-1">
                {detailTags.map((tag, tagIdx) => (
                  <span
                    key={`${tag}-${tagIdx}`}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-surface border border-line text-ink-2 font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
          {isUnilateral && onToggleSides ? (
            <button
              type="button"
              onClick={() => onToggleSides(exerciseIndex)}
              title={
                sidesMultiplier === 2
                  ? 'Unilateral (2 sides): logged weight × reps × 2. Click to switch to 1 side.'
                  : 'Unilateral (1 side): logged weight × reps × 1. Click to switch to 2 sides.'
              }
              className={`min-h-[38px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                sidesMultiplier === 2
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-brand-ink'
                  : 'bg-surface hover:bg-surface-3 border-line text-ink-2 hover:text-ink'
              }`}
            >
              {sidesMultiplier === 2 ? '2 Sides (×2)' : '1-Side'}
            </button>
          ) : (
            <span className="px-2 py-1 rounded-md bg-surface border border-line text-[10px] font-medium text-muted">
              {isUnilateral ? 'Unilateral' : 'Bilateral'}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowDemo((v) => !v)}
            title="Show exercise image & video guide"
            className={`min-h-[38px] px-2.5 rounded-lg border flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer ${
              showDemo
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-brand-ink'
                : 'bg-surface hover:bg-surface-3 border-line text-ink-2 hover:text-ink'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Guide</span>
          </button>
          {estimated1RM > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface border border-line text-ink-2 text-xs font-semibold tabular-nums">
              <TrendingUp className="w-3.5 h-3.5 text-brand" />
              <span>Est. 1RM {formatWeight(estimated1RM, preferredUnits)}</span>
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
              <Disc className="w-4 h-4 text-ink-2" />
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

      {showDemo && (
        <div className="p-3 sm:p-4 border-b border-line bg-surface-2/60 space-y-3">
          <ExerciseDemoMedia exercise={exercise} compact />
          {Array.isArray(exercise.coachingCues) && exercise.coachingCues.length > 0 && (
            <ul className="space-y-1 text-xs text-ink-2 list-disc pl-4">
              {exercise.coachingCues.slice(0, 3).map((cue, idx) => (
                <li key={idx}>{cue}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Column Headers */}
      <div className="flex items-center gap-1.5 sm:gap-3 px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-medium text-muted border-b border-line bg-surface-2/40">
        <div className="w-10 text-center shrink-0 flex items-center justify-center gap-0.5">
          <span>Set</span>
          <InfoTooltip label="Explain set types" align="left">
            Tap a set badge to cycle: 1 = Working set, W = Warm-up (excluded from working volume &amp; XP), D = Drop set.
          </InfoTooltip>
        </div>
        <div className="w-20 text-center shrink-0 hidden sm:block">Prev</div>
        <div className="flex-1 min-w-[64px] text-center">Weight ({unitLabel})</div>
        <div className="flex-1 min-w-[56px] text-center">Reps</div>
        <div className="w-[68px] text-center shrink-0 hidden sm:flex items-center justify-center gap-0.5">
          <span>RPE</span>
          <InfoTooltip label="Explain RPE" align="right">
            RPE measures effort. 6-6.5 moderate, 7-7.5 hard, 8-8.5 very hard, 9-9.5 near maximum, 10 maximum effort.
          </InfoTooltip>
        </div>
        <div className="w-11 sm:w-12 text-center shrink-0">Done</div>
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
            preferredUnits={preferredUnits}
            onUpdateSet={onUpdateSet}
            onToggleComplete={onToggleSetComplete}
            onRemoveSet={onRemoveSet}
            onStartRestTimer={onStartRestTimer}
          />
        ))}
      </div>

      <div className="p-3 border-t border-line bg-surface-2/30 flex justify-center">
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
