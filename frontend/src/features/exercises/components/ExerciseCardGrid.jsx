import React from 'react';
import { Dumbbell, Plus, ArrowRight } from 'lucide-react';
import { Card, Button, EmptyState } from '../../../components/ui';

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
  onLoadMore,
}) {
  if (loading && page === 1) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Card key={i} className="space-y-3">
            <div className="h-5 skeleton w-3/4" />
            <div className="h-4 skeleton w-1/2" />
            <div className="h-8 skeleton mt-4" />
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
                <Plus className="w-4 h-4" />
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {filteredExercises.map((ex) => (
          <button
            type="button"
            key={ex._id}
            onClick={() => onSelectExercise(ex)}
            aria-label={`View details for ${ex.canonicalName || ex.name}`}
            className="text-left w-full reaper-card p-5 flex flex-col justify-between cursor-pointer group"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <h3 className="text-sm sm:text-base font-bold text-ink group-hover:text-brand transition-colors leading-snug">
                  {ex.canonicalName || ex.name}
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2 uppercase shrink-0">
                  {(ex.equipmentRequired || ex.equipment || '').replaceAll('_', ' ')}
                </span>
              </div>

              {Array.isArray(ex.aliases) && ex.aliases.length > 0 && (
                <p className="text-xs text-muted mb-2 truncate">
                  Also called: {ex.aliases.slice(0, 2).join(', ')}
                </p>
              )}

              <div className="flex items-center flex-wrap gap-2 mb-3">
                <span className="text-xs font-medium text-brand-ink">
                  {ex.primaryMuscle || ex.category}
                </span>
                <span className="text-muted">·</span>
                <span className="text-xs text-muted">
                  {ex.skillLevel || 'BEGINNER'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {ex.targetMuscleGroups?.slice(0, 3).map((m, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2"
                  >
                    {m}
                  </span>
                ))}
                {(ex.targetMuscleGroups?.length || 0) > 3 && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-2 border border-line text-muted">
                    +{ex.targetMuscleGroups.length - 3}
                  </span>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between text-xs font-medium text-ink-2 group-hover:text-ink transition-colors">
              <span>Form cues &amp; alternatives</span>
              <ArrowRight className="w-4 h-4 text-brand" />
            </div>
          </button>
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button variant="secondary" loading={loading} onClick={onLoadMore}>
            <span>{loading ? 'Loading...' : 'Load more'}</span>
            <ArrowRight className="w-4 h-4 text-brand" />
          </Button>
        </div>
      )}
    </div>
  );
}

export default ExerciseCardGrid;
