import React, { useEffect } from 'react';
import {
  X,
  Flame,
  Info,
  Play,
  AlertTriangle,
  ArrowLeftRight,
  Sliders,
  Video,
  ListOrdered,
  ListPlus,
} from 'lucide-react';
import { Button } from '../../../components/ui';
import ExerciseDemoMedia from './ExerciseDemoMedia';
import {
  formatEnumLabel,
  getExerciseMetadata,
  normalizeContraindications,
  normalizeTargetMuscleGroups,
  resolveSubstitutionTarget,
} from '../../../utils/exerciseFormatters';

const ROLE_LABELS = {
  PRIMARY: 'Primary',
  SECONDARY: 'Secondary',
  STABILIZER: 'Stabilizer',
};

const VALID_VARIATION_AXES = ['grip', 'stance', 'laterality', 'implement'];

export function ExerciseDetailModal({
  activeExercise,
  detailLoading,
  detailError,
  startingSession,
  onClose,
  onRetry,
  onTrainNow,
  onAddToRoutine,
}) {
  useEffect(() => {
    if (!activeExercise) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeExercise, onClose]);

  if (!activeExercise) return null;

  const muscleGroups = normalizeTargetMuscleGroups(activeExercise);
  const cautions = normalizeContraindications(activeExercise);
  const alternatives = (activeExercise.substitutions || [])
    .map((sub) => resolveSubstitutionTarget(sub, activeExercise._id))
    .filter(Boolean);

  const variationEntries = activeExercise.variationAxes
    ? VALID_VARIATION_AXES
        .filter((key) => {
          const val = activeExercise.variationAxes[key];
          return Boolean(val && String(val).trim());
        })
        .map((key) => ({
          label: formatEnumLabel(key),
          value: formatEnumLabel(activeExercise.variationAxes[key]),
        }))
    : [];

  const meta = getExerciseMetadata(activeExercise);
  const patternLabel = meta.movementPattern || 'Strength';
  const classificationEntries = [
    meta.exerciseCode ? { label: 'Code', value: meta.exerciseCode, mono: true } : null,
    meta.exerciseType ? { label: 'Type', value: meta.exerciseType } : null,
    meta.mechanics ? { label: 'Mechanics', value: meta.mechanics } : null,
    meta.force ? { label: 'Force', value: meta.force } : null,
    meta.laterality ? { label: 'Laterality', value: meta.laterality } : null,
  ].filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 rr-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exercise-detail-title"
        className="rr-modal w-full max-w-xl max-h-[92dvh] sm:max-h-[88vh] rounded-t-2xl sm:rounded-xl flex flex-col overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-line flex items-start justify-between gap-3 bg-surface-2/40">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              {meta.exerciseCode && (
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink">
                  {meta.exerciseCode}
                </span>
              )}
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2">
                {meta.equipment}
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2">
                {meta.skillLevel}
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface-2 border border-line text-muted">
                {patternLabel}
              </span>
            </div>
            <h2 id="exercise-detail-title" className="text-lg sm:text-xl font-semibold text-ink">
              {activeExercise.canonicalName || activeExercise.name}
            </h2>
            {Array.isArray(activeExercise.aliases) && activeExercise.aliases.length > 0 && (
              <p className="text-xs text-muted mt-0.5">
                Also called: {activeExercise.aliases.join(', ')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 text-xs">
          {detailLoading ? (
            <div className="space-y-3 py-2" role="status">
              <div className="h-4 skeleton w-32" />
              <div className="flex gap-2">
                <div className="h-7 skeleton w-24" />
                <div className="h-7 skeleton w-20" />
              </div>
              <div className="h-24 skeleton w-full mt-2" />
              <div className="h-20 skeleton w-full" />
            </div>
          ) : detailError ? (
            <div className="p-4 rounded-xl rr-alert-danger space-y-3" role="alert">
              <p>{detailError}</p>
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Retry
              </Button>
            </div>
          ) : (
            <>
              <ExerciseDemoMedia exercise={activeExercise} />

              <div>
                <h4 className="text-xs font-semibold text-ink-2 mb-2 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-brand" />
                  <span>Target muscles</span>
                </h4>
                {muscleGroups.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {muscleGroups.map((entry, idx) => {
                      const isPrimary = entry.role === 'PRIMARY';
                      return (
                        <span
                          key={`${entry.muscle}-${idx}`}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs ${
                            isPrimary
                              ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-brand-ink font-semibold'
                              : 'bg-surface-2 border-line text-ink'
                          }`}
                        >
                          <span>{entry.muscle}</span>
                          <span className="text-[10px] uppercase tracking-wider opacity-75">
                            {ROLE_LABELS[entry.role] || entry.role}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-muted">No muscle targets listed.</p>
                )}
              </div>

              {classificationEntries.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {classificationEntries.map((spec) => (
                    <div
                      key={spec.label}
                      className="px-3 py-2 rounded-lg bg-surface-2 border border-line"
                    >
                      <div className="text-[10px] uppercase tracking-wider text-muted">
                        {spec.label}
                      </div>
                      <div className={`text-xs font-semibold text-ink mt-0.5 truncate ${spec.mono ? 'font-mono' : ''}`}>
                        {spec.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {variationEntries.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-ink-2 mb-2 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-ink-2" />
                    <span>Setup specs</span>
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {variationEntries.map((spec) => (
                      <div
                        key={spec.label}
                        className="px-3 py-2 rounded-lg bg-surface-2 border border-line"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-muted">
                          {spec.label}
                        </div>
                        <div className="text-xs font-semibold text-ink mt-0.5 truncate">
                          {spec.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold text-ink-2 mb-2 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-ink-2" />
                  <span>Form cues</span>
                </h4>
                {activeExercise.coachingCues && activeExercise.coachingCues.length > 0 ? (
                  <ul className="space-y-2 bg-surface-2 border border-line p-4 rounded-xl">
                    {activeExercise.coachingCues.map((cue, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-ink">
                        <span className="w-5 h-5 rounded-md bg-surface border border-line text-brand font-bold font-mono text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">
                          {typeof cue === 'string' ? cue : JSON.stringify(cue)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted bg-surface-2 border border-line p-3.5 rounded-xl leading-relaxed">
                    No cues available yet.
                  </p>
                )}
              </div>

              {(activeExercise.instructions?.length > 0 ||
                cautions.length > 0 ||
                activeExercise.videoDemoUrl) && (
                <div className="space-y-4">
                  {activeExercise.instructions?.length > 0 && (
                    <section>
                      <h4 className="text-xs font-semibold text-ink-2 mb-2 flex items-center gap-1.5">
                        <ListOrdered className="w-3.5 h-3.5 text-ink-2" />
                        <span>Execution steps</span>
                      </h4>
                      <ol className="list-decimal list-inside space-y-1.5 bg-surface-2 border border-line p-4 rounded-xl text-ink">
                        {activeExercise.instructions.map((instruction, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {typeof instruction === 'string'
                              ? instruction
                              : JSON.stringify(instruction)}
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}

                  {cautions.length > 0 && (
                    <section>
                      <h4 className="text-xs font-semibold text-[var(--warn-ink)] mb-2 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Cautions</span>
                      </h4>
                      <ul className="space-y-2 rounded-xl rr-alert-warn p-3.5">
                        {cautions.map((item, idx) => (
                          <li key={idx} className="leading-relaxed">
                            <span className="font-semibold">{item.description}</span>
                            {item.affectedPopulation && (
                              <span className="block text-[11px] opacity-85 mt-0.5">
                                Note for: {item.affectedPopulation}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {activeExercise.videoDemoUrl && (
                    <a
                      href={activeExercise.videoDemoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 border border-line hover:border-line-strong text-brand-ink font-medium transition-colors"
                    >
                      <Video className="w-4 h-4" />
                      <span>Watch exercise demo</span>
                    </a>
                  )}
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold text-ink-2 mb-2 flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-ink-2" />
                  <span>Alternatives</span>
                </h4>
                <div className="space-y-2">
                  {alternatives.length > 0 ? (
                    alternatives.map((alt, idx) => (
                      <div
                        key={alt.id || idx}
                        className="p-3.5 bg-surface-2 border border-line rounded-xl flex flex-col gap-1.5 text-ink"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {alt.exerciseCode && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface border border-line text-muted shrink-0">
                                {alt.exerciseCode}
                              </span>
                            )}
                            <span className="text-sm font-semibold truncate">{alt.name}</span>
                          </div>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-surface border border-line text-ink-2 font-medium shrink-0">
                            {alt.equivalenceType}
                          </span>
                        </div>
                        {(alt.equipment || alt.primaryMuscle) && (
                          <div className="text-[11px] text-muted">
                            {[alt.primaryMuscle, alt.equipment].filter(Boolean).join(' · ')}
                          </div>
                        )}
                        {alt.rationale && (
                          <p className="text-xs text-ink-2 font-normal leading-relaxed">
                            {alt.rationale}
                          </p>
                        )}
                        {alt.adjustmentNotes && (
                          <p className="text-[11px] text-muted font-normal leading-relaxed">
                            Adjustment: {alt.adjustmentNotes}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-muted bg-surface-2 border border-line p-3.5 rounded-xl leading-relaxed">
                      No listed alternatives yet.
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="p-3.5 sm:p-4 border-t border-line bg-surface-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Close
          </Button>
          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            {onAddToRoutine && (
              <Button
                variant="outline"
                onClick={() => onAddToRoutine(activeExercise)}
                className="w-full sm:w-auto"
              >
                <ListPlus className="w-4 h-4 text-brand" />
                <span>Add to routine</span>
              </Button>
            )}
            <Button
              loading={startingSession}
              onClick={() => onTrainNow(activeExercise.canonicalName || activeExercise.name)}
              className="w-full sm:w-auto"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Train now</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ExerciseDetailModal;
