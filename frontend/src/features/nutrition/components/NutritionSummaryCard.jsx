import React from 'react';
import { Droplets, RotateCcw } from 'lucide-react';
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
    <section className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-6 shadow-[var(--shadow-card)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-muted">
            {isToday ? 'Calories today' : `Calories (${formattedSelectedDate})`}
          </div>
          <div className="flex items-baseline gap-2 mt-1 tabular-nums">
            <span className="text-3xl sm:text-4xl font-bold text-ink">
              {formatNumber(totals.calories)}
            </span>
            <span className="text-sm text-muted">
              / {formatNumber(targets.calories)} kcal
            </span>
          </div>
          <div className="text-xs mt-1 tabular-nums">
            {totals.calories <= targets.calories ? (
              <span className="text-ink-2 font-medium">{formatNumber(caloriesRemaining)} kcal remaining</span>
            ) : (
              <span className="text-brand-ink font-semibold">Over target by {formatNumber(totals.calories - targets.calories)} kcal</span>
            )}
          </div>
        </div>

        <div className="w-full sm:w-64 space-y-1.5">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="text-muted">Daily budget</span>
            <span className="text-ink font-semibold">{calPercent}%</span>
          </div>
          <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden">
            <div
              className="w-full h-full bg-brand origin-left transition-transform duration-300 rounded-full"
              style={{ transform: `scaleX(${Math.min(100, Math.max(0, Number(calPercent) || 0)) / 100})` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-4 border-t border-line">
        {[
          { label: 'Protein', val: totals.protein, target: targets.protein, pct: proteinPercent, primary: true },
          { label: 'Carbs',   val: totals.carbs,   target: targets.carbs,   pct: carbsPercent,   primary: false },
          { label: 'Fat',     val: totals.fat,     target: targets.fat,     pct: fatPercent,     primary: false },
        ].map((macro) => (
          <div key={macro.label} className="bg-surface-2 border border-line rounded-lg p-3 sm:p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-2 truncate">{macro.label}</span>
              <span className="text-muted tabular-nums">{macro.pct}%</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 tabular-nums">
              <div className="text-base sm:text-xl font-bold text-ink">
                {macro.val}g
              </div>
              <div className="text-[11px] text-muted">
                of {macro.target}g
              </div>
            </div>
            <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden">
              <div
                className={`w-full h-full origin-left transition-transform duration-300 rounded-full ${
                  macro.primary ? 'bg-brand' : 'bg-ink-2'
                }`}
                style={{ transform: `scaleX(${Math.min(100, Math.max(0, Number(macro.pct) || 0)) / 100})` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-surface-2 border border-line rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 tabular-nums">
            <Droplets className="w-4 h-4 text-ink-2" />
            <span className="text-xs font-semibold text-ink">Water</span>
            <span className="text-xs text-ink-2 font-medium">
              {waterConsumed} / {targets.waterMl} ml ({waterPercent}%)
            </span>
          </div>
          <div className="w-full sm:w-80 h-1.5 bg-surface rounded-full overflow-hidden">
            <div
              className="w-full h-full bg-ink-2 origin-left transition-transform duration-300 rounded-full"
              style={{ transform: `scaleX(${Math.min(100, Math.max(0, Number(waterPercent) || 0)) / 100})` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onUpdateWater(waterConsumed + 250)}
            disabled={isSaving}
            className="min-h-[38px] px-3 bg-surface hover:bg-surface-3 border border-line rounded-lg text-xs font-medium text-ink transition-colors cursor-pointer tabular-nums"
          >
            +250 ml
          </button>
          <button
            type="button"
            onClick={() => onUpdateWater(waterConsumed + 500)}
            disabled={isSaving}
            className="min-h-[38px] px-3 bg-surface hover:bg-surface-3 border border-line rounded-lg text-xs font-medium text-ink transition-colors cursor-pointer tabular-nums"
          >
            +500 ml
          </button>
          <button
            type="button"
            onClick={() => onUpdateWater(0)}
            disabled={isSaving}
            title="Reset water counter"
            aria-label="Reset water counter"
            className="min-h-[38px] px-2.5 bg-surface border border-line hover:border-line-strong rounded-lg text-muted hover:text-ink transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}

export default NutritionSummaryCard;
