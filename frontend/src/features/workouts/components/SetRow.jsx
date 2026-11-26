import React, { useState, useRef } from 'react';
import { Check, Trash2 } from 'lucide-react';

export function SetRow({
  set,
  setIndex,
  exerciseIndex,
  onUpdateSet,
  onToggleComplete,
  onRemoveSet,
  onStartRestTimer,
}) {
  const [showSteppers, setShowSteppers] = useState(false);
  const stepperHideTimeout = useRef(null);

  const handleWeightChange = (e) => {
    const val = parseFloat(e.target.value) || 0;
    onUpdateSet(exerciseIndex, setIndex, 'weightKg', Math.max(0, val));
  };

  const handleRepsChange = (e) => {
    const val = parseInt(e.target.value, 10) || 0;
    onUpdateSet(exerciseIndex, setIndex, 'reps', Math.max(0, val));
  };

  const handleRpeChange = (e) => {
    const val = parseFloat(e.target.value) || 8;
    onUpdateSet(exerciseIndex, setIndex, 'rpe', Math.max(1, Math.min(10, val)));
  };

  const adjustWeight = (delta) => {
    const current = Number(set.weightKg) || 0;
    const next = Math.max(0, Math.round((current + delta) * 100) / 100);
    onUpdateSet(exerciseIndex, setIndex, 'weightKg', next);
  };

  const adjustReps = (delta) => {
    const current = Number(set.reps) || 0;
    const next = Math.max(0, current + delta);
    onUpdateSet(exerciseIndex, setIndex, 'reps', next);
  };

  const cycleSetType = () => {
    const order = ['WORKING', 'WARMUP', 'DROP'];
    const currentIdx = order.indexOf(set.type || 'WORKING');
    const nextType = order[(currentIdx + 1) % order.length];
    onUpdateSet(exerciseIndex, setIndex, 'type', nextType);
  };

  const handleGhostClick = () => {
    if (!set.prev || set.prev === '—') return;
    const match = set.prev.match(/([\d.]+)\s*kg\s*[×x*]\s*(\d+)/i);
    if (match) {
      const w = parseFloat(match[1]);
      const r = parseInt(match[2], 10);
      if (!isNaN(w)) onUpdateSet(exerciseIndex, setIndex, 'weightKg', w);
      if (!isNaN(r)) onUpdateSet(exerciseIndex, setIndex, 'reps', r);
    }
  };

  const handleCheckmarkClick = () => {
    const wasCompleted = Boolean(set.isCompleted);
    onToggleComplete(exerciseIndex, setIndex, true);
    if (!wasCompleted && onStartRestTimer) {
      onStartRestTimer();
    }
  };

  const setTypeBadge = () => {
    switch (set.type) {
      case 'WARMUP':
        return <span className="text-amber-400 font-bold">W</span>;
      case 'DROP':
        return <span className="text-purple-400 font-bold">D</span>;
      default:
        return <span className="text-white font-bold">{set.setNumber || setIndex + 1}</span>;
    }
  };

  return (
    <div
      className={`group relative rounded-xl border transition-all duration-200 ${
        set.isCompleted
          ? 'bg-neutral-900/60 border-emerald-950/40 opacity-90'
          : 'bg-[#121212] border-white/5 hover:border-white/10'
      }`}
    >
      <div className="flex items-center gap-1.5 sm:gap-3 p-2 sm:p-2.5">
        {/* Set Number / Type Pill */}
        <button
          type="button"
          onClick={cycleSetType}
          title="Click to toggle Warmup / Working / Drop set"
          className="w-8 h-8 rounded-lg bg-neutral-800/80 hover:bg-neutral-700/80 flex items-center justify-center font-mono text-xs tracking-tight transition-colors cursor-pointer shrink-0"
        >
          {setTypeBadge()}
        </button>

        {/* Ghost Performance (Previous Weight & Reps) */}
        <div className="w-16 sm:w-20 text-center shrink-0">
          <button
            type="button"
            onClick={handleGhostClick}
            disabled={!set.prev || set.prev === '—'}
            title={set.prev && set.prev !== '—' ? 'Click to copy previous performance into inputs' : undefined}
            className={`font-mono text-xs tracking-tight select-none transition-colors ${
              set.prev && set.prev !== '—'
                ? 'text-neutral-400 hover:text-white hover:underline cursor-pointer'
                : 'text-neutral-500 cursor-default'
            }`}
          >
            {set.prev || '—'}
          </button>
        </div>

        {/* Weight Input (KG) */}
        <div className="relative flex-1 min-w-[68px]">
          <input
            type="number"
            step="0.5"
            min="0"
            value={set.weightKg === 0 && !set.isCompleted ? '' : set.weightKg}
            placeholder="0"
            onChange={handleWeightChange}
            onFocus={(e) => {
              e.target.select();
              clearTimeout(stepperHideTimeout.current);
              setShowSteppers(true);
            }}
            onBlur={() => {
              stepperHideTimeout.current = setTimeout(() => setShowSteppers(false), 300);
            }}
            className={`w-full h-11 px-2 text-center font-mono text-sm sm:text-base font-bold tabular-nums rounded-lg border focus:outline-none transition-all ${
              set.isCompleted
                ? 'bg-neutral-900 text-neutral-300 border-white/5'
                : 'bg-neutral-950 text-white border-white/10 focus:border-[#E10600] focus:ring-1 focus:ring-[#E10600]'
            }`}
          />
          <span className="absolute right-1.5 bottom-1 text-[10px] font-medium text-neutral-400 pointer-events-none uppercase">
            kg
          </span>
        </div>

        {/* Reps Input */}
        <div className="relative flex-1 min-w-[60px]">
          <input
            type="number"
            step="1"
            min="0"
            value={set.reps === 0 && !set.isCompleted ? '' : set.reps}
            placeholder="0"
            onChange={handleRepsChange}
            onFocus={(e) => {
              e.target.select();
              clearTimeout(stepperHideTimeout.current);
              setShowSteppers(true);
            }}
            onBlur={() => {
              stepperHideTimeout.current = setTimeout(() => setShowSteppers(false), 300);
            }}
            className={`w-full h-11 px-2 text-center font-mono text-sm sm:text-base font-bold tabular-nums rounded-lg border focus:outline-none transition-all ${
              set.isCompleted
                ? 'bg-neutral-900 text-neutral-300 border-white/5'
                : 'bg-neutral-950 text-white border-white/10 focus:border-[#E10600] focus:ring-1 focus:ring-[#E10600]'
            }`}
          />
          <span className="absolute right-1.5 bottom-1 text-[10px] font-medium text-neutral-400 pointer-events-none uppercase">
            reps
          </span>
        </div>

        {/* RPE Selector */}
        <div className="w-12 sm:w-14 shrink-0 hidden sm:block">
          <select
            value={set.rpe || 8}
            onChange={handleRpeChange}
            className="w-full h-11 px-1 text-center font-mono text-xs rounded-lg bg-neutral-950 text-neutral-300 border border-white/10 focus:border-[#E10600] focus:outline-none"
          >
            {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((val) => (
              <option key={val} value={val} className="bg-neutral-900 text-white">
                @{val}
              </option>
            ))}
          </select>
        </div>

        {/* 48px Minimum Hit Area Checkmark Button */}
        <button
          type="button"
          onClick={handleCheckmarkClick}
          aria-label={set.isCompleted ? 'Mark set incomplete' : 'Complete set'}
          className={`min-w-[48px] min-h-[48px] w-12 h-12 rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95 ${
            set.isCompleted
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/40'
              : 'bg-neutral-800 hover:bg-neutral-700 border border-white/10 text-neutral-400 hover:text-white'
          }`}
        >
          <Check className={`w-5 h-5 transition-transform ${set.isCompleted ? 'scale-110 stroke-[2.5]' : ''}`} />
        </button>

        {/* Remove Set Button */}
        <button
          type="button"
          onClick={() => onRemoveSet(exerciseIndex, setIndex)}
          aria-label="Remove set"
          className="w-7 h-7 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-950/30 flex items-center justify-center transition-colors cursor-pointer shrink-0 opacity-40 hover:opacity-100"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Inline Quick Steppers (Toggleable / Visible during focus) */}
      {showSteppers && (
        <div className="flex items-center justify-between px-3 py-1.5 border-t border-white/5 bg-neutral-950/50 rounded-b-xl text-xs font-mono">
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-neutral-400 uppercase mr-1">Weight:</span>
            <button
              type="button"
              onClick={() => adjustWeight(-2.5)}
              className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold transition-colors cursor-pointer"
            >
              -2.5
            </button>
            <button
              type="button"
              onClick={() => adjustWeight(-1.25)}
              className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold transition-colors cursor-pointer"
            >
              -1.25
            </button>
            <button
              type="button"
              onClick={() => adjustWeight(1.25)}
              className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold transition-colors cursor-pointer"
            >
              +1.25
            </button>
            <button
              type="button"
              onClick={() => adjustWeight(2.5)}
              className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold transition-colors cursor-pointer"
            >
              +2.5
            </button>
            <button
              type="button"
              onClick={() => adjustWeight(5)}
              className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold transition-colors cursor-pointer"
            >
              +5
            </button>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[10px] text-neutral-400 uppercase mr-1">Reps:</span>
            <button
              type="button"
              onClick={() => adjustReps(-1)}
              className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold transition-colors cursor-pointer"
            >
              -1
            </button>
            <button
              type="button"
              onClick={() => adjustReps(1)}
              className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold transition-colors cursor-pointer"
            >
              +1
            </button>
            <button
              type="button"
              onClick={() => setShowSteppers(false)}
              className="ml-2 text-[10px] text-neutral-400 hover:text-white cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SetRow;
