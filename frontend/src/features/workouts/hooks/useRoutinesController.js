import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { routineService, workoutService, exerciseService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { queryKeys } from '../../../lib/queryKeys';
import useWorkoutStore from '../../../store/useWorkoutStore';
import { useAuthContext } from '../../auth/context/useAuthContext';
import {
  computeActiveSessionDateInfo,
  getRoutineDraft,
} from '../utils/routineSessionDate';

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

  const [routines, setRoutines] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedTab, setSelectedTab] = useState(() =>
    VALID_TABS.has(tabParam) ? tabParam : 'myRoutines'
  );
  const activeTab = VALID_TABS.has(tabParam) ? tabParam : selectedTab;

  const [activeWorkout, setActiveWorkout] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [routineDraft, setRoutineDraft] = useState(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [deletingRoutineId, setDeletingRoutineId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [error, setError] = useState(null);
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
    try {
      setLoading(true);
      setError(null);
      const [routinesRes, historyRes, activeRes] = await Promise.allSettled([
        routineService.list(),
        workoutService.getHistory({ limit: 15 }),
        workoutService.getActive(),
      ]);

      setNowMs(Date.now());
      const errors = [];
      const rList =
        routinesRes.status === 'fulfilled'
          ? routinesRes.value?.data?.routines || routinesRes.value?.routines
          : null;
      if (Array.isArray(rList)) {
        setRoutines(rList);
      } else {
        setRoutines([]);
        errors.push(
          routinesRes.status === 'rejected'
            ? routinesRes.reason?.message || 'Unable to load routines.'
            : 'The server returned an invalid routine list.'
        );
      }

      const hList =
        historyRes.status === 'fulfilled'
          ? historyRes.value?.data?.workouts || historyRes.value?.workouts
          : null;
      if (Array.isArray(hList)) {
        setHistory(hList);
      } else {
        setHistory([]);
        errors.push(
          historyRes.status === 'rejected'
            ? historyRes.reason?.message || 'Unable to load workout history.'
            : 'The server returned invalid workout history.'
        );
      }

      if (activeRes.status === 'fulfilled') {
        const wObj = activeRes.value?.data?.workout || activeRes.value?.workout;
        setActiveWorkout(wObj || null);
      }

      setError(errors.length ? errors.join(' ') : null);
    } catch (err) {
      setError(err?.message || 'Unable to retrieve routine data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchRoutinesAndHistory();
    });
  }, [fetchRoutinesAndHistory]);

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
          setHistory((prev) => prev.filter((item) => item._id !== workoutItem._id));
          queryClient.removeQueries({ queryKey: queryKeys.workouts.summary(workoutItem._id) });
          queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
          queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard.all });
          if (refetchProfile) await refetchProfile();
          setConfirmState(null);
        } catch (err) {
          setError(err?.message || 'Failed to delete workout session');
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
          setActiveWorkout(null);
          queryClient.removeQueries({ queryKey: queryKeys.workouts.summary(activeWorkout._id) });
          queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
          fetchRoutinesAndHistory();
          if (refetchProfile) refetchProfile();
          setConfirmState(null);
        } catch (err) {
          setError(err?.message || 'Failed to discard active session');
          setConfirmState(null);
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const startWorkoutSession = async (routine = null, specificDayNumber = null, replaceActive = false) => {
    try {
      setLoading(true);
      setError(null);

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
      setError(err?.message || 'Could not start the workout. Please try again.');
    } finally {
      setLoading(false);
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
      setError(null);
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
      setError(err?.message || 'Could not auto-generate split. Try creating a routine manually.');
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
      setError(null);
      const workingDays = (routineDraft.schedule || []).filter((day) => !day.isRestDay);

      if (mode === 'separate' && workingDays.length > 1) {
        await Promise.all(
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
              schedule: [{ ...day, dayNumber: 1 }],
            });
          })
        );
      } else {
        await routineService.create({
          name: routineDraft.name,
          description: routineDraft.description,
          splitType: routineDraft.splitType,
          daysPerWeek: routineDraft.daysPerWeek,
          schedule: routineDraft.schedule,
        });
      }

      setRoutineDraft(null);
      await fetchRoutinesAndHistory();
      switchTab('myRoutines');
    } catch (err) {
      setError(err?.message || 'Could not save this routine.');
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
          setError(null);
          await routineService.delete(routine._id);
          setRoutines((current) => current.filter((item) => item._id !== routine._id));
          setConfirmState(null);
        } catch (err) {
          setError(err?.message || 'Could not delete this routine.');
          setConfirmState(null);
        } finally {
          setDeletingRoutineId(null);
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleSaveSuggestedRoutine = async (routine) => {
    try {
      setSavingDraft(true);
      setError(null);
      await routineService.create({
        name: routine.name,
        description: routine.description || '',
        splitType: routine.splitType || 'CUSTOM',
        daysPerWeek: routine.daysPerWeek || 1,
        schedule: routine.schedule || [],
      });
      await fetchRoutinesAndHistory();
      switchTab('myRoutines');
    } catch (err) {
      setError(err?.message || 'Could not save this routine to My Routines.');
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
      await loadExerciseCatalog();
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
          isRestDay: Boolean(day.isRestDay),
          targetMuscleGroups: day.targetMuscleGroups || [],
          exercises: (day.exercises || []).map((exercise, exerciseIndex) => ({
            ...exercise,
            exerciseId: String(exercise.exerciseId),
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
      setError(err?.message || 'Unable to load exercises for editing.');
    } finally {
      setLoadingExercises(false);
    }
  };

  const handleSaveRoutineEdits = async (event) => {
    event.preventDefault();
    if (!editDraft) return;
    try {
      setSavingEdit(true);
      setError(null);
      const normalizedSchedule = editDraft.schedule.map((day, dIdx) => ({
        ...day,
        dayNumber: day.dayNumber || dIdx + 1,
        exercises: (day.exercises || []).map((ex, eIdx) => {
          const minReps = Math.max(1, Math.min(100, Number(ex.targetRepsMin) || 8));
          const maxReps = Math.max(minReps, Math.min(100, Number(ex.targetRepsMax) || 12));
          return {
            ...ex,
            orderIndex: eIdx,
            targetSets: Math.max(1, Math.min(12, Number(ex.targetSets) || 3)),
            targetRepsMin: minReps,
            targetRepsMax: maxReps,
          };
        }),
      }));
      await routineService.update(editDraft._id, {
        name: editDraft.name,
        description: editDraft.description,
        splitType: editDraft.splitType,
        daysPerWeek: editDraft.daysPerWeek,
        schedule: normalizedSchedule,
      });
      setEditDraft(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
      await fetchRoutinesAndHistory();
    } catch (err) {
      setError(err?.message || 'Could not update this routine.');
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
      setError('No exercises are available in the database catalogue.');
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
    setIsCreateOpen(true);
    setLoadingExercises(true);
    setExerciseError(null);
    setExercisesList([]);
    try {
      await loadExerciseCatalog();
    } catch (err) {
      setExerciseError(err?.message || 'Unable to load the exercise catalogue.');
    } finally {
      setLoadingExercises(false);
    }
  };

  const handleAddExerciseToRoutine = (ex) => {
    if (!ex._id) {
      setError('This exercise is missing its database ID. Reload the exercise catalog and try again.');
      return;
    }
    if (selectedExercises.some((item) => item.exerciseId === ex._id)) {
      setSelectedExercises((prev) => prev.filter((item) => item.exerciseId !== ex._id));
      return;
    }
    setSelectedExercises([
      ...selectedExercises,
      {
        exerciseId: ex._id,
        exerciseName: ex.canonicalName || ex.name || 'Exercise',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
      },
    ]);
  };

  const handleSaveRoutine = async (name, description) => {
    if (!name.trim() || selectedExercises.length === 0) return false;
    try {
      setSavingRoutine(true);
      await routineService.create({
        name,
        description,
        splitType: 'CUSTOM',
        daysPerWeek: 1,
        schedule: [
          {
            dayNumber: 1,
            dayName: name.trim(),
            isRestDay: false,
            exercises: selectedExercises.map((exercise, index) => ({
              ...exercise,
              orderIndex: index,
            })),
          },
        ],
      });
      setIsCreateOpen(false);
      setSelectedExercises([]);
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
      await fetchRoutinesAndHistory();
      switchTab('myRoutines');
      return true;
    } catch (err) {
      setError(err?.message || 'Failed to save routine');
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
    handleSaveRoutine,
  };
}
