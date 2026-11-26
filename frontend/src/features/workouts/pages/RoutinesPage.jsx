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
  Sparkles,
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
      : 'Crucible Session';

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
        title: routine ? routine.name : 'Crucible Session',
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
    <div className="min-h-screen bg-[#0B0B0B] text-[#FFFFFF] py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Header Hero */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-2 h-2 rounded-full bg-[#E10600] animate-pulse" />
              <span className="text-[11px] uppercase font-mono tracking-widest text-[#E10600] font-bold">
                Armory & Training Splits
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-brand font-black tracking-tight text-white">
              MY WORKOUTS
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-xl leading-relaxed">
              Your saved routines stay in My Routines. Browse database templates or generate a preview in Suggestions before saving it.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full md:w-auto">
            <button
              onClick={() => handleStartWorkout(null)}
              className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-red-950/60 transition-all cursor-pointer active:scale-95 border border-red-500/30 order-1 sm:order-3"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Start Free Workout</span>
            </button>
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto order-2 sm:order-1">
              <button
                onClick={() => openRoutineBuilder('AI')}
                disabled={generating}
                className="min-h-[44px] px-3.5 sm:px-4 py-2 bg-[#141414] hover:bg-[#1E1E1E] text-white border border-white/10 rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer active:scale-95"
              >
                <Sparkles className="w-4 h-4 text-[#E10600]" />
                <span>{generating ? 'Forging...' : 'AI Routine'}</span>
              </button>
              <button
                onClick={() => openRoutineBuilder('AUTO')}
                disabled={generating}
                className="min-h-[44px] px-3.5 sm:px-4 py-2 bg-[#141414] hover:bg-[#1E1E1E] text-white border border-white/10 rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer active:scale-95"
              >
                <Sparkles className="w-4 h-4 text-[#E10600]" />
                <span>{generating ? 'Forging...' : 'Auto Split'}</span>
              </button>
              <button
                onClick={handleOpenCreateModal}
                className="min-h-[44px] px-3.5 sm:px-4 py-2 bg-[#141414] hover:bg-[#1E1E1E] text-white border border-white/10 rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
              >
                <Plus className="w-4 h-4 text-[#E10600]" />
                <span>New Routine</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active Workout Status Banner */}
        {activeWorkout && (
          <div
            className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-xl transition-all ${
              activeSessionDateInfo?.isYesterday || activeSessionDateInfo?.isOld
                ? 'bg-amber-950/30 border-amber-500/40 text-amber-100'
                : 'bg-emerald-950/30 border-emerald-500/40 text-emerald-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                  activeSessionDateInfo?.isYesterday || activeSessionDateInfo?.isOld
                    ? 'bg-amber-900/40 border-amber-500/40 text-amber-400'
                    : 'bg-emerald-900/40 border-emerald-500/40 text-emerald-400'
                }`}
              >
                <Play className="w-5 h-5 fill-current" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-white text-sm sm:text-base">
                    {activeSessionDateInfo?.sessionName || 'Active Workout Session'}
                  </h3>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                      activeSessionDateInfo?.isYesterday || activeSessionDateInfo?.isOld
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {activeSessionDateInfo?.tag || 'In Progress'}
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {activeSessionDateInfo?.notice ||
                    'You have an unfinished workout session currently in progress.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                onClick={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-md ${
                  activeSessionDateInfo?.isYesterday || activeSessionDateInfo?.isOld
                    ? 'bg-amber-500 hover:bg-amber-400 text-black'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-black'
                }`}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{activeSessionDateInfo?.label || 'Resume'}</span>
              </button>
              <button
                onClick={handleDiscardActiveWorkout}
                title="Discard Active Session"
                className="min-h-[40px] px-3 rounded-xl bg-black/40 hover:bg-red-950/60 border border-white/10 hover:border-red-500/50 text-neutral-400 hover:text-red-300 text-xs font-mono transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Tab Selection */}
        <div className="flex gap-2 sm:gap-4 border-b border-white/[0.08] overflow-x-auto scrollbar-none scroll-touch pb-0.5">
          <button
            onClick={() => { setActiveTab('myRoutines'); setSearchParams({ tab: 'myRoutines' }); }}
            className={`min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer ${
              activeTab === 'myRoutines'
                ? 'border-[#E10600] text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            My Routines ({myRoutines.length})
          </button>
          <button
            onClick={() => { setActiveTab('suggestions'); setSearchParams({ tab: 'suggestions' }); }}
            className={`min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer ${
              activeTab === 'suggestions'
                ? 'border-[#E10600] text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Suggestions ({suggestedRoutines.length + (routineDraft ? 1 : 0)})
          </button>
          <button
            onClick={() => { setActiveTab('history'); setSearchParams({ tab: 'history' }); }}
            className={`min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer ${
              activeTab === 'history'
                ? 'border-[#E10600] text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Training Log ({history.length})
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 flex items-center justify-between text-xs sm:text-sm text-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={fetchRoutinesAndHistory}
              className="min-h-[36px] px-3 py-1 bg-[#141414] hover:bg-[#222222] border border-white/10 rounded-lg text-xs uppercase font-mono text-white flex items-center gap-1.5 cursor-pointer ml-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {routineDraft && activeTab === 'suggestions' && (
          <section className="rounded-2xl border border-[#E10600]/40 bg-[#171111] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-widest font-bold text-[#E10600] mb-1">
                  Unsaved {routineDraft.generationSource === 'AI'
                    ? 'AI'
                    : routineDraft.generationSource === 'CATALOG_FALLBACK'
                      ? 'Catalogue fallback'
                      : 'Personalized'} Preview
                </div>
                <h2 className="text-lg font-bold text-white">{routineDraft.name}</h2>
                <p className="text-xs text-neutral-400 mt-1">{routineDraft.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setRoutineDraft(null)}
                  disabled={savingDraft}
                  aria-label="Discard routine preview"
                  title="Discard preview"
                  className="min-h-[40px] w-10 flex items-center justify-center rounded-lg border border-white/10 text-neutral-300 hover:text-white hover:bg-white/5 disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSaveGeneratedRoutine}
                  disabled={savingDraft}
                  className="min-h-[40px] px-4 flex items-center justify-center gap-2 rounded-lg bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase disabled:opacity-50"
                  aria-label="Save routine to my routines"
                >
                  <Save className="w-4 h-4" />
                  {savingDraft ? 'Saving...' : 'Save Routine'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(routineDraft.schedule || []).map((day) => (
                <div key={day.dayNumber} className="rounded-xl bg-black/30 border border-white/5 p-3">
                  <h3 className="text-xs font-bold text-white mb-2">{day.dayName}</h3>
                  <ul className="space-y-1">
                    {(day.exercises || []).map((exercise) => (
                      <li key={`${day.dayNumber}-${exercise.orderIndex}`} className="text-[11px] text-neutral-300">
                        {exercise.exerciseName}
                        <span className="text-neutral-500"> · {exercise.targetSets} × {exercise.targetRepsMin}-{exercise.targetRepsMax}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Content Area */}
        {loading ? (
          /* Skeletons */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-[#141414] border border-white/[0.08] rounded-2xl p-6 space-y-4 animate-pulse"
              >
                <div className="h-5 bg-white/10 rounded w-2/3" />
                <div className="h-4 bg-white/5 rounded w-full" />
                <div className="space-y-2 pt-2">
                  <div className="h-3 bg-white/5 rounded w-5/6" />
                  <div className="h-3 bg-white/5 rounded w-4/6" />
                </div>
                <div className="h-10 bg-white/10 rounded-xl mt-4" />
              </div>
            ))}
          </div>
        ) : activeTab === 'myRoutines' || activeTab === 'suggestions' ? (
          /* Routines Grid */
          activeTab === 'myRoutines' && myRoutines.length === 0 ? (
            <div className="text-center py-16 bg-[#141414] border border-white/[0.08] rounded-3xl p-8 max-w-lg mx-auto shadow-xl">
              <div className="w-16 h-16 rounded-2xl bg-[#1F1F1F] border border-white/10 mx-auto flex items-center justify-center text-[#E10600] mb-4 shadow-lg shadow-red-950/40">
                <Dumbbell className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 font-brand">No Saved Routines Yet</h3>
              <p className="text-xs sm:text-sm text-neutral-400 mb-6 leading-relaxed">
                Templates and generated plans stay in Suggestions until you save them. Create your own routine or browse suggestions to add one here.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-3">
                <button
                  onClick={() => setActiveTab('suggestions')}
                  className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase rounded-xl transition-all cursor-pointer shadow-lg shadow-red-950/50"
                >
                  Browse Suggestions
                </button>
                <button
                  onClick={handleOpenCreateModal}
                  className="min-h-[44px] px-5 py-2.5 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-white/10 text-white text-xs font-bold uppercase rounded-xl transition-all cursor-pointer"
                >
                  Create Custom
                </button>
              </div>
            </div>
          ) : activeTab === 'suggestions' ? (
            suggestedRoutines.length === 0 ? (
              <div className="text-center py-14 bg-[#141414] border border-white/[0.08] rounded-3xl p-8 max-w-lg mx-auto shadow-xl">
                <div className="w-16 h-16 rounded-2xl bg-[#1F1F1F] border border-white/10 mx-auto flex items-center justify-center text-[#E10600] mb-4">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2 font-brand">No Database Templates Yet</h3>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  Generate an AI or auto-split preview above. Save it to add it to My Routines.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {suggestedRoutines.map((routine) => (
                  <div
                    key={routine._id}
                    className="bg-[#141414] border border-white/[0.08] hover:border-[#E10600]/50 rounded-2xl p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 group shadow-xl"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#E10600] transition-colors">
                          {routine.name}
                        </h3>
                        <span className="text-[10px] uppercase font-mono px-2 py-1 rounded bg-[#0B0B0B] border border-white/10 text-neutral-400 shrink-0">
                          Template
                        </span>
                      </div>
                      <p className="text-xs text-neutral-400 line-clamp-2 mb-4 leading-relaxed">
                        {routine.description || 'A shared training plan from the workout catalogue.'}
                      </p>
                      <div className="space-y-1.5 mb-6 bg-[#0B0B0B] p-3 rounded-xl border border-white/5">
                        <div className="text-[10px] uppercase font-mono tracking-wider text-neutral-400 font-semibold mb-1 flex items-center justify-between">
                          <span>Exercises</span>
                          <span>{getRoutineExercises(routine).length} Total</span>
                        </div>
                        {getRoutineExercises(routine).slice(0, 4).map((exercise, index) => (
                          <div key={index} className="text-xs text-neutral-200 flex items-center justify-between py-1 border-b border-white/[0.04]">
                            <span className="truncate pr-2">{exercise.exerciseName || exercise.canonicalName || 'Exercise'}</span>
                            <span className="font-mono text-[10px] text-neutral-400 shrink-0">
                              {exercise.targetSets}s × {exercise.targetRepsMin || 8}r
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
                        className="flex-1 min-h-[44px] px-3 py-2 bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <Save className="w-4 h-4" />
                        {savingDraft ? 'Saving...' : 'Save to My Routines'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartWorkout(routine)}
                        aria-label={`Start ${routine.name}`}
                        title="Start template"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-white/10 text-neutral-200 hover:bg-white/5"
                      >
                        <Play className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {myRoutines.map((routine) => (
                <div
                  key={routine._id}
                  className="bg-[#141414] border border-white/[0.08] hover:border-[#E10600]/50 rounded-2xl p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 group shadow-xl"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#E10600] transition-colors">
                          {routine.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleEditRoutine(routine)}
                          disabled={loadingExercises}
                          aria-label={`Edit ${routine.name}`}
                          title="Edit saved routine"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-white hover:bg-white/5 disabled:opacity-50"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {!routine.isTemplate && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRoutine(routine)}
                            disabled={deletingRoutineId === routine._id}
                            aria-label={`Delete ${routine.name}`}
                            title="Delete saved routine"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-950/30 disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#0B0B0B] border border-white/10 text-neutral-400 shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#E10600]" />
                        {routine.estimatedDurationMinutes
                          ? `${routine.estimatedDurationMinutes}m`
                          : '45m'}
                      </span>
                    </div>

                    <p className="text-xs text-neutral-400 line-clamp-2 mb-4 leading-relaxed">
                      {routine.description || 'Targeted hypertrophy and progressive overload.'}
                    </p>

                    <div className="space-y-1.5 mb-6 bg-[#0B0B0B] p-3 rounded-xl border border-white/5">
                      <div className="text-[10px] uppercase font-mono tracking-wider text-neutral-400 font-semibold mb-1 flex items-center justify-between">
                        <span>Exercises</span>
                        <span>{getRoutineExercises(routine).length} Total</span>
                      </div>
                      {getRoutineExercises(routine).slice(0, 4).map((ex, i) => (
                        <div
                          key={i}
                          className="text-xs text-neutral-200 flex items-center justify-between py-1 border-b border-white/[0.04]"
                        >
                          <span className="truncate pr-2">• {ex.exerciseName || ex.canonicalName || 'Exercise'}</span>
                          <span className="font-mono text-[10px] text-neutral-400 shrink-0">
                            {ex.targetSets}s × {ex.targetRepsMin || 8}r
                          </span>
                        </div>
                      ))}
                      {getRoutineExercises(routine).length > 4 && (
                        <div className="text-[10px] text-neutral-500 pt-1 font-mono">
                          +{getRoutineExercises(routine).length - 4} more exercises
                        </div>
                      )}
                    </div>
                  </div>

                    {Array.isArray(routine.schedule) && routine.schedule.filter((d) => !d.isRestDay).length > 1 && (
                      <div className="mb-3 space-y-1">
                        <div className="text-[10px] uppercase font-mono tracking-wider text-neutral-400 font-semibold">
                          Split Days:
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
                              className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-[#E10600] border border-white/10 text-neutral-300 hover:text-white font-mono text-[10px] font-bold transition-all cursor-pointer active:scale-95"
                            >
                              Day {day.dayNumber}: {day.dayName || `Split ${day.dayNumber}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                  <button
                    onClick={() => handleStartWorkout(routine)}
                    className="w-full min-h-[44px] px-4 py-2.5 bg-gradient-to-r from-[#E10600] to-[#B80500] hover:from-[#F00E07] hover:to-[#D00500] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-red-950/60 transition-all cursor-pointer active:scale-95 border border-red-500/30"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Launch Routine</span>
                  </button>
                </div>
              ))}
            </div>
          )
        ) : (
          /* History View */
          history.length === 0 ? (
            <div className="text-center py-16 bg-[#141414] border border-white/[0.08] rounded-3xl p-8 max-w-lg mx-auto shadow-xl">
              <div className="w-16 h-16 rounded-2xl bg-[#1F1F1F] border border-white/10 mx-auto flex items-center justify-center text-neutral-400 mb-4 shadow-lg">
                <Calendar className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 font-brand">No Workouts Recorded</h3>
              <p className="text-xs sm:text-sm text-neutral-400 mb-6 leading-relaxed">
                You have not completed any training sessions yet. Complete your first session to unlock volume analytics and level progression.
              </p>
              <button
                onClick={() => handleStartWorkout(null)}
                className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase rounded-xl transition-all cursor-pointer shadow-lg shadow-red-950/50"
              >
                Start Workout
              </button>
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {history.map((item) => {
                const isInProgress = item.status === 'IN_PROGRESS';
                return (
                  <div
                    key={item._id}
                    onClick={() =>
                      navigate(isInProgress ? `/workouts/active?id=${item._id}` : `/workouts/${item._id}`)
                    }
                    className="bg-[#141414] border border-white/[0.08] hover:border-white/20 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-all shadow-lg active:scale-[0.99]"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-sm sm:text-base font-bold text-white tracking-wide">
                          {item.title || 'Training Session'}
                        </h3>
                        {isInProgress ? (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold uppercase">
                            IN PROGRESS
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-500/40 text-emerald-400 font-bold">
                            +{formatNumber(item.xpAwarded ?? item.xpEarned ?? 0)} XP
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-neutral-400 font-mono">
                        <span>{formatDate(item.createdAt || item.startedAt)}</span>
                        <span>•</span>
                        <span>Volume: <strong className="text-white">{formatKg(item.totalVolumeKg)}</strong></span>
                        <span>•</span>
                        <span>
                          Sets:{' '}
                          <strong className="text-white">
                            {item.totalSetsCount ??
                              item.completedSetsCount ??
                              (item.exercises?.reduce((acc, e) => acc + (e.sets?.length || 0), 0) || 0)}
                          </strong>
                        </span>
                        <span>•</span>
                        <span>
                          Duration:{' '}
                          <strong className="text-white">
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
                          className="min-h-[40px] px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-black uppercase rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-950/50 cursor-pointer active:scale-95"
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
                          className="min-h-[40px] px-3.5 py-1.5 bg-[#0B0B0B] hover:bg-[#1F1F1F] border border-white/10 text-xs font-semibold uppercase text-white rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#E10600]" />
                          <span>Review</span>
                        </button>
                      )}

                      <button
                        onClick={(e) => handleDeleteWorkout(e, item)}
                        title="Delete workout session"
                        aria-label="Delete workout session"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center p-2 bg-[#0B0B0B] hover:bg-red-950/50 border border-white/10 hover:border-red-500/40 text-neutral-400 hover:text-red-400 rounded-xl transition-colors cursor-pointer active:scale-95"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <div className="hidden sm:flex items-center gap-1 text-xs font-semibold uppercase text-neutral-400 pl-2">
                        <ChevronRight className="w-4 h-4 text-[#E10600]" />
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
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-white/[0.08] rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E10600]" />
                <h2 className="text-base sm:text-lg font-bold text-white font-brand">Forge New Battle Routine</h2>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveRoutine} className="p-4 sm:p-6 overflow-y-auto scroll-touch space-y-4 sm:space-y-5 flex-1">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Routine Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Heavy Upper Strength A"
                  value={routineName}
                  onChange={(e) => setRoutineName(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="e.g., Focus on heavy compound bench and overhead drive"
                  value={routineDesc}
                  onChange={(e) => setRoutineDesc(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              {/* Selected Exercises */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  <span>Selected Movements ({selectedExercises.length})</span>
                  <span className="text-[11px] font-mono text-[#E10600]">Min 1 required</span>
                </div>

                {selectedExercises.length === 0 ? (
                  <div className="p-4 bg-[#0B0B0B] border border-white/10 rounded-2xl text-center text-xs text-neutral-400">
                    Select movements from the catalogue below to add them to this routine.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto scroll-touch pr-1">
                    {selectedExercises.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-[#0B0B0B] border border-white/10 p-3 rounded-xl flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="font-semibold text-white truncate">{item.exerciseName}</span>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-neutral-400 text-[11px]">
                            {item.targetSets} sets × {item.targetRepsMin}-{item.targetRepsMax}r
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveExerciseFromRoutine(item.exerciseId)}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-red-400 hover:text-red-300 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Exercise Picker List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                    Codex Library Movements ({filteredExercisesList.length})
                  </label>
                  {selectedExercises.length > 0 && (
                    <span className="text-[11px] font-mono text-[#E10600]">
                      {selectedExercises.length} selected
                    </span>
                  )}
                </div>

                {/* Search & Equipment Filters */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={exerciseSearch}
                      onChange={(e) => setExerciseSearch(e.target.value)}
                      placeholder="Search codex (e.g. Bench, Squat, Pull-Up)..."
                      className="w-full min-h-[44px] pl-9 pr-14 bg-[#0B0B0B] border border-white/10 focus:border-[#E10600] rounded-xl text-xs sm:text-sm text-white placeholder-neutral-500 outline-none transition-colors"
                    />
                    {exerciseSearch && (
                      <button
                        type="button"
                        onClick={() => setExerciseSearch('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-neutral-400 hover:text-white"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto scroll-touch pb-1 scrollbar-none">
                    {EQUIPMENT_FILTERS.map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setEquipmentFilter(cat)}
                        className={`min-h-[36px] px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                          equipmentFilter === cat
                            ? 'bg-[#E10600] text-white shadow-md shadow-red-950'
                            : 'bg-[#0B0B0B] text-neutral-400 hover:text-white border border-white/10'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scrollable Exercises List */}
                <div className="max-h-56 overflow-y-auto scroll-touch border border-white/10 rounded-2xl bg-[#0B0B0B] divide-y divide-white/[0.04]">
                  {loadingExercises ? (
                    <div className="p-6 text-center text-xs text-neutral-400">
                      Loading exercises from the Codex...
                    </div>
                  ) : exerciseError ? (
                    <div className="p-6 text-center text-xs text-red-300">
                      {exerciseError}
                    </div>
                  ) : filteredExercisesList.length === 0 ? (
                    <div className="p-6 text-center text-xs text-neutral-400">
                      {exercisesList.length === 0
                        ? 'No exercises are available in the catalogue yet.'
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
                          className={`p-3 flex items-center justify-between hover:bg-[#1A1A1A] transition-colors cursor-pointer text-xs ${
                            isAdded ? 'bg-emerald-950/20' : ''
                          }`}
                          onClick={() => handleAddExerciseToRoutine(ex)}
                        >
                          <div>
                            <div className="font-medium text-white">{exName}</div>
                            <div className="text-[10px] text-neutral-400 font-mono flex items-center gap-2 mt-0.5">
                              <span className="px-1.5 py-0.5 rounded bg-[#141414] border border-white/10 uppercase">
                                {equip}
                              </span>
                              <span>{muscle}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className={`min-h-[44px] min-w-[44px] flex items-center justify-center font-bold cursor-pointer ${
                              isAdded ? 'text-emerald-400' : 'text-[#E10600]'
                            }`}
                          >
                            {isAdded ? <Check className="w-4 h-4 stroke-[3]" /> : <Plus className="w-4 h-4" />}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-white/[0.08] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#0B0B0B] hover:bg-[#1F1F1F] border border-white/10 rounded-xl text-xs font-semibold uppercase text-white cursor-pointer text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRoutine || selectedExercises.length === 0}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 cursor-pointer active:scale-95 text-center"
                >
                  {savingRoutine ? 'Forging...' : 'Save Routine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isRoutineBuilderOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6">
          <div className="bg-[#141414] border border-white/[0.08] rounded-3xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 sm:p-5 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white font-brand">
                  Personalize {routineGenerator === 'AI' ? 'AI Routine' : 'Auto Split'}
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Defaults come from your athlete profile. This preview will not be saved until you choose Save.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRoutineBuilderOpen(false)}
                disabled={generating}
                aria-label="Close routine builder"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
              {error && (
                <div role="alert" className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200 flex items-start justify-between gap-3">
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={() => setError(null)}
                    aria-label="Dismiss routine builder error"
                    className="text-red-300 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Training goal
                  <select
                    value={routinePreferences.goal}
                    onChange={(event) => setRoutinePreferences((current) => ({ ...current, goal: event.target.value }))}
                    className="w-full min-h-[44px] mt-1 bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-sm normal-case text-white"
                  >
                    <option value="STRENGTH">Strength</option>
                    <option value="HYPERTROPHY">Muscle growth</option>
                    <option value="ENDURANCE">Endurance</option>
                    <option value="HEALTH">General health</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Training days per week
                  <select
                    value={routinePreferences.daysPerWeek}
                    onChange={(event) => setRoutinePreferences((current) => ({ ...current, daysPerWeek: Number(event.target.value) }))}
                    className="w-full min-h-[44px] mt-1 bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-sm normal-case text-white"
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
                  <label className="space-y-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                    Experience level
                    <select
                      value={routinePreferences.experience}
                      onChange={(event) => setRoutinePreferences((current) => ({ ...current, experience: event.target.value }))}
                      className="w-full min-h-[44px] mt-1 bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-sm normal-case text-white"
                    >
                      <option value="BEGINNER">Beginner</option>
                      <option value="INTERMEDIATE">Intermediate</option>
                      <option value="ADVANCED">Advanced</option>
                    </select>
                  </label>
                ) : (
                  <label className="space-y-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400 sm:col-span-2">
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
                      className="w-full min-h-[44px] mt-1 bg-[#0B0B0B] border border-white/10 rounded-xl px-3 text-sm normal-case text-white"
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
                  <legend className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                    Target muscle groups <span className="normal-case tracking-normal">(optional)</span>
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
                          className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold text-left transition-colors ${
                            selected
                              ? 'border-[#E10600]/60 bg-red-950/30 text-white'
                              : 'border-white/10 bg-[#0B0B0B] text-neutral-400 hover:text-white'
                          }`}
                        >
                          {selected ? '✓ ' : ''}{muscle}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-2">
                    Select one or more areas to emphasize. Leave all unselected for a balanced routine.
                  </p>
                </fieldset>
              )}

              <fieldset>
                <legend className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                  Available equipment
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
                        className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold text-left transition-colors ${
                          selected
                            ? 'border-[#E10600]/60 bg-red-950/30 text-white'
                            : 'border-white/10 bg-[#0B0B0B] text-neutral-400 hover:text-white'
                        }`}
                      >
                        {selected ? '✓ ' : ''}{label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-neutral-500 mt-2">
                  Exercise suggestions are matched against the published database catalogue.
                </p>
              </fieldset>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={() => setIsRoutineBuilderOpen(false)}
                  disabled={generating}
                  className="min-h-[44px] px-4 rounded-xl border border-white/10 text-xs font-semibold uppercase text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={routineGenerator === 'AI' ? handleGenerateAiRoutine : handleGenerateSplit}
                  disabled={generating || routinePreferences.equipment.length === 0}
                  className="min-h-[44px] px-5 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-xs font-bold uppercase text-white disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  {generating
                    ? 'Building preview...'
                    : routineGenerator === 'AI'
                      ? 'Generate AI Preview'
                      : 'Build Auto Preview'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editDraft && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6">
          <div className="bg-[#141414] border border-white/[0.08] rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 sm:p-5 border-b border-white/[0.08] flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-white font-brand">Edit Saved Routine</h2>
              <button
                type="button"
                onClick={() => setEditDraft(null)}
                disabled={savingEdit}
                aria-label="Close routine editor"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveRoutineEdits} className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Routine Name
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={editDraft.name}
                    onChange={(event) => setEditDraft((current) => ({ ...current, name: event.target.value }))}
                    className="w-full min-h-[44px] mt-1 bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-sm normal-case text-white focus:outline-none focus:border-[#E10600]"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Description
                  <input
                    maxLength={500}
                    value={editDraft.description}
                    onChange={(event) => setEditDraft((current) => ({ ...current, description: event.target.value }))}
                    className="w-full min-h-[44px] mt-1 bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-sm normal-case text-white focus:outline-none focus:border-[#E10600]"
                  />
                </label>
              </div>

              <div className="space-y-4">
                {editDraft.schedule.map((day, dayIndex) => (
                  <section key={day.dayNumber} className="rounded-2xl border border-white/10 bg-[#0B0B0B] p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        aria-label={`Day ${day.dayNumber} name`}
                        required
                        maxLength={60}
                        value={day.dayName}
                        onChange={(event) => updateEditDay(dayIndex, { dayName: event.target.value })}
                        className="flex-1 min-h-[40px] bg-[#141414] border border-white/10 rounded-lg px-3 text-sm text-white focus:outline-none focus:border-[#E10600]"
                      />
                      <button
                        type="button"
                        onClick={() => removeEditDay(dayIndex)}
                        disabled={editDraft.schedule.length <= 1}
                        aria-label={`Remove ${day.dayName}`}
                        title="Remove day"
                        className="min-h-[40px] min-w-[40px] rounded-lg text-neutral-400 hover:text-red-400 disabled:opacity-40"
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
                            className="col-span-2 sm:col-span-2 min-h-[40px] bg-[#141414] border border-white/10 rounded-lg px-2 text-xs text-white"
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
                            className="min-h-[40px] bg-[#141414] border border-white/10 rounded-lg px-2 text-xs text-white"
                          />
                          <input
                            aria-label="Minimum reps"
                            type="number"
                            min="1"
                            max="100"
                            value={exercise.targetRepsMin}
                            onChange={(event) => updateEditExercise(dayIndex, exerciseIndex, { targetRepsMin: Number(event.target.value) })}
                            className="min-h-[40px] bg-[#141414] border border-white/10 rounded-lg px-2 text-xs text-white"
                          />
                          <input
                            aria-label="Maximum reps"
                            type="number"
                            min="1"
                            max="100"
                            value={exercise.targetRepsMax}
                            onChange={(event) => updateEditExercise(dayIndex, exerciseIndex, { targetRepsMax: Number(event.target.value) })}
                            className="min-h-[40px] bg-[#141414] border border-white/10 rounded-lg px-2 text-xs text-white"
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
                            className="min-h-[40px] min-w-[40px] rounded-lg text-neutral-400 hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4 mx-auto" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addEditExercise(dayIndex)}
                        className="min-h-[38px] px-3 rounded-lg border border-white/10 text-xs font-semibold text-neutral-300 hover:text-white hover:bg-white/5 flex items-center gap-2"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Exercise
                      </button>
                    </div>
                  </section>
                ))}
                <button
                  type="button"
                  onClick={addEditDay}
                  disabled={editDraft.schedule.length >= 7}
                  className="min-h-[40px] px-3 rounded-lg border border-white/10 text-xs font-semibold text-neutral-300 hover:text-white disabled:opacity-40 flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Training Day
                </button>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={() => setEditDraft(null)}
                  disabled={savingEdit}
                  className="min-h-[44px] px-4 rounded-xl border border-white/10 text-xs font-semibold uppercase text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="min-h-[44px] px-5 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-xs font-bold uppercase text-white disabled:opacity-50"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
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
