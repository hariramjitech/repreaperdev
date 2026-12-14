import { useState, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { routineService, workoutService, exerciseService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { queryKeys } from '../../../lib/queryKeys';
import useWorkoutStore from '../../../store/useWorkoutStore';
import { useAuthContext } from '../../auth/context/useAuthContext';
import {
  computeActiveSessionDateInfo,
  getRoutineDraft,
} from '../utils/routineSessionDate';
import { sanitizeRoutineSchedule } from '../utils/workoutCalculations';

const VALID_TABS = new Set(['myRoutines', 'suggestions', 'history']);

function buildDefaultRoutinePreferences(profile) {
  const splitType = ['FULL_BODY', 'UPPER_LOWER', 'PUSH_PULL_LEGS'].includes(profile?.trainingSplit)
    ? profile.trainingSplit
    : 'PUSH_PULL_LEGS';
  const maximumDays = splitType === 'FULL_BODY' ? 3 : splitType === 'UPPER_LOWER' ? 4 : 6;
  return {
    goal: profile?.primaryGoal || 'STRENGTH',
    daysPerWeek: Math.min(maximumDays, 6, Math.max(2, Number(profile?.trainingDaysPerWeek) || 4)),
    experience: profile?.experienceLevel || 'BEGINNER',
    splitType,
    equipment:
      Array.isArray(profile?.equipmentAccess) && profile.equipmentAccess.length
        ? profile.equipmentAccess
        : ['BODYWEIGHT'],
  };
}

export function useRoutinesController() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const { refetchProfile, profile } = useAuthContext();

  const [selectedTab, setSelectedTab] = useState(() =>
    VALID_TABS.has(tabParam) ? tabParam : 'myRoutines'
  );
  const activeTab = VALID_TABS.has(tabParam) ? tabParam : selectedTab;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [startingSession, setStartingSession] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [routineDraft, setRoutineDraft] = useState(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [deletingRoutineId, setDeletingRoutineId] = useState(null);
  const [togglingRoutineId, setTogglingRoutineId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [isRoutineBuilderOpen, setIsRoutineBuilderOpen] = useState(false);
  const [customRoutinePreferences, setCustomRoutinePreferences] = useState(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [exercisesList, setExercisesList] = useState([]);
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [exerciseError, setExerciseError] = useState(null);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState('ALL');
  const [selectedExercises, setSelectedExercises] = useState([]);
  const [savingRoutine, setSavingRoutine] = useState(false);

  const routinesQuery = useQuery({
    queryKey: queryKeys.routines.list(),
    queryFn: async () => {
      const res = await routineService.list();
      const list = res?.data?.routines || res?.routines;
      if (!Array.isArray(list)) {
        throw new Error('The server returned an invalid routine list.');
      }
      return list;
    },
    staleTime: 30 * 1000,
  });

  const historyQuery = useQuery({
    queryKey: queryKeys.workouts.history({ limit: 15 }),
    queryFn: async () => {
      const res = await workoutService.getHistory({ limit: 15 });
      const list = res?.data?.workouts || res?.workouts;
      if (!Array.isArray(list)) {
        throw new Error('The server returned invalid workout history.');
      }
      return list;
    },
    staleTime: 30 * 1000,
  });

  const activeWorkoutQuery = useQuery({
    queryKey: queryKeys.workouts.active(),
    queryFn: async () => {
      const res = await workoutService.getActive();
      return res?.data?.workout || res?.workout || null;
    },
    staleTime: 15 * 1000,
  });

  const routines = useMemo(() => routinesQuery.data ?? [], [routinesQuery.data]);
  const history = useMemo(() => historyQuery.data ?? [], [historyQuery.data]);
  const activeWorkout = activeWorkoutQuery.data ?? null;
  const loading =
    startingSession ||
    (routinesQuery.isLoading && routines.length === 0) ||
    (historyQuery.isLoading && history.length === 0);

  const queryErrorText = [
    routinesQuery.error?.message,
    historyQuery.error?.message,
  ]
    .filter(Boolean)
    .join(' ');
  const error = actionError || queryErrorText || null;
  const setError = useCallback((msg) => setActionError(msg), []);

  const routinePreferences = useMemo(
    () => customRoutinePreferences || buildDefaultRoutinePreferences(profile),
    [customRoutinePreferences, profile]
  );

  const updateRoutinePreferences = useCallback(
    (updates) => {
      setCustomRoutinePreferences((current) => ({
        ...(current || buildDefaultRoutinePreferences(profile)),
        ...updates,
      }));
    },
    [profile]
  );

  const switchTab = useCallback(
    (nextTab) => {
      setSelectedTab(nextTab);
      setSearchParams({ tab: nextTab });
    },
    [setSearchParams]
  );

  const fetchRoutinesAndHistory = useCallback(async () => {
    setActionError(null);
    setNowMs(Date.now());
    await Promise.allSettled([
      routinesQuery.refetch(),
      historyQuery.refetch(),
      activeWorkoutQuery.refetch(),
    ]);
  }, [routinesQuery, historyQuery, activeWorkoutQuery]);

  const invalidateRoutineQueries = useCallback((updatedRoutine = null) => {
    if (updatedRoutine?._id) {
      queryClient.setQueryData(queryKeys.routines.list(), (prev) => {
        if (!Array.isArray(prev)) return [updatedRoutine];
        const exists = prev.some((r) => String(r._id) === String(updatedRoutine._id));
        if (exists) {
          return prev.map((r) => (String(r._id) === String(updatedRoutine._id) ? updatedRoutine : r));
        }
        return [updatedRoutine, ...prev];
      });
    }
    queryClient.invalidateQueries({ queryKey: queryKeys.routines.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
  }, []);

  const activeSessionDateInfo = useMemo(
    () => computeActiveSessionDateInfo(activeWorkout, nowMs),
    [activeWorkout, nowMs]
  );

  const handleDeleteWorkout = (e, workoutItem) => {
    e.stopPropagation();
    setConfirmState({
      title: 'Delete Workout?',
      message: `Permanently delete "${workoutItem.title || 'Training Session'}"? All awarded XP and PRs will be deducted.`,
      confirmLabel: 'Delete Workout',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await workoutService.delete(workoutItem._id);
          queryClient.setQueryData(queryKeys.workouts.history({ limit: 15 }), (prev) =>
            Array.isArray(prev) ? prev.filter((item) => item._id !== workoutItem._id) : prev
          );
          queryClient.removeQueries({ queryKey: queryKeys.workouts.summary(workoutItem._id) });
          queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
          queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard.all });
          if (refetchProfile) await refetchProfile();
          setConfirmState(null);
        } catch (err) {
          setActionError(err?.message || 'Failed to delete workout session');
          setConfirmState(null);
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleDiscardActiveWorkout = () => {
    if (!activeWorkout?._id) return;
    setConfirmState({
      title: 'Discard Active Session?',
      message: `Discard active session "${activeWorkout.title}"? This cannot be undone.`,
      confirmLabel: 'Discard Session',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await workoutService.discard(activeWorkout._id);
          useWorkoutStore.getState().clearBackup(activeWorkout._id);
          queryClient.setQueryData(queryKeys.workouts.active(), null);
          queryClient.removeQueries({ queryKey: queryKeys.workouts.summary(activeWorkout._id) });
          queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
          if (refetchProfile) refetchProfile();
          setConfirmState(null);
        } catch (err) {
          setActionError(err?.message || 'Failed to discard active session');
          setConfirmState(null);
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const startWorkoutSession = async (routine = null, specificDayNumber = null, replaceActive = false) => {
    try {
      setStartingSession(true);
      setActionError(null);

      let dayNum = specificDayNumber;
      if (!dayNum && routine?.schedule?.length) {
        const todayIsoWeekday = new Date().getDay() || 7;
        const matchingScheduleDay = routine.schedule.find(
          (s) => s.dayNumber === todayIsoWeekday && !s.isRestDay
        );
        if (matchingScheduleDay) {
          dayNum = todayIsoWeekday;
        } else {
          const firstWorkingDay = routine.schedule.find((s) => !s.isRestDay);
          dayNum = firstWorkingDay?.dayNumber || 1;
        }
      } else if (!dayNum) {
        dayNum = new Date().getDay() || 7;
      }

      if (replaceActive && activeWorkout?._id) {
        useWorkoutStore.getState().clearBackup(activeWorkout._id);
      }

      const res = await workoutService.start({
        title: routine ? routine.name : 'Workout',
        routineId: routine?._id,
        routineDayNumber: dayNum,
        replaceActive,
      });
      const workoutId = res?.data?.workout?._id || res?.workout?._id;
      if (!workoutId) throw new Error('The server did not return a workout session.');
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
      navigate(`/workouts/active?id=${workoutId}`);
    } catch (err) {
      setActionError(err?.message || 'Could not start the workout. Please try again.');
    } finally {
      setStartingSession(false);
    }
  };

  const handleStartWorkout = async (routine = null, specificDayNumber = null) => {
    if (activeWorkout?._id && routine?._id && String(activeWorkout.routineId || '') !== String(routine._id)) {
      setConfirmState({
        title: 'Switch Active Routine?',
        message: `You already have "${activeWorkout.title}" in progress. Switch to "${routine.name}" instead?`,
        confirmLabel: 'Switch Routine',
        onConfirm: async () => {
          setConfirmState(null);
          await startWorkoutSession(routine, specificDayNumber, true);
        },
      });
      return;
    }
    await startWorkoutSession(routine, specificDayNumber, false);
  };

  const handleGenerateSplit = async (useCustomPreferences = false) => {
    if (generating) return;
    try {
      setGenerating(true);
      setActionError(null);
      const payload = useCustomPreferences
        ? {
            primaryGoal: routinePreferences.goal,
            daysPerWeek: routinePreferences.daysPerWeek,
            splitType: routinePreferences.splitType,
            equipment: routinePreferences.equipment,
          }
        : {};
      const response = await routineService.preview(payload);
      const draft = getRoutineDraft(response);
      if (!draft) {
        throw new Error(response?.message || 'The server did not return a valid routine preview.');
      }
      setRoutineDraft(draft);
      switchTab('suggestions');
      setIsRoutineBuilderOpen(false);
    } catch (err) {
      setActionError(err?.message || 'Could not auto-generate split. Try creating a routine manually.');
    } finally {
      setGenerating(false);
    }
  };

  const toggleRoutineEquipment = (equipment) => {
    const selected = routinePreferences.equipment.includes(equipment);
    if (selected && routinePreferences.equipment.length === 1) return;
    updateRoutinePreferences({
      equipment: selected
        ? routinePreferences.equipment.filter((item) => item !== equipment)
        : [...routinePreferences.equipment, equipment],
    });
  };

  const handleSaveGeneratedRoutine = async ({ mode = 'separate' } = {}) => {
    if (!routineDraft) return;
    try {
      setSavingDraft(true);
      setActionError(null);
      const workingDays = (routineDraft.schedule || []).filter((day) => !day.isRestDay);

      if (mode === 'separate' && workingDays.length > 1) {
        const createdList = await Promise.all(
          workingDays.map((day, idx) => {
            const dayNum = day.dayNumber || idx + 1;
            const dayLabel = day.dayName || `Day ${dayNum}`;
            const name = `Day ${dayNum} · ${dayLabel}`.slice(0, 80);
            const description = `${routineDraft.name}${routineDraft.description ? ` — ${routineDraft.description}` : ''}`.slice(0, 500);
            return routineService.create({
              name,
              description,
              splitType: routineDraft.splitType,
              daysPerWeek: 1,
              schedule: sanitizeRoutineSchedule([{ ...day, dayNumber: 1 }], dayLabel),
            });
          })
        );
        createdList.forEach((res) => {
          const created = res?.data?.routine || res?.routine;
          if (created) invalidateRoutineQueries(created);
        });
      } else {
        const res = await routineService.create({
          name: routineDraft.name,
          description: routineDraft.description,
          splitType: routineDraft.splitType,
          daysPerWeek: routineDraft.daysPerWeek,
          schedule: sanitizeRoutineSchedule(routineDraft.schedule, routineDraft.name),
        });
        const created = res?.data?.routine || res?.routine;
        invalidateRoutineQueries(created);
      }

      setRoutineDraft(null);
      switchTab('myRoutines');
    } catch (err) {
      setActionError(err?.message || 'Could not save this routine.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleDeleteRoutine = (routine) => {
    setConfirmState({
      title: 'Delete Routine?',
      message: `Delete "${routine.name}" from your saved routines?`,
      confirmLabel: 'Delete Routine',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          setDeletingRoutineId(routine._id);
          setActionError(null);
          await routineService.delete(routine._id);
          queryClient.setQueryData(queryKeys.routines.list(), (current) =>
            Array.isArray(current) ? current.filter((item) => item._id !== routine._id) : current
          );
          invalidateRoutineQueries();
          setConfirmState(null);
        } catch (err) {
          setActionError(err?.message || 'Could not delete this routine.');
          setConfirmState(null);
        } finally {
          setDeletingRoutineId(null);
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleToggleRoutineActive = async (routine) => {
    if (!routine?._id || routine.isTemplate) return;
    try {
      setTogglingRoutineId(routine._id);
      setActionError(null);
      const nextActive = !routine.isActive;
      let res;
      try {
        res = await routineService.toggleActive(routine._id, nextActive);
      } catch (err) {
        if (err?.status === 404 || err?.status === 405) {
          res = await routineService.update(routine._id, { isActive: nextActive });
        } else {
          throw err;
        }
      }
      const updated = res?.data?.routine || res?.routine || { ...routine, isActive: nextActive };
      invalidateRoutineQueries(updated);
    } catch (err) {
      setActionError(err?.message || 'Could not update active routine status.');
    } finally {
      setTogglingRoutineId(null);
    }
  };

  const handleSaveSuggestedRoutine = async (routine) => {
    try {
      setSavingDraft(true);
      setActionError(null);
      const res = await routineService.create({
        name: routine.name,
        description: routine.description || '',
        splitType: routine.splitType || 'CUSTOM',
        daysPerWeek: routine.daysPerWeek || 1,
        schedule: sanitizeRoutineSchedule(routine.schedule || [], routine.name),
      });
      const created = res?.data?.routine || res?.routine;
      invalidateRoutineQueries(created);
      switchTab('myRoutines');
    } catch (err) {
      setActionError(err?.message || 'Could not save this routine to My Routines.');
    } finally {
      setSavingDraft(false);
    }
  };

  const loadExerciseCatalog = async () => {
    const response = await exerciseService.list({ limit: 500 });
    const payload = response?.data || response;
    if (!Array.isArray(payload?.exercises)) {
      throw new Error('The server returned an invalid exercise catalogue.');
    }
    setExercisesList(payload.exercises);
    return payload.exercises;
  };

  const handleEditRoutine = async (routine) => {
    try {
      setLoadingExercises(true);
      setExerciseError(null);
      setActionError(null);
      if (exercisesList.length === 0) {
        await loadExerciseCatalog();
      }
      const routineSchedule =
        Array.isArray(routine.schedule) && routine.schedule.length > 0
          ? routine.schedule
          : [
              {
                dayNumber: 1,
                dayName: routine.name || 'Day 1',
                targetMuscleGroups: [],
                isRestDay: false,
                exercises: routine.exercises || [],
              },
            ];
      setEditDraft({
        _id: routine._id,
        name: routine.name,
        description: routine.description || '',
        splitType: routine.splitType || 'CUSTOM',
        daysPerWeek: routine.daysPerWeek || routineSchedule.length || 1,
        schedule: routineSchedule.map((day, index) => ({
          ...day,
          dayNumber: day.dayNumber || index + 1,
          dayName: day.dayName || `Day ${index + 1}`,
          isRestDay: Boolean(day.isRestDay),
          targetMuscleGroups: day.targetMuscleGroups || [],
          exercises: (day.exercises || []).map((exercise, exerciseIndex) => ({
            ...exercise,
            exerciseId: String(exercise.exerciseId?._id || exercise.exerciseId || ''),
            exerciseName: exercise.exerciseName || exercise.canonicalName || 'Exercise',
            orderIndex: exercise.orderIndex ?? exerciseIndex,
            targetSets: exercise.targetSets || 3,
            targetRepsMin: exercise.targetRepsMin || 8,
            targetRepsMax: exercise.targetRepsMax || 12,
            targetRpe: exercise.targetRpe || 8,
            restSeconds: exercise.restSeconds || 90,
            notes: exercise.notes || '',
          })),
        })),
      });
    } catch (err) {
      setActionError(err?.message || 'Unable to load exercises for editing.');
    } finally {
      setLoadingExercises(false);
    }
  };

  const handleSaveRoutineEdits = async (event) => {
    event.preventDefault();
    if (!editDraft) return;
    const trimmedName = String(editDraft.name || '').trim();
    if (trimmedName.length < 2) {
      setActionError('Routine name must be at least 2 characters.');
      return;
    }

    try {
      setSavingEdit(true);
      setActionError(null);
      const normalizedSchedule = sanitizeRoutineSchedule(editDraft.schedule, trimmedName);
      const res = await routineService.update(editDraft._id, {
        name: trimmedName,
        description: String(editDraft.description || '').trim(),
        splitType: editDraft.splitType || 'CUSTOM',
        daysPerWeek: Math.max(1, Math.min(7, Number(editDraft.daysPerWeek) || normalizedSchedule.length || 1)),
        schedule: normalizedSchedule,
      });
      const updated = res?.data?.routine || res?.routine || res?.data;
      setEditDraft(null);
      invalidateRoutineQueries(updated);
    } catch (err) {
      setActionError(err?.message || 'Could not update this routine.');
    } finally {
      setSavingEdit(false);
    }
  };

  const updateEditDay = (dayIndex, updates) => {
    setEditDraft((current) => ({
      ...current,
      schedule: current.schedule.map((day, index) => (index === dayIndex ? { ...day, ...updates } : day)),
    }));
  };

  const updateEditExercise = (dayIndex, exerciseIndex, updates) => {
    setEditDraft((current) => ({
      ...current,
      schedule: current.schedule.map((day, index) =>
        index === dayIndex
          ? {
              ...day,
              exercises: day.exercises.map((exercise, itemIndex) =>
                itemIndex === exerciseIndex ? { ...exercise, ...updates } : exercise
              ),
            }
          : day
      ),
    }));
  };

  const addEditDay = () => {
    setEditDraft((current) => {
      const dayNumber = current.schedule.length + 1;
      return {
        ...current,
        daysPerWeek: dayNumber,
        schedule: [
          ...current.schedule,
          {
            dayNumber,
            dayName: `Day ${dayNumber}`,
            targetMuscleGroups: [],
            isRestDay: false,
            exercises: [],
          },
        ],
      };
    });
  };

  const removeEditDay = (dayIndex) => {
    setEditDraft((current) => {
      const schedule = current.schedule
        .filter((_, index) => index !== dayIndex)
        .map((day, index) => ({ ...day, dayNumber: index + 1 }));
      return { ...current, schedule, daysPerWeek: Math.max(1, schedule.length) };
    });
  };

  const addEditExercise = (dayIndex, chosenExercise = null) => {
    const exercise = chosenExercise || exercisesList[0];
    if (!exercise) {
      setActionError('No exercises are available in the database catalogue.');
      return;
    }
    const day = editDraft.schedule[dayIndex];
    updateEditDay(dayIndex, {
      exercises: [
        ...day.exercises,
        {
          exerciseId: String(exercise._id || exercise.id),
          exerciseName: exercise.canonicalName || exercise.name || 'Exercise',
          orderIndex: day.exercises.length,
          targetSets: 3,
          targetRepsMin: 8,
          targetRepsMax: 12,
          targetRpe: 8,
          restSeconds: 90,
          notes: '',
        },
      ],
    });
  };

  const handleOpenCreateModal = async () => {
    setActionError(null);
    setSelectedExercises([]);
    setExerciseSearch('');
    setEquipmentFilter('ALL');
    setIsCreateOpen(true);
    setLoadingExercises(true);
    setExerciseError(null);
    try {
      await loadExerciseCatalog();
    } catch (err) {
      setExerciseError(err?.message || 'Unable to load the exercise catalogue.');
    } finally {
      setLoadingExercises(false);
    }
  };

  const handleAddExerciseToRoutine = (ex) => {
    const exId = String(ex._id || ex.id || '');
    if (!exId) {
      setActionError('This exercise is missing its database ID. Reload the exercise catalog and try again.');
      return;
    }
    if (selectedExercises.some((item) => String(item.exerciseId) === exId)) {
      setSelectedExercises((prev) => prev.filter((item) => String(item.exerciseId) !== exId));
      return;
    }
    setSelectedExercises((prev) => [
      ...prev,
      {
        exerciseId: exId,
        exerciseName: ex.canonicalName || ex.name || 'Exercise',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
      },
    ]);
  };

  const handleUpdateSelectedExercise = (exerciseId, updates) => {
    setSelectedExercises((prev) =>
      prev.map((item) =>
        String(item.exerciseId) === String(exerciseId) ? { ...item, ...updates } : item
      )
    );
  };

  const handleSaveRoutine = async (name, description) => {
    const trimmedName = String(name || '').trim();
    if (!trimmedName || selectedExercises.length === 0) return false;
    try {
      setSavingRoutine(true);
      setActionError(null);
      const res = await routineService.create({
        name: trimmedName,
        description: String(description || '').trim(),
        splitType: 'CUSTOM',
        daysPerWeek: 1,
        schedule: sanitizeRoutineSchedule(
          [
            {
              dayNumber: 1,
              dayName: trimmedName,
              isRestDay: false,
              exercises: selectedExercises.map((exercise, index) => ({
                ...exercise,
                orderIndex: index,
              })),
            },
          ],
          trimmedName
        ),
      });
      const created = res?.data?.routine || res?.routine;
      setIsCreateOpen(false);
      setSelectedExercises([]);
      setExerciseSearch('');
      setEquipmentFilter('ALL');
      invalidateRoutineQueries(created);
      switchTab('myRoutines');
      return true;
    } catch (err) {
      setActionError(err?.message || 'Failed to save routine');
      return false;
    } finally {
      setSavingRoutine(false);
    }
  };

  const myRoutines = routines.filter((routine) => !routine.isTemplate);
  const suggestedRoutines = routines.filter((routine) => routine.isTemplate);

  return {
    navigate,
    activeTab,
    switchTab,
    loading,
    error,
    setError,
    history,
    myRoutines,
    suggestedRoutines,
    activeWorkout,
    activeSessionDateInfo,
    generating,
    routineDraft,
    setRoutineDraft,
    savingDraft,
    deletingRoutineId,
    togglingRoutineId,
    editDraft,
    setEditDraft,
    savingEdit,
    confirmState,
    setConfirmState,
    confirmLoading,
    isRoutineBuilderOpen,
    setIsRoutineBuilderOpen,
    routinePreferences,
    updateRoutinePreferences,
    toggleRoutineEquipment,
    isCreateOpen,
    setIsCreateOpen,
    exercisesList,
    loadingExercises,
    exerciseError,
    exerciseSearch,
    setExerciseSearch,
    equipmentFilter,
    setEquipmentFilter,
    selectedExercises,
    setSelectedExercises,
    savingRoutine,
    fetchRoutinesAndHistory,
    handleStartWorkout,
    handleDiscardActiveWorkout,
    handleDeleteWorkout,
    handleGenerateSplit,
    handleSaveGeneratedRoutine,
    handleDeleteRoutine,
    handleToggleRoutineActive,
    handleSaveSuggestedRoutine,
    handleEditRoutine,
    handleSaveRoutineEdits,
    updateEditDay,
    updateEditExercise,
    addEditDay,
    removeEditDay,
    addEditExercise,
    handleOpenCreateModal,
    handleAddExerciseToRoutine,
    handleUpdateSelectedExercise,
    handleSaveRoutine,
  };
}
