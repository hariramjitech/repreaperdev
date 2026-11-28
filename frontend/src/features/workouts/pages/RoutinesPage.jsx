import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { routineService, workoutService, exerciseService, aiService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/AuthContext';
import { EQUIPMENT_FILTERS } from '../../../constants/equipmentFilters';
import { formatKg, formatDate, formatNumber } from '../../../utils/formatters';
import { matchesExerciseSearch } from '../../../utils/exerciseSearch';
import ConfirmModal from '../../../components/shared/ConfirmModal';
import {
  Plus,
  Play,
  RotateCcw,
  Calendar,
  Dumbbell,
  Clock,
  ChevronRight,
  AlertCircle,
  Trash2,
  Save,
  Edit3,
  X,
  Search,
  Check,
} from 'lucide-react';

const ROUTINE_EQUIPMENT_OPTIONS = [
  ['BODYWEIGHT', 'Bodyweight'],
  ['DUMBBELLS', 'Dumbbells'],
  ['BARBELL', 'Barbell'],
  ['KETTLEBELL', 'Kettlebell'],
  ['CABLES', 'Cables'],
  ['MACHINES', 'Machines'],
  ['RESISTANCE_BANDS', 'Resistance bands'],
  ['PULL_UP_BAR', 'Pull-up bar'],
  ['FULL_GYM', 'Full gym'],
];

const ROUTINE_TARGET_MUSCLE_OPTIONS = [
  'Upper body',
  'Chest',
  'Back',
  'Shoulders',
  'Arms',
  'Lower body',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Core',
];

function getRoutineExercises(routine) {
  if (Array.isArray(routine?.schedule)) {
    return routine.schedule.flatMap((day) => day.exercises || []);
  }
  return routine?.exercises || [];
}

function getRoutineDraft(response) {
  const candidates = [
    response?.data?.draft,
    response?.draft,
    response?.data?.data?.draft,
  ];
  return candidates.find((draft) =>
    draft &&
    typeof draft.name === 'string' &&
    Array.isArray(draft.schedule) &&
    draft.schedule.length > 0
  ) || null;
}

export const RoutinesPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const { refetchProfile, profile } = useAuthContext();
  const [routines, setRoutines] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState(() => (tabParam === 'history' ? 'history' : tabParam === 'suggestions' ? 'suggestions' : 'myRoutines'));
  const [activeWorkout, setActiveWorkout] = useState(null);

  useEffect(() => {
    if (tabParam && ['myRoutines', 'suggestions', 'history'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);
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
  const [routineGenerator, setRoutineGenerator] = useState('AI');
  const [routinePreferencesLoaded, setRoutinePreferencesLoaded] = useState(false);
  const [routinePreferences, setRoutinePreferences] = useState({
    goal: 'STRENGTH',
    daysPerWeek: 4,
    experience: 'BEGINNER',
    splitType: 'PUSH_PULL_LEGS',
    equipment: ['BODYWEIGHT', 'BARBELL', 'DUMBBELLS'],
    targetMuscles: [],
  });

  // Custom Routine Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [routineName, setRoutineName] = useState('');
  const [routineDesc, setRoutineDesc] = useState('');
  const [exercisesList, setExercisesList] = useState([]);
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [exerciseError, setExerciseError] = useState(null);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState('ALL');
  const [selectedExercises, setSelectedExercises] = useState([]);
  const [savingRoutine, setSavingRoutine] = useState(false);

  useEffect(() => {
    if (!profile || routinePreferencesLoaded) return;
    const splitType = ['FULL_BODY', 'UPPER_LOWER', 'PUSH_PULL_LEGS'].includes(profile.trainingSplit)
      ? profile.trainingSplit
      : 'PUSH_PULL_LEGS';
    const maximumDays = splitType === 'FULL_BODY' ? 3 : splitType === 'UPPER_LOWER' ? 4 : 6;
    setRoutinePreferences({
      goal: profile.primaryGoal || 'STRENGTH',
      daysPerWeek: Math.min(maximumDays, 6, Math.max(2, Number(profile.trainingDaysPerWeek) || 4)),
      experience: profile.experienceLevel || 'BEGINNER',
      splitType,
      equipment: Array.isArray(profile.equipmentAccess) && profile.equipmentAccess.length
        ? profile.equipmentAccess
        : ['BODYWEIGHT'],
      targetMuscles: [],
    });
    setRoutinePreferencesLoaded(true);
  }, [profile, routinePreferencesLoaded]);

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
          if (refetchProfile) refetchProfile();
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

  const activeSessionDateInfo = useMemo(() => {
    if (!activeWorkout) return null;
    const sessionDate = new Date(activeWorkout.startedAt || activeWorkout.createdAt || Date.now());
    const today = new Date();

    const isToday =
      sessionDate.getFullYear() === today.getFullYear() &&
      sessionDate.getMonth() === today.getMonth() &&
      sessionDate.getDate() === today.getDate();

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const isYesterday =
      sessionDate.getFullYear() === yesterday.getFullYear() &&
      sessionDate.getMonth() === yesterday.getMonth() &&
      sessionDate.getDate() === yesterday.getDate();

    const cleanTitle = activeWorkout.title
      ? activeWorkout.title.replace(/\s*•\s*[A-Za-z]+,\s*[A-Za-z]+\s*\d+/g, '').trim()
      : 'Workout';

    if (isToday) {
      return {
        isToday: true,
        tag: 'Today',
        label: 'Resume Workout',
        sessionName: cleanTitle,
        notice: null,
      };
    }

    if (isYesterday) {
      const yesterdayLabel = sessionDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      return {
        isYesterday: true,
        tag: 'Yesterday',
        label: "Resume Yesterday's Workout",
        sessionName: cleanTitle,
        dateLabel: yesterdayLabel,
        notice: `Unfinished workout from yesterday (${yesterdayLabel}). Complete it, or discard to start fresh today.`,
      };
    }

    const daysAgo = Math.max(2, Math.floor((today - sessionDate) / (1000 * 60 * 60 * 24)));
    const dateLabel = sessionDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return {
      isOld: true,
      tag: `${daysAgo}d ago`,
      label: `Resume Session (${dateLabel})`,
      sessionName: cleanTitle,
      dateLabel,
      notice: `Unfinished workout from ${dateLabel} (${daysAgo} days ago). Resume to complete or discard to start fresh.`,
    };
  }, [activeWorkout]);

  const handleDiscardActiveWorkout = () => {
    if (!activeWorkout?._id) return;
    setConfirmState({
      title: 'Discard Active Session?',
      message: `Discard active session "${activeWorkout.title}"? This cannot be undone.`,
      confirmLabel: 'Discard Session',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await workoutService.delete(activeWorkout._id);
          setActiveWorkout(null);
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

  const fetchRoutinesAndHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [routinesRes, historyRes, activeRes] = await Promise.allSettled([
        routineService.list(),
        workoutService.getHistory({ limit: 15 }),
        workoutService.getActive(),
      ]);

      const errors = [];
      const rList = routinesRes.status === 'fulfilled'
        ? routinesRes.value?.data?.routines || routinesRes.value?.routines
        : null;
      if (Array.isArray(rList)) {
        setRoutines(rList);
      } else {
        setRoutines([]);
        errors.push(routinesRes.status === 'rejected'
          ? routinesRes.reason?.message || 'Unable to load routines.'
          : 'The server returned an invalid routine list.');
      }

      const hList = historyRes.status === 'fulfilled'
        ? historyRes.value?.data?.workouts || historyRes.value?.workouts
        : null;
      if (Array.isArray(hList)) {
        setHistory(hList);
      } else {
        setHistory([]);
        errors.push(historyRes.status === 'rejected'
          ? historyRes.reason?.message || 'Unable to load workout history.'
          : 'The server returned invalid workout history.');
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

  const handleStartWorkout = async (routine = null, specificDayNumber = null) => {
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

      const payload = {
        title: routine ? routine.name : 'Workout',
        routineId: routine?._id,
        routineDayNumber: dayNum,
      };

      const res = await workoutService.start(payload);
      const workoutId = res?.data?.workout?._id || res?.workout?._id;
      if (!workoutId) throw new Error('The server did not return a workout session.');
      navigate(`/workouts/active?id=${workoutId}`);
    } catch (err) {
      setError(err?.message || 'Could not start the workout. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const openRoutineBuilder = (generator) => {
    setRoutineGenerator(generator);
    setError(null);
    setIsRoutineBuilderOpen(true);
  };

  const handleGenerateSplit = async () => {
    try {
      setGenerating(true);
      setError(null);
      const response = await routineService.preview({
        splitType: routinePreferences.splitType,
        daysPerWeek: routinePreferences.daysPerWeek,
        primaryGoal: routinePreferences.goal,
        equipment: routinePreferences.equipment,
      });
      const draft = getRoutineDraft(response);
      if (!draft) {
        throw new Error(response?.message || 'The server did not return a valid routine preview.');
      }
      setRoutineDraft(draft);
      setActiveTab('suggestions');
      setIsRoutineBuilderOpen(false);
    } catch (err) {
      setError(err?.message || 'Could not auto-generate split. Try creating a routine manually.');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateAiRoutine = async () => {
    try {
      setGenerating(true);
      setError(null);
      const response = await aiService.generateRoutine({
        goal: routinePreferences.goal,
        daysPerWeek: routinePreferences.daysPerWeek,
        experience: routinePreferences.experience,
        equipment: routinePreferences.equipment,
        targetMuscles: routinePreferences.targetMuscles,
      });
      const draft = getRoutineDraft(response);
      if (!draft) {
        throw new Error(response?.message || 'The AI service did not return a valid routine preview.');
      }
      setRoutineDraft(draft);
      setActiveTab('suggestions');
      setIsRoutineBuilderOpen(false);
    } catch (err) {
      setError(err?.message || 'Could not generate an AI routine. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const toggleRoutineEquipment = (equipment) => {
    setRoutinePreferences((current) => {
      const selected = current.equipment.includes(equipment);
      if (selected && current.equipment.length === 1) return current;
      return {
        ...current,
        equipment: selected
          ? current.equipment.filter((item) => item !== equipment)
          : [...current.equipment, equipment],
      };
    });
  };

  const toggleRoutineTargetMuscle = (muscle) => {
    setRoutinePreferences((current) => ({
      ...current,
      targetMuscles: current.targetMuscles.includes(muscle)
        ? current.targetMuscles.filter((item) => item !== muscle)
        : [...current.targetMuscles, muscle],
    }));
  };

  const handleSaveGeneratedRoutine = async () => {
    if (!routineDraft) return;
    try {
      setSavingDraft(true);
      setError(null);
      await routineService.create({
        name: routineDraft.name,
        description: routineDraft.description,
        splitType: routineDraft.splitType,
        daysPerWeek: routineDraft.daysPerWeek,
        schedule: routineDraft.schedule,
      });
      setRoutineDraft(null);
      await fetchRoutinesAndHistory();
      setActiveTab('myRoutines');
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
      setActiveTab('myRoutines');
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
      const routineSchedule = Array.isArray(routine.schedule) && routine.schedule.length > 0
        ? routine.schedule
        : [{
            dayNumber: 1,
            dayName: routine.name || 'Day 1',
            targetMuscleGroups: [],
            isRestDay: false,
            exercises: routine.exercises || [],
          }];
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
      await routineService.update(editDraft._id, {
        name: editDraft.name,
        description: editDraft.description,
        splitType: editDraft.splitType,
        daysPerWeek: editDraft.daysPerWeek,
        schedule: editDraft.schedule,
      });
      setEditDraft(null);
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
      schedule: current.schedule.map((day, index) => index === dayIndex ? { ...day, ...updates } : day),
    }));
  };

  const updateEditExercise = (dayIndex, exerciseIndex, updates) => {
    setEditDraft((current) => ({
      ...current,
      schedule: current.schedule.map((day, index) => index === dayIndex
        ? {
            ...day,
            exercises: day.exercises.map((exercise, itemIndex) =>
              itemIndex === exerciseIndex ? { ...exercise, ...updates } : exercise
            ),
          }
        : day),
    }));
  };

  const addEditDay = () => {
    setEditDraft((current) => {
      const dayNumber = current.schedule.length + 1;
      return {
        ...current,
        daysPerWeek: dayNumber,
        schedule: [...current.schedule, {
          dayNumber,
          dayName: `Day ${dayNumber}`,
          targetMuscleGroups: [],
          isRestDay: false,
          exercises: [],
        }],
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

  const addEditExercise = (dayIndex) => {
    const exercise = exercisesList[0];
    if (!exercise) {
      setError('No exercises are available in the database catalogue.');
      return;
    }
    const exerciseId = String(exercise._id);
    const exerciseName = exercise.canonicalName || exercise.name || 'Exercise';
    const day = editDraft.schedule[dayIndex];
    updateEditDay(dayIndex, {
      exercises: [...day.exercises, {
        exerciseId,
        exerciseName,
        orderIndex: day.exercises.length,
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        targetRpe: 8,
        restSeconds: 90,
        notes: '',
      }],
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

  const filteredExercisesList = useMemo(() => {
    return exercisesList.filter((ex) => {
      const searchMatch = matchesExerciseSearch(ex, exerciseSearch);
      
      const equip = (ex.equipmentRequired || ex.equipment || '').toUpperCase();
      const equipMatch = equipmentFilter === 'ALL' || equip.includes(equipmentFilter);
      return searchMatch && equipMatch;
    });
  }, [exercisesList, exerciseSearch, equipmentFilter]);

  const handleAddExerciseToRoutine = (ex) => {
    if (!ex._id) {
      setError('This exercise is missing its database ID. Reload the exercise catalog and try again.');
      return;
    }
    const exId = ex._id;
    const exName = ex.canonicalName || ex.name || 'Exercise';
    if (selectedExercises.some((item) => item.exerciseId === exId)) return;
    setSelectedExercises([
      ...selectedExercises,
      {
        exerciseId: exId,
        exerciseName: exName,
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12
      }
    ]);
  };

  const handleRemoveExerciseFromRoutine = (exerciseId) => {
    setSelectedExercises(selectedExercises.filter((e) => e.exerciseId !== exerciseId));
  };

  const handleSaveRoutine = async (e) => {
    e.preventDefault();
    if (!routineName.trim() || selectedExercises.length === 0) return;

    try {
      setSavingRoutine(true);
      await routineService.create({
        name: routineName,
        description: routineDesc,
        splitType: 'CUSTOM',
        daysPerWeek: 1,
        schedule: [{
          dayNumber: 1,
          dayName: routineName.trim(),
          isRestDay: false,
          exercises: selectedExercises.map((exercise, index) => ({
            ...exercise,
            orderIndex: index,
          })),
        }],
      });
      setIsCreateOpen(false);
      setRoutineName('');
      setRoutineDesc('');
      setSelectedExercises([]);
      await fetchRoutinesAndHistory();
      setActiveTab('myRoutines');
    } catch (err) {
      setError(err?.message || 'Failed to save routine');
    } finally {
      setSavingRoutine(false);
    }
  };

  const myRoutines = routines.filter((routine) => !routine.isTemplate);
  const suggestedRoutines = routines.filter((routine) => routine.isTemplate);

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-32 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-line pb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-brand font-bold text-ink">
              Workouts
            </h1>
            <p className="text-sm text-ink-2 mt-1 max-w-xl leading-relaxed">
              Manage your saved routines, try suggested splits, or review past sessions.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
            <button
              onClick={() => handleStartWorkout(null)}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer order-1 sm:order-3"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start empty workout</span>
            </button>
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto order-2 sm:order-1">
              <button
                onClick={() => openRoutineBuilder('AI')}
                disabled={generating}
                className="min-h-[42px] px-3.5 py-2 bg-surface-2 hover:bg-surface-3 text-ink border border-line rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-brand" />
                <span>{generating ? 'Building...' : 'Build with AI'}</span>
              </button>
              <button
                onClick={() => openRoutineBuilder('AUTO')}
                disabled={generating}
                className="min-h-[42px] px-3.5 py-2 bg-surface-2 hover:bg-surface-3 text-ink border border-line rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-brand" />
                <span>{generating ? 'Building...' : 'Auto split'}</span>
              </button>
              <button
                onClick={handleOpenCreateModal}
                className="col-span-2 sm:col-span-1 min-h-[42px] px-3.5 py-2 bg-surface-2 hover:bg-surface-3 text-ink border border-line rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-brand" />
                <span>New routine</span>
              </button>
            </div>
          </div>
        </div>

        {activeWorkout && (
          <div
            className={`p-4 sm:p-5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
              activeSessionDateInfo?.isYesterday || activeSessionDateInfo?.isOld
                ? 'rr-alert-warn'
                : 'rr-alert-success'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-surface border border-line flex items-center justify-center shrink-0">
                <Play className="w-4 h-4 fill-current" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-ink text-sm sm:text-base">
                    {activeSessionDateInfo?.sessionName || 'Active workout'}
                  </h3>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface border border-line text-ink-2">
                    {activeSessionDateInfo?.tag || 'In progress'}
                  </span>
                </div>
                <p className="text-xs opacity-90 mt-0.5">
                  {activeSessionDateInfo?.notice || 'You have an unfinished workout in progress.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                onClick={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
                className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeSessionDateInfo?.isYesterday || activeSessionDateInfo?.isOld
                    ? 'bg-amber-500 hover:bg-amber-400 text-black'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{activeSessionDateInfo?.label || 'Resume'}</span>
              </button>
              <button
                onClick={handleDiscardActiveWorkout}
                title="Discard active workout"
                className="min-h-[38px] px-3 rounded-lg bg-surface border border-line text-ink-2 hover:text-brand-ink transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-line overflow-x-auto no-scrollbar">
          {[
            { id: 'myRoutines', label: `My routines (${myRoutines.length})` },
            { id: 'suggestions', label: `Suggestions (${suggestedRoutines.length + (routineDraft ? 1 : 0)})` },
            { id: 'history', label: `History (${history.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setSearchParams({ tab: tab.id }); }}
              className={`min-h-[44px] px-4 py-2 text-sm font-medium border-b-2 transition-colors shrink-0 cursor-pointer -mb-px ${
                activeTab === tab.id
                  ? 'border-brand text-ink font-semibold'
                  : 'border-transparent text-ink-2 hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-4 rounded-xl rr-alert-danger flex items-center justify-between text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={fetchRoutinesAndHistory}
              className="min-h-[36px] px-3 py-1 bg-surface border border-line rounded-lg text-xs font-medium text-ink flex items-center gap-1.5 cursor-pointer ml-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {routineDraft && activeTab === 'suggestions' && (
          <section className="rounded-xl border border-brand/40 bg-surface p-4 sm:p-5 space-y-4 shadow-[var(--shadow-card)]">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-brand-ink mb-1">
                  Unsaved preview
                </div>
                <h2 className="text-lg font-bold text-ink">{routineDraft.name}</h2>
                <p className="text-xs text-ink-2 mt-1">{routineDraft.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setRoutineDraft(null)}
                  disabled={savingDraft}
                  aria-label="Discard preview"
                  title="Discard preview"
                  className="min-h-[38px] w-10 flex items-center justify-center rounded-lg border border-line bg-surface-2 text-ink-2 hover:text-ink disabled:opacity-50 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSaveGeneratedRoutine}
                  disabled={savingDraft}
                  className="min-h-[38px] px-4 flex items-center justify-center gap-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {savingDraft ? 'Saving...' : 'Save routine'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(routineDraft.schedule || []).map((day) => (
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
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="bg-surface border border-line rounded-xl p-6 space-y-4">
                <div className="h-5 skeleton w-2/3" />
                <div className="h-4 skeleton w-full" />
                <div className="h-10 skeleton mt-4" />
              </div>
            ))}
          </div>
        ) : activeTab === 'myRoutines' || activeTab === 'suggestions' ? (
          activeTab === 'myRoutines' && myRoutines.length === 0 ? (
            <div className="text-center py-14 bg-surface border border-line rounded-xl p-8 max-w-lg mx-auto shadow-[var(--shadow-card)]">
              <div className="w-12 h-12 rounded-xl bg-surface-2 border border-line mx-auto flex items-center justify-center text-brand mb-4">
                <Dumbbell className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-ink mb-2 font-brand">No saved routines yet</h3>
              <p className="text-sm text-ink-2 mb-6 leading-relaxed">
                Create your own routine or browse suggested splits to save one here.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-3">
                <button
                  onClick={() => setActiveTab('suggestions')}
                  className="min-h-[42px] px-5 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Browse suggestions
                </button>
                <button
                  onClick={handleOpenCreateModal}
                  className="min-h-[42px] px-5 py-2 bg-surface-2 hover:bg-surface-3 border border-line text-ink text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Create routine
                </button>
              </div>
            </div>
          ) : activeTab === 'suggestions' ? (
            suggestedRoutines.length === 0 ? (
              <div className="text-center py-12 bg-surface border border-line rounded-xl p-8 max-w-lg mx-auto">
                <Dumbbell className="w-10 h-10 text-muted mx-auto mb-3" />
                <h3 className="text-lg font-bold text-ink mb-1.5 font-brand">No templates yet</h3>
                <p className="text-sm text-ink-2 leading-relaxed">
                  Use Build with AI or Auto split above to preview and save a custom plan.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {suggestedRoutines.map((routine) => (
                  <div
                    key={routine._id}
                    className="bg-surface border border-line hover:border-line-strong rounded-xl p-5 flex flex-col justify-between transition-colors group shadow-[var(--shadow-card)]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="text-base font-bold text-ink group-hover:text-brand transition-colors">
                          {routine.name}
                        </h3>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-surface-2 border border-line text-muted shrink-0">
                          Template
                        </span>
                      </div>
                      <p className="text-xs text-ink-2 line-clamp-2 mb-4 leading-relaxed">
                        {routine.description || 'Shared training template.'}
                      </p>
                      <div className="space-y-1.5 mb-5 bg-surface-2 p-3 rounded-lg border border-line">
                        <div className="text-xs text-muted font-medium mb-1 flex items-center justify-between">
                          <span>Exercises</span>
                          <span>{getRoutineExercises(routine).length}</span>
                        </div>
                        {getRoutineExercises(routine).slice(0, 4).map((exercise, index) => (
                          <div key={index} className="text-xs text-ink flex items-center justify-between py-1 border-b border-line last:border-b-0">
                            <span className="truncate pr-2">{exercise.exerciseName || exercise.canonicalName || 'Exercise'}</span>
                            <span className="font-mono text-[11px] text-muted shrink-0">
                              {exercise.targetSets}×{exercise.targetRepsMin || 8}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveSuggestedRoutine(routine)}
                        disabled={savingDraft}
                        className="flex-1 min-h-[40px] px-3 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingDraft ? 'Saving...' : 'Save routine'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartWorkout(routine)}
                        aria-label={`Start ${routine.name}`}
                        title="Start template"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-line bg-surface-2 hover:bg-surface-3 text-ink cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {myRoutines.map((routine) => (
                <div
                  key={routine._id}
                  className="bg-surface border border-line hover:border-line-strong rounded-xl p-5 flex flex-col justify-between transition-colors group shadow-[var(--shadow-card)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-start gap-1.5 min-w-0">
                        <h3 className="text-base font-bold text-ink group-hover:text-brand transition-colors">
                          {routine.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleEditRoutine(routine)}
                          disabled={loadingExercises}
                          aria-label={`Edit ${routine.name}`}
                          title="Edit routine"
                          className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-muted hover:text-ink hover:bg-surface-2 disabled:opacity-50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {!routine.isTemplate && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRoutine(routine)}
                            disabled={deletingRoutineId === routine._id}
                            aria-label={`Delete ${routine.name}`}
                            title="Delete routine"
                            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-muted hover:text-brand-ink hover:bg-surface-2 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-2 border border-line text-muted shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-brand" />
                        {routine.estimatedDurationMinutes ? `${routine.estimatedDurationMinutes}m` : '45m'}
                      </span>
                    </div>

                    <p className="text-xs text-ink-2 line-clamp-2 mb-4 leading-relaxed">
                      {routine.description || 'Custom workout routine.'}
                    </p>

                    <div className="space-y-1.5 mb-5 bg-surface-2 p-3 rounded-lg border border-line">
                      <div className="text-xs text-muted font-medium mb-1 flex items-center justify-between">
                        <span>Exercises</span>
                        <span>{getRoutineExercises(routine).length}</span>
                      </div>
                      {getRoutineExercises(routine).slice(0, 4).map((ex, i) => (
                        <div
                          key={i}
                          className="text-xs text-ink flex items-center justify-between py-1 border-b border-line last:border-b-0"
                        >
                          <span className="truncate pr-2">{ex.exerciseName || ex.canonicalName || 'Exercise'}</span>
                          <span className="font-mono text-[11px] text-muted shrink-0">
                            {ex.targetSets}×{ex.targetRepsMin || 8}
                          </span>
                        </div>
                      ))}
                      {getRoutineExercises(routine).length > 4 && (
                        <div className="text-xs text-muted pt-1 font-mono">
                          +{getRoutineExercises(routine).length - 4} more
                        </div>
                      )}
                    </div>
                  </div>

                  {Array.isArray(routine.schedule) && routine.schedule.filter((d) => !d.isRestDay).length > 1 && (
                    <div className="mb-3 space-y-1.5">
                      <div className="text-xs font-medium text-muted">
                        Days:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {routine.schedule.filter((d) => !d.isRestDay).map((day) => (
                          <button
                            key={day.dayNumber}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartWorkout(routine, day.dayNumber);
                            }}
                            className="px-2.5 py-1 rounded-md bg-surface-2 hover:bg-brand border border-line text-ink-2 hover:text-white font-mono text-[11px] font-medium transition-colors cursor-pointer"
                          >
                            Day {day.dayNumber}: {day.dayName || `Day ${day.dayNumber}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => handleStartWorkout(routine)}
                    className="w-full min-h-[42px] px-4 py-2 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start routine</span>
                  </button>
                </div>
              ))}
            </div>
          )
        ) : (
          history.length === 0 ? (
            <div className="text-center py-14 bg-surface border border-line rounded-xl p-8 max-w-lg mx-auto">
              <Calendar className="w-10 h-10 text-muted mx-auto mb-3" />
              <h3 className="text-lg font-bold text-ink mb-2 font-brand">No workouts logged yet</h3>
              <p className="text-sm text-ink-2 mb-6 leading-relaxed">
                Complete a workout to see it in your history.
              </p>
              <button
                onClick={() => handleStartWorkout(null)}
                className="min-h-[42px] px-5 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Start workout
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((item) => {
                const isInProgress = item.status === 'IN_PROGRESS';
                return (
                  <div
                    key={item._id}
                    onClick={() =>
                      navigate(isInProgress ? `/workouts/active?id=${item._id}` : `/workouts/${item._id}`)
                    }
                    className="bg-surface border border-line hover:border-line-strong rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-colors shadow-[var(--shadow-card)]"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-ink">
                          {item.title || 'Workout'}
                        </h3>
                        {isInProgress ? (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded rr-alert-warn">
                            In progress
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded rr-alert-success font-medium">
                            +{formatNumber(item.xpAwarded ?? item.xpEarned ?? 0)} XP
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-ink-2 font-mono">
                        <span>{formatDate(item.createdAt || item.startedAt)}</span>
                        <span>·</span>
                        <span>Volume: <strong className="text-ink">{formatKg(item.totalVolumeKg)}</strong></span>
                        <span>·</span>
                        <span>
                          Sets:{' '}
                          <strong className="text-ink">
                            {item.totalSetsCount ??
                              item.completedSetsCount ??
                              (item.exercises?.reduce((acc, e) => acc + (e.sets?.length || 0), 0) || 0)}
                          </strong>
                        </span>
                        <span>·</span>
                        <span>
                          Duration:{' '}
                          <strong className="text-ink">
                            {Number.isFinite(item.durationSeconds)
                              ? `${Math.round(item.durationSeconds / 60)}m`
                              : '—'}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {isInProgress ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/workouts/active?id=${item._id}`);
                          }}
                          className="min-h-[38px] px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Resume</span>
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/workouts/${item._id}`);
                          }}
                          className="min-h-[38px] px-3.5 py-1.5 bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-brand" />
                          <span>View</span>
                        </button>
                      )}

                      <button
                        onClick={(e) => handleDeleteWorkout(e, item)}
                        title="Delete workout"
                        aria-label="Delete workout"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center p-2 bg-surface-2 hover:bg-surface-3 border border-line text-muted hover:text-brand-ink rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <div className="hidden sm:flex items-center pl-1">
                        <ChevronRight className="w-4 h-4 text-muted" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {/* Create Routine Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
          <div className="rr-modal w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-ink font-brand">New routine</h2>
              <button
                onClick={() => setIsCreateOpen(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRoutine} className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-2">
                  Routine name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Upper Body A"
                  value={routineName}
                  onChange={(e) => setRoutineName(e.target.value)}
                  className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-2">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="Optional notes"
                  value={routineDesc}
                  onChange={(e) => setRoutineDesc(e.target.value)}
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
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {selectedExercises.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-surface-2 border border-line p-3 rounded-lg flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="font-semibold text-ink truncate">{item.exerciseName}</span>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-muted">
                            {item.targetSets} × {item.targetRepsMin}-{item.targetRepsMax}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveExerciseFromRoutine(item.exerciseId)}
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
                </div>

                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={exerciseSearch}
                      onChange={(e) => setExerciseSearch(e.target.value)}
                      placeholder="Search exercises..."
                      className="w-full min-h-[42px] pl-9 pr-14 bg-input border border-line-strong focus:border-brand rounded-lg text-sm text-ink placeholder:text-muted outline-none"
                    />
                    {exerciseSearch && (
                      <button
                        type="button"
                        onClick={() => setExerciseSearch('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-ink cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    {EQUIPMENT_FILTERS.map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setEquipmentFilter(cat)}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                          equipmentFilter === cat
                            ? 'bg-brand text-white'
                            : 'bg-surface-2 text-ink-2 hover:text-ink border border-line'
                        }`}
                      >
                        {cat}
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
                      const isAdded = selectedExercises.some((s) => s.exerciseId === (ex._id || ex.canonicalName));
                      const exName = ex.canonicalName || ex.name || 'Exercise';
                      const equip = ex.equipmentRequired || ex.equipment || 'BARBELL';
                      const muscle = ex.primaryMuscle || ex.movementPattern || 'STRENGTH';
                      return (
                        <div
                          key={ex._id || exName}
                          className={`p-3 flex items-center justify-between hover:bg-surface-3 transition-colors cursor-pointer text-xs ${
                            isAdded ? 'rr-alert-success' : ''
                          }`}
                          onClick={() => handleAddExerciseToRoutine(ex)}
                        >
                          <div>
                            <div className="font-medium text-ink">{exName}</div>
                            <div className="text-[11px] text-muted font-mono flex items-center gap-2 mt-0.5">
                              <span>{equip}</span>
                              <span>·</span>
                              <span>{muscle}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className={`min-h-[38px] min-w-[38px] flex items-center justify-center font-bold cursor-pointer ${
                              isAdded ? 'text-emerald-500' : 'text-brand'
                            }`}
                          >
                            {isAdded ? <Check className="w-4 h-4 stroke-[2.5]" /> : <Plus className="w-4 h-4" />}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-line flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-semibold text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRoutine || selectedExercises.length === 0}
                  className="w-full sm:w-auto min-h-[42px] px-5 py-2 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  {savingRoutine ? 'Saving...' : 'Save routine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isRoutineBuilderOpen && (
        <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
          <div className="rr-modal w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-ink font-brand">
                  {routineGenerator === 'AI' ? 'Build AI routine' : 'Auto split'}
                </h2>
                <p className="text-xs text-ink-2 mt-0.5">
                  Preview a plan first before deciding whether to save it.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRoutineBuilderOpen(false)}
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
                    onClick={() => setError(null)}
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
                    value={routinePreferences.goal}
                    onChange={(event) => setRoutinePreferences((current) => ({ ...current, goal: event.target.value }))}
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
                    value={routinePreferences.daysPerWeek}
                    onChange={(event) => setRoutinePreferences((current) => ({ ...current, daysPerWeek: Number(event.target.value) }))}
                    className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3 text-sm text-ink"
                  >
                    {[2, 3, 4, 5, 6]
                      .filter((days) => routineGenerator !== 'AUTO' ||
                        days <= (routinePreferences.splitType === 'FULL_BODY'
                          ? 3
                          : routinePreferences.splitType === 'UPPER_LOWER'
                            ? 4
                            : 6))
                      .map((days) => <option key={days} value={days}>{days} days</option>)}
                  </select>
                </label>
                {routineGenerator === 'AI' ? (
                  <label className="space-y-1 text-xs font-medium text-ink-2">
                    Experience
                    <select
                      value={routinePreferences.experience}
                      onChange={(event) => setRoutinePreferences((current) => ({ ...current, experience: event.target.value }))}
                      className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3 text-sm text-ink"
                    >
                      <option value="BEGINNER">Beginner</option>
                      <option value="INTERMEDIATE">Intermediate</option>
                      <option value="ADVANCED">Advanced</option>
                    </select>
                  </label>
                ) : (
                  <label className="space-y-1 text-xs font-medium text-ink-2 sm:col-span-2">
                    Split style
                    <select
                      value={routinePreferences.splitType}
                      onChange={(event) => {
                        const splitType = event.target.value;
                        const maximumDays = splitType === 'FULL_BODY' ? 3 : splitType === 'UPPER_LOWER' ? 4 : 6;
                        setRoutinePreferences((current) => ({
                          ...current,
                          splitType,
                          daysPerWeek: Math.min(current.daysPerWeek, maximumDays),
                        }));
                      }}
                      className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3 text-sm text-ink"
                    >
                      <option value="FULL_BODY">Full body</option>
                      <option value="UPPER_LOWER">Upper / Lower</option>
                      <option value="PUSH_PULL_LEGS">Push / Pull / Legs (PPL)</option>
                    </select>
                  </label>
                )}
              </div>

              {routineGenerator === 'AI' && (
                <fieldset>
                  <legend className="text-xs font-medium text-ink-2 mb-2">
                    Focus areas (optional)
                  </legend>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {ROUTINE_TARGET_MUSCLE_OPTIONS.map((muscle) => {
                      const selected = routinePreferences.targetMuscles.includes(muscle);
                      return (
                        <button
                          key={muscle}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleRoutineTargetMuscle(muscle)}
                          className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                            selected
                              ? 'border-brand bg-brand/10 text-ink font-semibold'
                              : 'border-line bg-surface-2 text-ink-2 hover:text-ink'
                          }`}
                        >
                          {selected ? '✓ ' : ''}{muscle}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <fieldset>
                <legend className="text-xs font-medium text-ink-2 mb-2">
                  Equipment
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ROUTINE_EQUIPMENT_OPTIONS.map(([value, label]) => {
                    const selected = routinePreferences.equipment.includes(value);
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleRoutineEquipment(value)}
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
                  onClick={() => setIsRoutineBuilderOpen(false)}
                  disabled={generating}
                  className="min-h-[42px] px-4 rounded-lg border border-line bg-surface-2 text-xs font-semibold text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={routineGenerator === 'AI' ? handleGenerateAiRoutine : handleGenerateSplit}
                  disabled={generating || routinePreferences.equipment.length === 0}
                  className="min-h-[42px] px-5 rounded-lg bg-brand hover:bg-brand-hover text-xs font-semibold text-white disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {generating ? 'Building...' : 'Generate preview'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editDraft && (
        <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
          <div className="rr-modal w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-ink font-brand">Edit routine</h2>
              <button
                type="button"
                onClick={() => setEditDraft(null)}
                disabled={savingEdit}
                aria-label="Close editor"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveRoutineEdits} className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-medium text-ink-2">
                  Routine name
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={editDraft.name}
                    onChange={(event) => setEditDraft((current) => ({ ...current, name: event.target.value }))}
                    className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-ink-2">
                  Description
                  <input
                    maxLength={500}
                    value={editDraft.description}
                    onChange={(event) => setEditDraft((current) => ({ ...current, description: event.target.value }))}
                    className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </label>
              </div>

              <div className="space-y-4">
                {editDraft.schedule.map((day, dayIndex) => (
                  <section key={day.dayNumber} className="rounded-xl border border-line bg-surface-2 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        aria-label={`Day ${day.dayNumber} name`}
                        required
                        maxLength={60}
                        value={day.dayName}
                        onChange={(event) => updateEditDay(dayIndex, { dayName: event.target.value })}
                        className="flex-1 min-h-[40px] bg-input border border-line-strong rounded-lg px-3 text-sm text-ink focus:outline-none focus:border-brand"
                      />
                      <button
                        type="button"
                        onClick={() => removeEditDay(dayIndex)}
                        disabled={editDraft.schedule.length <= 1}
                        aria-label={`Remove ${day.dayName}`}
                        title="Remove day"
                        className="min-h-[40px] min-w-[40px] rounded-lg text-muted hover:text-brand-ink disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 mx-auto" />
                      </button>
                    </div>
                    <div className="space-y-2">
                      {day.exercises.map((exercise, exerciseIndex) => (
                        <div key={`${day.dayNumber}-${exerciseIndex}`} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
                          <select
                            aria-label="Exercise"
                            value={exercise.exerciseId}
                            onChange={(event) => {
                              const selected = exercisesList.find((item) => String(item._id) === event.target.value);
                              if (selected) {
                                updateEditExercise(dayIndex, exerciseIndex, {
                                  exerciseId: String(selected._id),
                                  exerciseName: selected.canonicalName || selected.name || 'Exercise',
                                });
                              }
                            }}
                            className="col-span-2 sm:col-span-2 min-h-[40px] bg-input border border-line-strong rounded-lg px-2 text-xs text-ink"
                          >
                            {!exercisesList.some((item) => String(item._id) === exercise.exerciseId) && (
                              <option value={exercise.exerciseId}>{exercise.exerciseName} (unavailable)</option>
                            )}
                            {exercisesList.map((item) => (
                              <option key={item._id} value={String(item._id)}>
                                {item.canonicalName || item.name || 'Exercise'}
                              </option>
                            ))}
                          </select>
                          <input
                            aria-label="Sets"
                            type="number"
                            min="1"
                            max="12"
                            value={exercise.targetSets}
                            onChange={(event) => updateEditExercise(dayIndex, exerciseIndex, { targetSets: Number(event.target.value) })}
                            className="min-h-[40px] bg-input border border-line-strong rounded-lg px-2 text-xs text-ink"
                          />
                          <input
                            aria-label="Minimum reps"
                            type="number"
                            min="1"
                            max="100"
                            value={exercise.targetRepsMin}
                            onChange={(event) => updateEditExercise(dayIndex, exerciseIndex, { targetRepsMin: Number(event.target.value) })}
                            className="min-h-[40px] bg-input border border-line-strong rounded-lg px-2 text-xs text-ink"
                          />
                          <input
                            aria-label="Maximum reps"
                            type="number"
                            min="1"
                            max="100"
                            value={exercise.targetRepsMax}
                            onChange={(event) => updateEditExercise(dayIndex, exerciseIndex, { targetRepsMax: Number(event.target.value) })}
                            className="min-h-[40px] bg-input border border-line-strong rounded-lg px-2 text-xs text-ink"
                          />
                          <button
                            type="button"
                            onClick={() => updateEditDay(dayIndex, {
                              exercises: day.exercises
                                .filter((_, index) => index !== exerciseIndex)
                                .map((item, index) => ({ ...item, orderIndex: index })),
                            })}
                            aria-label={`Remove ${exercise.exerciseName}`}
                            title="Remove exercise"
                            className="min-h-[40px] min-w-[40px] rounded-lg text-muted hover:text-brand-ink cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 mx-auto" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addEditExercise(dayIndex)}
                        className="min-h-[38px] px-3 rounded-lg border border-line bg-surface text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add exercise
                      </button>
                    </div>
                  </section>
                ))}
                <button
                  type="button"
                  onClick={addEditDay}
                  disabled={editDraft.schedule.length >= 7}
                  className="min-h-[40px] px-3 rounded-lg border border-line bg-surface-2 text-xs font-medium text-ink-2 hover:text-ink disabled:opacity-40 flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add day
                </button>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setEditDraft(null)}
                  disabled={savingEdit}
                  className="min-h-[42px] px-4 rounded-lg border border-line bg-surface-2 text-xs font-semibold text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="min-h-[42px] px-5 rounded-lg bg-brand hover:bg-brand-hover text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal
        isOpen={Boolean(confirmState)}
        onCancel={() => setConfirmState(null)}
        onConfirm={confirmState?.onConfirm}
        isLoading={confirmLoading}
        title={confirmState?.title || 'Are you sure?'}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        variant="danger"
      />
    </div>
  );
};

export default RoutinesPage;
