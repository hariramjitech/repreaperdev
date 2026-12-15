import React, { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Plus, Search, X } from 'lucide-react';
import { computeMeasurePayload, scaleMacros } from '../utils/portionMeasure';

const COUNT_PRESETS = [0.5, 1, 1.5, 2, 3];
const GRAM_PRESETS = [50, 100, 150, 200, 250];

export function FoodPickerModal({
  activePhase,
  mealPhases,
  activeTab,
  onTabChange,
  measureUnit,
  onMeasureUnitChange,
  measureAmount,
  onMeasureAmountChange,
  searchQuery,
  onSearchChange,
  foodCategory,
  onFoodCategoryChange,
  foodCategories,
  foodCuisine = 'ALL',
  onFoodCuisineChange,
  foodCuisines = ['ALL'],
  macroFocus = 'ALL',
  onMacroFocusChange,
  foods,
  filteredFoods,
  myFoods = [],
  isFoodsLoading,
  usingAiMatches = false,
  isSaving,
  error,
  customFood,
  onCustomFoodChange,
  saveToMyLibrary = true,
  onSaveToMyLibraryChange,
  onClose,
  onAddFood,
  onCreateCustomFood,
}) {
  const listParentRef = useRef(null);

  // oxlint-disable-next-line react/incompatible-library
  const virtualizer = useVirtualizer({
    count: filteredFoods.length,
    getScrollElement: () => listParentRef.current,
    estimateSize: () => 68,
    overscan: 8,
  });

  if (!activePhase) return null;

  return (
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="rr-modal w-full max-w-xl max-h-[92dvh] sm:max-h-[90vh] rounded-t-2xl sm:rounded-xl flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-brand-ink">
              {mealPhases.find((p) => p.id === activePhase)?.name}
            </span>
            <h3 className="text-base sm:text-lg font-semibold text-ink mt-0.5">
              Add food
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-line px-4 pt-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onTabChange('CODEX')}
            className={`min-h-[38px] px-3.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === 'CODEX'
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Food library ({filteredFoods.length})
          </button>
          <button
            type="button"
            onClick={() => onTabChange('MY_FOODS')}
            className={`min-h-[38px] px-3.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === 'MY_FOODS'
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            My foods ({myFoods.length})
          </button>
          <button
            type="button"
            onClick={() => onTabChange('CUSTOM')}
            className={`min-h-[38px] px-3.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer shrink-0 ${
              activeTab === 'CUSTOM'
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Custom food
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div className="p-3 rounded-lg rr-alert-danger text-xs">{error}</div>
          )}

          <div className="bg-surface-2 border border-line rounded-[10px] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 bg-surface border border-line rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => onMeasureUnitChange('COUNT')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    measureUnit === 'COUNT'
                      ? 'bg-brand text-white'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  Count
                </button>
                <button
                  type="button"
                  onClick={() => onMeasureUnitChange('GRAMS')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    measureUnit === 'GRAMS'
                      ? 'bg-brand text-white'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  Grams (g)
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="food-measure-amount" className="text-xs font-semibold text-ink-2">
                  {measureUnit === 'GRAMS' ? 'Weight (g)' : 'Count'}
                </label>
                <input
                  id="food-measure-amount"
                  type="number"
                  min={measureUnit === 'GRAMS' ? '1' : '0.25'}
                  max={measureUnit === 'GRAMS' ? '5000' : '50'}
                  step={measureUnit === 'GRAMS' ? '5' : '0.25'}
                  value={measureAmount}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') {
                      onMeasureAmountChange('');
                      return;
                    }
                    const parsed = Number(raw);
                    if (Number.isFinite(parsed)) {
                      const max = measureUnit === 'GRAMS' ? 5000 : 50;
                      onMeasureAmountChange(Math.min(max, Math.max(0, parsed)));
                    }
                  }}
                  onBlur={() => {
                    const fallback = measureUnit === 'GRAMS' ? 100 : 1;
                    const min = measureUnit === 'GRAMS' ? 1 : 0.1;
                    if (!measureAmount || Number(measureAmount) < min) {
                      onMeasureAmountChange(fallback);
                    }
                  }}
                  className="w-24 min-h-[38px] bg-input border border-line-strong rounded-[8px] px-3 text-sm text-ink tabular-nums focus:outline-none focus:border-brand"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(measureUnit === 'GRAMS' ? GRAM_PRESETS : COUNT_PRESETS).map((preset) => {
                const isActive = Number(measureAmount) === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onMeasureAmountChange(preset)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                      isActive
                        ? 'bg-brand text-white border-transparent'
                        : 'bg-surface border-line text-ink-2 hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    {measureUnit === 'GRAMS' ? `${preset}g` : `${preset}×`}
                  </button>
                );
              })}
            </div>
          </div>

          {activeTab === 'CODEX' ? (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search foods (e.g. dal, roti, paneer, rice)..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-4 bg-input border border-line-strong rounded-[10px] text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="sr-only">Food category</span>
                  <select
                    value={foodCategory}
                    onChange={(e) => onFoodCategoryChange(e.target.value)}
                    className="w-full min-h-[40px] bg-input border border-line-strong rounded-[10px] px-3 text-xs text-ink focus:outline-none focus:border-brand"
                  >
                    {foodCategories.map((category) => (
                      <option key={category} value={category}>
                        {category === 'ALL' ? 'All categories' : category}
                      </option>
                    ))}
                  </select>
                </label>

                {onFoodCuisineChange && (
                  <label className="block">
                    <span className="sr-only">Food cuisine</span>
                    <select
                      value={foodCuisine}
                      onChange={(e) => onFoodCuisineChange(e.target.value)}
                      className="w-full min-h-[40px] bg-input border border-line-strong rounded-[10px] px-3 text-xs text-ink focus:outline-none focus:border-brand"
                    >
                      {foodCuisines.map((c) => (
                        <option key={c} value={c}>
                          {c === 'ALL' ? 'All cuisines' : c}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              {onMacroFocusChange && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  {[
                    { id: 'ALL', label: 'All macros' },
                    { id: 'HIGH_PROTEIN', label: 'High Protein (≥15g)' },
                    { id: 'LOW_CAL', label: 'Low Cal (≤150)' },
                    { id: 'LOW_CARB', label: 'Low Carb (≤10g)' },
                    { id: 'BALANCED', label: 'Balanced' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onMacroFocusChange(opt.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors shrink-0 cursor-pointer ${
                        macroFocus === opt.id
                          ? 'bg-brand border-brand text-white'
                          : 'bg-surface border-line text-ink-2 hover:text-ink'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {usingAiMatches && filteredFoods.length > 0 && (
                <div className="px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[11px] font-medium text-brand-ink">
                  Showing closest related foods from library (AI matched)
                </div>
              )}

              <div
                ref={listParentRef}
                className="h-72 overflow-y-auto border border-line rounded-[10px] bg-surface-2"
              >
                {filteredFoods.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted">
                    {isFoodsLoading
                      ? 'Searching food library with AI…'
                      : foods.length === 0
                        ? 'Food library unavailable. Check your connection and reload.'
                        : `No close foods found for "${searchQuery}". Switch to "Custom food" above to log it directly.`}
                  </div>
                ) : (
                  <div
                    className="relative w-full"
                    style={{ height: `${virtualizer.getTotalSize()}px` }}
                  >
                    {virtualizer.getVirtualItems().map((virtualRow) => {
                      const food = filteredFoods[virtualRow.index];
                      if (!food) return null;
                      const measure = computeMeasurePayload({
                        portion: food.portion,
                        measureUnit,
                        measureAmount,
                      });
                      const scaled = scaleMacros(food, measure.quantity);
                      const measureSummary =
                        measure.measureUnit === 'GRAMS' && measure.supportsGrams
                          ? `${measure.measureAmount}${measure.weightUnit}`
                          : measureUnit === 'GRAMS' && !measure.supportsGrams
                            ? `${food.portion} (no gram weight)`
                            : measure.measureAmount !== 1
                              ? `${measure.measureAmount} × ${food.portion}`
                              : food.portion;

                      return (
                        <div
                          key={food._id || food.slug || `${food.name}-${virtualRow.index}`}
                          data-index={virtualRow.index}
                          ref={virtualizer.measureElement}
                          className="absolute top-0 left-0 w-full border-b border-line last:border-b-0"
                          style={{ transform: `translateY(${virtualRow.start}px)` }}
                        >
                          <button
                            type="button"
                            onClick={() => onAddFood(food)}
                            disabled={isSaving}
                            className="w-full text-left p-3.5 flex items-center justify-between gap-3 hover:bg-surface-3 disabled:opacity-50 transition-colors cursor-pointer text-xs"
                          >
                            <span className="min-w-0">
                              <span className="flex items-center gap-1.5 min-w-0">
                                <span className="font-semibold text-ink text-xs sm:text-sm truncate">{food.name}</span>
                                {food.category && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-surface border border-line text-muted shrink-0">
                                    {food.category}
                                  </span>
                                )}
                              </span>
                              <span className="block text-xs font-mono text-muted mt-0.5 tabular-nums truncate">
                                {measureSummary} · <strong className="text-ink">{scaled.calories} kcal</strong> ({scaled.protein}P · {scaled.carbs}C · {scaled.fat}F)
                                {food.cuisine && food.cuisine !== 'General' ? ` · ${food.cuisine}` : ''}
                              </span>
                            </span>
                            <span className="min-h-[36px] px-3 bg-surface border border-line text-ink-2 rounded-[8px] text-xs font-semibold flex items-center gap-1 shrink-0">
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : activeTab === 'MY_FOODS' ? (
            <div className="border border-line rounded-[10px] bg-surface-2 max-h-80 overflow-y-auto divide-y divide-line">
              {myFoods.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted">
                  No saved personal foods yet. Add a Custom food with &ldquo;Save to My Foods&rdquo; or create them in the Meal Manager tab.
                </div>
              ) : (
                myFoods.map((food) => {
                  const measure = computeMeasurePayload({
                    portion: food.portion,
                    measureUnit,
                    measureAmount,
                  });
                  const scaled = scaleMacros(food, measure.quantity);
                  return (
                    <button
                      key={food._id || food.name}
                      type="button"
                      onClick={() => onAddFood({ ...food, _id: undefined, slug: undefined })}
                      disabled={isSaving}
                      className="w-full text-left p-3.5 flex items-center justify-between gap-3 hover:bg-surface-3 disabled:opacity-50 transition-colors cursor-pointer text-xs"
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink text-xs sm:text-sm truncate">{food.name}</span>
                        <span className="block text-xs font-mono text-muted mt-0.5 tabular-nums truncate">
                          {food.portion} · <strong className="text-ink">{scaled.calories} kcal</strong> ({scaled.protein}P · {scaled.carbs}C · {scaled.fat}F)
                        </span>
                      </span>
                      <span className="min-h-[34px] px-3 bg-surface border border-line text-ink-2 rounded-[8px] text-xs font-semibold flex items-center gap-1 shrink-0">
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          ) : (
            <form onSubmit={onCreateCustomFood} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">Food or meal name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chicken rice bowl, whey shake"
                  value={customFood.name}
                  onChange={(e) => onCustomFoodChange({ ...customFood, name: e.target.value })}
                  className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-ink-2 block">Serving size</label>
                  <input
                    type="text"
                    placeholder="e.g. 1 bowl, 200g"
                    value={customFood.portion}
                    onChange={(e) => onCustomFoodChange({ ...customFood, portion: e.target.value })}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-ink-2 block">Calories (kcal)</label>
                  <input
                    type="number"
                    min="0"
                    max="20000"
                    placeholder="Auto from macros"
                    value={customFood.calories}
                    onChange={(e) => onCustomFoodChange({ ...customFood, calories: e.target.value })}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-4 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--success-ink)] block">Protein (g)</label>
                  <input
                    type="number"
                    min="0"
                    max="2000"
                    step="0.5"
                    placeholder="0"
                    value={customFood.protein}
                    onChange={(e) => onCustomFoodChange({ ...customFood, protein: e.target.value })}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--warn-ink)] block">Carbs (g)</label>
                  <input
                    type="number"
                    min="0"
                    max="2000"
                    step="0.5"
                    placeholder="0"
                    value={customFood.carbs}
                    onChange={(e) => onCustomFoodChange({ ...customFood, carbs: e.target.value })}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--info-ink)] block">Fat (g)</label>
                  <input
                    type="number"
                    min="0"
                    max="2000"
                    step="0.5"
                    placeholder="0"
                    value={customFood.fat}
                    onChange={(e) => onCustomFoodChange({ ...customFood, fat: e.target.value })}
                    className="w-full min-h-[44px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              {onSaveToMyLibraryChange && (
                <label className="inline-flex items-center gap-2 text-xs text-ink-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveToMyLibrary}
                    onChange={(e) => onSaveToMyLibraryChange(e.target.checked)}
                    className="accent-brand"
                  />
                  <span>Also save to My Foods library for 1-tap reuse</span>
                </label>
              )}

              <button
                type="submit"
                disabled={isSaving}
                className="w-full min-h-[44px] bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-[10px] text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 mt-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add custom food</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default FoodPickerModal;
