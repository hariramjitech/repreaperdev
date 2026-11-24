import React, { useState, useEffect } from 'react';
import { Trophy, Flame, Zap, Shield, Award, ArrowRight } from 'lucide-react';
import { formatKg } from '../../../utils/formatters';

function AnimatedCounter({ value, duration = 1200 }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const end = Number(value) || 0;
    if (end <= 0) {
      setDisplay(0);
      return;
    }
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
  }, [value, duration]);

  return <>{display}</>;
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
    const ranks = ['Trainee', 'Iron Initiate', 'Bronze Berserker', 'Silver Slayer', 'Gold Gladiator', 'Obsidian Overlord'];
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-[#121212] border-2 border-[#E10600]/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full text-center space-y-6 shadow-2xl shadow-red-950/70 overflow-y-auto max-h-[92vh]">
        {/* Victory Icon & Title */}
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-red-600 via-[#E10600] to-red-900 flex items-center justify-center text-white shadow-xl shadow-red-950/60 mb-3 animate-bounce">
            <Trophy className="w-8 h-8" />
          </div>
          <div className="text-xs font-mono uppercase tracking-widest text-[#E10600] font-bold">
            Session Concluded
          </div>
          <h2 className="text-2xl sm:text-3xl font-brand font-black text-white mt-1 uppercase tracking-tight">
            Crucible Completed
          </h2>
        </div>

        {/* Primary XP / Blood Award Card */}
        <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-5 shadow-inner">
          <div className="text-xs font-mono uppercase text-neutral-400">Progression Awarded</div>
          <div className="flex items-center justify-center gap-2 mt-2">
            <Flame className={`w-8 h-8 ${isBlood ? 'text-red-500' : 'text-amber-400'} animate-pulse`} />
            <span className={`text-4xl sm:text-5xl font-mono font-black ${isBlood ? 'text-red-500' : 'text-amber-400'}`}>
              +<AnimatedCounter value={earned} />
            </span>
            <span className="text-base font-mono font-bold text-neutral-400 self-end mb-1">
              {isBlood ? 'BLOOD' : 'XP'}
            </span>
          </div>
          <div className="text-xs text-neutral-400 mt-2 font-mono">
            {celebration.effortMultiplier >= 2.0 ? (
              <span className="text-amber-300 flex items-center justify-center gap-1 font-bold">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                2x Berserk Effort Stimulus Applied
              </span>
            ) : (
              <span>{celebration.effortMultiplier}x Effort Multiplier Applied</span>
            )}
          </div>
        </div>

        {/* Level Progress Bar Card */}
        <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-4 text-left space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-white font-bold flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#E10600]" />
              {progressInfo.rankName} • {progressInfo.isBlood ? `Blood Lv ${progressInfo.level}` : `Level ${progressInfo.level}`}
            </span>
            <span className="text-neutral-400">
              {progressInfo.currentInLevel} / {progressInfo.maxInLevel} {progressInfo.isBlood ? 'Blood' : 'XP'} ({progressInfo.percent}%)
            </span>
          </div>
          <div className="w-full bg-[#1A1A1A] h-2.5 rounded-full overflow-hidden border border-white/10">
            <div
              className={`h-full transition-all duration-1000 ease-out rounded-full ${
                progressInfo.isBlood
                  ? 'bg-gradient-to-r from-red-800 via-[#E10600] to-red-500 shadow-md shadow-red-600/50'
                  : 'bg-gradient-to-r from-red-800 via-[#E10600] to-amber-500 shadow-md shadow-red-600/50'
              }`}
              style={{ width: `${Math.max(5, progressInfo.percent)}%` }}
            />
          </div>
        </div>

        {/* Rank Up / Ascension Banner */}
        {(celebration.isLevelUp || celebration.isRankUp || celebration.isBloodRankUp) && (
          <div className="bg-gradient-to-r from-red-950/80 via-red-900/60 to-red-950/80 border-2 border-[#E10600] rounded-2xl p-4 text-center animate-pulse shadow-lg shadow-red-950/50">
            <div className="text-xs font-mono uppercase tracking-widest text-amber-400 font-bold flex items-center justify-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              Ascension Milestone Achieved
            </div>
            <div className="text-base sm:text-lg font-brand font-black text-white mt-1 uppercase">
              PROMOTED TO {celebration.promotedBloodRank || celebration.promotedRank || celebration.rank || 'NEXT TIER'}
            </div>
          </div>
        )}

        {/* Detailed Breakdown Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono text-xs">
          <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-2.5">
            <div className="text-[10px] text-neutral-400 uppercase">Base</div>
            <div className="text-sm font-bold text-white mt-0.5">
              +{celebration.completedSetsCount >= 3 ? 6 : 0}
            </div>
          </div>
          <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-2.5">
            <div className="text-[10px] text-neutral-400 uppercase">Sets Bonus</div>
            <div className="text-sm font-bold text-white mt-0.5">
              +{Math.min(2, Math.floor(celebration.completedSetsCount / 3))}
            </div>
          </div>
          <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-2.5">
            <div className="text-[10px] text-neutral-400 uppercase">Multiplier</div>
            <div className="text-sm font-bold text-[#E10600] mt-0.5">
              {celebration.effortMultiplier}x
            </div>
          </div>
          <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-2.5">
            <div className="text-[10px] text-neutral-400 uppercase">New PRs</div>
            <div className="text-sm font-bold text-amber-400 mt-0.5">
              {celebration.prCount > 0 ? `+${celebration.prCount} PR` : '—'}
            </div>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-3">
            <div className="text-xs text-neutral-400">Volume</div>
            <div className="text-sm font-bold font-mono text-white mt-0.5">
              {formatKg(celebration.totalVolumeKg)}
            </div>
          </div>
          <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-3">
            <div className="text-xs text-neutral-400">Duration</div>
            <div className="text-sm font-bold font-mono text-white mt-0.5">
              {celebration.durationMinutes}m
            </div>
          </div>
          <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-3">
            <div className="text-xs text-neutral-400">Sets Done</div>
            <div className="text-sm font-bold font-mono text-white mt-0.5">
              {celebration.completedSetsCount}
            </div>
          </div>
        </div>

        {/* CTA actions */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={onViewSummary}
            className="flex-1 min-h-[48px] bg-[#E10600] hover:bg-[#C00500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <span>View Workout Summary</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onGoDashboard}
            className="sm:w-auto px-5 min-h-[48px] bg-[#0B0B0B] hover:bg-[#1E1E1E] border border-white/10 text-neutral-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <span>Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default WorkoutCelebrationModal;
