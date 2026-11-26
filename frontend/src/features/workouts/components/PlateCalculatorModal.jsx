import React, { useState } from 'react';
import { X, Disc } from 'lucide-react';

const STANDARD_PLATES = [
  { weight: 25, color: '#E10600', textColor: '#FFFFFF', height: 'h-24 sm:h-28', border: 'border-red-600' },
  { weight: 20, color: '#0055FF', textColor: '#FFFFFF', height: 'h-24 sm:h-28', border: 'border-blue-600' },
  { weight: 15, color: '#FACC15', textColor: '#000000', height: 'h-20 sm:h-24', border: 'border-yellow-500' },
  { weight: 10, color: '#10B981', textColor: '#FFFFFF', height: 'h-18 sm:h-20', border: 'border-emerald-600' },
  { weight: 5, color: '#FFFFFF', textColor: '#000000', height: 'h-14 sm:h-16', border: 'border-neutral-300' },
  { weight: 2.5, color: '#374151', textColor: '#FFFFFF', height: 'h-11 sm:h-12', border: 'border-neutral-600' },
  { weight: 1.25, color: '#9CA3AF', textColor: '#000000', height: 'h-8 sm:h-9', border: 'border-neutral-400' },
];

export function PlateCalculatorModal({ isOpen, onClose, initialWeight = 100 }) {
  const [targetWeight, setTargetWeight] = useState(Number(initialWeight) || 100);
  const [barWeight, setBarWeight] = useState(20); // 20kg Olympic Men's bar, 15kg Women's bar

  if (!isOpen) return null;

  // Calculate plates required on each side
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-950/50 border border-red-500/20 flex items-center justify-center text-[#E10600]">
              <Disc className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white uppercase tracking-wider font-brand">
                Olympic Barbell Plate Calculator
              </h3>
              <p className="text-xs text-neutral-400 font-mono">
                Surgical plate breakdown per side
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-6 overflow-y-auto">
          {/* Target Weight & Bar Selection Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#1F1F1F] border border-white/10 rounded-xl p-3.5 space-y-2">
              <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block">
                Target Total Weight
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  min={barWeight}
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(Math.max(barWeight, parseFloat(e.target.value) || barWeight))}
                  className="w-full h-11 px-3 text-center font-mono text-xl font-bold rounded-lg bg-neutral-950 border border-white/10 text-white focus:border-[#E10600] focus:outline-none"
                />
                <span className="font-mono text-xs text-neutral-400 uppercase">kg</span>
              </div>
              <div className="flex items-center justify-between gap-1 pt-1">
                {[-10, -2.5, 2.5, 10].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => adjustTarget(delta)}
                    className="flex-1 py-1 text-xs font-mono font-bold rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors cursor-pointer"
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#1F1F1F] border border-white/10 rounded-xl p-3.5 space-y-2">
              <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block">
                Olympic Bar Weight
              </label>
              <div className="grid grid-cols-2 gap-2 h-11">
                <button
                  type="button"
                  onClick={() => setBarWeight(20)}
                  className={`rounded-lg font-mono text-xs font-bold transition-all cursor-pointer border ${
                    barWeight === 20
                      ? 'bg-[#E10600] border-[#E10600] text-white shadow-md shadow-red-950/40'
                      : 'bg-neutral-900 border-white/10 text-neutral-400 hover:text-white'
                  }`}
                >
                  20 kg (Men's)
                </button>
                <button
                  type="button"
                  onClick={() => setBarWeight(15)}
                  className={`rounded-lg font-mono text-xs font-bold transition-all cursor-pointer border ${
                    barWeight === 15
                      ? 'bg-[#E10600] border-[#E10600] text-white shadow-md shadow-red-950/40'
                      : 'bg-neutral-900 border-white/10 text-neutral-400 hover:text-white'
                  }`}
                >
                  15 kg (Women's)
                </button>
              </div>
              <div className="text-center text-[10px] font-mono text-neutral-400 pt-1">
                Load per side: <span className="text-white font-bold">{weightPerSide} kg</span>
              </div>
            </div>
          </div>

          {/* Visual Barbell Sleeve Representation */}
          <div className="bg-neutral-950 border border-white/10 rounded-2xl p-4 sm:p-6 text-center space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-400">
              One Side Barbell Stack ({weightPerSide} kg)
            </div>

            <div className="relative flex items-center justify-center min-h-[140px] px-2 py-4 overflow-x-auto">
              {/* Barbell Shaft */}
              <div className="absolute left-0 right-0 h-4 bg-neutral-700 border-y border-neutral-600 rounded-sm z-0" />
              {/* Collar / Sleeve Stopper */}
              <div className="relative w-4 h-24 bg-neutral-400 border border-neutral-200 rounded-sm z-10 shrink-0 mr-1 shadow-md" />

              {/* Stacked Plates */}
              <div className="relative z-10 flex items-center gap-1">
                {plates.flatMap((p) =>
                  Array.from({ length: p.count }).map((_, i) => (
                    <div
                      key={`${p.weight}-${i}`}
                      className={`w-6 sm:w-8 ${p.height} rounded-md border flex flex-col items-center justify-center font-mono font-bold text-[10px] sm:text-xs shadow-lg transition-transform hover:scale-105 shrink-0 ${p.border}`}
                      style={{ backgroundColor: p.color, color: p.textColor }}
                      title={`${p.weight}kg plate`}
                    >
                      <span className="writing-vertical -rotate-90 select-none">
                        {p.weight}
                      </span>
                    </div>
                  ))
                )}
                {plates.length === 0 && (
                  <span className="text-xs font-mono text-neutral-500 py-6">
                    Empty Barbell Sleeve ({barWeight} kg total)
                  </span>
                )}
              </div>
            </div>

            {unallocatedWeight > 0 && (
              <div className="text-xs font-mono text-amber-400">
                Remaining discrepancy: {unallocatedWeight} kg (smaller than 1.25kg plates)
              </div>
            )}
          </div>

          {/* Breakdown Table */}
          <div className="space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-neutral-400">
              Plates Needed (Each Side)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {plates.map((plate) => (
                <div
                  key={plate.weight}
                  className="bg-[#1F1F1F] border border-white/5 rounded-xl p-2.5 flex items-center justify-between font-mono"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3.5 h-3.5 rounded-full border shrink-0"
                      style={{ backgroundColor: plate.color, borderColor: plate.color }}
                    />
                    <span className="text-xs text-white font-bold">{plate.weight} kg</span>
                  </div>
                  <span className="text-xs font-bold text-[#E10600]">
                    × {plate.count}
                  </span>
                </div>
              ))}
              {plates.length === 0 && (
                <div className="col-span-full text-center text-xs text-neutral-400 py-3 font-mono">
                  No plates required. Use bare {barWeight}kg Olympic barbell.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-white/10 bg-[#0A0A0A] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-6 h-11 bg-[#E10600] hover:bg-[#C00500] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
          >
            Close Calculator
          </button>
        </div>
      </div>
    </div>
  );
}

export default PlateCalculatorModal;
