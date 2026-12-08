import React from 'react';
import { Save, SlidersHorizontal, X } from 'lucide-react';

export function RoutineDraftBanner({ draft, savingDraft, onCustomize, onDiscard, onSave }) {
  if (!draft) return null;

  const workingDays = (draft.schedule || []).filter((day) => !day.isRestDay);
  const hasMultipleDays = workingDays.length > 1;
  const previewLabel =
    draft.generationSource === 'AI'
      ? 'AI-personalized preview (based on your profile & history)'
      : 'Unsaved preview';

  return (
    <section className="rounded-xl border border-brand/40 bg-surface p-4 sm:p-5 space-y-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-brand-ink mb-1">
            {previewLabel}
          </div>
          <h2 className="text-lg font-bold text-ink">{draft.name}</h2>
          <p className="text-xs text-ink-2 mt-1">{draft.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onCustomize && (
            <button
              type="button"
              onClick={onCustomize}
              disabled={savingDraft}
              className="min-h-[38px] px-3 flex items-center justify-center gap-1.5 rounded-lg border border-line bg-surface-2 hover:bg-surface-3 text-ink-2 hover:text-ink text-xs font-medium disabled:opacity-50 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Customize
            </button>
          )}
          <button
            type="button"
            onClick={onDiscard}
            disabled={savingDraft}
            aria-label="Discard preview"
            title="Discard preview"
            className="min-h-[38px] w-10 flex items-center justify-center rounded-lg border border-line bg-surface-2 text-ink-2 hover:text-ink disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          {hasMultipleDays && (
            <button
              type="button"
              onClick={() => onSave('single')}
              disabled={savingDraft}
              className="min-h-[38px] px-3.5 flex items-center justify-center gap-2 rounded-lg border border-line bg-surface-2 hover:bg-surface-3 text-ink text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save as 1 routine
            </button>
          )}
          <button
            type="button"
            onClick={() => onSave(hasMultipleDays ? 'separate' : 'single')}
            disabled={savingDraft}
            className="min-h-[38px] px-4 flex items-center justify-center gap-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {savingDraft
              ? 'Saving...'
              : hasMultipleDays
                ? `Save as ${workingDays.length} routines`
                : 'Save routine'}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {(draft.schedule || []).map((day) => (
          <div key={day.dayNumber} className="rounded-lg bg-surface-2 border border-line p-3">
            <h3 className="text-xs font-semibold text-ink mb-2">{day.dayName}</h3>
            <ul className="space-y-1">
              {(day.exercises || []).map((exercise) => (
                <li key={`${day.dayNumber}-${exercise.orderIndex}`} className="text-xs text-ink-2">
                  {exercise.exerciseName}
                  <span className="text-muted"> · {exercise.targetSets} × {exercise.targetRepsMin}-{exercise.targetRepsMax}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export default RoutineDraftBanner;
