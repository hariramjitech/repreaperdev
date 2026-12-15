import React from 'react';
import { Play, Pause, SkipForward, Plus, Minus, Timer } from 'lucide-react';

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
    <div className="fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-line shadow-[var(--shadow-elevated)] pb-[max(0.5rem,env(safe-area-inset-bottom,8px))]">
      <div className="w-full bg-surface-2 h-1 relative overflow-hidden">
        <div
          className="h-full bg-brand transition-all duration-1000 ease-linear"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-surface-2 border border-line flex items-center justify-center text-brand shrink-0">
            <Timer className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-muted">
              Rest timer
            </div>
            <div className="text-xl sm:text-2xl font-bold text-ink tracking-tight tabular-nums">
              {formattedTime}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAddRest(-15)}
            aria-label="Reduce rest by 15 seconds"
            title="Reduce rest by 15s"
            className="min-h-[42px] px-2.5 sm:px-3 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer tabular-nums"
          >
            <Minus className="w-3.5 h-3.5 text-ink-2" />
            <span>15s</span>
          </button>

          <button
            type="button"
            onClick={() => onAddRest(30)}
            aria-label="Add 30 seconds rest"
            title="Add 30s"
            className="min-h-[42px] px-2.5 sm:px-3 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer tabular-nums"
          >
            <Plus className="w-3.5 h-3.5 text-ink-2" />
            <span>30s</span>
          </button>

          {isPaused ? (
            <button
              type="button"
              onClick={onResume}
              className="min-h-[42px] px-3.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Resume</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPause}
              className="min-h-[42px] px-3.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5 text-ink-2" />
              <span>Pause</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSkip}
            className="min-h-[42px] px-3.5 rounded-lg bg-surface hover:bg-surface-2 border border-line text-ink-2 hover:text-ink text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Skip</span>
          </button>
        </div>

        <div className="w-full sm:w-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 sm:pt-0">
          {[30, 45, 60, 90, 120, 180].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => onStartRest(sec)}
              className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer border shrink-0 ${
                totalRest === sec
                  ? 'bg-brand border-brand text-white'
                  : 'bg-surface-2 border-line text-ink-2 hover:text-ink'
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
