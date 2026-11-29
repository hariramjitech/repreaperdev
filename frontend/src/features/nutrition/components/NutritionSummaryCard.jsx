import React from 'react';
import { Flame, Zap, Scale, Droplets, RotateCcw } from 'lucide-react';
import { formatNumber } from '../../../utils/formatters';

export function NutritionSummaryCard({
  isToday,
  formattedSelectedDate,
  totals,
  targets,
  caloriesRemaining,
  calPercent,
  proteinPercent,
  carbsPercent,
  fatPercent,
  waterConsumed,
  waterPercent,
  isSaving,
  onUpdateWater,
}) {
  return (
    <section className="bg-surface border border-line rounded-[12px] p-5 sm:p-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-muted">
            {isToday ? 'Calories today' : `Calories (${formattedSelectedDate})`}
          </div>
          <div className="flex items-baseline gap-2 mt-1 tabular-nums">
            <span className="text-3xl sm:text-4xl font-bold font-mono text-ink">
              {formatNumber(totals.calories)}
            </span>
            <span className="text-sm font-mono text-muted">
              / {formatNumber(targets.calories)} kcal
            </span>
          </div>
          <div className="text-xs font-mono mt-1 tabular-nums">
            {totals.calories <= targets.calories ? (
              <span className="text-[var(--success-ink)] font-semibold">{formatNumber(caloriesRemaining)} kcal remaining</span>
            ) : (
              <span className="text-[var(--warn-ink)] font-semibold">Over target by {formatNumber(totals.calories - targets.calories)} kcal</span>
            )}
          </div>
        </div>

        <div className="w-full sm:w-64 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-muted">Daily budget</span>
            <span className="text-ink font-semibold">{calPercent}%</span>
          </div>
          <div className="w-full h-2.5 bg-surface-2 rounded-full overflow-hidden border border-line">
            <div
              className="h-full bg-brand transition-all duration-300"
              style={{ width: `${calPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-4 border-t border-line">
        <div className="bg-surface-2 border border-line rounded-[10px] p-3 sm:p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--success-ink)] flex items-center gap-1 truncate">
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Protein</span>
            </span>
            <span className="text-xs font-mono text-muted tabular-nums">
              {proteinPercent}%
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 tabular-nums">
            <div className="text-base sm:text-xl font-mono font-bold text-ink">
              {totals.protein}g
            </div>
            <div className="text-[11px] font-mono text-muted">
              of {targets.protein}g
            </div>
          </div>
          <div className="w-full h-1.5 sm:h-2 bg-surface rounded-full overflow-hidden border border-line">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${proteinPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-surface-2 border border-line rounded-[10px] p-3 sm:p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--warn-ink)] flex items-center gap-1 truncate">
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Carbs</span>
            </span>
            <span className="text-xs font-mono text-muted tabular-nums">
              {carbsPercent}%
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 tabular-nums">
            <div className="text-base sm:text-xl font-mono font-bold text-ink">
              {totals.carbs}g
            </div>
            <div className="text-[11px] font-mono text-muted">
              of {targets.carbs}g
            </div>
          </div>
          <div className="w-full h-1.5 sm:h-2 bg-surface rounded-full overflow-hidden border border-line">
            <div
              className="h-full bg-amber-500 transition-all duration-300"
              style={{ width: `${carbsPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-surface-2 border border-line rounded-[10px] p-3 sm:p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--info-ink)] flex items-center gap-1 truncate">
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Fat</span>
            </span>
            <span className="text-xs font-mono text-muted tabular-nums">
              {fatPercent}%
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 tabular-nums">
            <div className="text-base sm:text-xl font-mono font-bold text-ink">
              {totals.fat}g
            </div>
            <div className="text-[11px] font-mono text-muted">
              of {targets.fat}g
            </div>
          </div>
          <div className="w-full h-1.5 sm:h-2 bg-surface rounded-full overflow-hidden border border-line">
            <div
              className="h-full bg-sky-500 transition-all duration-300"
              style={{ width: `${fatPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="bg-surface-2 border border-line rounded-[10px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 tabular-nums">
            <Droplets className="w-4 h-4 text-[var(--info-ink)]" />
            <span className="text-xs font-semibold text-ink">Water</span>
            <span className="text-xs font-mono text-[var(--info-ink)] font-semibold">
              {waterConsumed} / {targets.waterMl} ml ({waterPercent}%)
            </span>
          </div>
          <div className="w-full sm:w-80 h-2 bg-surface rounded-full overflow-hidden border border-line">
            <div
              className="h-full bg-sky-500 transition-all duration-300"
              style={{ width: `${waterPercent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onUpdateWater(waterConsumed + 250)}
            disabled={isSaving}
            className="min-h-[38px] px-3 bg-surface hover:bg-surface-3 border border-line rounded-[8px] text-xs font-mono text-ink-2 hover:text-ink transition-colors cursor-pointer"
          >
            +250 ml (Glass)
          </button>
          <button
            type="button"
            onClick={() => onUpdateWater(waterConsumed + 500)}
            disabled={isSaving}
            className="min-h-[38px] px-3 bg-surface hover:bg-surface-3 border border-line rounded-[8px] text-xs font-mono text-ink-2 hover:text-ink transition-colors cursor-pointer"
          >
            +500 ml (Bottle)
          </button>
          <button
            type="button"
            onClick={() => onUpdateWater(0)}
            disabled={isSaving}
            title="Reset water counter"
            aria-label="Reset water counter"
            className="min-h-[38px] px-2.5 bg-surface border border-line hover:border-brand rounded-[8px] text-muted hover:text-brand-ink transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}

export default NutritionSummaryCard;
