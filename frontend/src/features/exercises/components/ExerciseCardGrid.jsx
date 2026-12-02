import React from 'react';
import { Dumbbell, ArrowRight, Sparkles, ListPlus } from 'lucide-react';
import { Card, Button, EmptyState } from '../../../components/ui';
import {
  formatEnumLabel,
  normalizeTargetMuscleGroups,
} from '../../../utils/exerciseFormatters';

const SKILL_DOT_CLASS = {
  BEGINNER: 'bg-emerald-400',
  INTERMEDIATE: 'bg-amber-400',
  ADVANCED: 'bg-brand',
};

export function ExerciseCardGrid({
  loading,
  page,
  filteredExercises,
  searchQuery,
  discovering,
  hasMore,
  onDiscoverExercise,
  onResetFilters,
  onSelectExercise,
  onAddToRoutine,
  onLoadMore,
}) {
  if (loading && page === 1) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Card key={i} className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="h-5 skeleton w-3/5" />
              <div className="h-5 skeleton w-16" />
            </div>
            <div className="h-4 skeleton w-2/5" />
            <div className="flex gap-1.5 pt-1">
              <div className="h-6 skeleton w-20" />
              <div className="h-6 skeleton w-16" />
            </div>
            <div className="h-7 skeleton mt-3" />
          </Card>
        ))}
      </div>
    );
  }

  if (filteredExercises.length === 0) {
    return (
      <EmptyState
        icon={Dumbbell}
        title="No exercises found"
        description={
          searchQuery.trim().length >= 2
            ? `"${searchQuery.trim()}" isn't in the library yet. You can add it to the shared database.`
            : 'No exercises match your current filters.'
        }
        className="max-w-lg mx-auto"
        action={
          <div className="flex flex-wrap items-center justify-center gap-3">
            {searchQuery.trim().length >= 2 && (
              <Button loading={discovering} onClick={onDiscoverExercise}>
                <Sparkles className="w-4 h-4" />
                <span>Add &ldquo;{searchQuery.trim()}&rdquo;</span>
              </Button>
            )}
            <Button variant="secondary" onClick={onResetFilters}>
              Reset filters
            </Button>
          </div>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredExercises.map((ex) => {
          const muscleGroups = normalizeTargetMuscleGroups(ex);
          const skillKey = String(ex.skillLevel || 'BEGINNER').toUpperCase();
          const skillLabel = formatEnumLabel(skillKey, 'Beginner');
          const equipLabel = formatEnumLabel(
            ex.equipmentRequired || ex.equipment || '',
            'Bodyweight'
          );
          const movementLabel = ex.movementPattern
            ? formatEnumLabel(ex.movementPattern)
            : '';
          const cuesCount = Array.isArray(ex.coachingCues) ? ex.coachingCues.length : 0;

          return (
            <div
              key={ex._id}
              className="reaper-card p-4 sm:p-5 flex flex-col justify-between group"
            >
              <button
                type="button"
                onClick={() => onSelectExercise(ex)}
                aria-label={`View details for ${ex.canonicalName || ex.name}`}
                className="text-left w-full cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2.5 mb-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {ex.imageDemoUrl ? (
                      <img
                        src={ex.imageDemoUrl}
                        alt=""
                        loading="lazy"
                        className="w-11 h-11 rounded-lg object-cover border border-line bg-surface-2 shrink-0"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-muted shrink-0">
                        <Dumbbell className="w-4 h-4" />
                      </div>
                    )}
                    <h3 className="text-sm sm:text-base font-semibold text-ink group-hover:text-brand-ink transition-colors leading-snug line-clamp-2">
                      {ex.canonicalName || ex.name}
                    </h3>
                  </div>
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-surface-2 border border-line text-ink-2 shrink-0">
                    {equipLabel}
                  </span>
                </div>

                <div className="flex items-center flex-wrap gap-2 text-xs text-ink-2 mb-3.5">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink-2">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        SKILL_DOT_CLASS[skillKey] || 'bg-muted'
                      }`}
                    />
                    {skillLabel}
                  </span>
                  {movementLabel && (
                    <>
                      <span className="text-muted">·</span>
                      <span className="text-muted">{movementLabel}</span>
                    </>
                  )}
                </div>

                {muscleGroups.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {muscleGroups.slice(0, 3).map((item, idx) => (
                      <span
                        key={`${item.muscle}-${idx}`}
                        className={`text-[11px] px-2 py-0.5 rounded-md border ${
                          item.role === 'PRIMARY'
                            ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-brand-ink font-medium'
                            : 'bg-surface-2 border-line text-ink-2'
                        }`}
                      >
                        {item.muscle}
                      </span>
                    ))}
                    {muscleGroups.length > 3 && (
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-surface-2 border border-line text-muted tabular-nums">
                        +{muscleGroups.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </button>

              <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectExercise(ex)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink transition-colors cursor-pointer min-h-[32px]"
                >
                  <span>
                    {cuesCount > 0
                      ? `${cuesCount} form ${cuesCount === 1 ? 'cue' : 'cues'}`
                      : 'Form cues'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-muted group-hover:text-brand group-hover:translate-x-0.5 transition-all" />
                </button>

                {onAddToRoutine && (
                  <button
                    type="button"
                    onClick={() => onAddToRoutine(ex)}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-surface-2 hover:bg-brand text-ink-2 hover:text-white border border-line hover:border-transparent text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                    <span>Add to routine</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button variant="secondary" loading={loading} onClick={onLoadMore}>
            <span>{loading ? 'Loading...' : 'Load more'}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

export default ExerciseCardGrid;
