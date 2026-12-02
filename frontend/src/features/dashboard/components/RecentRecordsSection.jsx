import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { formatKg } from '../../../utils/formatters';

export function RecentRecordsSection({ personalRecords }) {
  return (
    <section className="p-5 sm:p-6 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Personal records
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Top benchmark lifts tracked from your completed workouts.
          </p>
        </div>
        <Link
          to="/overload"
          className="text-xs text-ink-2 hover:text-ink inline-flex items-center gap-1 font-medium transition-colors shrink-0"
        >
          <span>Progress</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {personalRecords.length === 0 ? (
        <div className="py-6 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-muted">
            No personal records yet. Finish a workout to record your baseline PRs.
          </p>
          <Link
            to="/workouts"
            className="text-xs font-semibold text-ink hover:text-brand-ink transition-colors shrink-0"
          >
            Go to workouts →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {personalRecords.slice(0, 4).map((pr) => (
            <div
              key={pr._id}
              className="p-3.5 rounded-xl bg-surface-2 border border-line hover:border-line-strong transition-colors"
            >
              <div className="text-xs text-ink-2 truncate font-medium">{pr.exerciseName}</div>
              <div className="text-lg font-bold text-ink mt-1 tabular-nums">
                {formatKg(pr.value)}
                {pr.reps > 1 && <span className="text-xs font-normal text-muted ml-1.5">× {pr.reps}</span>}
              </div>
              <span className="inline-block mt-1 text-[10px] font-semibold tracking-wider px-1.5 py-0.5 rounded bg-surface border border-line text-muted uppercase">
                {pr.recordType?.replace('_', ' ') || '1RM estimate'}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default RecentRecordsSection;
