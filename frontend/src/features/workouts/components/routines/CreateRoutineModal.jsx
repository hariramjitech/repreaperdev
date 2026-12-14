import React, { useMemo, useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Check, Plus, Search, Trash2, X, Sparkles } from 'lucide-react';
import { useExerciseMetadata } from '../../../exercises/hooks/useExerciseMetadata';
import { withAllOption } from '../../../../utils/exerciseMetadata';
import { matchesExerciseSearch } from '../../../../utils/exerciseSearch';
import { exerciseService } from '../../../../services/api';

export function CreateRoutineModal({
  isOpen,
  exercisesList,
  loadingExercises,
  exerciseError,
  exerciseSearch,
  onSearchChange,
  equipmentFilter,
  onEquipmentFilterChange,
  selectedExercises,
  onAddExercise,
  onUpdateExercise,
  onRemoveExercise,
  savingRoutine,
  error,
  onClose,
  onSubmitRoutine,
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { isValid },
  } = useForm({
    mode: 'onChange',
    defaultValues: {
      name: '',
      description: '',
    },
  });

  const [aiState, setAiState] = useState({ query: '', matches: [] });
  const { equipmentTypes } = useExerciseMetadata({ enabled: isOpen });
  const equipmentFilterOptions = useMemo(
    () => withAllOption(equipmentTypes, 'All', { useShortLabel: true }),
    [equipmentTypes]
  );

  const directMatches = useMemo(() => {
    return exercisesList.filter((ex) => {
      const searchMatch = matchesExerciseSearch(ex, exerciseSearch);
      const equip = (ex.equipmentRequired || ex.equipment || '').toUpperCase();
      const equipMatch = equipmentFilter === 'ALL' || equip.includes(equipmentFilter);
      return searchMatch && equipMatch;
    });
  }, [exercisesList, exerciseSearch, equipmentFilter]);

  const trimmedSearch = (exerciseSearch || '').trim();
  const shouldFetchAi = Boolean(isOpen && trimmedSearch.length >= 2 && directMatches.length < 4);

  useEffect(() => {
    if (!shouldFetchAi) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      exerciseService
        .smartSearch(trimmedSearch, 12)
        .then((res) => {
          if (!active) return;
          const list = res?.data?.exercises || res?.exercises || [];
          setAiState({ query: trimmedSearch, matches: Array.isArray(list) ? list : [] });
        })
        .catch(() => {
          if (active) setAiState({ query: trimmedSearch, matches: [] });
        });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [shouldFetchAi, trimmedSearch]);

  const aiMatches = useMemo(
    () => (shouldFetchAi && aiState.query === trimmedSearch ? aiState.matches : []),
    [shouldFetchAi, aiState, trimmedSearch]
  );

  const filteredExercisesList = useMemo(() => {
    if (directMatches.length >= 4 || aiMatches.length === 0) return directMatches;
    const seen = new Set(directMatches.map((e) => String(e._id || e.canonicalName)));
    const extra = aiMatches.filter((e) => {
      const key = String(e._id || e.canonicalName);
      if (seen.has(key)) return false;
      const equip = (e.equipmentRequired || e.equipment || '').toUpperCase();
      if (equipmentFilter !== 'ALL' && !equip.includes(equipmentFilter)) return false;
      seen.add(key);
      return true;
    });
    return [...directMatches, ...extra];
  }, [directMatches, aiMatches, equipmentFilter]);

  const handleClose = () => {
    reset();
    setAiState({ query: '', matches: [] });
    onClose();
  };

  if (!isOpen) return null;

  const onFormSubmit = async (values) => {
    const ok = await onSubmitRoutine(values.name, values.description);
    if (ok) {
      reset();
    }
  };

  return (
    <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="rr-modal w-full max-w-2xl max-h-[92dvh] sm:max-h-[92vh] rounded-t-2xl sm:rounded-xl flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-semibold text-ink">New routine</h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onFormSubmit)} className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div className="p-3 rounded-lg rr-alert-danger text-xs">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-ink-2">
              Routine name *
            </label>
            <input
              type="text"
              maxLength={80}
              placeholder="e.g., Upper Body A"
              {...register('name', {
                required: true,
                validate: (v) => {
                  const len = v.trim().length;
                  return len >= 2 && len <= 80;
                },
              })}
              className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-ink-2">
              Description
            </label>
            <input
              type="text"
              maxLength={500}
              placeholder="Optional notes"
              {...register('description', { maxLength: 500 })}
              className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-ink-2">
              <span>Selected exercises ({selectedExercises.length})</span>
              <span className="text-brand-ink">At least 1</span>
            </div>

            {selectedExercises.length === 0 ? (
              <div className="p-4 bg-surface-2 border border-line rounded-lg text-center text-xs text-muted">
                Tap exercises below to add them.
              </div>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {selectedExercises.map((item, idx) => (
                  <div
                    key={item.exerciseId || idx}
                    className="bg-surface-2 border border-line p-2.5 sm:p-3 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold text-ink truncate flex-1 min-w-[140px]">
                      {item.exerciseName}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onUpdateExercise ? (
                        <>
                          <input
                            type="number"
                            min={1}
                            max={12}
                            aria-label={`${item.exerciseName} sets`}
                            value={item.targetSets ?? 3}
                            onChange={(e) =>
                              onUpdateExercise(item.exerciseId, {
                                targetSets: Math.max(1, Math.min(12, Number(e.target.value) || 1)),
                              })
                            }
                            className="w-12 h-8 bg-input border border-line-strong rounded-md px-1.5 text-center font-mono text-ink tabular-nums"
                          />
                          <span className="text-muted">×</span>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            aria-label={`${item.exerciseName} minimum reps`}
                            value={item.targetRepsMin ?? 8}
                            onChange={(e) => {
                              const min = Math.max(1, Math.min(100, Number(e.target.value) || 1));
                              onUpdateExercise(item.exerciseId, {
                                targetRepsMin: min,
                                targetRepsMax: Math.max(min, Number(item.targetRepsMax) || 12),
                              });
                            }}
                            className="w-12 h-8 bg-input border border-line-strong rounded-md px-1.5 text-center font-mono text-ink tabular-nums"
                          />
                          <span className="text-muted">-</span>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            aria-label={`${item.exerciseName} maximum reps`}
                            value={item.targetRepsMax ?? 12}
                            onChange={(e) =>
                              onUpdateExercise(item.exerciseId, {
                                targetRepsMax: Math.max(
                                  Number(item.targetRepsMin) || 1,
                                  Math.min(100, Number(e.target.value) || 12)
                                ),
                              })
                            }
                            className="w-12 h-8 bg-input border border-line-strong rounded-md px-1.5 text-center font-mono text-ink tabular-nums"
                          />
                        </>
                      ) : (
                        <span className="font-mono text-muted">
                          {item.targetSets} × {item.targetRepsMin}-{item.targetRepsMax}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveExercise(item.exerciseId)}
                        aria-label={`Remove ${item.exerciseName}`}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center text-brand-ink p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-ink-2">
                Exercises ({filteredExercisesList.length})
              </label>
              {directMatches.length === 0 && aiMatches.length > 0 && (
                <span className="text-[11px] font-medium text-brand-ink flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> AI matched
                </span>
              )}
            </div>

            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exerciseSearch}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search exercises..."
                  className="w-full min-h-[42px] pl-9 pr-14 bg-input border border-line-strong focus:border-brand rounded-lg text-sm text-ink placeholder:text-muted outline-none"
                />
                {exerciseSearch && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-ink cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {equipmentFilterOptions.map((cat) => (
                  <button
                    type="button"
                    key={cat.value}
                    onClick={() => onEquipmentFilterChange(cat.value)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                      equipmentFilter === cat.value
                        ? 'bg-brand text-white'
                        : 'bg-surface-2 text-ink-2 hover:text-ink border border-line'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto border border-line rounded-xl bg-surface-2 divide-y divide-line">
              {loadingExercises ? (
                <div className="p-6 text-center text-xs text-muted">
                  Loading exercises...
                </div>
              ) : exerciseError ? (
                <div className="p-6 text-center text-xs text-brand-ink">
                  {exerciseError}
                </div>
              ) : filteredExercisesList.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted">
                  {exercisesList.length === 0
                    ? 'No exercises available.'
                    : `No exercises matching "${exerciseSearch}".`}
                </div>
              ) : (
                filteredExercisesList.map((ex) => {
                  const exId = String(ex._id || ex.id || ex.canonicalName || '');
                  const isAdded = selectedExercises.some((s) => String(s.exerciseId) === exId);
                  const exName = ex.canonicalName || ex.name || 'Exercise';
                  const equip = ex.equipmentRequired || ex.equipment || 'BARBELL';
                  const muscle = ex.primaryMuscle || ex.movementPattern || 'STRENGTH';
                  return (
                    <button
                      type="button"
                      key={ex._id || ex.id || exName}
                      className={`w-full text-left p-3 flex items-center justify-between hover:bg-surface-3 transition-colors cursor-pointer text-xs ${
                        isAdded ? 'bg-surface-3/70' : ''
                      }`}
                      onClick={() => onAddExercise(ex)}
                      aria-label={`${isAdded ? 'Remove' : 'Add'} ${exName}`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {ex.exerciseCode && (
                            <span className="px-1.5 py-0.5 rounded bg-surface border border-line text-[10px] font-mono text-muted shrink-0">
                              {ex.exerciseCode}
                            </span>
                          )}
                          <span className="font-medium text-ink truncate">{exName}</span>
                        </div>
                        <div className="text-[11px] text-muted flex items-center gap-2 mt-0.5">
                          <span>{equip.replaceAll('_', ' ')}</span>
                          <span>·</span>
                          <span>{muscle}</span>
                          {ex.laterality === 'UNILATERAL' && (
                            <>
                              <span>·</span>
                              <span className="text-brand-ink font-semibold">1-Side</span>
                            </>
                          )}
                        </div>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`min-h-[38px] min-w-[38px] flex items-center justify-center font-bold ${
                          isAdded ? 'text-brand' : 'text-ink-2'
                        }`}
                      >
                        {isAdded ? <Check className="w-4 h-4 stroke-[2.5]" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-line flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-semibold text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingRoutine || !isValid || selectedExercises.length === 0}
              className="w-full sm:w-auto min-h-[42px] px-5 py-2 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              {savingRoutine ? 'Saving...' : 'Save routine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateRoutineModal;
