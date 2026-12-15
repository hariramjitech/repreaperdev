import React from 'react';
import { Search, X, Plus, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Card, Button } from '../../../components/ui';

function FilterChipRow({
  label,
  options,
  selectedValue,
  onSelect,
  loading = false,
  compact = false,
  isSelectedCheck,
}) {
  return (
    <div className="flex items-center gap-2.5 overflow-x-auto pb-0.5 no-scrollbar">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted shrink-0 w-16">
        {label}
      </span>
      <div className="flex items-center gap-1.5 shrink-0">
        {options.map((opt) => {
          const isActive = isSelectedCheck
            ? isSelectedCheck(opt.value)
            : selectedValue === opt.value;
          return (
            <button
              type="button"
              key={opt.value}
              onClick={() => onSelect(opt.value)}
              aria-pressed={isActive}
              className={`${
                compact ? 'min-h-[30px] px-2.5 rounded-md' : 'min-h-[32px] px-3 rounded-lg'
              } text-xs font-medium border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-brand border-brand text-white shadow-[var(--shadow-brand)]'
                  : 'bg-surface-2/80 border-line text-ink-2 hover:text-ink hover:border-line-strong'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
        {loading && options.length <= 1 && (
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-7 w-16 skeleton rounded-lg" />
            <span className="h-7 w-20 skeleton rounded-lg" />
            <span className="h-7 w-16 skeleton rounded-lg" />
          </div>
        )}
      </div>
    </div>
  );
}

export function ExerciseFilterBar({
  searchQuery,
  onSearchChange,
  onClearSearch,
  discovering,
  onDiscoverExercise,
  metadataLoading = false,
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
  exerciseTypeOptions = [],
  selectedExerciseType = 'ALL',
  onExerciseTypeChange,
  mechanicsOptions = [],
  selectedMechanics = 'ALL',
  onMechanicsChange,
  forceOptions = [],
  selectedForce = 'ALL',
  onForceChange,
  showMoreFilters,
  onToggleMoreFilters,
  aiSearchMode = false,
  onToggleAiSearch,
}) {
  const advancedFilterCount =
    (selectedMuscle !== 'ALL' && !selectedDiagramMuscle ? 1 : 0) +
    (selectedMovement !== 'ALL' ? 1 : 0) +
    (selectedExerciseType !== 'ALL' ? 1 : 0) +
    (selectedMechanics !== 'ALL' ? 1 : 0) +
    (selectedForce !== 'ALL' ? 1 : 0);

  return (
    <Card padding="sm" className="sm:p-5 space-y-3.5">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search exercises by name, code (e.g. CH-001), or muscle..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg pl-10 pr-10 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand focus:ring-2 focus:ring-[var(--accent-soft)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink p-1.5 rounded-md hover:bg-surface-2 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {onToggleAiSearch && (
          <Button
            variant={aiSearchMode ? 'primary' : 'secondary'}
            onClick={onToggleAiSearch}
            title="Use AI semantic search (understands goals, pain-friendly swaps, slang & typos)"
            className="shrink-0"
          >
            <Sparkles className={`w-4 h-4 ${aiSearchMode ? 'text-white' : 'text-brand'}`} />
            <span>{aiSearchMode ? 'AI Search On' : 'AI Search'}</span>
          </Button>
        )}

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

      <div className="space-y-2.5 pt-0.5">
        <FilterChipRow
          label="Gear"
          options={equipmentOptions}
          selectedValue={selectedEquipment}
          onSelect={onEquipmentChange}
          loading={metadataLoading}
        />

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <FilterChipRow
              label="Level"
              options={skillOptions}
              selectedValue={selectedSkillLevel}
              onSelect={onSkillLevelChange}
              loading={metadataLoading}
            />
          </div>

          <button
            type="button"
            onClick={onToggleMoreFilters}
            aria-expanded={showMoreFilters}
            className={`min-h-[32px] px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
              showMoreFilters || advancedFilterCount > 0
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-brand-ink'
                : 'bg-surface-2/80 border-line text-ink-2 hover:text-ink hover:border-line-strong'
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
          <div className="pt-3 border-t border-line space-y-2.5">
            <FilterChipRow
              label="Region"
              options={regionOptions}
              selectedValue={selectedMuscle}
              onSelect={onMuscleChange}
              loading={metadataLoading}
              compact
              isSelectedCheck={(val) => selectedMuscle === val && !selectedDiagramMuscle}
            />
            <FilterChipRow
              label="Pattern"
              options={movementOptions}
              selectedValue={selectedMovement}
              onSelect={onMovementChange}
              loading={metadataLoading}
              compact
            />
            {exerciseTypeOptions.length > 1 && onExerciseTypeChange && (
              <FilterChipRow
                label="Type"
                options={exerciseTypeOptions}
                selectedValue={selectedExerciseType}
                onSelect={onExerciseTypeChange}
                compact
              />
            )}
            {mechanicsOptions.length > 1 && onMechanicsChange && (
              <FilterChipRow
                label="Mechanics"
                options={mechanicsOptions}
                selectedValue={selectedMechanics}
                onSelect={onMechanicsChange}
                compact
              />
            )}
            {forceOptions.length > 1 && onForceChange && (
              <FilterChipRow
                label="Force"
                options={forceOptions}
                selectedValue={selectedForce}
                onSelect={onForceChange}
                compact
              />
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

export default ExerciseFilterBar;
