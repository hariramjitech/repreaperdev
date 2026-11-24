import React from 'react';
import { Play, Pause, SkipForward, Plus, Timer } from 'lucide-react';

export function RestTimerDock({
  restRemaining,
  totalRest,
  isRestActive,
  isPaused,
  onPause,
  onResume,
  onSkip,
  onAddRest,
  onStartRest,
}) {
  if (!isRestActive && restRemaining <= 0) return null;

  const minutes = Math.floor(restRemaining / 60);
  const seconds = restRemaining % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  const progressPercent = totalRest > 0 ? Math.min(100, Math.max(0, ((totalRest - restRemaining) / totalRest) * 100)) : 0;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-[#0E0E0E]/95 backdrop-blur-md border-t border-white/10 shadow-2xl transition-all duration-300">
      {/* Progress Track */}
      <div className="w-full bg-neutral-900 h-1 relative overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-red-700 via-[#E10600] to-red-400 transition-all duration-1000 ease-linear"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Timer Display */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-950/60 border border-red-500/30 flex items-center justify-center text-[#E10600] shrink-0">
            <Timer className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
              Rest Interval
            </div>
            <div className="font-mono text-xl sm:text-2xl font-black text-white tracking-tight tabular-nums">
              {formattedTime}
            </div>
          </div>
        </div>

        {/* Quick Preset Chips */}
        <div className="flex items-center gap-1.5 shrink-0 hidden sm:flex">
          {[60, 90, 120, 180].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => onStartRest(sec)}
              className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer border ${
                totalRest === sec
                  ? 'bg-neutral-800 border-white/20 text-white'
                  : 'bg-neutral-950 border-white/5 text-neutral-400 hover:text-white hover:bg-neutral-900'
              }`}
            >
              {sec}s
            </button>
          ))}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAddRest(30)}
            className="h-10 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-white/10 text-neutral-200 font-mono text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 text-[#E10600]" />
            <span>30s</span>
          </button>

          {isPaused ? (
            <button
              type="button"
              onClick={onResume}
              className="h-10 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-mono text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-emerald-400" />
              <span>Resume</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPause}
              className="h-10 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-white/10 text-white font-mono text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5 text-amber-400" />
              <span>Pause</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSkip}
            className="h-10 px-3 rounded-xl bg-neutral-950 hover:bg-neutral-900 border border-white/10 text-neutral-400 hover:text-white font-mono text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Skip</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default RestTimerDock;
