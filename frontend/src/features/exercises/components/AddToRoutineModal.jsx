import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  ListPlus,
  Plus,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  Dumbbell,
} from 'lucide-react';
import { Button } from '../../../components/ui';
import { routineService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { queryKeys } from '../../../lib/queryKeys';
import { formatEnumLabel } from '../../../utils/exerciseFormatters';
import { sanitizeRoutineSchedule } from '../../workouts/utils/workoutCalculations';

export function AddToRoutineModal({ exercise, isOpen, onClose }) {
  const [userRoutines, setUserRoutines] = useState([]);
  const [loadingRoutines, setLoadingRoutines] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [mode, setMode] = useState('SELECT'); // 'SELECT' | 'CREATE'
  const [selectedRoutineId, setSelectedRoutineId] = useState('');
  const [selectedDayNumber, setSelectedDayNumber] = useState(1);

  const [targetSets, setTargetSets] = useState(3);
  const [targetRepsMin, setTargetRepsMin] = useState(8);
  const [targetRepsMax, setTargetRepsMax] = useState(12);

  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const onCloseRef = useRef(onClose);
  const submittingRef = useRef(submitting);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);

  useEffect(() => {
    if (!isOpen || !exercise) return undefined;
    let active = true;

    async function loadRoutines() {
      setLoadingRoutines(true);
      setLoadError('');
      try {
        const res = await routineService.list();
        const rawList = res?.data?.routines || res?.routines || [];
        const owned = (Array.isArray(rawList) ? rawList : []).filter((r) => !r.isTemplate);
        if (!active) return;

        setUserRoutines(owned);
        if (owned.length > 0) {
          setSelectedRoutineId(owned[0]._id);
          const firstDay = (owned[0].schedule || []).find((d) => !d.isRestDay);
          setSelectedDayNumber(firstDay?.dayNumber || 1);
          setMode('SELECT');
        } else {
          setSelectedRoutineId('');
          setMode('CREATE');
        }
      } catch (err) {
        if (!active) return;
        setLoadError(err?.message || 'Could not load your routines.');
      } finally {
        if (active) setLoadingRoutines(false);
      }
    }

    loadRoutines();
    return () => {
      active = false;
    };
  }, [isOpen, exercise]);

  useEffect(() => {
    if (!isOpen || !exercise) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !submittingRef.current) onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, exercise]);

  const selectedRoutine = useMemo(
    () => userRoutines.find((r) => r._id === selectedRoutineId) || null,
    [userRoutines, selectedRoutineId]
  );

  const availableDays = useMemo(() => {
    if (!selectedRoutine) return [];
    const sched = Array.isArray(selectedRoutine.schedule) ? selectedRoutine.schedule : [];
    const nonRest = sched.filter((d) => !d.isRestDay);
    return nonRest.length > 0 ? nonRest : sched;
  }, [selectedRoutine]);

  if (!isOpen || !exercise) return null;

  const exerciseIdStr = String(exercise._id || exercise.id || '');
  const exerciseName = exercise.canonicalName || exercise.name || 'Exercise';
  const equipLabel = formatEnumLabel(
    exercise.equipmentRequired || exercise.equipment || '',
    'Bodyweight'
  );

  const invalidateRoutineCaches = (savedRoutine) => {
    if (savedRoutine?._id) {
      queryClient.setQueryData(queryKeys.routines.list(), (prev) => {
        if (!Array.isArray(prev)) return prev;
        const exists = prev.some((r) => String(r._id) === String(savedRoutine._id));
        return exists
          ? prev.map((r) => (String(r._id) === String(savedRoutine._id) ? savedRoutine : r))
          : [savedRoutine, ...prev];
      });
    }
    queryClient.invalidateQueries({ queryKey: queryKeys.routines.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
  };

  const buildExerciseEntry = (orderIndex = 0) => {
    const sets = Math.min(12, Math.max(1, Number(targetSets) || 3));
    const minReps = Math.min(100, Math.max(1, Number(targetRepsMin) || 8));
    const maxReps = Math.min(100, Math.max(minReps, Number(targetRepsMax) || 12));
    return {
      exerciseId: exerciseIdStr,
      exerciseName: String(exerciseName).trim().slice(0, 100) || 'Exercise',
      orderIndex,
      targetSets: sets,
      targetRepsMin: minReps,
      targetRepsMax: maxReps,
      targetRpe: 8,
      restSeconds: 90,
      notes: '',
    };
  };

  const handleAddToSelectedRoutine = async (e) => {
    e.preventDefault();
    if (!selectedRoutine || submitting) return;
    if (!exerciseIdStr) {
      setActionError('This exercise is missing its database ID.');
      return;
    }

    setSubmitting(true);
    setActionError('');
    setSuccessMessage('');

    try {
      const baseSchedule =
        Array.isArray(selectedRoutine.schedule) && selectedRoutine.schedule.length > 0
          ? sanitizeRoutineSchedule(selectedRoutine.schedule, selectedRoutine.name || 'Day 1')
          : sanitizeRoutineSchedule(
              [
                {
                  dayNumber: 1,
                  dayName: selectedRoutine.name || 'Day 1',
                  targetMuscleGroups: [],
                  isRestDay: false,
                  exercises: selectedRoutine.exercises || [],
                },
              ],
              selectedRoutine.name || 'Day 1'
            );

      let targetDayIdx = baseSchedule.findIndex((d) => d.dayNumber === Number(selectedDayNumber));
      if (targetDayIdx < 0) targetDayIdx = baseSchedule.findIndex((d) => !d.isRestDay);
      if (targetDayIdx < 0) targetDayIdx = 0;

      const targetDay = baseSchedule[targetDayIdx];
      const nextExercises = [
        ...targetDay.exercises,
        buildExerciseEntry(targetDay.exercises.length),
      ];

      const nextSchedule = baseSchedule.map((day, idx) =>
        idx === targetDayIdx ? { ...day, isRestDay: false, exercises: nextExercises } : day
      );

      const res = await routineService.update(selectedRoutine._id, { schedule: nextSchedule });
      const updated = res?.data?.routine || res?.routine || res?.data;
      if (updated) {
        setUserRoutines((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
      }
      invalidateRoutineCaches(updated);
      setSuccessMessage(
        `Added "${exerciseName}" to "${selectedRoutine.name}" (${targetDay.dayName}).`
      );
    } catch (err) {
      setActionError(err?.message || 'Could not add this exercise to the routine.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAndAdd = async (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (trimmed.length < 2 || submitting) {
      setActionError('Routine name must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    setActionError('');
    setSuccessMessage('');

    try {
      const res = await routineService.create({
        name: trimmed,
        description: newDescription.trim(),
        splitType: 'CUSTOM',
        daysPerWeek: 1,
        schedule: [
          {
            dayNumber: 1,
            dayName: 'Day 1',
            targetMuscleGroups: [],
            isRestDay: false,
            exercises: [buildExerciseEntry(0)],
          },
        ],
      });
      const created = res?.data?.routine || res?.routine || res?.data;
      if (created) {
        setUserRoutines((prev) => [created, ...prev]);
        setSelectedRoutineId(created._id);
        setSelectedDayNumber(1);
      }
      invalidateRoutineCaches(created);
      setNewName('');
      setNewDescription('');
      setMode('SELECT');
      setSuccessMessage(`Created "${trimmed}" and added "${exerciseName}".`);
    } catch (err) {
      setActionError(err?.message || 'Could not create routine.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] rr-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-to-routine-title"
        className="rr-modal w-full max-w-lg max-h-[92dvh] sm:max-h-[86vh] rounded-t-2xl sm:rounded-xl flex flex-col overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-line flex items-start justify-between gap-3 bg-surface-2/40">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-ink mb-1">
              <ListPlus className="w-3.5 h-3.5" />
              <span>Add to routine</span>
            </div>
            <h2 id="add-to-routine-title" className="text-base sm:text-lg font-semibold text-ink truncate">
              {exerciseName}
            </h2>
            <p className="text-xs text-muted mt-0.5">{equipLabel}</p>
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

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 text-xs">
          {successMessage ? (
            <div className="p-4 rounded-xl rr-alert-success space-y-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold">Added to routine</p>
                  <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{successMessage}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  to="/workouts"
                  onClick={onClose}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold inline-flex items-center"
                >
                  Open Workouts
                </Link>
                <button
                  type="button"
                  onClick={() => setSuccessMessage('')}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-surface border border-line text-ink text-xs font-medium cursor-pointer"
                >
                  Add to another
                </button>
              </div>
            </div>
          ) : null}

          {actionError && (
            <div className="p-3.5 rounded-xl rr-alert-danger">{actionError}</div>
          )}

          {/* Sets & Reps configuration */}
          <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-surface-2 border border-line">
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted block">Sets</span>
              <input
                type="number"
                min={1}
                max={12}
                value={targetSets}
                onChange={(e) => {
                  const raw = e.target.value;
                  setTargetSets(raw === '' ? '' : Math.max(1, Math.min(12, Number(raw) || 1)));
                }}
                onBlur={() => {
                  if (!targetSets || Number(targetSets) < 1) setTargetSets(3);
                }}
                className="w-full min-h-[38px] bg-input border border-line-strong rounded-lg px-2.5 text-sm text-ink tabular-nums focus:outline-none focus:border-brand"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted block">Min reps</span>
              <input
                type="number"
                min={1}
                max={100}
                value={targetRepsMin}
                onChange={(e) => {
                  const raw = e.target.value;
                  setTargetRepsMin(raw === '' ? '' : Math.max(1, Math.min(100, Number(raw) || 1)));
                }}
                onBlur={() => {
                  if (!targetRepsMin || Number(targetRepsMin) < 1) setTargetRepsMin(8);
                }}
                className="w-full min-h-[38px] bg-input border border-line-strong rounded-lg px-2.5 text-sm text-ink tabular-nums focus:outline-none focus:border-brand"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted block">Max reps</span>
              <input
                type="number"
                min={1}
                max={100}
                value={targetRepsMax}
                onChange={(e) => {
                  const raw = e.target.value;
                  setTargetRepsMax(raw === '' ? '' : Math.max(1, Math.min(100, Number(raw) || 1)));
                }}
                onBlur={() => {
                  const minReps = Math.max(1, Number(targetRepsMin) || 1);
                  if (!targetRepsMax || Number(targetRepsMax) < minReps) {
                    setTargetRepsMax(Math.max(12, minReps));
                  }
                }}
                className="w-full min-h-[38px] bg-input border border-line-strong rounded-lg px-2.5 text-sm text-ink tabular-nums focus:outline-none focus:border-brand"
              />
            </label>
          </div>

          {loadingRoutines ? (
            <div className="py-8 flex items-center justify-center gap-2 text-ink-2">
              <Loader2 className="w-4 h-4 animate-spin text-brand" />
              <span>Loading your routines…</span>
            </div>
          ) : loadError ? (
            <div className="p-3.5 rounded-xl rr-alert-danger">{loadError}</div>
          ) : mode === 'SELECT' && userRoutines.length > 0 ? (
            <form onSubmit={handleAddToSelectedRoutine} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-2">
                  Select a routine ({userRoutines.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMode('CREATE');
                    setActionError('');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create new routine</span>
                </button>
              </div>

              <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
                {userRoutines.map((r) => {
                  const isChosen = r._id === selectedRoutineId;
                  const exerciseCount = Array.isArray(r.schedule)
                    ? r.schedule.reduce((acc, d) => acc + (d.exercises?.length || 0), 0)
                    : r.exercises?.length || 0;
                  return (
                    <button
                      key={r._id}
                      type="button"
                      onClick={() => {
                        setSelectedRoutineId(r._id);
                        const firstDay = (r.schedule || []).find((d) => !d.isRestDay);
                        setSelectedDayNumber(firstDay?.dayNumber || 1);
                      }}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isChosen
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-ink'
                          : 'bg-surface-2 border-line hover:border-line-strong text-ink'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-surface border border-line flex items-center justify-center text-muted shrink-0">
                          <Dumbbell className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                            <span className="truncate">{r.name}</span>
                            {Array.isArray(r.schedule) &&
                              r.schedule.some((d) =>
                                (d.exercises || []).some(
                                  (ex) => String(ex.exerciseId?._id || ex.exerciseId || '') === exerciseIdStr
                                )
                              ) && (
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-surface border border-line text-muted shrink-0">
                                  In routine
                                </span>
                              )}
                          </div>
                          <div className="text-[11px] text-muted mt-0.5 tabular-nums">
                            {exerciseCount} {exerciseCount === 1 ? 'exercise' : 'exercises'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isChosen ? 'border-brand bg-brand' : 'border-line-strong'
                        }`}
                      >
                        {isChosen && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {availableDays.length > 1 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-ink-2 block">
                    Add to day
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {availableDays.map((day) => {
                      const activeDay = Number(selectedDayNumber) === Number(day.dayNumber);
                      return (
                        <button
                          key={day.dayNumber}
                          type="button"
                          onClick={() => setSelectedDayNumber(day.dayNumber)}
                          className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                            activeDay
                              ? 'bg-brand text-white border-brand'
                              : 'bg-surface-2 border-line text-ink-2 hover:text-ink'
                          }`}
                        >
                          Day {day.dayNumber}: {day.dayName || `Day ${day.dayNumber}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <Button
                type="submit"
                loading={submitting}
                disabled={!selectedRoutine}
                className="w-full"
              >
                <ListPlus className="w-4 h-4" />
                <span>
                  {selectedRoutine ? `Add to "${selectedRoutine.name}"` : 'Add to routine'}
                </span>
              </Button>
            </form>
          ) : (
            <form onSubmit={handleCreateAndAdd} className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-2">
                  {userRoutines.length === 0
                    ? 'No saved routines yet — create one below'
                    : 'Create a new routine'}
                </span>
                {userRoutines.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('SELECT');
                      setActionError('');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink-2 hover:text-ink cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Select existing</span>
                  </button>
                )}
              </div>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-ink-2 block">Routine name *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="e.g., Push Day A"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-ink-2 block">Notes (optional)</span>
                <input
                  type="text"
                  maxLength={500}
                  placeholder="e.g., Upper body strength focus"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
                />
              </label>

              <Button type="submit" loading={submitting} className="w-full">
                <Plus className="w-4 h-4" />
                <span>Create routine &amp; add</span>
              </Button>
            </form>
          )}
        </div>

        <div className="p-3.5 sm:p-4 border-t border-line bg-surface-2 flex justify-end">
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}

export default AddToRoutineModal;
