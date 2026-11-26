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
      className={`group relative rounded-[8px] border transition-colors ${
        set.isCompleted
          ? 'bg-emerald-950/20 border-emerald-500/35'
          : 'bg-[#0B0B0B] border-[#2E2E2E]'
      }`}
    >
      <div className="flex items-center gap-1.5 sm:gap-3 p-2 sm:p-2.5">
        {/* Set Number / Type Pill */}
        <button
          type="button"
          onClick={cycleSetType}
          title="Tap to toggle Warmup / Working / Drop set"
          className="w-8 h-10 rounded-[6px] bg-[#1F1F1F] hover:bg-[#292929] border border-[#2E2E2E] flex items-center justify-center text-xs font-bold tabular-nums transition-colors cursor-pointer shrink-0"
        >
          {setTypeBadge()}
        </button>

        {/* Ghost Performance (Previous Weight & Reps) */}
        <div className="w-14 sm:w-20 text-center shrink-0 hidden xs:block">
          <button
            type="button"
            onClick={handleGhostClick}
            disabled={!set.prev || set.prev === '—'}
            title={set.prev && set.prev !== '—' ? 'Tap to copy previous weight & reps' : undefined}
            className={`text-[11px] sm:text-xs tabular-nums leading-tight select-none transition-colors ${
              set.prev && set.prev !== '—'
                ? 'text-neutral-300 hover:text-white underline decoration-dotted cursor-pointer'
                : 'text-neutral-600 cursor-default'
            }`}
          >
            {set.prev || '—'}
          </button>
        </div>

        {/* Weight Input (KG) */}
        <div className="relative flex-1 min-w-[68px]">
          <input
            type="number"
            inputMode="decimal"
            step="0.5"
            min="0"
            aria-label="Weight in kilograms"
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
            className={`w-full h-11 px-2 text-center text-base font-bold tabular-nums rounded-[8px] border focus:outline-none transition-colors ${
              set.isCompleted
                ? 'bg-[#1F1F1F] text-neutral-200 border-[#2E2E2E]'
                : 'bg-[#141414] text-white border-[#2E2E2E] focus:border-[#E10600]'
            }`}
          />
        </div>

        {/* Reps Input */}
        <div className="relative flex-1 min-w-[60px]">
          <input
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            aria-label="Repetitions"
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
            className={`w-full h-11 px-2 text-center text-base font-bold tabular-nums rounded-[8px] border focus:outline-none transition-colors ${
              set.isCompleted
                ? 'bg-[#1F1F1F] text-neutral-200 border-[#2E2E2E]'
                : 'bg-[#141414] text-white border-[#2E2E2E] focus:border-[#E10600]'
            }`}
          />
        </div>

        {/* RPE Selector */}
        <div className="w-14 shrink-0 hidden sm:block">
          <select
            value={set.rpe || 8}
            onChange={handleRpeChange}
            aria-label="RPE"
            className="w-full h-11 px-1 text-center text-xs font-semibold rounded-[8px] bg-[#141414] text-neutral-300 border border-[#2E2E2E] focus:border-[#E10600] focus:outline-none tabular-nums"
          >
            {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((val) => (
              <option key={val} value={val} className="bg-[#1F1F1F] text-white">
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
          className={`min-w-[46px] min-h-[44px] w-12 h-11 rounded-[8px] flex items-center justify-center transition-colors cursor-pointer shrink-0 active:scale-95 ${
            set.isCompleted
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
              : 'bg-[#1F1F1F] hover:bg-[#292929] border border-[#2E2E2E] text-neutral-400 hover:text-white'
          }`}
        >
          <Check className={`w-5 h-5 ${set.isCompleted ? 'stroke-[2.5]' : ''}`} />
        </button>

        {/* Remove Set Button */}
        <button
          type="button"
          onClick={() => onRemoveSet(exerciseIndex, setIndex)}
          aria-label="Remove set"
          className="min-w-[34px] min-h-[44px] w-8 rounded-[8px] text-neutral-500 hover:text-red-400 hover:bg-red-950/30 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Inline Quick Steppers (Mobile-friendly wrapping) */}
      {showSteppers && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-[#2E2E2E] bg-[#141414] rounded-b-[8px] text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-neutral-400 mr-0.5">kg:</span>
            {[-2.5, -1.25, 1.25, 2.5, 5].map((delta) => (
              <button
                key={delta}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => adjustWeight(delta)}
                className="min-h-[32px] px-2.5 py-1 rounded-[6px] bg-[#1F1F1F] hover:bg-[#292929] border border-[#2E2E2E] text-neutral-200 font-semibold tabular-nums transition-colors cursor-pointer"
              >
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-neutral-400 mr-0.5">reps:</span>
            {[-1, 1].map((delta) => (
              <button
                key={delta}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => adjustReps(delta)}
                className="min-h-[32px] px-2.5 py-1 rounded-[6px] bg-[#1F1F1F] hover:bg-[#292929] border border-[#2E2E2E] text-neutral-200 font-semibold tabular-nums transition-colors cursor-pointer"
              >
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowSteppers(false)}
              className="ml-1 min-h-[32px] px-2 text-xs font-semibold text-[#E10600] hover:underline cursor-pointer"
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
