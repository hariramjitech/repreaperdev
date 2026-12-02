import React from 'react';
import { Search, X, Plus, SlidersHorizontal } from 'lucide-react';
import { Card, Button } from '../../../components/ui';
import { formatEnumLabel } from '../../../utils/exerciseFormatters';

export function ExerciseFilterBar({
  searchQuery,
  onSearchChange,
  onClearSearch,
  discovering,
  onDiscoverExercise,
  equipmentOptions,
  selectedEquipment,
  onEquipmentChange,
  skillOptions,
  selectedSkillLevel,
  onSkillLevelChange,
  regionOptions,
  selectedMuscle,
  selectedDiagramMuscle,
  onMuscleChange,
  movementOptions,
  selectedMovement,
  onMovementChange,
  showMoreFilters,
  onToggleMoreFilters,
}) {
  const advancedFilterCount =
    (selectedMuscle !== 'ALL' && !selectedDiagramMuscle ? 1 : 0) +
    (selectedMovement !== 'ALL' ? 1 : 0);

  return (
    <Card className="space-y-3.5">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search exercises (e.g. bicep curl, chest fly, squat)..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full min-h-[44px] bg-input border border-line-strong rounded-lg pl-10 pr-10 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand focus:ring-2 focus:ring-[var(--accent-soft)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {searchQuery.trim().length >= 2 && (
          <Button
            variant="secondary"
            loading={discovering}
            onClick={onDiscoverExercise}
            className="shrink-0"
          >
            <Plus className="w-4 h-4 text-brand" />
            <span>Add &ldquo;{searchQuery.trim()}&rdquo;</span>
          </Button>
        )}
      </div>

      <div className="space-y-2.5 pt-1">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <span className="text-xs font-medium text-muted shrink-0 min-w-[46px]">Gear:</span>
          <div className="flex items-center gap-1.5 shrink-0">
            {equipmentOptions.map((eq) => (
              <button
                type="button"
                key={eq.value}
                onClick={() => onEquipmentChange(eq.value)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selectedEquipment === eq.value
                    ? 'bg-brand text-white shadow-[var(--shadow-brand)]'
                    : 'bg-surface-2 border border-line text-ink-2 hover:text-ink hover:border-line-strong'
                }`}
              >
                {eq.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <span className="text-xs font-medium text-muted shrink-0 min-w-[46px]">Level:</span>
            <div className="flex items-center gap-1.5 shrink-0">
              {skillOptions.map((lvl) => (
                <button
                  type="button"
                  key={lvl.value}
                  onClick={() => onSkillLevelChange(lvl.value)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    selectedSkillLevel === lvl.value
                      ? 'bg-brand text-white shadow-[var(--shadow-brand)]'
                      : 'bg-surface-2 border border-line text-ink-2 hover:text-ink hover:border-line-strong'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMoreFilters}
            className={`min-h-[34px] px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              showMoreFilters || advancedFilterCount > 0
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-brand-ink'
                : 'bg-surface-2 border-line text-ink-2 hover:text-ink hover:border-line-strong'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-brand" />
            <span>{showMoreFilters ? 'Less filters' : 'More filters'}</span>
            {advancedFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-brand text-white text-[10px] font-bold tabular-nums">
                {advancedFilterCount}
              </span>
            )}
          </button>
        </div>

        {showMoreFilters && (
          <div className="pt-2.5 border-t border-line space-y-2.5">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-xs font-medium text-muted shrink-0 min-w-[54px]">Region:</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {regionOptions.map((cat) => (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => onMuscleChange(cat)}
                    className={`min-h-[32px] px-2.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                      selectedMuscle === cat && !selectedDiagramMuscle
                        ? 'bg-brand text-white shadow-[var(--shadow-brand)]'
                        : 'bg-surface-2 border border-line text-ink-2 hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    {cat === 'ALL' ? 'All Regions' : formatEnumLabel(cat)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-xs font-medium text-muted shrink-0 min-w-[54px]">Pattern:</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {movementOptions.map((pat) => (
                  <button
                    type="button"
                    key={pat}
                    onClick={() => onMovementChange(pat)}
                    className={`min-h-[32px] px-2.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                      selectedMovement === pat
                        ? 'bg-brand text-white shadow-[var(--shadow-brand)]'
                        : 'bg-surface-2 border border-line text-ink-2 hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    {pat === 'ALL' ? 'All Patterns' : formatEnumLabel(pat)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

export default ExerciseFilterBar;
