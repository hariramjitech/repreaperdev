import React, { useState, useEffect } from 'react';
import { Trophy, Flame, Zap, Shield, Award, ArrowRight } from 'lucide-react';
import { formatKg } from '../../../utils/formatters';

function AnimatedCounter({ value, duration = 1000 }) {
  const [display, setDisplay] = useState(0);
  const end = Number(value) || 0;

  useEffect(() => {
    if (end <= 0) return;
    let startTime = null;
    let animId;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(end * easeOut));
      if (progress < 1) {
        animId = requestAnimationFrame(animate);
      }
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [end, duration]);

  return <>{end <= 0 ? 0 : display}</>;
}

function getLevelProgressInfo(totalXp, isBlood = false) {
  if (isBlood) {
    const blood = Math.max(0, Number(totalXp) || 0);
    const level = Math.min(7, Math.floor(blood / 1000) + 1);
    const currentInLevel = blood % 1000;
    const nextLevelBlood = 1000;
    const percent = Math.min(100, Math.round((currentInLevel / nextLevelBlood) * 100));
    const ranks = [
      'Sanguine Initiate', 'Crimson Stalker', 'Blood Forger',
      'Gore Executioner', 'Scarlet Sovereign', 'Blood Overlord', 'Ascended Blood God'
    ];
    return {
      level,
      rankName: ranks[level - 1] || 'Sanguine Initiate',
      currentInLevel,
      maxInLevel: nextLevelBlood,
      percent,
      isBlood: true,
    };
  }

  const xp = Math.max(0, Number(totalXp) || 0);
  if (xp >= 7440) {
    return {
      level: 7,
      rankName: 'Grim Reaper',
      currentInLevel: 1500,
      maxInLevel: 1500,
      percent: 100,
      isBlood: false,
    };
  }

  const step = 990;
  if (xp < 5940) {
    const level = Math.floor(xp / step) + 1;
    const currentInLevel = xp % step;
    const percent = Math.min(100, Math.round((currentInLevel / step) * 100));
    const ranks = ['Trainee', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];
    return {
      level,
      rankName: ranks[level - 1] || 'Trainee',
      currentInLevel,
      maxInLevel: step,
      percent,
      isBlood: false,
    };
  }

  const currentInLevel = xp - 5940;
  const maxInLevel = 1500;
  const percent = Math.min(100, Math.round((currentInLevel / maxInLevel) * 100));
  return {
    level: 7,
    rankName: 'Grim Reaper',
    currentInLevel,
    maxInLevel,
    percent,
    isBlood: false,
  };
}

export function WorkoutCelebrationModal({ celebration, onViewSummary, onGoDashboard }) {
  if (!celebration) return null;

  const isBlood = Boolean(celebration.isBloodSession || celebration.bloodEarned > 0);
  const earned = isBlood ? celebration.bloodEarned : celebration.xpEarned;
  const progressInfo = getLevelProgressInfo(
    isBlood ? celebration.newTotalBlood : celebration.newTotalXp,
    isBlood
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 rr-modal-backdrop">
      <div className="rr-modal p-6 sm:p-8 max-w-lg w-full text-center space-y-5 overflow-y-auto max-h-[92vh]">
        <div className="flex flex-col items-center">
          <div className="w-14 h-14 rounded-xl bg-brand flex items-center justify-center text-white mb-3">
            <Trophy className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-brand font-bold text-ink">
            Workout complete
          </h2>
          <p className="text-xs text-ink-2 mt-1">
            Your sets and progress have been saved.
          </p>
        </div>

        <div className="bg-surface-2 border border-line rounded-xl p-5">
          <div className="text-xs font-medium text-muted">Earned this session</div>
          <div className="flex items-center justify-center gap-2 mt-1.5">
            <Flame className={`w-7 h-7 ${isBlood ? 'text-brand' : 'text-amber-500'}`} />
            <span className={`text-4xl font-mono font-bold ${isBlood ? 'text-brand' : 'text-amber-500'}`}>
              +<AnimatedCounter value={earned} />
            </span>
            <span className="text-sm font-mono font-semibold text-muted self-end mb-1">
              {isBlood ? 'Blood' : 'XP'}
            </span>
          </div>
          <div className="text-xs text-ink-2 mt-2 font-mono">
            {celebration.effortMultiplier >= 2.0 ? (
              <span className="text-amber-500 flex items-center justify-center gap-1 font-semibold">
                <Zap className="w-3.5 h-3.5" />
                2.0x Max effort multiplier
              </span>
            ) : (
              <span>{celebration.effortMultiplier}x effort multiplier</span>
            )}
          </div>
        </div>

        <div className="bg-surface-2 border border-line rounded-xl p-4 text-left space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-ink font-semibold flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-brand" />
              {progressInfo.rankName} · {progressInfo.isBlood ? `Blood Lv ${progressInfo.level}` : `Level ${progressInfo.level}`}
            </span>
            <span className="text-ink-2">
              {progressInfo.currentInLevel} / {progressInfo.maxInLevel} ({progressInfo.percent}%)
            </span>
          </div>
          <div className="w-full bg-surface h-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand transition-all duration-700 ease-out rounded-full"
              style={{ width: `${Math.max(5, progressInfo.percent)}%` }}
            />
          </div>
        </div>

        {(celebration.isLevelUp || celebration.isRankUp || celebration.isBloodRankUp) && (
          <div className="rr-alert-danger rounded-xl p-4 text-center">
            <div className="text-xs font-semibold flex items-center justify-center gap-1.5">
              <Award className="w-4 h-4" />
              Rank promoted
            </div>
            <div className="text-base font-brand font-bold text-ink mt-1">
              {celebration.promotedBloodRank || celebration.promotedRank || celebration.rank || 'Next Tier'}
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="bg-surface-2 border border-line rounded-lg p-3">
            <div className="text-xs text-muted">Volume</div>
            <div className="text-sm font-bold font-mono text-ink mt-0.5">
              {formatKg(celebration.totalVolumeKg)}
            </div>
          </div>
          <div className="bg-surface-2 border border-line rounded-lg p-3">
            <div className="text-xs text-muted">Duration</div>
            <div className="text-sm font-bold font-mono text-ink mt-0.5">
              {celebration.durationMinutes}m
            </div>
          </div>
          <div className="bg-surface-2 border border-line rounded-lg p-3">
            <div className="text-xs text-muted">Sets</div>
            <div className="text-sm font-bold font-mono text-ink mt-0.5">
              {celebration.completedSetsCount}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={onViewSummary}
            className="flex-1 min-h-[44px] bg-brand hover:bg-brand-hover text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <span>View summary</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onGoDashboard}
            className="sm:w-auto px-5 min-h-[44px] bg-surface-2 hover:bg-surface-3 border border-line text-ink rounded-lg text-sm font-medium transition-colors cursor-pointer"
          >
            <span>Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default WorkoutCelebrationModal;
