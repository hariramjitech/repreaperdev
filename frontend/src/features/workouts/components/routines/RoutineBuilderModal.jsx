import React from 'react';
import { X } from 'lucide-react';
import { useExerciseMetadata } from '../../../exercises/hooks/useExerciseMetadata';
import { resolveMetadataLabel } from '../../../../utils/exerciseMetadata';

export function RoutineBuilderModal({
  isOpen,
  error,
  onClearError,
  generating,
  preferences,
  onUpdatePreferences,
  onToggleEquipment,
  onClose,
  onGenerate,
}) {
  const { equipmentTypes } = useExerciseMetadata({ enabled: isOpen });
  const equipmentOptions = equipmentTypes.length > 0
    ? equipmentTypes
    : (preferences.equipment || []).map((value) => ({
        value,
        label: resolveMetadataLabel([], value),
      }));

  if (!isOpen) return null;

  const maxDays =
    preferences.splitType === 'FULL_BODY'
      ? 3
      : preferences.splitType === 'UPPER_LOWER'
        ? 4
        : 6;

  return (
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
      <div className="rr-modal w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-ink">
              Customize AI split
            </h2>
            <p className="text-xs text-ink-2 mt-0.5">
              Override your profile defaults and regenerate with AI.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={generating}
            aria-label="Close routine builder"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {error && (
            <div role="alert" className="rounded-lg rr-alert-danger p-3 text-xs flex items-start justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={onClearError}
                aria-label="Dismiss error"
                className="opacity-80 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-ink-2">
              Goal
              <select
                value={preferences.goal}
                onChange={(event) => onUpdatePreferences({ goal: event.target.value })}
                className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3 text-sm text-ink"
              >
                <option value="STRENGTH">Strength</option>
                <option value="HYPERTROPHY">Muscle growth</option>
                <option value="ENDURANCE">Endurance</option>
                <option value="HEALTH">General health</option>
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-ink-2">
              Days per week
              <select
                value={preferences.daysPerWeek}
                onChange={(event) => onUpdatePreferences({ daysPerWeek: Number(event.target.value) })}
                className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3 text-sm text-ink"
              >
                {[2, 3, 4, 5, 6]
                  .filter((days) => days <= maxDays)
                  .map((days) => (
                    <option key={days} value={days}>
                      {days} days
                    </option>
                  ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-ink-2 sm:col-span-2">
              Split style
              <select
                value={preferences.splitType}
                onChange={(event) => {
                  const splitType = event.target.value;
                  const maximumDays = splitType === 'FULL_BODY' ? 3 : splitType === 'UPPER_LOWER' ? 4 : 6;
                  onUpdatePreferences({
                    splitType,
                    daysPerWeek: Math.min(preferences.daysPerWeek, maximumDays),
                  });
                }}
                className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3 text-sm text-ink"
              >
                <option value="FULL_BODY">Full body</option>
                <option value="UPPER_LOWER">Upper / Lower</option>
                <option value="PUSH_PULL_LEGS">Push / Pull / Legs (PPL)</option>
              </select>
            </label>
          </div>

          <fieldset>
            <legend className="text-xs font-medium text-ink-2 mb-2">
              Equipment
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {equipmentOptions.map(({ value, label }) => {
                const selected = preferences.equipment.includes(value);
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onToggleEquipment(value)}
                    className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-brand bg-brand/10 text-ink font-semibold'
                        : 'border-line bg-surface-2 text-ink-2 hover:text-ink'
                    }`}
                  >
                    {selected ? '✓ ' : ''}{label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={generating}
              className="min-h-[42px] px-4 rounded-lg border border-line bg-surface-2 text-xs font-semibold text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onGenerate}
              disabled={generating || preferences.equipment.length === 0}
              className="min-h-[42px] px-5 rounded-lg bg-brand hover:bg-brand-hover text-xs font-semibold text-white disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {generating ? 'Generating...' : 'Generate AI preview'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RoutineBuilderModal;
