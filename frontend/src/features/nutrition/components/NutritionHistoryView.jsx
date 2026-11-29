import React from 'react';
import {
  Calendar,
  Flame,
  Zap,
  History,
  RotateCcw,
  Copy,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { formatNumber } from '../../../utils/formatters';

export function NutritionHistoryView({
  historyData,
  historyLoading,
  todayIsoDate,
  yesterdayIsoDate,
  expandedHistoryDays,
  copyingMeals,
  mealPhases,
  formatSelectedDate,
  onToggleExpandDay,
  onCopyDayMeals,
  onEditDay,
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-surface border border-line p-4 sm:p-5 rounded-[12px] space-y-1">
          <div className="text-xs font-medium text-muted flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand" />
            Days tracked
          </div>
          <div className="text-2xl sm:text-3xl font-brand font-bold text-ink tabular-nums">
            {historyData?.summary?.daysTracked || 0} / 14
          </div>
          <div className="text-xs text-muted">Days with logged food</div>
        </div>

        <div className="bg-surface border border-line p-4 sm:p-5 rounded-[12px] space-y-1">
          <div className="text-xs font-medium text-muted flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[var(--warn-ink)]" />
            Average calories
          </div>
          <div className="text-2xl sm:text-3xl font-brand font-bold text-[var(--warn-ink)] tabular-nums">
            {formatNumber(historyData?.summary?.averageCalories || 0)} kcal
          </div>
          <div className="text-xs text-muted">Average daily intake</div>
        </div>

        <div className="bg-surface border border-line p-4 sm:p-5 rounded-[12px] space-y-1">
          <div className="text-xs font-medium text-muted flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[var(--success-ink)]" />
            Average protein
          </div>
          <div className="text-2xl sm:text-3xl font-brand font-bold text-[var(--success-ink)] tabular-nums">
            {historyData?.summary?.averageProtein || 0} g
          </div>
          <div className="text-xs text-muted">Average daily protein</div>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-[12px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-sm sm:text-base font-bold text-ink font-brand flex items-center gap-2">
            <History className="w-4 h-4 text-brand" />
            <span>14-day nutrition log</span>
          </h3>
          <span className="text-xs text-muted">Select a day to view or log meals</span>
        </div>

        {historyLoading ? (
          <div className="py-12 flex items-center justify-center text-muted gap-2 text-xs">
            <RotateCcw className="w-4 h-4 animate-spin text-brand" />
            <span>Loading nutrition history...</span>
          </div>
        ) : !historyData?.history || historyData.history.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted">
            No nutrition records found for the last 14 days.
          </div>
        ) : (
          <div className="space-y-3">
            {historyData.history.map((day) => {
              const isDayToday = day.dateKey === todayIsoDate;
              const isDayYesterday = day.dateKey === yesterdayIsoDate;
              const dateFormatted = formatSelectedDate(day.dateKey);
              const calRatio = Math.min(100, Math.round((day.totalCalories / (day.targetCalories || 2000)) * 100));
              const isExpanded = expandedHistoryDays.has(day.dateKey);

              return (
                <div
                  key={day.dateKey}
                  className={`p-4 sm:p-5 rounded-[12px] border transition-colors ${
                    day.hasEntries
                      ? 'bg-surface-2 border-line hover:border-line-strong'
                      : 'bg-surface-2/40 border-line opacity-75'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div
                      onClick={() => onToggleExpandDay(day.dateKey)}
                      className="space-y-1.5 cursor-pointer flex-1"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm sm:text-base text-ink">
                          {isDayToday ? 'Today' : isDayYesterday ? 'Yesterday' : dateFormatted}
                        </span>
                        <span className="text-xs font-mono text-muted">({day.dateKey})</span>
                        {day.hasEntries ? (
                          <span className="px-2 py-0.5 rounded-[5px] text-xs font-mono font-semibold rr-alert-success">
                            {day.entriesCount} items
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-[5px] text-xs font-mono bg-surface text-muted border border-line">
                            No entries
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-muted font-mono tabular-nums">
                        <span>
                          Calories: <strong className="text-ink">{day.totalCalories}</strong> / {day.targetCalories} kcal ({calRatio}%)
                        </span>
                        <span>·</span>
                        <span>
                          Protein: <strong className="text-[var(--success-ink)]">{day.totalProtein}g</strong> / {day.targetProtein}g
                        </span>
                        <span>·</span>
                        <span>
                          Carbs: <strong className="text-[var(--warn-ink)]">{day.totalCarbs}g</strong>
                        </span>
                        <span>·</span>
                        <span>
                          Fat: <strong className="text-[var(--info-ink)]">{day.totalFat}g</strong>
                        </span>
                        {day.waterConsumedMl > 0 && (
                          <>
                            <span>·</span>
                            <span>
                              Water: <strong className="text-[var(--info-ink)]">{day.waterConsumedMl}ml</strong>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                      {day.hasEntries && !isDayToday && (
                        <button
                          type="button"
                          onClick={() => onCopyDayMeals(day.dateKey)}
                          disabled={copyingMeals}
                          title={`Copy all meals from ${dateFormatted} to today's log`}
                          className="min-h-[38px] px-3 py-1.5 rounded-[9px] rr-alert-success text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer flex items-center gap-1.5"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Copy to today</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleExpandDay(day.dateKey)}
                        title={isExpanded ? 'Hide items' : 'View items'}
                        className="min-h-[38px] px-3 py-1.5 rounded-[9px] bg-surface hover:bg-surface-3 border border-line text-xs font-semibold text-ink-2 hover:text-ink transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <span>{isExpanded ? 'Hide' : 'View items'}</span>
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-muted" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-muted" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditDay(day.dateKey)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-[9px] bg-brand/10 hover:bg-brand/20 border border-brand/35 text-xs font-semibold text-brand-ink transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-line space-y-3">
                      {(!day.entries || day.entries.length === 0) ? (
                        <div className="text-center py-4 text-xs text-muted bg-surface rounded-[10px] border border-line">
                          No meals were logged on this day.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {mealPhases.map((phase) => {
                            const phaseItems = (day.entries || []).filter((e) => e.phase === phase.id);
                            if (phaseItems.length === 0) return null;
                            const pCalories = phaseItems.reduce((acc, i) => acc + Number(i.calories || 0), 0);
                            const pProtein = phaseItems.reduce((acc, i) => acc + Number(i.protein || 0), 0);
                            return (
                              <div key={phase.id} className="bg-surface rounded-[10px] p-3.5 border border-line space-y-2">
                                <div className="flex items-center justify-between text-xs font-semibold text-muted border-b border-line pb-1.5 tabular-nums">
                                  <span className="text-ink">{phase.name}</span>
                                  <span className="font-mono">
                                    {pCalories} kcal · <strong className="text-[var(--success-ink)]">{pProtein}g P</strong>
                                  </span>
                                </div>
                                <div className="divide-y divide-line">
                                  {phaseItems.map((item, idx) => (
                                    <div key={item._id || `${item.name}-${idx}`} className="py-2 flex items-center justify-between text-xs">
                                      <div className="min-w-0 pr-2">
                                        <div className="font-semibold text-ink truncate">{item.name}</div>
                                        <div className="text-xs font-mono text-muted">
                                          {item.quantity !== 1 ? `${item.quantity} × ` : ''}{item.portion}
                                        </div>
                                      </div>
                                      <div className="text-right font-mono text-xs text-ink-2 shrink-0 tabular-nums">
                                        <span className="font-bold text-ink">{item.calories} kcal</span>
                                        <div className="text-[11px] text-muted">
                                          <span className="text-[var(--success-ink)]">{item.protein}P</span> · <span className="text-[var(--warn-ink)]">{item.carbs}C</span> · <span className="text-[var(--info-ink)]">{item.fat}F</span>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default NutritionHistoryView;
