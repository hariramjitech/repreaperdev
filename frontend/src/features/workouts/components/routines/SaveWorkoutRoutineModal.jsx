import React, { useState, useEffect, useMemo, useRef } from 'react';
import { X, BookmarkPlus, RefreshCw, Plus, Loader2, Dumbbell, CheckCircle2 } from 'lucide-react';
import { routineService } from '../../../../services/api';
import { queryClient } from '../../../../lib/queryClient';
import { queryKeys } from '../../../../lib/queryKeys';
import {
  buildRoutineExercisesFromWorkout,
  isValidObjectId,
  sanitizeRoutineSchedule,
} from '../../utils/workoutCalculations';

const SPLIT_OPTIONS = [
  { value: 'CUSTOM', label: 'Custom' },
  { value: 'FULL_BODY', label: 'Full Body' },
  { value: 'UPPER_LOWER', label: 'Upper / Lower' },
  { value: 'PUSH_PULL_LEGS', label: 'Push / Pull / Legs' },
  { value: 'ARNOLD_SPLIT', label: 'Arnold Split' },
  { value: 'BRO_SPLIT', label: 'Body Part Split' },
  { value: 'POWERLIFTING', label: 'Powerlifting' },
  { value: 'CALISTHENICS', label: 'Calisthenics' },
];

export function SaveWorkoutRoutineModal({
  isOpen,
  onClose,
  workoutId,
  workoutTitle = 'Custom Workout',
  sourceRoutineId = null,
  sourceDayNumber = null,
  exercises = [],
  onFlushSync,
  onSaved,
}) {
  if (!isOpen) return null;

  return (
    <SaveWorkoutRoutineModalContent
      key={`${workoutId || 'draft'}-${sourceRoutineId || 'new'}`}
      onClose={onClose}
      workoutId={workoutId}
      workoutTitle={workoutTitle}
      sourceRoutineId={sourceRoutineId}
      sourceDayNumber={sourceDayNumber}
      exercises={exercises}
      onFlushSync={onFlushSync}
      onSaved={onSaved}
    />
  );
}

