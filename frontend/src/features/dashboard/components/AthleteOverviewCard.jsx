import React from 'react';
import {
  AlertCircle,
  Play,
  Trash2,
  Droplets,
  ChevronRight,
  Flame,
  Shield,
} from 'lucide-react';
import { formatNumber, formatXp, formatBlood, formatVolume } from '../../../utils/formatters';
import {
  MAX_XP,
  MAX_BLOOD,
  PARAGON_STEP,
  XP_PER_LEVEL,
  DAILY_BLOOD_CAP,
  formatRankLabel,
} from '../../../constants/progression';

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
  activeWorkout,
  activeSessionDateInfo,
  onStartWorkout,
  onResumeWorkout,
  onRequestDiscard,
  onOpenRankModal,
}) {
  return (
    <section
      className="relative overflow-hidden p-5 sm:p-6 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)]"
      style={{
        backgroundImage:
          'radial-gradient(circle at top right, rgba(225, 6, 0, 0.08), transparent 45%)',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-line-strong ring-1 ring-inset ring-white/5 flex items-center justify-center font-display font-bold text-xl overflow-hidden bg-surface-2 shrink-0">
            {profile?.avatarUrl || clerkUser?.imageUrl ? (
              <img
                src={profile?.avatarUrl || clerkUser?.imageUrl}
                alt={athleteName}
                width="64"
                height="64"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-ink">
                {athleteName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onOpenRankModal?.('LADDER')}
                className="text-xs font-semibold text-ink-2 hover:text-ink inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: rankInfo?.badgeColor || '#E10600' }}
                />
                {rankInfo?.rankBadge && (
                  <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink font-mono text-[10px] font-bold uppercase">
                    {rankInfo.rankBadge}
                  </span>
                )}
                <span>{rank || 'E-Rank Trainee'}</span>
                <span className="text-muted">·</span>
                <span className="tabular-nums font-bold text-ink">Lv {level || 1}</span>
                <ChevronRight className="w-3.5 h-3.5 text-muted" />
              </button>
              {(Number(profile?.currentStreak || 0) > 0 || Number(profile?.streakFreezes ?? 1) > 0) && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-2 border border-line text-[11px] font-semibold text-ink tabular-nums">
                  <Flame className={`w-3 h-3 ${Number(profile?.currentStreak || 0) > 0 ? 'text-brand' : 'text-muted'}`} />
                  <span>{Number(profile?.currentStreak || 0)}d streak</span>
                  <span className="text-muted">·</span>
                  <Shield className="w-3 h-3 text-emerald-400" />
                  <span>{Number(profile?.streakFreezes ?? 1)}</span>
                </span>
              )}
              {rankInfo?.title && (
                <span className="hidden sm:inline text-xs text-muted truncate">
                  · {rankInfo.title}
                </span>
              )}
            </div>

            <h1 className="font-display text-xl sm:text-2xl font-bold text-ink mt-0.5 truncate">
              {athleteName}
            </h1>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-2 mt-1 tabular-nums">
              <span>
                <strong className="text-ink font-semibold">{formatXp(xp)}</strong> total
              </span>
              {Number(profile?.totalWorkouts || 0) > 0 && (
                <>
                  <span className="text-muted">·</span>
                  <span>
                    <strong className="text-ink font-semibold">{formatNumber(profile.totalWorkouts)}</strong>{' '}
                    {Number(profile.totalWorkouts) === 1 ? 'workout' : 'workouts'}
                  </span>
                </>
              )}
              {Number(profile?.totalReps || 0) > 0 && (
                <>
                  <span className="text-muted">·</span>
                  <span>
                    <strong className="text-ink font-semibold">{formatNumber(profile.totalReps)}</strong> reps
                  </span>
                </>
              )}
              {Number(profile?.totalVolumeKg || 0) > 0 && (
                <>
                  <span className="text-muted">·</span>
                  <span>
                    <strong className="text-ink font-semibold">
                      {formatVolume(profile.totalVolumeKg, profile?.preferredUnits)}
                    </strong>{' '}
                    lifted
                  </span>
                </>
              )}
              {Boolean(profile?.isXpMaxed || xp >= MAX_XP) && (
                <>
                  <span className="text-muted">·</span>
                  <span className="text-brand-ink font-semibold flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 fill-current" />
                    {formatBlood(profile?.blood || 0)}
                  </span>
                </>
              )}
              {Number(profile?.paragonXp || 0) > 0 && (
                <>
                  <span className="text-muted">·</span>
                  <span className="text-ink font-semibold">
                    Paragon {profile?.paragonLevel || 0} ({formatNumber(profile?.paragonXp)})
                  </span>
                </>
              )}
              <span className="text-muted">·</span>
              <button
                type="button"
                onClick={() => onOpenRankModal?.('LEDGER')}
                className="text-muted hover:text-ink transition-colors cursor-pointer"
              >
                XP ledger
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeWorkout ? (
            <>
              <button
                type="button"
                onClick={onResumeWorkout}
                className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-[var(--shadow-brand)] cursor-pointer shrink-0"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{activeSessionDateInfo?.label || 'Resume workout'}</span>
              </button>
              <button
                type="button"
                onClick={onRequestDiscard}
                title="Discard active workout"
                aria-label="Discard active workout"
                className="min-h-[44px] min-w-[44px] p-2.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink-2 hover:text-brand-ink transition-colors flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onStartWorkout}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-[var(--shadow-brand)] cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start workout</span>
            </button>
          )}
        </div>
      </div>

      {activeSessionDateInfo?.notice && (
        <div className="mt-4 p-3.5 rounded-lg rr-alert-warn text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{activeSessionDateInfo.notice}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={onResumeWorkout}
              className="px-3 py-1.5 rounded-md bg-surface border border-line-strong text-ink font-semibold text-xs hover:bg-surface-2 transition-colors cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRequestDiscard}
              className="px-3 py-1.5 rounded-md text-ink-2 hover:text-ink font-medium text-xs transition-colors cursor-pointer"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {(profile?.isXpMaxed || xp >= MAX_XP) && Number(profile?.blood || 0) >= MAX_BLOOD ? (
        <div className="mt-5 pt-4 border-t border-line">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-medium mb-2 gap-1">
            <button
              type="button"
              onClick={() => onOpenRankModal?.('LADDER')}
              className="text-brand-ink flex items-center gap-1.5 hover:underline cursor-pointer text-left"
            >
              <Droplets className="w-3.5 h-3.5 fill-current shrink-0" />
              Eternal Paragon · Tier {profile?.paragonLevel || 0} (Max XP &amp; Max Blood Cleared)
            </button>
            <span className="text-ink font-semibold tabular-nums">
              {formatNumber(Number(profile?.paragonXp || 0) % PARAGON_STEP)} / {formatNumber(PARAGON_STEP)} Paragon Essence
            </span>
          </div>
          <div className="w-full bg-surface-2 h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-500 ease-out rounded-full"
              style={{ width: `${Math.max(4, Math.min(100, Math.round(((Number(profile?.paragonXp || 0) % PARAGON_STEP) / PARAGON_STEP) * 100)))}%` }}
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-muted mt-2 gap-1 tabular-nums">
            <span>All overflow XP converts 1:1 into infinite Paragon Tiers</span>
            <span>{formatNumber(profile?.paragonXp || 0)} total Paragon Essence</span>
          </div>
        </div>
      ) : profile?.isXpMaxed || xp >= MAX_XP ? (
        <div className="mt-5 pt-4 border-t border-line">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-medium mb-2 gap-1">
            <button
              type="button"
              onClick={() => onOpenRankModal?.('LADDER')}
              className="text-brand-ink flex items-center gap-1.5 hover:underline cursor-pointer text-left"
            >
              <Droplets className="w-3.5 h-3.5 fill-current shrink-0" />
              Blood Ascendance · Tier {profile?.bloodLevel || 1} ({formatRankLabel(profile?.bloodRank, 'Sanguine Initiate')})
            </button>
            <span className="text-ink font-semibold tabular-nums">
              {formatNumber(profile?.blood || 0)} / {formatNumber(MAX_BLOOD)} Blood
            </span>
          </div>
          <div className="w-full bg-surface-2 h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-500 ease-out rounded-full"
              style={{ width: `${Math.min(100, Math.round(((profile?.blood || 0) / MAX_BLOOD) * 100))}%` }}
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-muted mt-2 gap-1 tabular-nums">
            <span>Daily cap: {DAILY_BLOOD_CAP} Blood/day (up to 26 on 2x effort)</span>
            <span>{formatNumber(Math.max(0, MAX_BLOOD - Number(profile?.blood || 0)))} Blood to Eternal Paragon</span>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onOpenRankModal?.('LADDER')}
          className="mt-5 pt-4 border-t border-line w-full text-left group cursor-pointer block"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-medium mb-2 gap-1">
            <span className="text-ink-2 group-hover:text-ink transition-colors">
              Lv {level || 1} → Lv {(level || 1) + 1} · Linear Level Progress ({XP_PER_LEVEL} XP / level)
            </span>
            <span className="text-ink font-semibold tabular-nums">
              {formatNumber(levelProgress?.currentLevelXp)} / {formatNumber(levelProgress?.nextLevelXp, String(XP_PER_LEVEL))} XP ({progressPercent}%)
            </span>
          </div>
          <div className="w-full bg-surface-2 h-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-500 ease-out rounded-full"
              style={{ width: `${Math.max(2, progressPercent)}%` }}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-muted mt-2 gap-1 tabular-nums">
            <span>
              {nextRankInfo ? (
                <>
                  Next rank: <strong className="text-ink font-medium">{nextRankInfo.name}</strong> (Lv {nextRankInfo.firstLevel || '—'})
                </>
              ) : (
                <span className="text-brand-ink font-semibold">Shadow Monarch rank achieved</span>
              )}
            </span>
            <span>
              {nextRankInfo ? (
                <>
                  <strong className="text-ink-2 font-medium">{formatNumber(nextRankInfo.xpRemaining)} XP</strong> to {nextRankInfo.rankBadge || nextRankInfo.name}
                </>
              ) : (
                <strong className="text-ink-2 font-medium">{formatNumber(XP_PER_LEVEL - (levelProgress?.currentLevelXp || 0))} XP to Lv {(level || 1) + 1}</strong>
              )}
            </span>
          </div>
        </button>
      )}
    </section>
  );
}

export default AthleteOverviewCard;
