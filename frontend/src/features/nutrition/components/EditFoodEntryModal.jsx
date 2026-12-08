import React, { useMemo, useState } from 'react';
import { Save, X } from 'lucide-react';
import { computeMeasurePayload, parsePortionGrams, scaleMacros } from '../utils/portionMeasure';

const COUNT_PRESETS = [0.5, 1, 1.5, 2, 3];
const GRAM_PRESETS = [50, 100, 150, 200, 250];

export function EditFoodEntryModal({
  entry,
  mealPhases,
  isSaving,
  error,
  onClose,
  onSave,
}) {
  const isCustom = !entry?.foodId;
  const portionInfo = useMemo(() => parsePortionGrams(entry?.portion), [entry?.portion]);
  const initialQuantity = Number(entry?.quantity) || 1;

  const baseMacros = useMemo(() => ({
    calories: (Number(entry?.calories) || 0) / initialQuantity,
    protein: (Number(entry?.protein) || 0) / initialQuantity,
    carbs: (Number(entry?.carbs) || 0) / initialQuantity,
    fat: (Number(entry?.fat) || 0) / initialQuantity,
  }), [entry, initialQuantity]);

  const [phase, setPhase] = useState(entry?.phase || 'DAWN');
  const [measureUnit, setMeasureUnit] = useState(entry?.measureUnit || 'COUNT');
  const [measureAmount, setMeasureAmount] = useState(
    entry?.measureAmount ?? initialQuantity
  );
  const [name, setName] = useState(entry?.name || '');
  const [portion, setPortion] = useState(entry?.portion || '1 serving');
  const [customCalories, setCustomCalories] = useState(String(entry?.calories ?? 0));
  const [customProtein, setCustomProtein] = useState(String(entry?.protein ?? 0));
  const [customCarbs, setCustomCarbs] = useState(String(entry?.carbs ?? 0));
  const [customFat, setCustomFat] = useState(String(entry?.fat ?? 0));

  if (!entry) return null;

  const canUseGrams = Boolean(portionInfo.baseGrams);
  const activeUnit = measureUnit === 'GRAMS' && canUseGrams ? 'GRAMS' : 'COUNT';

  const measure = computeMeasurePayload({
    portion: isCustom ? portion : entry.portion,
    measureUnit: activeUnit,
    measureAmount: measureAmount || 1,
  });

  const customQuantityRatio = initialQuantity > 0 ? measure.quantity / initialQuantity : 1;
  const previewMacros = isCustom
    ? scaleMacros(
        {
          calories: Number(customCalories) || 0,
          protein: Number(customProtein) || 0,
          carbs: Number(customCarbs) || 0,
          fat: Number(customFat) || 0,
        },
        customQuantityRatio
      )
    : scaleMacros(baseMacros, measure.quantity);

  const handleUnitSwitch = (nextUnit) => {
    if (nextUnit === activeUnit) return;
    if (nextUnit === 'GRAMS' && portionInfo.baseGrams) {
      const currentQty = measure.quantity || 1;
      setMeasureUnit('GRAMS');
      setMeasureAmount(Math.round(currentQty * portionInfo.baseGrams));
    } else {
      const currentQty = measure.quantity || 1;
      setMeasureUnit('COUNT');
      setMeasureAmount(Math.max(0.25, Math.round(currentQty * 100) / 100));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      phase,
      quantity: measure.quantity,
      measureUnit: measure.measureUnit,
      measureAmount: measure.measureAmount,
    };

    if (isCustom) {
      payload.name = name.trim() || entry.name;
      payload.portion = portion.trim() || entry.portion;
      payload.calories = Math.max(0, previewMacros.calories);
      payload.protein = Math.max(0, previewMacros.protein);
      payload.carbs = Math.max(0, previewMacros.carbs);
      payload.fat = Math.max(0, previewMacros.fat);
    }

    await onSave(entry.entryId, payload);
  };

  return (
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-3.5 sm:p-6">
      <div className="rr-modal w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <span className="text-xs font-semibold text-brand-ink">Edit food entry</span>
            <h3 className="text-base sm:text-lg font-semibold text-ink mt-0.5 truncate">
              {entry.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-[8px] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 rounded-lg rr-alert-danger text-xs">{error}</div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="edit-entry-phase" className="text-xs font-semibold text-ink-2 block">
              Meal
            </label>
            <select
              id="edit-entry-phase"
              value={phase}
              onChange={(e) => setPhase(e.target.value)}
              className="w-full min-h-[42px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
            >
              {mealPhases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {(!isCustom || canUseGrams) && (
            <div className="bg-surface-2 border border-line rounded-[10px] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 bg-surface border border-line rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => handleUnitSwitch('COUNT')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      activeUnit === 'COUNT'
                        ? 'bg-brand text-white'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    Count
                  </button>
                  <button
                    type="button"
                    disabled={!canUseGrams}
                    onClick={() => handleUnitSwitch('GRAMS')}
                    title={canUseGrams ? 'Measure in grams' : 'Gram weight unavailable for this portion'}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      activeUnit === 'GRAMS'
                        ? 'bg-brand text-white'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    Grams (g)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="edit-measure-amount" className="text-xs font-semibold text-ink-2">
                    {activeUnit === 'GRAMS' ? 'Weight (g)' : 'Count'}
                  </label>
                  <input
                    id="edit-measure-amount"
                    type="number"
                    min={activeUnit === 'GRAMS' ? '1' : '0.1'}
                    max={activeUnit === 'GRAMS' ? '5000' : '50'}
                    step={activeUnit === 'GRAMS' ? '5' : '0.25'}
                    value={measureAmount}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === '') {
                        setMeasureAmount('');
                        return;
                      }
                      const parsed = Number(raw);
                      if (Number.isFinite(parsed)) {
                        const max = activeUnit === 'GRAMS' ? 5000 : 50;
                        setMeasureAmount(Math.min(max, Math.max(0, parsed)));
                      }
                    }}
                    onBlur={() => {
                      const fallback = activeUnit === 'GRAMS' ? portionInfo.baseGrams || 100 : 1;
                      const min = activeUnit === 'GRAMS' ? 1 : 0.1;
                      if (!measureAmount || Number(measureAmount) < min) {
                        setMeasureAmount(fallback);
                      }
                    }}
                    className="w-24 min-h-[38px] bg-input border border-line-strong rounded-[8px] px-3 text-sm text-ink tabular-nums focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(activeUnit === 'GRAMS' ? GRAM_PRESETS : COUNT_PRESETS).map((preset) => {
                  const isActive = Number(measureAmount) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMeasureAmount(preset)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer tabular-nums ${
                        isActive
                          ? 'bg-brand text-white border-transparent'
                          : 'bg-surface border-line text-ink-2 hover:text-ink hover:border-line-strong'
                      }`}
                    >
                      {activeUnit === 'GRAMS' ? `${preset}g` : `${preset}×`}
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-muted">
                Base serving: {entry.portion}
              </p>
            </div>
          )}

          {isCustom && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink-2 block">Food name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[40px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-ink-2 block">Serving / measure</label>
                  <input
                    type="text"
                    required
                    value={portion}
                    onChange={(e) => setPortion(e.target.value)}
                    className="w-full min-h-[40px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-ink-2 block">Calories (kcal)</label>
                  <input
                    type="number"
                    min="0"
                    max="20000"
                    value={customCalories}
                    onChange={(e) => setCustomCalories(e.target.value)}
                    className="w-full min-h-[40px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--success-ink)] block">Protein (g)</label>
                  <input
                    type="number"
                    min="0"
                    max="2000"
                    step="0.5"
                    value={customProtein}
                    onChange={(e) => setCustomProtein(e.target.value)}
                    className="w-full min-h-[40px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--warn-ink)] block">Carbs (g)</label>
                  <input
                    type="number"
                    min="0"
                    max="2000"
                    step="0.5"
                    value={customCarbs}
                    onChange={(e) => setCustomCarbs(e.target.value)}
                    className="w-full min-h-[40px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--info-ink)] block">Fat (g)</label>
                  <input
                    type="number"
                    min="0"
                    max="2000"
                    step="0.5"
                    value={customFat}
                    onChange={(e) => setCustomFat(e.target.value)}
                    className="w-full min-h-[40px] bg-input border border-line-strong rounded-[10px] px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="bg-surface-2 border border-line rounded-[10px] p-3 flex items-center justify-between text-xs tabular-nums">
            <span className="text-muted font-medium">Updated total</span>
            <span className="text-ink font-semibold">
              {previewMacros.calories} kcal ({previewMacros.protein}g P · {previewMacros.carbs}g C · {previewMacros.fat}g F)
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="min-h-[40px] px-4 rounded-lg bg-surface hover:bg-surface-2 border border-line text-xs font-semibold text-ink-2 hover:text-ink transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[40px] px-4 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-50 text-xs font-semibold text-white transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditFoodEntryModal;
