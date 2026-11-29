import React, { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Plus, Search, X } from 'lucide-react';

export function FoodPickerModal({
  activePhase,
  mealPhases,
  activeTab,
  onTabChange,
  quantity,
  onQuantityChange,
  searchQuery,
  onSearchChange,
  foodCategory,
  onFoodCategoryChange,
  foodCategories,
  foods,
  filteredFoods,
  isFoodsLoading,
  isSaving,
  customFood,
  onCustomFoodChange,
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
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-3.5 sm:p-6">
      <div className="rr-modal w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-brand-ink">
              {mealPhases.find((p) => p.id === activePhase)?.name}
            </span>
            <h3 className="text-base sm:text-lg font-bold text-ink font-brand mt-0.5">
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

        <div className="flex border-b border-line px-4 pt-2">
          <button
            type="button"
            onClick={() => onTabChange('CODEX')}
            className={`min-h-[38px] px-4 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'CODEX'
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Food library ({filteredFoods.length})
          </button>
          <button
            type="button"
            onClick={() => onTabChange('CUSTOM')}
            className={`min-h-[38px] px-4 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'CUSTOM'
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Custom food
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="food-quantity" className="text-xs font-semibold text-ink-2">
              Servings
            </label>
            <input
              id="food-quantity"
              type="number"
              min="0.25"
              max="10"
              step="0.25"
              value={quantity}
              onChange={(e) => onQuantityChange(Math.min(10, Math.max(0.25, Number(e.target.value) || 0.25)))}
              className="w-24 min-h-[40px] bg-input border border-line-strong rounded-[10px] px-3 text-sm text-ink focus:outline-none focus:border-brand"
            />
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

              <label className="block">
                <span className="sr-only">Food category</span>
                <select
                  value={foodCategory}
                  onChange={(e) => onFoodCategoryChange(e.target.value)}
                  className="w-full min-h-[42px] bg-input border border-line-strong rounded-[10px] px-3 text-xs text-ink focus:outline-none focus:border-brand"
                >
                  {foodCategories.map((category) => (
                    <option key={category} value={category}>
                      {category === 'ALL' ? 'All food categories' : category}
                    </option>
                  ))}
                </select>
              </label>

              <div
                ref={listParentRef}
                className="h-72 overflow-y-auto border border-line rounded-[10px] bg-surface-2"
              >
                {filteredFoods.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted">
                    {foods.length === 0
                      ? (isFoodsLoading ? 'Loading food library…' : 'Food library unavailable. Check your connection and reload.')
                      : `No foods match "${searchQuery}". Try another category or add a custom food.`}
                  </div>
                ) : (
                  <div
                    className="relative w-full"
                    style={{ height: `${virtualizer.getTotalSize()}px` }}
                  >
                    {virtualizer.getVirtualItems().map((virtualRow) => {
                      const food = filteredFoods[virtualRow.index];
                      if (!food) return null;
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
                              <span className="block font-semibold text-ink text-xs sm:text-sm truncate">{food.name}</span>
                              <span className="block text-xs font-mono text-muted mt-0.5 tabular-nums truncate">
                                {food.portion} · {food.cuisine} · <strong className="text-ink">{food.calories} kcal</strong> ({food.protein}P · {food.carbs}C · {food.fat}F)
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
