import React, { useState, useRef, useEffect } from 'react';
import { Check, Trash2 } from 'lucide-react';
import InfoTooltip from '../../../components/shared/InfoTooltip';
import {
  getWeightUnitLabel,
  isImperialUnits,
  kgToLbs,
  lbsToKg,
} from '../../../utils/formatters';

export function SetRow({
  set,
  setIndex,
  exerciseIndex,
  preferredUnits = 'METRIC_KG',
  onUpdateSet,
  onToggleComplete,
  onRemoveSet,
  onStartRestTimer,
}) {
  const imperial = isImperialUnits(preferredUnits);
  const unitLabel = getWeightUnitLabel(preferredUnits);

  const toDisplayWeight = (kg) => (imperial ? kgToLbs(kg, 1) : Number(kg) || 0);
  const toStoredKg = (displayVal) => (imperial ? lbsToKg(displayVal, 2) : Math.max(0, Number(displayVal) || 0));

  const formatNumDraft = (val, isCompleted) =>
    Number(val) === 0 && !isCompleted ? '' : String(val ?? '');

  const [showSteppers, setShowSteppers] = useState(false);
  const [weightDraft, setWeightDraft] = useState(() =>
    formatNumDraft(toDisplayWeight(set.weightKg), set.isCompleted)
  );
  const [repsDraft, setRepsDraft] = useState(() => formatNumDraft(set.reps, set.isCompleted));
  const focusedFieldRef = useRef(null);
  const stepperHideTimeout = useRef(null);

  useEffect(() => {
    if (focusedFieldRef.current !== 'weight') {
      const displayVal = imperial ? kgToLbs(set.weightKg, 1) : Number(set.weightKg) || 0;
      setWeightDraft(Number(displayVal) === 0 && !set.isCompleted ? '' : String(displayVal));
    }
  }, [set.weightKg, set.isCompleted, imperial]);

  useEffect(() => {
    if (focusedFieldRef.current !== 'reps') {
      setRepsDraft(formatNumDraft(set.reps, set.isCompleted));
    }
  }, [set.reps, set.isCompleted]);

  useEffect(() => () => {
    if (stepperHideTimeout.current) {
      clearTimeout(stepperHideTimeout.current);
    }
  }, []);

  const handleWeightChange = (e) => {
    const raw = e.target.value;
    setWeightDraft(raw);
    if (raw === '' || raw === '.' || raw === '-' || raw === '-.') {
      onUpdateSet(exerciseIndex, setIndex, 'weightKg', 0);
      return;
    }
    const parsed = parseFloat(raw);
    if (Number.isFinite(parsed)) {
      onUpdateSet(exerciseIndex, setIndex, 'weightKg', toStoredKg(Math.max(0, parsed)));
    }
  };

  const handleRepsChange = (e) => {
    const raw = e.target.value;
    setRepsDraft(raw);
    if (raw === '' || raw === '-') {
      onUpdateSet(exerciseIndex, setIndex, 'reps', 0);
      return;
    }
    const parsed = parseInt(raw, 10);
    if (Number.isFinite(parsed)) {
      onUpdateSet(exerciseIndex, setIndex, 'reps', Math.max(0, parsed));
    }
  };

  const handleRpeChange = (e) => {
    const val = parseFloat(e.target.value) || 8;
    onUpdateSet(exerciseIndex, setIndex, 'rpe', Math.max(1, Math.min(10, val)));
  };

  const adjustWeight = (delta) => {
    const currentDisplay = toDisplayWeight(set.weightKg);
    const nextDisplay = Math.max(0, Math.round((currentDisplay + delta) * 100) / 100);
    setWeightDraft(formatNumDraft(nextDisplay, set.isCompleted));
    onUpdateSet(exerciseIndex, setIndex, 'weightKg', toStoredKg(nextDisplay));
  };

  const adjustReps = (delta) => {
    const current = Number(set.reps) || 0;
    const next = Math.max(0, current + delta);
    setRepsDraft(formatNumDraft(next, set.isCompleted));
    onUpdateSet(exerciseIndex, setIndex, 'reps', next);
  };

  const cycleSetType = () => {
    const order = ['WORKING', 'WARMUP', 'DROPSET'];
    const currentType = set.type === 'DROP' ? 'DROPSET' : (set.type || 'WORKING');
    const currentIdx = order.indexOf(currentType);
    const nextType = order[(currentIdx + 1) % order.length];
    onUpdateSet(exerciseIndex, setIndex, 'type', nextType);
  };

  const formatPrevDisplay = (prevStr) => {
    if (!prevStr || prevStr === '—' || !imperial) return prevStr || '—';
    const match = prevStr.match(/([\d.]+)\s*kg\s*[×x*]\s*(\d+)/i);
    if (!match) return prevStr;
    return `${kgToLbs(parseFloat(match[1]), 1)}lbs × ${match[2]}`;
  };

  const handleGhostClick = () => {
    if (!set.prev || set.prev === '—') return;
    const match = set.prev.match(/([\d.]+)\s*kg\s*[×x*]\s*(\d+)/i);
    if (match) {
      const w = parseFloat(match[1]);
      const r = parseInt(match[2], 10);
      if (!isNaN(w)) {
        setWeightDraft(formatNumDraft(toDisplayWeight(w), set.isCompleted));
        onUpdateSet(exerciseIndex, setIndex, 'weightKg', w);
      }
      if (!isNaN(r)) {
        setRepsDraft(formatNumDraft(r, set.isCompleted));
        onUpdateSet(exerciseIndex, setIndex, 'reps', r);
      }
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
        return <span className="text-[var(--warn-ink)] font-bold">W</span>;
      case 'DROP':
      case 'DROPSET':
        return <span className="text-brand-ink font-bold">D</span>;
      default:
        return <span className="text-ink font-bold">{set.setNumber || setIndex + 1}</span>;
    }
  };

  return (
    <div
      className={`group relative rounded-lg border transition-colors ${
        set.isCompleted
          ? 'bg-surface-2 border-line-strong'
          : 'bg-app/50 border-line'
      }`}
    >
      <div className="flex items-center gap-1.5 sm:gap-3 p-2 sm:p-2.5">
        <button
          type="button"
          onClick={cycleSetType}
          title="Tap to switch Warmup / Working / Drop set"
          className="w-10 h-11 rounded-md bg-surface hover:bg-surface-2 border border-line flex items-center justify-center text-xs font-bold tabular-nums transition-colors cursor-pointer shrink-0"
        >
          {setTypeBadge()}
        </button>

        <div className="w-20 text-center shrink-0 hidden sm:block">
          <button
            type="button"
            onClick={handleGhostClick}
            disabled={!set.prev || set.prev === '—'}
            title={set.prev && set.prev !== '—' ? 'Tap to copy previous weight & reps' : undefined}
            className={`text-xs tabular-nums leading-tight select-none transition-colors ${
              set.prev && set.prev !== '—'
                ? 'text-ink-2 hover:text-ink underline decoration-dotted cursor-pointer'
                : 'text-muted cursor-default'
            }`}
          >
            {formatPrevDisplay(set.prev)}
          </button>
        </div>

        <div className="relative flex-1 min-w-[64px]">
          <input
            type="number"
            inputMode="decimal"
            step="0.5"
            min="0"
            aria-label={`Weight in ${unitLabel}`}
            value={weightDraft}
            placeholder="0"
            onChange={handleWeightChange}
            onFocus={(e) => {
              focusedFieldRef.current = 'weight';
              e.target.select();
              clearTimeout(stepperHideTimeout.current);
              setShowSteppers(true);
            }}
            onBlur={() => {
              focusedFieldRef.current = null;
              setWeightDraft(formatNumDraft(toDisplayWeight(set.weightKg), set.isCompleted));
              stepperHideTimeout.current = setTimeout(() => setShowSteppers(false), 350);
            }}
            className="w-full h-11 px-1.5 sm:px-2 text-center text-base sm:text-lg font-bold tabular-nums rounded-lg border bg-input text-ink border-line-strong focus:border-brand focus:outline-none transition-colors"
          />
        </div>

        <div className="relative flex-1 min-w-[56px]">
          <input
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            aria-label="Repetitions"
            value={repsDraft}
            placeholder="0"
            onChange={handleRepsChange}
            onFocus={(e) => {
              focusedFieldRef.current = 'reps';
              e.target.select();
              clearTimeout(stepperHideTimeout.current);
              setShowSteppers(true);
            }}
            onBlur={() => {
              focusedFieldRef.current = null;
              setRepsDraft(formatNumDraft(set.reps, set.isCompleted));
              stepperHideTimeout.current = setTimeout(() => setShowSteppers(false), 350);
            }}
            className="w-full h-11 px-1.5 sm:px-2 text-center text-base sm:text-lg font-bold tabular-nums rounded-lg border bg-input text-ink border-line-strong focus:border-brand focus:outline-none transition-colors"
          />
        </div>

        <div className="w-[68px] shrink-0 hidden sm:block">
          <select
            value={set.rpe || 8}
            onChange={handleRpeChange}
            aria-label="RPE"
            className="w-full h-11 px-1.5 text-center text-xs font-semibold rounded-lg bg-input text-ink-2 border border-line-strong focus:border-brand focus:outline-none tabular-nums"
          >
            {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((val) => (
              <option key={val} value={val}>
                @{val}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleCheckmarkClick}
          aria-label={set.isCompleted ? 'Mark set incomplete' : 'Complete set'}
          className={`min-w-[44px] min-h-[44px] w-11 sm:w-12 h-11 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 active:scale-95 border ${
            set.isCompleted
              ? 'bg-brand border-brand text-white'
              : 'bg-surface hover:bg-surface-2 border-line text-muted hover:text-ink'
          }`}
        >
          <Check className={`w-5 h-5 ${set.isCompleted ? 'stroke-[2.5]' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => onRemoveSet(exerciseIndex, setIndex)}
          aria-label="Remove set"
          className="min-w-[32px] min-h-[44px] w-8 rounded-lg text-muted hover:text-brand-ink hover:bg-surface-2 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Mobile Prev & RPE quick strip */}
      <div className="sm:hidden flex items-center justify-between gap-2 px-2.5 pb-2 text-[11px] text-muted">
        <button
          type="button"
          onClick={handleGhostClick}
          disabled={!set.prev || set.prev === '—'}
          className={`truncate tabular-nums ${
            set.prev && set.prev !== '—'
              ? 'text-ink-2 underline decoration-dotted cursor-pointer'
              : 'text-muted cursor-default'
          }`}
        >
          Prev: {formatPrevDisplay(set.prev)}
        </button>
        <div className="inline-flex items-center gap-1 shrink-0">
          <span>RPE</span>
          <InfoTooltip label="Explain RPE effort levels" align="right">
            RPE = effort. 6-6.5 moderate, 7-7.5 hard, 8-8.5 very hard, 9-9.5 near maximum, 10 maximum effort.
          </InfoTooltip>
          <select
            value={set.rpe || 8}
            onChange={handleRpeChange}
            aria-label="Mobile set RPE"
            className="px-1.5 py-0.5 rounded bg-surface border border-line text-ink font-semibold tabular-nums text-[11px]"
          >
            {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((val) => (
              <option key={val} value={val}>
                @{val}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showSteppers && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-line bg-surface rounded-b-lg text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-muted mr-0.5">{unitLabel}:</span>
            {(imperial ? [-5, -2.5, 2.5, 5, 10] : [-2.5, -1.25, 1.25, 2.5, 5]).map((delta) => (
              <button
                key={delta}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => adjustWeight(delta)}
                className="min-h-[32px] px-2.5 py-1 rounded-md bg-surface-2 hover:bg-surface-3 border border-line text-ink font-semibold tabular-nums transition-colors cursor-pointer"
              >
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-muted mr-0.5">reps:</span>
            {[-1, 1].map((delta) => (
              <button
                key={delta}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => adjustReps(delta)}
                className="min-h-[32px] px-2.5 py-1 rounded-md bg-surface-2 hover:bg-surface-3 border border-line text-ink font-semibold tabular-nums transition-colors cursor-pointer"
              >
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowSteppers(false)}
              className="ml-1 min-h-[32px] px-2 text-xs font-semibold text-ink hover:underline cursor-pointer"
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
