import React from 'react';
import { X, Flame, Info, Play } from 'lucide-react';
import { Button } from '../../../components/ui';

export function ExerciseDetailModal({
  activeExercise,
  detailLoading,
  detailError,
  startingSession,
  onClose,
  onRetry,
  onTrainNow,
}) {
  if (!activeExercise) return null;

  return (
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
      <div className="rr-modal w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="p-5 border-b border-line flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-medium text-brand-ink">
              {(activeExercise.equipmentRequired || activeExercise.equipment || '').replaceAll('_', ' ')} · {activeExercise.skillLevel || 'BEGINNER'} · {(activeExercise.movementPattern || 'STRENGTH').replaceAll('_', ' ')}
            </span>
            <h2 className="text-lg sm:text-xl font-bold font-brand text-ink mt-0.5">
              {activeExercise.canonicalName || activeExercise.name}
            </h2>
            {Array.isArray(activeExercise.aliases) && activeExercise.aliases.length > 0 && (
              <p className="text-xs text-muted mt-0.5">
                Also called: {activeExercise.aliases.join(', ')}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center text-muted hover:text-ink rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 text-xs">
          {detailLoading ? (
            <p className="text-ink-2" role="status">Loading exercise details…</p>
          ) : detailError ? (
            <div className="space-y-3" role="alert">
              <p className="text-brand-ink">{detailError}</p>
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Retry
              </Button>
            </div>
          ) : (
            <>
              <div>
                <h4 className="text-xs font-semibold text-ink-2 mb-2 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-brand" />
                  <span>Target muscles</span>
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {activeExercise.targetMuscleGroups?.map((muscle, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-md bg-surface-2 border border-line text-ink font-mono text-xs"
                    >
                      {muscle}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-ink-2 mb-2 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-emerald-500" />
                  <span>Form cues</span>
                </h4>
                {activeExercise.coachingCues && activeExercise.coachingCues.length > 0 ? (
                  <ul className="space-y-2 bg-surface-2 border border-line p-4 rounded-xl">
                    {activeExercise.coachingCues.map((cue, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-ink">
                        <span className="text-brand font-bold font-mono">{idx + 1}.</span>
                        <span className="leading-relaxed">{cue}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted bg-surface-2 border border-line p-3.5 rounded-xl leading-relaxed">
                    No cues available yet.
                  </p>
                )}
              </div>

              {(activeExercise.instructions?.length > 0 || activeExercise.contraindications?.length > 0 || activeExercise.videoDemoUrl) && (
                <div className="space-y-3">
                  {activeExercise.instructions?.length > 0 && (
                    <section>
                      <h4 className="text-xs font-semibold text-ink-2 mb-2">Steps</h4>
                      <ol className="list-decimal list-inside space-y-1.5 text-ink">
                        {activeExercise.instructions.map((instruction, idx) => <li key={idx}>{instruction}</li>)}
                      </ol>
                    </section>
                  )}
                  {activeExercise.contraindications?.length > 0 && (
                    <section>
                      <h4 className="text-xs font-semibold text-amber-500 mb-2">Cautions</h4>
                      <ul className="list-disc list-inside space-y-1.5 text-ink-2">
                        {activeExercise.contraindications.map((item, idx) => <li key={idx}>{item}</li>)}
                      </ul>
                    </section>
                  )}
                  {activeExercise.videoDemoUrl && (
                    <a href={activeExercise.videoDemoUrl} target="_blank" rel="noreferrer" className="text-brand-ink underline underline-offset-2 inline-block">
                      Watch exercise demo
                    </a>
                  )}
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold text-ink-2 mb-2">
                  Alternatives
                </h4>
                <div className="space-y-2">
                  {activeExercise.substitutions && activeExercise.substitutions.length > 0 ? (
                    activeExercise.substitutions.map((sub, idx) => {
                      const name = typeof sub === 'string'
                        ? sub
                        : (sub.targetExercise?.canonicalName || sub.targetExercise?.name || sub.name || 'Alternative');
                      const type = typeof sub === 'object' && sub.equivalenceType
                        ? sub.equivalenceType.replaceAll('_', ' ')
                        : 'Equivalent';
                      const rationale = typeof sub === 'object' && sub.rationale ? sub.rationale : null;

                      return (
                        <div
                          key={idx}
                          className="p-3 bg-surface-2 border border-line rounded-lg flex flex-col gap-1 text-ink font-semibold"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm">{name}</span>
                            <span className="text-[11px] px-2 py-0.5 rounded rr-alert-danger font-medium">
                              {type}
                            </span>
                          </div>
                          {rationale && (
                            <p className="text-xs text-ink-2 font-normal leading-relaxed">{rationale}</p>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-muted bg-surface-2 border border-line p-3.5 rounded-lg leading-relaxed">
                      No listed alternatives yet.
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="p-4 border-t border-line bg-surface-2 flex items-center justify-between gap-3">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            loading={startingSession}
            onClick={() => onTrainNow(activeExercise.canonicalName || activeExercise.name)}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Train now</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ExerciseDetailModal;
