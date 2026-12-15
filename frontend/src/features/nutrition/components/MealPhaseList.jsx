import React from 'react';
import { Link } from 'react-router-dom';
import { Utensils, Plus, Trash2, Pencil, Target, BookmarkPlus } from 'lucide-react';
import { formatEntryMeasure } from '../utils/portionMeasure';

const roundMacro = (val) => Math.round((Number(val) || 0) * 10) / 10;

export function MealPhaseList({
  mealPhases,
  meals,
  recommendedTargets,
  isMinor,
  hasProfileWeight,
  isSaving,
  onApplyRecommendation,
  onClearDay,
  onOpenPhaseModal,
  onEditFood,
  onRemoveFood,
  onSavePhaseTemplate,
}) {
  const hasAnyMeals = Object.values(meals).some((items) => items && items.length > 0);

  return (
    <>
      {recommendedTargets && (
        <section className="bg-surface border border-line rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[var(--shadow-card)]">
          <div>
            <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Target className="w-4 h-4 text-brand" />
              Suggested daily targets
            </h2>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-ink-2 tabular-nums">
              <span><strong className="text-ink">{recommendedTargets.calories}</strong> kcal</span>
              <span>
                <strong className="text-ink">{recommendedTargets.protein} g</strong> protein
                {recommendedTargets.weightKg
                  ? ` (${(recommendedTargets.protein / recommendedTargets.weightKg).toFixed(1)} g/kg)`
                  : ''}
              </span>
              <span><strong className="text-ink">{recommendedTargets.carbs} g</strong> carbs</span>
              <span><strong className="text-ink">{recommendedTargets.fat} g</strong> fat</span>
              <span><strong className="text-ink">{recommendedTargets.waterMl} ml</strong> water</span>
            </div>
            <p className="text-xs text-muted mt-1">{recommendedTargets.note}</p>
          </div>
          <button
            type="button"
            onClick={() => onApplyRecommendation(recommendedTargets)}
            disabled={isSaving}
            className="min-h-[40px] px-4 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-50 text-xs font-semibold text-white transition-colors shrink-0 cursor-pointer"
          >
            Apply suggestion
          </button>
        </section>
      )}

      {isMinor && (
        <section className="bg-surface border border-line rounded-xl p-4 text-sm text-ink-2">
          Personalized calorie suggestions are disabled for athletes under 18. Ask a parent or qualified health professional for nutrition guidance.
        </section>
      )}

      {!hasProfileWeight && !isMinor && (
        <section className="bg-surface border border-line rounded-xl p-4 text-sm text-ink-2">
          Add your current weight to get a personalized calorie, protein, and hydration suggestion.{' '}
          <Link to="/profile" className="font-semibold text-brand-ink hover:underline underline-offset-2">
            Update your profile
          </Link>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <Utensils className="w-4 h-4 text-muted" />
            <span>Meals</span>
          </h2>
          <div className="flex items-center gap-3">
            {hasAnyMeals && (
              <button
                type="button"
                onClick={onClearDay}
                disabled={isSaving}
                className="px-3 py-1 rounded-lg bg-surface-2 hover:bg-brand text-ink-2 hover:text-white border border-line hover:border-transparent text-xs font-medium transition-colors cursor-pointer"
              >
                Clear day
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3.5">
          {mealPhases.map((phase) => {
            const entries = meals[phase.id] || [];
            const phaseCalories = Math.round(entries.reduce((acc, item) => acc + Number(item.calories || 0), 0));
            const phaseProtein = roundMacro(entries.reduce((acc, item) => acc + Number(item.protein || 0), 0));
            const phaseCarbs = roundMacro(entries.reduce((acc, item) => acc + Number(item.carbs || 0), 0));
            const phaseFat = roundMacro(entries.reduce((acc, item) => acc + Number(item.fat || 0), 0));

            return (
              <div
                key={phase.id}
                className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 shadow-[var(--shadow-card)]"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
                  <div>
                    <h3 className="font-semibold text-ink text-sm sm:text-base">{phase.name}</h3>
                    <p className="text-xs text-muted mt-0.5">{phase.subtitle}</p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto mt-1 sm:mt-0">
                    <div className="text-left sm:text-right text-xs text-ink-2 tabular-nums">
                      <span className="font-semibold text-ink">{phaseCalories} kcal</span>
                      <span className="text-muted mx-1.5">·</span>
                      <span>{phaseProtein}P</span>
                      <span className="text-muted mx-1">·</span>
                      <span>{phaseCarbs}C</span>
                      <span className="text-muted mx-1">·</span>
                      <span>{phaseFat}F</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {entries.length > 0 && onSavePhaseTemplate && (
                        <button
                          type="button"
                          onClick={() => onSavePhaseTemplate(phase, entries)}
                          disabled={isSaving}
                          title={`Save ${phase.name} as reusable meal template`}
                          className="min-h-[36px] px-2.5 py-1.5 bg-surface-2 hover:bg-surface-3 border border-line text-ink-2 hover:text-ink rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5 text-brand" />
                          <span className="hidden sm:inline">Save meal</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenPhaseModal(phase.id)}
                        disabled={isSaving}
                        className="min-h-[36px] px-3 py-1.5 bg-surface-2 hover:bg-brand hover:text-white border border-line hover:border-transparent text-ink rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add food</span>
                      </button>
                    </div>
                  </div>
                </div>

                {entries.length === 0 ? (
                  <div className="text-center py-3 text-xs text-muted">
                    No foods logged yet.
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {entries.map((item) => (
                      <div
                        key={item.entryId}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-ink truncate">{item.name}</div>
                          <div className="text-xs text-muted tabular-nums">
                            {formatEntryMeasure(item)} · {item.calories} kcal ({item.protein}g P · {item.carbs}g C · {item.fat}g F)
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onEditFood(item)}
                            disabled={isSaving}
                            title="Edit entry"
                            aria-label={`Edit ${item.name}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-lg transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveFood(item.entryId)}
                            disabled={isSaving}
                            title="Remove entry"
                            aria-label={`Remove ${item.name}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-brand-ink hover:bg-surface-2 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-xs text-muted pt-1">
          Protein targets use ~1.8 g/kg bodyweight. Nutrition estimates are informational and not medical advice.
        </p>
      </section>
    </>
  );
}

export default MealPhaseList;
