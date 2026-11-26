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
    <div className="fixed bottom-0 inset-x-0 z-40 bg-[#0B0B0B]/95 backdrop-blur-md border-t border-[#2E2E2E] shadow-2xl pb-[max(0.5rem,env(safe-area-inset-bottom,8px))]">
      {/* Progress Track */}
      <div className="w-full bg-[#1F1F1F] h-1 relative overflow-hidden">
        <div
          className="h-full bg-[#E10600] transition-all duration-1000 ease-linear"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5">
        {/* Timer Display */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[8px] bg-[#E10600]/15 border border-[#E10600]/30 flex items-center justify-center text-[#E10600] shrink-0">
            <Timer className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Rest Interval
            </div>
            <div className="text-xl sm:text-2xl font-bold text-white tracking-tight tabular-nums">
              {formattedTime}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAddRest(30)}
            className="min-h-[44px] px-3 rounded-[8px] bg-[#1F1F1F] hover:bg-[#292929] border border-[#2E2E2E] text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer tabular-nums"
          >
            <Plus className="w-3.5 h-3.5 text-[#E10600]" />
            <span>30s</span>
          </button>

          {isPaused ? (
            <button
              type="button"
              onClick={onResume}
              className="min-h-[44px] px-3.5 rounded-[8px] bg-[#1F1F1F] hover:bg-[#292929] border border-[#2E2E2E] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-emerald-400" />
              <span>Resume</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPause}
              className="min-h-[44px] px-3.5 rounded-[8px] bg-[#1F1F1F] hover:bg-[#292929] border border-[#2E2E2E] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5 text-amber-400" />
              <span>Pause</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSkip}
            className="min-h-[44px] px-3.5 rounded-[8px] bg-[#0B0B0B] hover:bg-[#1F1F1F] border border-[#2E2E2E] text-neutral-300 hover:text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Skip</span>
          </button>
        </div>

        {/* Quick Preset Chips (Accessible on phone & desktop) */}
        <div className="w-full sm:w-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 sm:pt-0">
          {[60, 90, 120, 180].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => onStartRest(sec)}
              className={`min-h-[34px] px-3 py-1 rounded-[6px] text-xs font-semibold tabular-nums transition-colors cursor-pointer border shrink-0 ${
                totalRest === sec
                  ? 'bg-[#E10600] border-[#E10600] text-white'
                  : 'bg-[#1F1F1F] border-[#2E2E2E] text-neutral-300 hover:text-white'
              }`}
            >
              {sec}s
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default RestTimerDock;
