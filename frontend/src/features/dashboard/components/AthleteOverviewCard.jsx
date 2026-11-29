import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Play,
  Dumbbell,
  Calendar,
  TrendingUp,
  Trash2,
  Droplets,
  ChevronRight,
} from 'lucide-react';
import { formatNumber, formatXp, formatBlood } from '../../../utils/formatters';
import {
  MAX_XP,
  MAX_BLOOD,
  XP_LEVEL_STEP,
  DAILY_BLOOD_CAP,
  formatRankLabel,
} from '../../../constants/progression';
import { getRankBadgeColor } from '../../../styles/themeTokens';

export function AthleteOverviewCard({
  athleteName,
  profile,
  clerkUser,
  rankInfo,
  rank,
  level,
  xp,
  levelProgress,
  progressPercent,
  nextRankInfo,
  dailyBudget,
  activeWorkout,
  activeSessionDateInfo,
  onStartWorkout,
  onResumeWorkout,
  onRequestDiscard,
  onOpenRankModal,
}) {
  const rankColor = getRankBadgeColor(rankInfo?.badgeColor);
  const rankTintBorder = `color-mix(in srgb, ${rankColor} 25%, transparent)`;

  return (
    <section className="p-5 sm:p-6 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <div
              className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl border-2 flex items-center justify-center font-brand font-bold text-2xl overflow-hidden bg-surface-2"
              style={{ borderColor: rankColor }}
            >
              {profile?.avatarUrl || clerkUser?.imageUrl ? (
                <img
                  src={profile?.avatarUrl || clerkUser?.imageUrl}
                  alt={athleteName}
                  width="72"
                  height="72"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span style={{ color: rankColor }}>
                  {athleteName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div
              className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold border bg-surface tabular-nums"
              style={{
                borderColor: rankColor,
                color: rankColor,
              }}
            >
              Lv {level || 1}
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onOpenRankModal?.('LADDER')}
                className="text-xs font-semibold px-2.5 py-0.5 rounded bg-surface-2 border hover:opacity-90 transition-opacity inline-flex items-center gap-1 cursor-pointer"
                style={{
                  color: rankColor,
                  borderColor: rankTintBorder,
                }}
              >
                <span>{rank || 'Trainee'}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
              {rankInfo?.title && (
                <span className="text-xs text-muted truncate">{rankInfo.title}</span>
              )}
              {dailyBudget && (
                <button
                  type="button"
                  onClick={() => onOpenRankModal?.('ALLOCATION')}
                  className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2 hover:border-brand/50 transition-colors cursor-pointer"
                >
                  Today: {dailyBudget.totalEarned}/{dailyBudget.totalCap} {dailyBudget.currency}
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenRankModal?.('LEDGER')}
                className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-2 border border-line text-muted hover:text-ink hover:border-brand/50 transition-colors cursor-pointer"
              >
                XP Ledger
              </button>
            </div>
            <h1 className="font-brand text-xl sm:text-2xl font-bold text-ink mt-1 truncate">
              {athleteName}
            </h1>
            <div className="flex items-center gap-3 text-xs text-ink-2 mt-0.5">
              <span>
                Total XP: <strong className="text-ink font-mono tabular-nums">{formatXp(xp)}</strong>
              </span>
              {Boolean(profile?.isXpMaxed) && Number(profile?.blood) > 0 && (
                <>
                  <span>·</span>
                  <span className="text-brand-ink font-semibold flex items-center gap-1 font-mono tabular-nums">
                    <Droplets className="w-3.5 h-3.5 fill-current" />
                    {formatBlood(profile?.blood)}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
          {activeWorkout ? (
            <div className="flex items-center gap-2">
              <button
                onClick={onResumeWorkout}
                className={`min-h-[44px] px-4 py-2 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 ${
                  activeSessionDateInfo?.isYesterday || activeSessionDateInfo?.isOld
                    ? 'bg-amber-500 hover:bg-amber-400 text-black'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{activeSessionDateInfo?.label || 'Resume workout'}</span>
              </button>
              <button
                onClick={onRequestDiscard}
                title="Discard active workout"
                aria-label="Discard active workout"
                className="min-h-[44px] min-w-[44px] p-2.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink-2 hover:text-brand-ink transition-colors flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onStartWorkout}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start workout</span>
            </button>
          )}

          <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
            <Link
              to="/workouts"
              className="min-h-[42px] px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Dumbbell className="w-3.5 h-3.5 text-brand shrink-0" />
              <span>Routines</span>
            </Link>
            <Link
              to="/workouts?tab=history"
              className="min-h-[42px] px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5 text-muted shrink-0" />
              <span>History</span>
            </Link>
            <Link
              to="/overload"
              className="min-h-[42px] px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Progress</span>
            </Link>
          </div>
        </div>
      </div>

      {activeSessionDateInfo?.notice && (
        <div className="mt-5 p-3.5 rounded-lg rr-alert-warn text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{activeSessionDateInfo.notice}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              onClick={onResumeWorkout}
              className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs transition-colors cursor-pointer"
            >
              Resume
            </button>
            <button
              onClick={onRequestDiscard}
              className="px-3 py-1.5 rounded-md bg-surface border border-line text-ink font-medium text-xs transition-colors cursor-pointer"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {profile?.isXpMaxed || xp >= MAX_XP ? (
        <div className="mt-5 pt-5 border-t border-line">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-medium mb-2 gap-1">
            <button
              type="button"
              onClick={() => onOpenRankModal?.('LADDER')}
              className="text-brand-ink flex items-center gap-1.5 hover:underline cursor-pointer text-left"
            >
              <Droplets className="w-3.5 h-3.5 fill-current shrink-0" />
              Blood Ascendance · Tier {profile?.bloodLevel || 1} ({formatRankLabel(profile?.bloodRank, 'Sanguine Initiate')})
            </button>
            <span className="text-ink font-mono font-semibold tabular-nums">
              {formatNumber(profile?.blood)} / {formatNumber(MAX_BLOOD)} Blood
            </span>
          </div>
          <div className="w-full bg-surface-2 h-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-500 ease-out rounded-full"
              style={{ width: `${Math.min(100, Math.round(((profile?.blood || 0) / MAX_BLOOD) * 100))}%` }}
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-muted mt-2 gap-1 tabular-nums">
            <span>Daily cap: {DAILY_BLOOD_CAP} Blood/day</span>
            <span>{formatNumber(Math.max(0, MAX_BLOOD - Number(profile?.blood || 0)))} Blood to max tier</span>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onOpenRankModal?.('LADDER')}
          className="mt-5 pt-5 border-t border-line w-full text-left group cursor-pointer block"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-medium mb-2 gap-1">
            <span className="text-ink-2 group-hover:text-ink transition-colors">
              Level {level || 1} of 7
            </span>
            <span className="text-ink font-mono tabular-nums">
              {formatNumber(levelProgress?.currentLevelXp)} / {formatNumber(levelProgress?.nextLevelXp, String(XP_LEVEL_STEP))} XP ({progressPercent}%)
            </span>
          </div>
          <div className="w-full bg-surface-2 h-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-500 ease-out rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-muted mt-2 gap-1 tabular-nums">
            <span>
              {nextRankInfo ? (
                <>
                  Next rank: <strong className="text-ink font-medium">{nextRankInfo.name}</strong>
                </>
              ) : (
                <span className="text-brand font-semibold">Max level reached</span>
              )}
            </span>
            <span>
              <strong className="text-ink font-mono">{formatNumber(Math.max(0, MAX_XP - Number(xp || 0)))} XP</strong> to Blood Ascendance
            </span>
          </div>
        </button>
      )}
    </section>
  );
}

export default AthleteOverviewCard;
