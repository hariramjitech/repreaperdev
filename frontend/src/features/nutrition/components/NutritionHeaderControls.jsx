import React from 'react';
import { Link } from 'react-router-dom';
import {
  Utensils,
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
  yesterdayIsoDate,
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
      <div className="border-b border-line pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Utensils className="w-5 h-5 text-brand" />
            <h1 className="text-2xl sm:text-3xl font-brand font-bold text-ink tracking-tight">
              Nutrition
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted mt-1.5 max-w-xl leading-relaxed">
            Log meals and water, manage daily calorie and macro targets, and track 14-day intake trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center">
          {(role === 'ADMIN' || role === 'SUPER_ADMIN') && adminAppUrl && (
            <a
              href={`${adminAppUrl}/foods`}
              target="_blank"
              rel="noreferrer"
              title="Manage foods in admin portal"
              className="min-h-[42px] px-3.5 py-2 rr-alert-danger hover:opacity-90 rounded-[10px] text-xs font-semibold transition-opacity flex items-center gap-1.5"
            >
              <span>Admin foods</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <div className="flex items-center bg-surface border border-line rounded-[10px] p-1 gap-1">
            <button
              type="button"
              onClick={() => onShiftDate(-1)}
              aria-label="Previous Day"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center text-muted hover:text-ink rounded-[8px] hover:bg-surface-2 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 px-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) onSelectDate(e.target.value);
                }}
                className="bg-transparent text-xs font-mono font-semibold text-ink border-none outline-none cursor-pointer"
              />
              {!isToday && (
                <button
                  type="button"
                  onClick={() => onSelectDate(todayIsoDate)}
                  className="px-2 py-0.5 rounded-[5px] bg-brand/10 hover:bg-brand/20 text-brand-ink text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  Today
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onShiftDate(1)}
              aria-label="Next Day"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center text-muted hover:text-ink rounded-[8px] hover:bg-surface-2 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenTargets}
            className="min-h-[42px] px-3.5 py-2 bg-surface hover:bg-surface-2 border border-line rounded-[10px] text-xs font-semibold text-ink-2 hover:text-ink transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Target className="w-4 h-4 text-brand" />
            <span>Targets</span>
          </button>

          <Link
            to="/nutrition/analytics"
            className="min-h-[42px] px-3.5 py-2 bg-surface hover:bg-surface-2 border border-line rounded-[10px] text-xs font-semibold text-[var(--success-ink)] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <TrendingUp className="w-4 h-4" />
            <span>Calculator &amp; Targets</span>
          </Link>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangePageView('LOG')}
            className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              pageView === 'LOG'
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Daily log
          </button>
          <button
            type="button"
            onClick={() => onChangePageView('HISTORY')}
            className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              pageView === 'HISTORY'
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            14-day history
          </button>
        </div>

        {pageView === 'LOG' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectDate(yesterdayIsoDate)}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer border ${
                isYesterday
                  ? 'rr-alert-warn'
                  : 'bg-surface border-line text-muted hover:text-ink'
              }`}
            >
              Yesterday
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(todayIsoDate)}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer border ${
                isToday
                  ? 'bg-brand/10 border-brand/40 text-brand-ink'
                  : 'bg-surface border-line text-muted hover:text-ink'
              }`}
            >
              Today
            </button>
            {isToday && (
              <button
                type="button"
                onClick={onCopyYesterdayMeals}
                disabled={copyingMeals}
                title="Copy meals from yesterday into today's log"
                className="px-3 py-1.5 rounded-[8px] bg-surface hover:bg-surface-2 border border-line text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-muted" />
                <span>{copyingMeals ? 'Copying...' : "Copy yesterday's meals"}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {pageView === 'LOG' && (
        <div className="bg-surface border border-line rounded-[12px] p-2.5 flex items-center justify-between gap-1.5 sm:gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => onShiftDate(-1)}
            title="Previous Day"
            aria-label="Previous Day"
            className="min-h-[42px] min-w-[36px] flex items-center justify-center text-muted hover:text-ink rounded-[8px] hover:bg-surface-2 transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 justify-around">
            {quickDateStrip.map((item) => {
              const isSelected = item.iso === selectedDate;
              return (
                <button
                  type="button"
                  key={item.iso}
                  onClick={() => {
                    if (item.iso !== selectedDate) onSelectDate(item.iso);
                  }}
                  className={`flex-1 min-w-[48px] max-w-[120px] py-1.5 px-1 rounded-[9px] text-center flex flex-col items-center justify-center transition-colors cursor-pointer border ${
                    isSelected
                      ? item.isYesterday
                        ? 'rr-alert-warn'
                        : item.isToday
                          ? 'bg-brand/10 border-brand text-ink'
                          : 'bg-surface-3 border-line-strong text-ink'
                      : 'bg-surface-2 border-line hover:border-line-strong text-muted hover:text-ink'
                  }`}
                >
                  <span className="text-[11px] font-mono font-semibold">{item.dayName}</span>
                  <span className="text-sm font-bold font-mono text-ink mt-0.5 tabular-nums">{item.dayNum}</span>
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
            className="min-h-[42px] min-w-[36px] flex items-center justify-center text-muted hover:text-ink rounded-[8px] hover:bg-surface-2 transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {copyFeedback && (
        <div className="p-3.5 rounded-[10px] rr-alert-success text-xs sm:text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{copyFeedback}</span>
        </div>
      )}

      {pageView === 'LOG' && isYesterday && (
        <div className="p-3.5 rounded-[10px] rr-alert-warn text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Viewing yesterday&apos;s log ({formattedSelectedDate}). Any changes will apply to yesterday.</span>
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(todayIsoDate)}
            className="px-3 py-1.5 rounded-[8px] bg-brand hover:bg-brand-hover text-white font-semibold text-xs shrink-0 cursor-pointer"
          >
            Jump to today
          </button>
        </div>
      )}

      {pageView === 'LOG' && !isToday && !isYesterday && (
        <div className="p-3.5 rounded-[10px] rr-alert-info text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Viewing log for <strong>{formattedSelectedDate}</strong>.</span>
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(todayIsoDate)}
            className="px-3 py-1.5 rounded-[8px] bg-brand hover:bg-brand-hover text-white font-semibold text-xs shrink-0 cursor-pointer"
          >
            Jump to today
          </button>
        </div>
      )}
    </>
  );
}

export default NutritionHeaderControls;
