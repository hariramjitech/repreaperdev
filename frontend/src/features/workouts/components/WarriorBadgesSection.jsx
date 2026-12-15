import React, { useState } from 'react';
import { Award, Lock, ChevronDown, ChevronUp, Flame, Trophy } from 'lucide-react';
import { WARRIOR_BADGES, BADGE_TIER_STYLES } from '../../../constants/badges';
import WarriorBadgeEmblem from './WarriorBadgeEmblem';

export function WarriorBadgesSection({
  unlockedBadges = [],
  sessionBadges = [],
  nextBadges = [],
  showFullArmoryDefault = false,
}) {
  const [showAllArmory, setShowAllArmory] = useState(showFullArmoryDefault);
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const unlockedSet = new Set(
    (Array.isArray(unlockedBadges) ? unlockedBadges : []).map((b) => b.badgeId || b.id)
  );
  const sessionNewSet = new Set(
    (Array.isArray(sessionBadges) ? sessionBadges : [])
      .filter((b) => b.isNew !== false)
      .map((b) => b.badgeId || b.id)
  );

  const visibleCatalog = WARRIOR_BADGES.filter(
    (b) => categoryFilter === 'ALL' || b.category === categoryFilter
  );

  return (
    <section className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-brand-ink shrink-0">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-ink text-sm sm:text-base">
              Warrior Badges
            </h3>
            <p className="text-xs text-muted tabular-nums">
              {unlockedSet.size} / {WARRIOR_BADGES.length} unlocked — earned by pushing volume, RPE, PRs &amp; consistency
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAllArmory((v) => !v)}
          className="min-h-[34px] px-3 py-1 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <span>{showAllArmory ? 'Hide full list' : `View all ${WARRIOR_BADGES.length} badges`}</span>
          {showAllArmory ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {sessionBadges.length > 0 && (
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-brand" />
            <span>
              {sessionNewSet.size > 0 ? 'Newly unlocked & earned this session' : 'Badges triggered this session'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {sessionBadges.map((badge) => {
              const tierClass = BADGE_TIER_STYLES[badge.tier] || BADGE_TIER_STYLES.BRONZE;
              return (
                <div
                  key={badge.badgeId || badge.id}
                  className="p-3.5 rounded-xl bg-surface-2 border border-line-strong flex items-center gap-3.5"
                >
                  <WarriorBadgeEmblem
                    tier={badge.tier}
                    category={badge.category}
                    unlocked
                    size={52}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-ink truncate">{badge.name}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase ${tierClass}`}>
                        {badge.tier}
                      </span>
                      {badge.isNew && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-brand text-white uppercase">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-2 mt-0.5 leading-snug">{badge.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {nextBadges.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <div className="text-xs font-semibold text-ink-2 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-brand" />
            <span>Keep pushing — closest badges to unlock next</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {nextBadges.map((b) => (
              <div key={b.badgeId} className="p-3 rounded-xl bg-surface-2 border border-line flex items-center gap-3">
                <WarriorBadgeEmblem
                  tier={b.tier || 'SILVER'}
                  category={b.category || 'DISCIPLINE'}
                  unlocked={false}
                  size={44}
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink truncate">{b.name}</span>
                    <span className="font-mono text-brand-ink font-semibold tabular-nums">{b.progressPercent}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden">
                    <div className="h-full bg-brand rounded-full transition-all" style={{ width: `${Math.max(4, b.progressPercent)}%` }} />
                  </div>
                  <div className="text-[11px] text-muted flex items-center justify-between gap-2 tabular-nums">
                    <span className="truncate">{b.targetLabel}</span>
                    <span className="shrink-0">{b.current.toLocaleString()} / {b.target.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showAllArmory && (
        <div className="space-y-3 pt-2 border-t border-line">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {['ALL', 'INTENSITY', 'VOLUME', 'STRENGTH', 'DISCIPLINE'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[32px] px-3 rounded-md text-xs font-medium border transition-colors shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-brand border-brand text-white'
                    : 'bg-surface-2 border-line text-ink-2 hover:text-ink'
                }`}
              >
                {cat === 'ALL' ? `All (${WARRIOR_BADGES.length})` : cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
            {visibleCatalog.map((b) => {
              const isUnlocked = unlockedSet.has(b.id) || sessionNewSet.has(b.id);
              const tierClass = BADGE_TIER_STYLES[b.tier] || BADGE_TIER_STYLES.BRONZE;
              return (
                <div
                  key={b.id}
                  className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${
                    isUnlocked
                      ? 'bg-surface-2 border-line-strong'
                      : 'bg-app/40 border-line opacity-80'
                  }`}
                >
                  <div className="relative shrink-0">
                    <WarriorBadgeEmblem
                      tier={b.tier}
                      category={b.category}
                      unlocked={isUnlocked}
                      size={46}
                    />
                    {!isUnlocked && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-surface border border-line flex items-center justify-center text-muted">
                        <Lock className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-ink truncate">{b.name}</span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border uppercase ${isUnlocked ? tierClass : 'border-line text-muted'}`}>
                        {b.tier}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-2 mt-0.5 leading-snug">{b.description}</p>
                    <p className="text-[10px] text-muted mt-1 font-mono">{b.targetLabel}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default WarriorBadgesSection;