function SaveWorkoutRoutineModalContent({
  onClose,
  workoutId,
  workoutTitle,
  sourceRoutineId,
  sourceDayNumber,
  exercises,
  onFlushSync,
  onSaved,
}) {
  const [routines, setRoutines] = useState([]);
  const [loadingRoutines, setLoadingRoutines] = useState(true);
  const [mode, setMode] = useState(sourceRoutineId ? 'UPDATE' : 'CREATE');
  const [selectedRoutineId, setSelectedRoutineId] = useState(sourceRoutineId ? String(sourceRoutineId) : '');
  const [selectedDayNumber, setSelectedDayNumber] = useState(Number(sourceDayNumber) || 1);

  const [newName, setNewName] = useState(String(workoutTitle || 'Custom Workout').trim().slice(0, 80));
  const [newDescription, setNewDescription] = useState('');
  const [splitType, setSplitType] = useState('CUSTOM');
  const [updateRoutineName, setUpdateRoutineName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const onCloseRef = useRef(onClose);
  const savingRef = useRef(saving);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    savingRef.current = saving;
  }, [saving]);

  const validExercises = useMemo(() => buildRoutineExercisesFromWorkout(exercises), [exercises]);

  useEffect(() => {
    let active = true;
    routineService
      .list()
      .then((res) => {
        if (!active) return;
        const list = res?.data?.routines || res?.routines || [];
        const owned = (Array.isArray(list) ? list : []).filter((r) => !r.isTemplate);
        setRoutines(owned);

        const matchedSource = sourceRoutineId
          ? owned.find((r) => String(r._id) === String(sourceRoutineId))
          : null;
        if (matchedSource) {
          setSelectedRoutineId(String(matchedSource._id));
          setUpdateRoutineName(matchedSource.name || '');
          const firstDay = (matchedSource.schedule || []).find((d) => !d.isRestDay);
          setSelectedDayNumber(Number(sourceDayNumber) || firstDay?.dayNumber || 1);
          setMode('UPDATE');
        } else if (owned.length > 0) {
          setSelectedRoutineId(String(owned[0]._id));
          setUpdateRoutineName(owned[0].name || '');
          const firstDay = (owned[0].schedule || []).find((d) => !d.isRestDay);
          setSelectedDayNumber(firstDay?.dayNumber || 1);
          if (sourceRoutineId) setMode('CREATE');
        } else {
          setMode('CREATE');
        }
      })
      .catch(() => {
        if (active) setMode('CREATE');
      })
      .finally(() => {
        if (active) setLoadingRoutines(false);
      });

    return () => {
      active = false;
    };
  }, [sourceRoutineId, sourceDayNumber]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !savingRef.current) onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const selectedRoutine = useMemo(
    () => routines.find((r) => String(r._id) === String(selectedRoutineId)) || null,
    [routines, selectedRoutineId]
  );

  const availableDays = useMemo(() => {
    if (!selectedRoutine) return [];
    const sched = Array.isArray(selectedRoutine.schedule) ? selectedRoutine.schedule : [];
    const nonRest = sched.filter((d) => !d.isRestDay);
    return nonRest.length > 0 ? nonRest : sched;
  }, [selectedRoutine]);

  const handleSelectRoutine = (routine) => {
    setSelectedRoutineId(String(routine._id));
    setUpdateRoutineName(routine.name || '');
    const preferredDay =
      sourceRoutineId && String(routine._id) === String(sourceRoutineId) && sourceDayNumber
        ? Number(sourceDayNumber)
        : (routine.schedule || []).find((d) => !d.isRestDay)?.dayNumber || 1;
    setSelectedDayNumber(preferredDay);
  };

  const syncCaches = (savedRoutine) => {
    if (savedRoutine?._id) {
      queryClient.setQueryData(queryKeys.routines.list(), (prev) => {
        if (!Array.isArray(prev)) return prev;
        const exists = prev.some((r) => String(r._id) === String(savedRoutine._id));
        if (exists) {
          return prev.map((r) => (String(r._id) === String(savedRoutine._id) ? savedRoutine : r));
        }
        return [savedRoutine, ...prev];
      });
    }
    queryClient.invalidateQueries({ queryKey: queryKeys.routines.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (validExercises.length === 0) {
      setError('Add at least one catalogue exercise before saving as a routine.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      if (onFlushSync) {
        await onFlushSync();
      }

      const canUseFromWorkoutEndpoint = isValidObjectId(workoutId);

      if (mode === 'UPDATE' && selectedRoutine) {
        let updatedRoutine = null;
        if (canUseFromWorkoutEndpoint) {
          const res = await routineService.updateFromWorkout(selectedRoutine._id, workoutId, {
            dayNumber: Number(selectedDayNumber) || 1,
            ...(updateRoutineName.trim().length >= 2 && updateRoutineName.trim() !== selectedRoutine.name
              ? { name: updateRoutineName.trim().slice(0, 80) }
              : {}),
          });
          updatedRoutine = res?.data?.routine || res?.routine || res?.data;
        } else {
          const baseSchedule = sanitizeRoutineSchedule(
            selectedRoutine.schedule,
            selectedRoutine.name || 'Day 1'
          );
          const idx = baseSchedule.findIndex((d) => d.dayNumber === Number(selectedDayNumber));
          const targetIdx = idx >= 0 ? idx : 0;
          const nextSchedule = baseSchedule.map((d, i) =>
            i === targetIdx ? { ...d, isRestDay: false, exercises: validExercises } : d
          );
          const res = await routineService.update(selectedRoutine._id, {
            ...(updateRoutineName.trim().length >= 2 ? { name: updateRoutineName.trim().slice(0, 80) } : {}),
            schedule: nextSchedule,
          });
          updatedRoutine = res?.data?.routine || res?.routine || res?.data;
        }
        syncCaches(updatedRoutine);
        onSaved?.({
          mode: 'UPDATE',
          routine: updatedRoutine,
          message: `Updated "${updatedRoutine?.name || selectedRoutine.name}" with current workout exercises!`,
        });
        onClose();
        return;
      }

      const trimmedName = newName.trim().slice(0, 80);
      if (trimmedName.length < 2) {
        setError('Routine name must be at least 2 characters.');
        setSaving(false);
        return;
      }

      let createdRoutine = null;
      if (canUseFromWorkoutEndpoint) {
        const res = await routineService.createFromWorkout(workoutId, {
          name: trimmedName,
          description:
            newDescription.trim() ||
            `Saved from workout (${validExercises.length} ${validExercises.length === 1 ? 'exercise' : 'exercises'})`,
          splitType,
          dayName: trimmedName.slice(0, 60),
        });
        createdRoutine = res?.data?.routine || res?.routine || res?.data;
      } else {
        const res = await routineService.create({
          name: trimmedName,
          description:
            newDescription.trim() ||
            `Saved from workout (${validExercises.length} ${validExercises.length === 1 ? 'exercise' : 'exercises'})`,
          splitType,
          daysPerWeek: 1,
          schedule: [
            {
              dayNumber: 1,
              dayName: trimmedName.slice(0, 60),
              targetMuscleGroups: [],
              isRestDay: false,
              exercises: validExercises,
            },
          ],
        });
        createdRoutine = res?.data?.routine || res?.routine || res?.data;
      }

      syncCaches(createdRoutine);
      onSaved?.({
        mode: 'CREATE',
        routine: createdRoutine,
        message: `Saved "${createdRoutine?.name || trimmedName}" to My Routines!`,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save routine.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 rr-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-workout-routine-title"
        className="rr-modal w-full max-w-lg max-h-[92dvh] sm:max-h-[88vh] rounded-t-2xl sm:rounded-xl flex flex-col overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-3 bg-surface-2/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-brand-ink shrink-0">
              <BookmarkPlus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="save-workout-routine-title" className="text-base font-semibold text-ink truncate">
                Save workout as routine
              </h2>
              <p className="text-xs text-muted truncate">
                {validExercises.length} {validExercises.length === 1 ? 'exercise' : 'exercises'} ready to save
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-muted hover:text-ink cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          {error && <div className="p-3 rounded-lg rr-alert-danger">{error}</div>}

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-2 border border-line">
            <button
              type="button"
              onClick={() => {
                setMode('CREATE');
                setError('');
              }}
              className={`min-h-[38px] px-3 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'CREATE'
                  ? 'bg-brand text-white'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save as New</span>
            </button>
            <button
              type="button"
              disabled={!loadingRoutines && routines.length === 0}
              onClick={() => {
                setMode('UPDATE');
                setError('');
              }}
              className={`min-h-[38px] px-3 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                mode === 'UPDATE'
                  ? 'bg-brand text-white'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Update Existing</span>
            </button>
          </div>

          {mode === 'CREATE' ? (
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-medium text-ink-2">Routine name *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Heavy Push Day"
                  className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3 text-sm text-ink focus:outline-none focus:border-brand"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium text-ink-2">Split type</span>
                  <select
                    value={splitType}
                    onChange={(e) => setSplitType(e.target.value)}
                    className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3 text-sm text-ink focus:outline-none focus:border-brand"
                  >
                    {SPLIT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-medium text-ink-2">Description</span>
                  <input
                    type="text"
                    maxLength={500}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Optional notes"
                    className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3 text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </label>
              </div>
            </div>
          ) : loadingRoutines ? (
            <div className="py-6 flex items-center justify-center gap-2 text-ink-2">
              <Loader2 className="w-4 h-4 animate-spin text-brand" />
              <span>Loading your routines...</span>
            </div>
          ) : routines.length === 0 ? (
            <div className="p-4 rounded-xl bg-surface-2 border border-line text-center text-ink-2">
              No saved routines yet. Switch to &ldquo;Save as New&rdquo; to create your first routine.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="font-medium text-ink-2 block">Choose routine to update</span>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                  {routines.map((r) => {
                    const isSelected = String(r._id) === String(selectedRoutineId);
                    const isSource = sourceRoutineId && String(r._id) === String(sourceRoutineId);
                    const totalEx = Array.isArray(r.schedule)
                      ? r.schedule.reduce((sum, d) => sum + (d.exercises?.length || 0), 0)
                      : r.exercises?.length || 0;
                    return (
                      <button
                        key={r._id}
                        type="button"
                        onClick={() => handleSelectRoutine(r)}
                        className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-ink'
                            : 'bg-surface-2 border-line hover:border-line-strong text-ink'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Dumbbell className="w-4 h-4 text-muted shrink-0" />
                          <div className="min-w-0">
                            <div className="font-semibold text-sm truncate flex items-center gap-1.5">
                              <span className="truncate">{r.name}</span>
                              {isSource && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand text-white shrink-0">
                                  Source
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-muted tabular-nums">
                              {totalEx} exercises · {r.daysPerWeek || r.schedule?.length || 1} day(s)
                            </div>
                          </div>
                        </div>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {availableDays.length > 0 && (
                <div className="space-y-1.5">
                  <span className="font-medium text-ink-2 block">Target day to update</span>
                  <div className="flex flex-wrap gap-1.5">
                    {availableDays.map((day) => {
                      const isDay = Number(selectedDayNumber) === Number(day.dayNumber);
                      return (
                        <button
                          key={day.dayNumber}
                          type="button"
                          onClick={() => setSelectedDayNumber(day.dayNumber)}
                          className={`min-h-[34px] px-3 py-1 rounded-lg border font-medium transition-colors cursor-pointer ${
                            isDay
                              ? 'bg-brand border-brand text-white'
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

              {selectedRoutine && (
                <label className="block space-y-1">
                  <span className="font-medium text-ink-2">Routine name</span>
                  <input
                    type="text"
                    minLength={2}
                    maxLength={80}
                    value={updateRoutineName}
                    onChange={(e) => setUpdateRoutineName(e.target.value)}
                    className="w-full min-h-[40px] bg-input border border-line-strong rounded-lg px-3 text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </label>
              )}
            </div>
          )}

          {/* Exercise preview */}
          <div className="rounded-xl bg-surface-2 border border-line p-3 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Exercises included ({validExercises.length})
            </div>
            <div className="max-h-32 overflow-y-auto divide-y divide-line">
              {validExercises.map((ex, i) => (
                <div key={`${ex.exerciseId}-${i}`} className="py-1.5 flex items-center justify-between gap-2">
                  <span className="font-medium text-ink truncate">{ex.exerciseName}</span>
                  <span className="font-mono text-[11px] text-muted shrink-0 tabular-nums">
                    {ex.targetSets} × {ex.targetRepsMin}-{ex.targetRepsMax} · RPE {ex.targetRpe}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[42px] px-4 rounded-lg border border-line bg-surface-2 text-xs font-semibold text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || validExercises.length === 0 || (mode === 'UPDATE' && !selectedRoutine)}
              className="min-h-[42px] px-5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookmarkPlus className="w-4 h-4" />}
              <span>
                {saving
                  ? 'Saving...'
                  : mode === 'UPDATE'
                    ? 'Update Routine'
                    : 'Save New Routine'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SaveWorkoutRoutineModal;
