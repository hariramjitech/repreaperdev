import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Shield, ArrowRight } from 'lucide-react';
import { formatKg } from '../../../utils/formatters';

export function RecentRecordsSection({ personalRecords }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <section className="p-5 sm:p-6 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-brand text-base font-bold text-ink">
            Personal records
          </h2>
          <Link to="/workouts" className="text-xs text-ink-2 hover:text-ink flex items-center gap-1 font-medium transition-colors">
            <span>View all</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {personalRecords.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted border-t border-line">
            No personal records yet. Finish a workout to record your baseline PRs.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {personalRecords.slice(0, 4).map((pr) => (
              <div
                key={pr._id}
                className="p-3.5 rounded-lg bg-surface-2 border border-line"
              >
                <div className="text-xs text-ink-2 truncate font-medium">{pr.exerciseName}</div>
                <div className="font-mono text-lg font-bold text-ink mt-1 tabular-nums">
                  {formatKg(pr.value)}
                  {pr.reps > 1 && <span className="text-xs font-normal text-muted ml-1.5">× {pr.reps}</span>}
                </div>
                <span className="text-[11px] text-muted uppercase">
                  {pr.recordType?.replace('_', ' ') || '1RM estimate'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="p-5 sm:p-6 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)] flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Shield className="w-4 h-4 text-brand" />
            <h2 className="font-brand text-base font-bold text-ink">
              Competitions
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
            Enter open leaderboards or private gym events scored by total volume, reps, or DOTS with referee video review.
          </p>
        </div>

        <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
          <div className="text-xs text-ink-2">
            Public events open
          </div>
          <Link
            to="/competitions"
            className="min-h-[40px] px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0"
          >
            <span>Browse events</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default RecentRecordsSection;
