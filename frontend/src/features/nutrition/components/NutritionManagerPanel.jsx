import React, { useState } from 'react';
import {
  Bookmark,
  Plus,
  Trash2,
  Play,
  AlertTriangle,
  Utensils,
  Sparkles,
} from 'lucide-react';
import { formatNumber } from '../../../utils/formatters';

export function NutritionManagerPanel({
  customFoods = [],
  mealTemplates = [],
  mealPhases = [],
  isSaving = false,
  onSaveCustomFood,
  onDeleteCustomFood,
  onDeleteMealTemplate,
  onLogTemplate,
  onQuickLogCustomFood,
}) {
  const [foodForm, setFoodForm] = useState({
    name: '',
    portion: '1 serving (100g)',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    category: 'PROTEIN',
  });
  const [logPhaseByTemplate, setLogPhaseByTemplate] = useState({});
  const [quickPhase, setQuickPhase] = useState('MIDDAY');

  const computedCalories = Math.round(
    (Number(foodForm.protein) || 0) * 4 +
      (Number(foodForm.carbs) || 0) * 4 +
      (Number(foodForm.fat) || 0) * 9
  );
  const enteredCalories = foodForm.calories === '' ? computedCalories : Number(foodForm.calories);
  const hasMacroMismatch =
    foodForm.calories !== '' &&
    computedCalories > 0 &&
    Math.abs(enteredCalories - computedCalories) > Math.max(30, computedCalories * 0.2);

  const handleSubmitFood = async (e) => {
    e.preventDefault();
    if (!foodForm.name.trim()) return;
    const ok = await onSaveCustomFood({
      name: foodForm.name.trim(),
      portion: foodForm.portion.trim() || '1 serving',
      calories: foodForm.calories === '' ? computedCalories : Number(foodForm.calories),
      protein: Number(foodForm.protein) || 0,
      carbs: Number(foodForm.carbs) || 0,
      fat: Number(foodForm.fat) || 0,
      category: foodForm.category || 'CUSTOM',
    });
    if (ok) {
      setFoodForm({
        name: '',
        portion: '1 serving (100g)',
        calories: '',
        protein: '',
        carbs: '',
        fat: '',
        category: 'PROTEIN',
      });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Saved Meal Templates */}
      <section className="lg:col-span-7 bg-surface border border-line rounded-xl p-5 space-y-4 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-brand" />
            <div>
              <h2 className="text-base font-semibold text-ink">Saved Meal Templates</h2>
              <p className="text-xs text-muted">
                1-tap log your go-to meals. Tip: click &ldquo;Save as meal&rdquo; on any logged meal in Daily Log.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-muted tabular-nums">{mealTemplates.length} saved</span>
        </div>

        {mealTemplates.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-2 border border-line text-center space-y-2">
            <Utensils className="w-6 h-6 text-muted mx-auto" />
            <p className="text-sm font-medium text-ink">No saved meal templates yet</p>
            <p className="text-xs text-muted max-w-md mx-auto">
              Log foods into Breakfast, Lunch, or Post-workout in Daily Log, then click &ldquo;Save meal&rdquo; to build a reusable 1-tap meal template.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {mealTemplates.map((tpl) => {
              const totals = (tpl.items || []).reduce(
                (acc, item) => ({
                  calories: acc.calories + (Number(item.calories) || 0),
                  protein: acc.protein + (Number(item.protein) || 0),
                  carbs: acc.carbs + (Number(item.carbs) || 0),
                  fat: acc.fat + (Number(item.fat) || 0),
                }),
                { calories: 0, protein: 0, carbs: 0, fat: 0 }
              );
              const chosenPhase = logPhaseByTemplate[tpl._id] || tpl.defaultPhase || 'MIDDAY';

              return (
                <div
                  key={tpl._id}
                  className="p-4 rounded-xl bg-surface-2 border border-line space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{tpl.name}</h3>
                      <div className="text-xs font-mono text-ink-2 mt-0.5 tabular-nums">
                        <strong className="text-ink">{Math.round(totals.calories)} kcal</strong> ·{' '}
                        {Math.round(totals.protein * 10) / 10}P · {Math.round(totals.carbs * 10) / 10}C ·{' '}
                        {Math.round(totals.fat * 10) / 10}F
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteMealTemplate(tpl._id)}
                      disabled={isSaving}
                      aria-label={`Delete meal template ${tpl.name}`}
                      className="p-1.5 rounded-lg text-muted hover:text-brand-ink hover:bg-surface transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="text-[11px] text-muted space-y-0.5">
                    {(tpl.items || []).map((item, idx) => (
                      <div key={idx} className="truncate">
                        • {item.name} ({item.portion}) — {item.calories} kcal
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-line">
                    <select
                      value={chosenPhase}
                      onChange={(e) =>
                        setLogPhaseByTemplate((prev) => ({ ...prev, [tpl._id]: e.target.value }))
                      }
                      aria-label={`Meal slot for ${tpl.name}`}
                      className="min-h-[36px] bg-input border border-line-strong rounded-lg px-2.5 text-xs text-ink focus:outline-none focus:border-brand"
                    >
                      {mealPhases.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onLogTemplate(tpl._id, chosenPhase)}
                      disabled={isSaving}
                      className="min-h-[36px] px-3.5 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Log to today</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Personal Custom Food Library */}
      <section className="lg:col-span-5 bg-surface border border-line rounded-xl p-5 space-y-4 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand" />
            <div>
              <h2 className="text-base font-semibold text-ink">My Food Library</h2>
              <p className="text-xs text-muted">Save verified custom foods for 1-tap reuse</p>
            </div>
          </div>
          <span className="text-xs font-mono text-muted tabular-nums">{customFoods.length}</span>
        </div>

        <form onSubmit={handleSubmitFood} className="space-y-3 p-3.5 rounded-xl bg-surface-2 border border-line">
          <div className="text-xs font-semibold text-ink">Add custom food</div>
          <input
            type="text"
            required
            placeholder="Food name (e.g. Homemade Paneer Bowl)"
            value={foodForm.name}
            onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
            className="w-full min-h-[38px] bg-input border border-line-strong rounded-lg px-3 text-xs text-ink placeholder:text-muted focus:outline-none focus:border-brand"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Portion (e.g. 150g)"
              value={foodForm.portion}
              onChange={(e) => setFoodForm({ ...foodForm, portion: e.target.value })}
              className="w-full min-h-[38px] bg-input border border-line-strong rounded-lg px-3 text-xs text-ink placeholder:text-muted focus:outline-none focus:border-brand"
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder={`Kcal (auto: ${computedCalories})`}
              value={foodForm.calories}
              onChange={(e) => setFoodForm({ ...foodForm, calories: e.target.value })}
              className="w-full min-h-[38px] bg-input border border-line-strong rounded-lg px-3 text-xs text-ink placeholder:text-muted focus:outline-none focus:border-brand"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Protein (g)"
              value={foodForm.protein}
              onChange={(e) => setFoodForm({ ...foodForm, protein: e.target.value })}
              className="w-full min-h-[38px] bg-input border border-line-strong rounded-lg px-2.5 text-xs text-ink placeholder:text-muted focus:outline-none focus:border-brand"
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Carbs (g)"
              value={foodForm.carbs}
              onChange={(e) => setFoodForm({ ...foodForm, carbs: e.target.value })}
              className="w-full min-h-[38px] bg-input border border-line-strong rounded-lg px-2.5 text-xs text-ink placeholder:text-muted focus:outline-none focus:border-brand"
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Fat (g)"
              value={foodForm.fat}
              onChange={(e) => setFoodForm({ ...foodForm, fat: e.target.value })}
              className="w-full min-h-[38px] bg-input border border-line-strong rounded-lg px-2.5 text-xs text-ink placeholder:text-muted focus:outline-none focus:border-brand"
            />
          </div>

          {hasMacroMismatch && (
            <div className="p-2 rounded-lg rr-alert-warn text-[11px] flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                Macros equal ~{computedCalories} kcal (4P+4C+9F)
              </span>
              <button
                type="button"
                onClick={() => setFoodForm({ ...foodForm, calories: String(computedCalories) })}
                className="font-semibold underline cursor-pointer shrink-0"
              >
                Fix
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="w-full min-h-[38px] rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Save to My Foods</span>
          </button>
        </form>

        {customFoods.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink-2">Quick-log phase:</span>
              <select
                value={quickPhase}
                onChange={(e) => setQuickPhase(e.target.value)}
                className="min-h-[32px] bg-input border border-line-strong rounded-lg px-2 text-xs text-ink"
              >
                {mealPhases.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="divide-y divide-line border border-line rounded-xl bg-surface-2/40 max-h-72 overflow-y-auto">
              {customFoods.map((cf) => (
                <div key={cf._id} className="p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-ink truncate">{cf.name}</div>
                    <div className="text-[11px] text-muted tabular-nums">
                      {cf.portion} · {formatNumber(cf.calories)} kcal ({cf.protein}P · {cf.carbs}C · {cf.fat}F)
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onQuickLogCustomFood(cf, quickPhase)}
                      disabled={isSaving}
                      className="min-h-[32px] px-2.5 rounded-md bg-surface hover:bg-brand hover:text-white border border-line text-xs font-semibold text-ink transition-colors cursor-pointer"
                    >
                      + Log
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomFood(cf._id)}
                      disabled={isSaving}
                      aria-label={`Delete ${cf.name}`}
                      className="p-1.5 rounded-md text-muted hover:text-brand-ink hover:bg-surface transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default NutritionManagerPanel;
