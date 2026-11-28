import React, { useState } from 'react';
import { X, Disc } from 'lucide-react';

const STANDARD_PLATES = [
  { weight: 25,   color: '#DC2626', textColor: '#FFFFFF', height: 'h-24 sm:h-28', border: 'border-red-700' },
  { weight: 20,   color: '#2563EB', textColor: '#FFFFFF', height: 'h-24 sm:h-28', border: 'border-blue-700' },
  { weight: 15,   color: '#EAB308', textColor: '#111827', height: 'h-20 sm:h-24', border: 'border-yellow-600' },
  { weight: 10,   color: '#10B981', textColor: '#FFFFFF', height: 'h-18 sm:h-20', border: 'border-emerald-700' },
  { weight: 5,    color: '#F4F4F5', textColor: '#111827', height: 'h-14 sm:h-16', border: 'border-zinc-400' },
  { weight: 2.5,  color: '#3F3F46', textColor: '#FFFFFF', height: 'h-11 sm:h-12', border: 'border-zinc-700' },
  { weight: 1.25, color: '#A1A1AA', textColor: '#111827', height: 'h-8 sm:h-9',   border: 'border-zinc-500' },
];

export function PlateCalculatorModal({ isOpen, onClose, initialWeight = 100 }) {
  const [targetWeight, setTargetWeight] = useState(Number(initialWeight) || 100);
  const [barWeight, setBarWeight] = useState(20);

  if (!isOpen) return null;

  const calculatePlatesPerSide = () => {
    const weightPerSide = Math.max(0, (targetWeight - barWeight) / 2);
    let remaining = weightPerSide;
    const result = [];

    for (const plate of STANDARD_PLATES) {
      const count = Math.floor(remaining / plate.weight);
      if (count > 0) {
        result.push({ ...plate, count });
        remaining = Math.round((remaining - count * plate.weight) * 1000) / 1000;
      }
    }

    return {
      weightPerSide,
      plates: result,
      unallocatedWeight: remaining * 2,
    };
  };

  const { weightPerSide, plates, unallocatedWeight } = calculatePlatesPerSide();

  const adjustTarget = (delta) => {
    setTargetWeight((prev) => Math.max(barWeight, Math.round((prev + delta) * 10) / 10));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 rr-modal-backdrop">
      <div className="rr-modal w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg rr-alert-danger flex items-center justify-center">
              <Disc className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink font-brand">
                Barbell Plate Calculator
              </h3>
              <p className="text-xs text-muted">
                Plates needed per side
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-surface-2 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-surface-2 border border-line rounded-xl p-3.5 space-y-2">
              <label className="text-xs font-medium text-ink-2 block">
                Total weight
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  min={barWeight}
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(Math.max(barWeight, parseFloat(e.target.value) || barWeight))}
                  className="w-full h-11 px-3 text-center font-mono text-xl font-bold rounded-lg bg-input border border-line-strong text-ink focus:border-brand focus:outline-none"
                />
                <span className="font-mono text-xs text-muted">kg</span>
              </div>
              <div className="flex items-center justify-between gap-1 pt-1">
                {[-10, -2.5, 2.5, 10].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => adjustTarget(delta)}
                    className="flex-1 py-1 text-xs font-mono font-semibold rounded bg-surface hover:bg-surface-3 border border-line text-ink-2 hover:text-ink transition-colors cursor-pointer"
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-surface-2 border border-line rounded-xl p-3.5 space-y-2">
              <label className="text-xs font-medium text-ink-2 block">
                Barbell weight
              </label>
              <div className="grid grid-cols-2 gap-2 h-11">
                <button
                  type="button"
                  onClick={() => setBarWeight(20)}
                  className={`rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer border ${
                    barWeight === 20
                      ? 'bg-brand border-brand text-white'
                      : 'bg-surface border-line text-ink-2 hover:text-ink'
                  }`}
                >
                  20 kg (Std)
                </button>
                <button
                  type="button"
                  onClick={() => setBarWeight(15)}
                  className={`rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer border ${
                    barWeight === 15
                      ? 'bg-brand border-brand text-white'
                      : 'bg-surface border-line text-ink-2 hover:text-ink'
                  }`}
                >
                  15 kg (Short)
                </button>
              </div>
              <div className="text-center text-xs font-mono text-muted pt-1">
                Per side: <span className="text-ink font-semibold">{weightPerSide} kg</span>
              </div>
            </div>
          </div>

          <div className="bg-surface-2 border border-line rounded-xl p-4 sm:p-5 text-center space-y-3">
            <div className="text-xs font-mono text-ink-2">
              One side ({weightPerSide} kg)
            </div>

            <div className="relative flex items-center justify-center min-h-[140px] px-2 py-4 overflow-x-auto">
              <div className="absolute left-0 right-0 h-4 bg-zinc-600 border-y border-zinc-500 rounded-sm z-0" />
              <div className="relative w-4 h-24 bg-zinc-400 border border-zinc-300 rounded-sm z-10 shrink-0 mr-1" />

              <div className="relative z-10 flex items-center gap-1">
                {plates.flatMap((p) =>
                  Array.from({ length: p.count }).map((_, i) => (
                    <div
                      key={`${p.weight}-${i}`}
                      className={`w-6 sm:w-8 ${p.height} rounded-md border flex flex-col items-center justify-center font-mono font-bold text-[10px] sm:text-xs shrink-0 ${p.border}`}
                      style={{ backgroundColor: p.color, color: p.textColor }}
                      title={`${p.weight}kg plate`}
                    >
                      <span className="-rotate-90 select-none">
                        {p.weight}
                      </span>
                    </div>
                  ))
                )}
                {plates.length === 0 && (
                  <span className="text-xs font-mono text-muted py-6">
                    Empty barbell ({barWeight} kg)
                  </span>
                )}
              </div>
            </div>

            {unallocatedWeight > 0 && (
              <div className="text-xs font-mono text-amber-500">
                Remaining: {unallocatedWeight} kg (under 1.25 kg)
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-ink-2">
              Plates per side
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {plates.map((plate) => (
                <div
                  key={plate.weight}
                  className="bg-surface-2 border border-line rounded-lg p-2.5 flex items-center justify-between font-mono"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3.5 h-3.5 rounded-full border shrink-0"
                      style={{ backgroundColor: plate.color, borderColor: plate.color }}
                    />
                    <span className="text-xs text-ink font-bold">{plate.weight} kg</span>
                  </div>
                  <span className="text-xs font-bold text-brand-ink">
                    × {plate.count}
                  </span>
                </div>
              ))}
              {plates.length === 0 && (
                <div className="col-span-full text-center text-xs text-muted py-3 font-mono">
                  No plates needed ({barWeight}kg bar only).
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-line bg-surface-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 h-10 bg-brand hover:bg-brand-hover text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export default PlateCalculatorModal;
