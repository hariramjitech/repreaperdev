import React from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Target,
  ExternalLink,
  Copy,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';

export function NutritionHeaderControls({
  role,
  adminAppUrl,
  selectedDate,
  todayIsoDate,
  isToday,
  isYesterday,
  pageView,
  copyingMeals,
  quickDateStrip,
  copyFeedback,
  formattedSelectedDate,
  onSelectDate,
  onShiftDate,
  onOpenTargets,
  onChangePageView,
  onCopyYesterdayMeals,
}) {
  return (
    <>
      <div className="border-b border-line pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-ink tracking-tight">
            Nutrition
          </h1>
          <p className="text-sm text-ink-2 mt-1 max-w-xl leading-relaxed">
            Log meals and water, manage daily targets, and track 14-day intake trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {(role === 'ADMIN' || role === 'SUPER_ADMIN') && adminAppUrl && (
            <a
              href={`${adminAppUrl}/foods`}
              target="_blank"
              rel="noreferrer"
              title="Manage foods in admin portal"
              className="min-h-[40px] px-3.5 py-2 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-semibold text-ink transition-colors flex items-center gap-1.5"
            >
              <span>Admin foods</span>
              <ExternalLink className="w-3.5 h-3.5 text-muted" />
            </a>
          )}

          <button
            type="button"
            onClick={onOpenTargets}
            className="min-h-[40px] px-3.5 py-2 bg-surface hover:bg-surface-2 border border-line rounded-lg text-xs font-semibold text-ink transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Target className="w-3.5 h-3.5 text-brand" />
            <span>Targets</span>
          </button>

          <Link
            to="/nutrition/analytics"
            className="min-h-[40px] px-3.5 py-2 bg-surface hover:bg-surface-2 border border-line rounded-lg text-xs font-semibold text-ink transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5 text-ink-2" />
            <span>Calculator</span>
          </Link>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangePageView('LOG')}
            className={`min-h-[40px] px-3.5 py-2 text-sm font-medium border-b-2 transition-colors cursor-pointer -mb-px ${
              pageView === 'LOG'
                ? 'border-brand text-ink font-semibold'
                : 'border-transparent text-ink-2 hover:text-ink'
            }`}
          >
            Daily log
          </button>
          <button
            type="button"
            onClick={() => onChangePageView('HISTORY')}
            className={`min-h-[40px] px-3.5 py-2 text-sm font-medium border-b-2 transition-colors cursor-pointer -mb-px ${
              pageView === 'HISTORY'
                ? 'border-brand text-ink font-semibold'
                : 'border-transparent text-ink-2 hover:text-ink'
            }`}
          >
            14-day history
          </button>
        </div>

        {pageView === 'LOG' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="Select date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) onSelectDate(e.target.value);
              }}
              className="min-h-[36px] px-2.5 rounded-lg bg-surface border border-line text-xs text-ink outline-none focus:border-brand cursor-pointer tabular-nums"
            />
            {!isToday && (
              <button
                type="button"
                onClick={() => onSelectDate(todayIsoDate)}
                className="min-h-[36px] px-3 rounded-lg bg-brand text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Today
              </button>
            )}
            {isToday && (
              <button
                type="button"
                onClick={onCopyYesterdayMeals}
                disabled={copyingMeals}
                title="Copy meals from yesterday into today's log"
                className="min-h-[36px] px-3 rounded-lg bg-surface hover:bg-surface-2 border border-line text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-muted" />
                <span>{copyingMeals ? 'Copying...' : "Copy yesterday's meals"}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {pageView === 'LOG' && (
        <div className="bg-surface border border-line rounded-xl p-1.5 sm:p-2 flex items-center justify-between gap-1">
          <button
            type="button"
            onClick={() => onShiftDate(-1)}
            title="Previous Day"
            aria-label="Previous Day"
            className="min-h-[40px] min-w-[32px] sm:min-w-[36px] flex items-center justify-center text-muted hover:text-ink rounded-lg hover:bg-surface-2 transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1 flex-1 min-w-0">
            {quickDateStrip.map((item) => {
              const isSelected = item.iso === selectedDate;
              return (
                <button
                  type="button"
                  key={item.iso}
                  onClick={() => {
                    if (item.iso !== selectedDate) onSelectDate(item.iso);
                  }}
                  className={`flex-1 min-w-0 py-1.5 px-0.5 sm:px-1 rounded-lg text-center flex flex-col items-center justify-center transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-surface-2 border-brand text-ink'
                      : 'bg-transparent border-transparent hover:bg-surface-2/60 text-muted hover:text-ink'
                  }`}
                >
                  <span className="text-[10px] sm:text-[11px] font-medium truncate max-w-full">{item.dayName}</span>
                  <span className="text-xs sm:text-sm font-bold text-ink mt-0.5 tabular-nums">{item.dayNum}</span>
                  {item.isToday && <span className="w-1 h-1 rounded-full bg-brand mt-0.5" />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onShiftDate(1)}
            title="Next Day"
            aria-label="Next Day"
            className="min-h-[40px] min-w-[32px] sm:min-w-[36px] flex items-center justify-center text-muted hover:text-ink rounded-lg hover:bg-surface-2 transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {copyFeedback && (
        <div className="p-3.5 rounded-lg rr-alert-success text-xs sm:text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{copyFeedback}</span>
        </div>
      )}

      {pageView === 'LOG' && !isToday && (
        <div className="p-3 rounded-lg bg-surface-2 border border-line text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-ink-2">
            <AlertCircle className="w-4 h-4 text-muted shrink-0" />
            <span>
              Viewing {isYesterday ? `yesterday’s log (${formattedSelectedDate})` : formattedSelectedDate}.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(todayIsoDate)}
            className="px-3 py-1.5 rounded-md bg-brand hover:bg-brand-hover text-white font-semibold text-xs shrink-0 cursor-pointer"
          >
            Jump to today
          </button>
        </div>
      )}
    </>
  );
}

export default NutritionHeaderControls;
