import React from 'react';
import { Link } from 'react-router-dom';
import { Utensils, Plus, Trash2, Target, AlertCircle } from 'lucide-react';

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
  onRemoveFood,
}) {
  const hasAnyMeals = Object.values(meals).some((items) => items && items.length > 0);

  return (
    <>
      {recommendedTargets && (
        <section className="bg-surface border border-line rounded-[12px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-ink flex items-center gap-2">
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
            className="min-h-[40px] px-4 rounded-[9px] bg-brand hover:bg-brand-hover disabled:opacity-50 text-xs font-semibold text-white transition-colors shrink-0 cursor-pointer"
          >
            Apply suggestion
          </button>
        </section>
      )}

      {isMinor && (
        <section className="bg-surface border border-line rounded-[12px] p-4 text-sm text-ink-2">
          Personalized calorie suggestions are disabled for athletes under 18. Ask a parent or qualified health professional for nutrition guidance.
        </section>
      )}

      {!hasProfileWeight && !isMinor && (
        <section className="bg-surface border border-line rounded-[12px] p-4 text-sm text-ink-2">
          Add your current weight to get a personalized calorie, protein, and hydration suggestion.{' '}
          <Link to="/profile" className="font-semibold text-brand-ink hover:underline underline-offset-2">
            Update your profile
          </Link>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-base sm:text-lg font-bold font-brand text-ink flex items-center gap-2">
            <Utensils className="w-4 h-4 text-brand" />
            <span>Meals</span>
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted">Log food by meal</span>
            {hasAnyMeals && (
              <button
                type="button"
                onClick={onClearDay}
                disabled={isSaving}
                className="px-2.5 py-1 rounded-[8px] rr-alert-danger text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Clear day
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {mealPhases.map((phase) => {
            const entries = meals[phase.id] || [];
            const phaseCalories = entries.reduce((acc, item) => acc + Number(item.calories || 0), 0);
            const phaseProtein = entries.reduce((acc, item) => acc + Number(item.protein || 0), 0);
            const phaseCarbs = entries.reduce((acc, item) => acc + Number(item.carbs || 0), 0);
            const phaseFat = entries.reduce((acc, item) => acc + Number(item.fat || 0), 0);

            return (
              <div
                key={phase.id}
                className="bg-surface border border-line rounded-[12px] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
                  <div>
                    <h3 className="font-bold text-ink text-sm sm:text-base">{phase.name}</h3>
                    <p className="text-xs text-muted mt-0.5">{phase.subtitle}</p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full sm:w-auto mt-1 sm:mt-0">
                    <div className="text-left sm:text-right font-mono text-xs text-ink-2 tabular-nums">
                      <span className="font-bold text-ink">{phaseCalories} kcal</span>
                      <span className="text-muted mx-1">·</span>
                      <span className="text-[var(--success-ink)] font-semibold">{phaseProtein}P</span>
                      <span className="text-muted mx-1">·</span>
                      <span className="text-[var(--warn-ink)]">{phaseCarbs}C</span>
                      <span className="text-muted mx-1">·</span>
                      <span className="text-[var(--info-ink)]">{phaseFat}F</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenPhaseModal(phase.id)}
                      disabled={isSaving}
                      className="min-h-[38px] px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-[9px] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add food</span>
                    </button>
                  </div>
                </div>

                {entries.length === 0 ? (
                  <div className="text-center py-4 text-xs text-muted">
                    No foods logged for this meal yet.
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
                          <div className="text-xs font-mono text-muted tabular-nums">
                            {item.quantity !== 1 ? `${item.quantity} × ` : ''}{item.portion} · {item.calories} kcal ({item.protein}g P · {item.carbs}g C · {item.fat}g F)
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveFood(item.entryId)}
                          disabled={isSaving}
                          title="Remove entry"
                          aria-label={`Remove ${item.name}`}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-brand-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="bg-surface border border-line rounded-[12px] p-5 sm:p-6 flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-[10px] bg-brand/10 border border-brand/25 flex items-center justify-center shrink-0">
          <AlertCircle className="w-5 h-5 text-brand" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-ink font-brand">Nutrition estimates</h4>
          <p className="text-xs sm:text-sm text-muted leading-relaxed">
            Protein suggestions use roughly <strong className="text-ink">1.8 g per kg of bodyweight</strong>. Calorie targets are estimates, not medical advice, and actual food values vary with preparation and portions.
          </p>
        </div>
      </div>
    </>
  );
}

export default MealPhaseList;
