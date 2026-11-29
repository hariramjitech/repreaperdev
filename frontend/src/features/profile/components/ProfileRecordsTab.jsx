import React from 'react';
import { Trophy, Dumbbell, ArrowRight } from 'lucide-react';

export function ProfileRecordsTab({ personalRecords, onGoWorkouts }) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-brand font-bold text-ink flex items-center gap-2">
            <Trophy className="w-4 h-4 text-brand" />
            Personal records
          </h3>
          <p className="text-xs text-ink-2">
            Best estimated 1RMs and benchmark sets across your logged workouts.
          </p>
        </div>
        <button
          onClick={onGoWorkouts}
          className="text-xs text-ink-2 hover:text-ink flex items-center gap-1 cursor-pointer"
        >
          <span>Workouts</span>
          <ArrowRight className="w-3.5 h-3.5 text-brand" />
        </button>
      </div>

      {personalRecords.length === 0 ? (
        <div className="p-8 rounded-xl bg-surface border border-line text-center space-y-3">
          <Dumbbell className="w-8 h-8 text-muted mx-auto" />
          <h4 className="font-brand font-bold text-ink text-base">No records yet</h4>
          <p className="text-xs text-ink-2 max-w-sm mx-auto">
            Complete a workout to start tracking your personal records.
          </p>
          <button
            onClick={onGoWorkouts}
            className="px-4 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Go to workouts
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {personalRecords.map((rec) => {
            const metricLabel = (rec.recordType || rec.metricType || 'MAX_WEIGHT').replaceAll('_', ' ');
            const recordVal = rec.value ?? rec.metricValue;
            return (
              <div
                key={rec._id || `${rec.exerciseId}-${metricLabel}`}
                className="p-4 sm:p-5 rounded-xl bg-surface border border-line space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-brand-ink">
                    {metricLabel}
                  </span>
                  <span className="text-xs font-mono text-muted">
                    {rec.achievedAt ? new Date(rec.achievedAt).toLocaleDateString() : ''}
                  </span>
                </div>

                <h4 className="text-sm font-semibold text-ink">
                  {rec.exerciseName || rec.exerciseId?.canonicalName || 'Exercise'}
                </h4>

                <div className="flex items-baseline gap-2 pt-2 border-t border-line">
                  <span className="text-xl font-mono font-bold text-ink">
                    {recordVal ?? '--'} {rec.unit || 'kg'}
                  </span>
                  {Number(recordVal) > 0 && (
                    <span className="text-xs font-mono text-muted">
                      ({Math.round(Number(recordVal) * 2.20462)} lbs)
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ProfileRecordsTab;
