import React from 'react';
import { Calendar, ChevronRight, Edit3, Play, Trash2 } from 'lucide-react';
import {
  formatDate,
  formatDuration,
  formatNumber,
  formatVolume,
} from '../../../../utils/formatters';
import { useAuthContext } from '../../../auth/context/useAuthContext';
import { getWorkoutRewardDisplay } from '../../utils/workoutCalculations';

export function RoutineHistoryList({ history, onNavigate, onStartEmpty, onDeleteWorkout }) {
  const { profile } = useAuthContext();
  const preferredUnits = profile?.preferredUnits || 'METRIC_KG';

  if (history.length === 0) {
    return (
      <div className="text-center py-14 bg-surface border border-line rounded-xl p-8 max-w-lg mx-auto">
        <Calendar className="w-10 h-10 text-muted mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-ink mb-2">No workouts logged yet</h3>
        <p className="text-sm text-ink-2 mb-6 leading-relaxed">
          Complete a workout to see it in your history.
        </p>
        <button
          type="button"
          onClick={onStartEmpty}
          className="min-h-[42px] px-5 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Start workout
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {history.map((item) => {
        const isInProgress = item.status === 'IN_PROGRESS';
        const reward = getWorkoutRewardDisplay(item);
        const totalExercises = item.totalExercises ?? item.exercises?.length ?? 0;
        const totalSets =
          item.totalSetsCount ??
          item.completedSetsCount ??
          (item.exercises?.reduce((acc, e) => acc + (e.sets?.length || 0), 0) || 0);
        const totalReps = item.totalReps ?? item.sessionMeta?.totalReps ?? 0;
        const muscles = Array.isArray(item.musclesWorked) ? item.musclesWorked : [];
        const equipment = Array.isArray(item.equipmentUsed) ? item.equipmentUsed : [];

        return (
          <div
            key={item._id}
            onClick={() =>
              onNavigate(isInProgress ? `/workouts/active?id=${item._id}` : `/workouts/${item._id}`)
            }
            className="bg-surface border border-line hover:border-line-strong rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-colors shadow-[var(--shadow-card)]"
          >
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-semibold text-ink">
                  {item.title || 'Workout'}
                </h3>
                {isInProgress ? (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-brand/10 border border-brand/30 text-brand-ink">
                    In progress
                  </span>
                ) : (
                  <span className="text-[11px] px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2 font-medium tabular-nums">
                    {reward.xpCapReached && reward.value === 0
                      ? 'Cap reached'
                      : `+${formatNumber(reward.value)} ${reward.shortLabel}`}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-2 tabular-nums">
                <span>{formatDate(item.createdAt || item.startedAt)}</span>
                <span className="text-muted">·</span>
                <span>
                  Volume: <strong className="text-ink font-semibold">{formatVolume(item.totalVolumeKg, preferredUnits)}</strong>
                </span>
                <span className="text-muted">·</span>
                <span>
                  Exercises: <strong className="text-ink font-semibold">{totalExercises}</strong>
                </span>
                <span className="text-muted">·</span>
                <span>
                  Sets: <strong className="text-ink font-semibold">{totalSets}</strong>
                  {totalReps > 0 && (
                    <span className="text-muted"> ({formatNumber(totalReps)} reps)</span>
                  )}
                </span>
                <span className="text-muted">·</span>
                <span>
                  Duration:{' '}
                  <strong className="text-ink font-semibold">
                    {Number.isFinite(item.durationSeconds)
                      ? formatDuration(item.durationSeconds)
                      : '—'}
                  </strong>
                </span>
              </div>

              {(muscles.length > 0 || equipment.length > 0) && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {muscles.slice(0, 3).map((m) => (
                    <span
                      key={m}
                      className="px-2 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink font-medium"
                    >
                      {m}
                    </span>
                  ))}
                  {muscles.length > 3 && (
                    <span className="text-muted">+{muscles.length - 3}</span>
                  )}
                  {equipment.slice(0, 2).map((eq) => (
                    <span
                      key={eq}
                      className="px-2 py-0.5 rounded bg-surface-2 border border-line text-muted uppercase"
                    >
                      {String(eq).replaceAll('_', ' ')}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              {isInProgress ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate(`/workouts/active?id=${item._id}`);
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Resume</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate(`/workouts/${item._id}`);
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-ink-2" />
                  <span>View</span>
                </button>
              )}

              <button
                type="button"
                onClick={(e) => onDeleteWorkout(e, item)}
                title="Delete workout"
                aria-label="Delete workout"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center p-2 bg-surface-2 hover:bg-surface-3 border border-line text-muted hover:text-brand-ink rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <div className="hidden sm:flex items-center pl-1">
                <ChevronRight className="w-4 h-4 text-muted" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default RoutineHistoryList;
