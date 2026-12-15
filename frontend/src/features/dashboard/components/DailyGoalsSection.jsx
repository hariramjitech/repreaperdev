import React from 'react';
import { CheckCircle2, Loader2, RotateCcw, Flame, Shield } from 'lucide-react';
import { DAILY_XP_CAP, REST_DAY_XP } from '../../../constants/progression';

export function DailyGoalsSection({
  quests,
  isLoading,
  claimingQuestId,
  onClaimQuest,
  isClaimingRest,
  restClaimedToday: restClaimedTodayOverride,
  onClaimRest,
  isXpMaxed = false,
  dailyBudget = null,
  streakInfo = null,
}) {
  const currency = dailyBudget?.currency || (isXpMaxed ? 'BLOOD' : 'XP');
  const unitLabel =
    currency === 'PARAGON' ? 'Paragon' : currency === 'BLOOD' ? 'Blood' : 'XP';
  const restClaimedToday = restClaimedTodayOverride ?? Boolean(dailyBudget?.restDayClaimedToday);
  const dailyTotalRemaining = dailyBudget ? dailyBudget.remainingDailyTotal : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <section className="lg:col-span-2 rounded-xl bg-surface border border-line overflow-hidden shadow-[var(--shadow-card)]">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Today&apos;s goals
            </h2>
            <p className="text-xs text-muted mt-0.5 tabular-nums">
              {dailyBudget
                ? `Goals today: ${dailyBudget.questEarned}/${dailyBudget.questCap} ${unitLabel} · Daily cap remaining: ${dailyBudget.remainingDailyTotal}/${dailyBudget.totalCap} ${unitLabel}`
                : `Up to ${DAILY_XP_CAP} ${unitLabel} per day`}
            </p>
          </div>
          <span className="text-xs text-muted shrink-0">
            Resets at midnight
          </span>
        </div>

        {isLoading ? (
          <div className="p-5 space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 skeleton" />
            ))}
          </div>
        ) : quests.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-2">
            Log a workout today to see your daily goals.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {quests.map((q) => {
              const isClaiming = claimingQuestId === q._id;
              const hasNumericTarget =
                q.targetMetric === 'SETS_COUNT' || q.targetMetric === 'VOLUME_KG';
              const progressPct = q.isCompleted
                ? 100
                : hasNumericTarget && q.targetValue > 0
                ? Math.min(100, Math.round(((q.currentValue || 0) / q.targetValue) * 100))
                : 0;

              return (
                <div
                  key={q._id}
                  className={`px-5 py-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    q.isClaimed ? 'opacity-60' : ''
                  }`}
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-ink">{q.title}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2 tabular-nums">
                        +{q.xpReward} {unitLabel}
                      </span>
                    </div>
                    <p className="text-xs text-ink-2">{q.description}</p>
                    {hasNumericTarget && (
                      <div className="space-y-1 max-w-xs pt-0.5">
                        <div className="w-full h-1.5 rounded-full bg-surface-2 overflow-hidden">
                          <div
                            className="h-full bg-brand transition-all duration-300 rounded-full"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <div className="text-[11px] text-muted tabular-nums flex items-center justify-between gap-2">
                          <span>
                            {Math.min(q.currentValue || 0, q.targetValue)} / {q.targetValue}
                            {q.targetMetric === 'VOLUME_KG' ? ' kg' : ' sets'}
                          </span>
                          {!q.isCompleted && q.targetValue > (q.currentValue || 0) && (
                            <span>
                              {(q.targetValue - (q.currentValue || 0)).toLocaleString()}
                              {q.targetMetric === 'VOLUME_KG' ? ' kg' : ''} left
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end sm:justify-start">
                    {q.isClaimed ? (
                      <span className="text-xs font-medium text-ink-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[var(--success-ink)]" />
                        Claimed
                      </span>
                    ) : q.isCompleted ? (
                      <button
                        type="button"
                        onClick={() => onClaimQuest(q._id)}
                        disabled={isClaiming}
                        title={dailyTotalRemaining === 0 ? 'Daily cap reached; intense 1.5x/2.0x workouts raise your daily cap' : undefined}
                        className="w-full sm:w-auto min-h-[38px] px-4 py-1.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {isClaiming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>{dailyTotalRemaining === 0 ? 'Mark complete' : `Claim +${q.xpReward} ${unitLabel}`}</span>
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-muted px-2.5 py-1 rounded-md bg-surface-2 border border-line">
                        In progress
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="p-5 sm:p-6 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)] flex flex-col justify-between space-y-5">
        {isLoading ? (
          <>
            <div className="space-y-3" aria-label="Loading rest-day status">
              <div className="h-5 w-24 skeleton rounded" />
              <div className="h-10 skeleton rounded" />
            </div>
            <div className="h-[42px] skeleton rounded-lg" />
          </>
        ) : (
          <>
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-ink">
                  Streak &amp; Rest Day
                </h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2 tabular-nums">
                  +{dailyBudget?.restDayXp || REST_DAY_XP} {unitLabel}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-ink-2 mt-2 leading-relaxed">
                Protect your daily streak on scheduled recovery days. Every 7-day streak earns a Streak Shield (up to 5).
              </p>

              {streakInfo && (
                <div className="mt-3 p-3 rounded-lg bg-surface-2 border border-line space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                      <Flame className="w-3.5 h-3.5 text-brand" />
                      {streakInfo.currentStreak || 0} day streak
                    </span>
                    <span className="text-muted">
                      Best: <strong className="text-ink-2">{streakInfo.longestStreak || 0}d</strong>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                      <Shield className="w-3.5 h-3.5" />
                      {streakInfo.streakFreezes ?? 1} / {streakInfo.maxStreakFreezes || 5} Streak Shields
                    </span>
                    <span className="text-brand-ink font-semibold">
                      +{streakInfo.streakBonusPercent || 0}% XP bonus
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
          type="button"
          onClick={onClaimRest}
          disabled={isClaimingRest || restClaimedToday}
          className="w-full min-h-[42px] py-2 rounded-lg bg-surface-2 hover:bg-surface-3 disabled:opacity-60 border border-line hover:border-line-strong text-xs font-semibold text-ink transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {isClaimingRest ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-brand" />
              <span>Saving...</span>
            </>
          ) : restClaimedToday ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--success-ink)]" />
              <span>Streak protected today</span>
            </>
          ) : (
            <>
              <RotateCcw className="w-3.5 h-3.5 text-ink-2" />
              <span>Claim rest day (+{dailyBudget?.restDayXp || REST_DAY_XP} {unitLabel})</span>
            </>
          )}
            </button>
          </>
        )}
      </section>
    </div>
  );
}

export default DailyGoalsSection;
