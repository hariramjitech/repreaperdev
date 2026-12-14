import { useReducer, useEffect, useRef, useCallback } from 'react';
import { workoutService, exerciseService } from '../../../services/api';
import { useWorkoutStore } from '../../../store/useWorkoutStore';
import { resolveExerciseSidesMultiplier } from '../utils/workoutCalculations';

export function saveLocalBackup(workoutId, state) {
  if (!workoutId || typeof window === 'undefined') return;
  try {
    useWorkoutStore.getState().saveBackup(workoutId, state);
  } catch (err) {
    console.warn('Failed to save workout session backup:', err);
  }
}

export function loadLocalBackup(workoutId) {
  if (!workoutId || typeof window === 'undefined') return null;
  try {
    return useWorkoutStore.getState().getBackup(workoutId);
  } catch (err) {
    console.warn('Failed to read workout session backup:', err);
    return null;
  }
}

export function clearLocalBackup(workoutId) {
  if (!workoutId || typeof window === 'undefined') return;
  try {
    useWorkoutStore.getState().clearBackup(workoutId);
  } catch (err) {
    console.warn('Failed to clear workout session backup:', err);
  }
}

export function getWorkoutSetPayload(exercises = []) {
  return exercises.flatMap((exercise) =>
    (exercise.sets || []).map((set) => {
      const laterality = String(set.laterality || exercise.laterality || 'BILATERAL').toUpperCase() === 'UNILATERAL'
        ? 'UNILATERAL'
        : 'BILATERAL';
      const sidesMultiplier = resolveExerciseSidesMultiplier(set, { ...exercise, laterality });
      return {
        setId: set.id,
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        setNumber: Number(set.setNumber) || 1,
        setType: set.type === 'WARMUP' ? 'WARMUP' : (set.type === 'DROP' || set.type === 'DROPSET') ? 'DROPSET' : 'WORKING',
        weightKg: Number(set.weightKg) || 0,
        repsCompleted: Number(set.reps) || 0,
        rpe: Number(set.rpe) || 8,
        isCompleted: Boolean(set.isCompleted),
        completedAt: set.completedAt || (set.isCompleted ? new Date().toISOString() : null),
        laterality,
        sidesMultiplier,
      };
    })
  );
}

export function computeElapsedFromSession(session, nowMs = Date.now()) {
  if (!session?.startedAt) return Math.max(0, Number(session?.durationSeconds) || 0);
  const startMs = new Date(session.startedAt).getTime();
  if (!Number.isFinite(startMs)) return Math.max(0, Number(session?.durationSeconds) || 0);
  const pauseMs = session.pausedAt ? new Date(session.pausedAt).getTime() : null;
  const refMs = pauseMs && Number.isFinite(pauseMs) ? pauseMs : nowMs;
  const pausedSec = Math.max(0, Number(session.totalPausedSeconds) || 0);
  return Math.max(0, Math.floor((refMs - startMs) / 1000) - pausedSec);
}

export function computeClockOffsetMs(session, nowMs = Date.now()) {
  if (!session?.startedAt || session?.pausedAt || session?.elapsedSeconds == null) return 0;
  const serverElapsed = Number(session.elapsedSeconds);
  if (!Number.isFinite(serverElapsed) || serverElapsed < 0) return 0;
  const localElapsed = computeElapsedFromSession(session, nowMs);
  const diffMs = (serverElapsed - localElapsed) * 1000;
  return Math.abs(diffMs) > 2000 ? diffMs : 0;
}

let nextClientSetSeq = 0;

function generateClientSetId(prefix = 'set') {
  nextClientSetSeq += 1;
  return `${prefix}-${Date.now()}-${nextClientSetSeq}`;
}

export function formatWorkoutExercises(session) {
  const groupedExercises = session?.exercises?.length
    ? session.exercises
    : (session?.sets || []).reduce((groups, set) => {
        const key = String(set.exerciseId);
        let exercise = groups.find((item) => item.id === key);
        if (!exercise) {
          exercise = {
            id: key,
            name: set.exerciseName || 'Exercise',
            laterality: set.laterality || 'BILATERAL',
            sets: [],
          };
          groups.push(exercise);
        }
        exercise.sets.push(set);
        return groups;
      }, []);

  return groupedExercises.map((exercise) => {
    const rawLaterality = String(exercise.laterality || exercise.sets?.[0]?.laterality || 'BILATERAL').toUpperCase();
    const laterality = rawLaterality === 'UNILATERAL' ? 'UNILATERAL' : 'BILATERAL';
    const defaultSides = laterality === 'UNILATERAL' ? 2 : 1;
    const resolvedSides =
      laterality === 'UNILATERAL'
        ? (exercise.sets?.[0]?.sidesMultiplier === 1 ? 1 : 2)
        : 1;
    return {
      id: String(exercise.exerciseId || exercise.id),
      name: exercise.exerciseName || exercise.canonicalName || exercise.name || 'Exercise',
      exerciseCode: exercise.exerciseCode || '',
      equipment: exercise.equipmentRequired || exercise.equipment || 'BARBELL',
      equipmentRequired: exercise.equipmentRequired || exercise.equipment || '',
      movementPattern: exercise.movementPattern || '',
      exerciseType: exercise.exerciseType || '',
      mechanics: exercise.mechanics || '',
      force: exercise.force || '',
      primaryMuscle: exercise.primaryMuscle || '',
      secondaryMuscles: Array.isArray(exercise.secondaryMuscles) ? exercise.secondaryMuscles : [],
      targetMuscleGroups: Array.isArray(exercise.targetMuscleGroups) ? exercise.targetMuscleGroups : [],
      laterality,
      sidesMultiplier: resolvedSides,
      imageDemoUrl: exercise.imageDemoUrl || null,
      videoDemoUrl: exercise.videoDemoUrl || null,
      coachingCues: Array.isArray(exercise.coachingCues) ? exercise.coachingCues : [],
      sets: (exercise.sets || []).map((set, index) => ({
        id: set.setId || set._id || generateClientSetId(`set-${index}`),
        setNumber: Number(set.setNumber) || index + 1,
        type: set.setType || set.type || 'WORKING',
        prev: set.prev || '—',
        weightKg: Number(set.weightKg) || 0,
        reps: Number(set.repsCompleted ?? set.reps) || 0,
        rpe: Number(set.rpe) || 8,
        isCompleted: Boolean(set.isCompleted),
        completedAt: set.completedAt || null,
        laterality,
        sidesMultiplier:
          laterality === 'UNILATERAL'
            ? (set.sidesMultiplier === 1 ? 1 : defaultSides)
            : 1,
      })),
    };
  });
}

const initialState = {
  workoutId: null,
  routineId: null,
  routineDayNumber: null,
  workoutTitle: 'Workout',
  isEditingTitle: false,
  effortMultiplier: 1.0,
  workoutIntensity: 1.0,
  workoutNotes: '',
  startedAt: null,
  pausedAt: null,
  totalPausedSeconds: 0,
  clockOffsetMs: 0,
  timezone: typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC',
  elapsedSeconds: 0,
  isPaused: false,
  exercises: [],
  revision: 1,
  workoutLoaded: false,
  workoutError: '',
  saveStatus: 'saved', // 'saved' | 'saving' | 'error'
  lastSavedAt: null,
};

function activeWorkoutReducer(state, action) {
  switch (action.type) {
    case 'INIT_WORKOUT': {
      const { session, backup } = action.payload;
      const baseExercises = formatWorkoutExercises(session);
      const nowMs = Date.now();
      const clockOffsetMs = computeClockOffsetMs(session, nowMs);

      let exercises = baseExercises;
      let workoutTitle = session?.title || 'Workout';
      let effortMultiplier = Number(session?.effortMultiplier) || 1.0;
      let workoutIntensity = Number(session?.intensityNumber) || 1.0;
      let workoutNotes = session?.notes ?? '';
      let startedAt = session?.startedAt || backup?.startedAt || null;
      let pausedAt = session?.startedAt ? (session?.pausedAt || null) : (backup?.pausedAt || null);
      let totalPausedSeconds = session?.startedAt
        ? (Number(session?.totalPausedSeconds) || 0)
        : (Number(backup?.totalPausedSeconds) || 0);
      let isPaused = session?.startedAt ? Boolean(session?.pausedAt) : Boolean(backup?.isPaused);

      let elapsedSeconds = 0;
      if (session?.startedAt) {
        elapsedSeconds = computeElapsedFromSession(session, nowMs + clockOffsetMs);
      } else if (startedAt) {
        elapsedSeconds = computeElapsedFromSession({ startedAt, pausedAt, totalPausedSeconds }, nowMs);
      } else if (backup && Number.isFinite(Number(backup.elapsedSeconds))) {
        const offlineDelta =
          !isPaused && backup.timestamp
            ? Math.max(0, Math.floor((nowMs - Number(backup.timestamp)) / 1000))
            : 0;
        elapsedSeconds = Math.max(0, Number(backup.elapsedSeconds) + offlineDelta);
      } else {
        elapsedSeconds = Number(session?.elapsedSeconds ?? session?.durationSeconds) || state.elapsedSeconds;
      }

      let revision = session?.revision || 1;

      const shouldRestoreBackup =
        backup &&
        Array.isArray(backup.exercises) &&
        backup.exercises.length > 0 &&
        (!session?.revision || !backup.revision || backup.revision >= revision);

      if (shouldRestoreBackup) {
        exercises = backup.exercises;
        if (backup.workoutTitle) workoutTitle = backup.workoutTitle;
        if (backup.effortMultiplier) effortMultiplier = backup.effortMultiplier;
        if (backup.workoutIntensity) workoutIntensity = backup.workoutIntensity;
        if (backup.workoutNotes !== undefined) workoutNotes = backup.workoutNotes;
        if (backup.revision) revision = Math.max(revision, backup.revision);
        if (!session?.startedAt && typeof backup.isPaused === 'boolean') {
          isPaused = backup.isPaused;
        }
      }

      return {
        ...state,
        workoutId: session?._id || session?.id || state.workoutId,
        routineId: session?.routineId ?? backup?.routineId ?? null,
        routineDayNumber: session?.routineDayNumber ?? backup?.routineDayNumber ?? null,
        workoutTitle,
        effortMultiplier,
        workoutIntensity,
        workoutNotes,
        startedAt,
        pausedAt,
        totalPausedSeconds,
        clockOffsetMs,
        timezone: session?.timezone || state.timezone,
        elapsedSeconds,
        isPaused,
        exercises,
        revision,
        workoutLoaded: true,
        workoutError: '',
        saveStatus: 'saved',
      };
    }

    case 'UPDATE_TITLE':
      return { ...state, workoutTitle: action.payload, isEditingTitle: false };

    case 'SET_EDITING_TITLE':
      return { ...state, isEditingTitle: Boolean(action.payload) };

    case 'UPDATE_NOTES':
      return { ...state, workoutNotes: action.payload };

    case 'SET_EFFORT':
      return { ...state, effortMultiplier: Number(action.payload) || 1.0 };

    case 'SET_INTENSITY':
      return { ...state, workoutIntensity: Number(action.payload) || 1.0 };

    case 'TICK_TIMER': {
      if (state.isPaused) return state;
      if (state.startedAt) {
        return {
          ...state,
          elapsedSeconds: computeElapsedFromSession(
            {
              startedAt: state.startedAt,
              pausedAt: state.pausedAt,
              totalPausedSeconds: state.totalPausedSeconds,
            },
            Date.now() + (state.clockOffsetMs || 0)
          ),
        };
      }
      return { ...state, elapsedSeconds: state.elapsedSeconds + 1 };
    }

    case 'TOGGLE_PAUSE':
      return { ...state, isPaused: !state.isPaused };

    case 'SET_PAUSED': {
      const nextPaused = Boolean(action.payload);
      if (nextPaused === state.isPaused) return state;
      if (nextPaused) {
        return { ...state, isPaused: true, pausedAt: new Date().toISOString() };
      }
      const extraPaused = state.pausedAt
        ? Math.max(0, Math.floor((Date.now() - new Date(state.pausedAt).getTime()) / 1000))
        : 0;
      return {
        ...state,
        isPaused: false,
        pausedAt: null,
        totalPausedSeconds: (state.totalPausedSeconds || 0) + extraPaused,
      };
    }

    case 'SYNC_TIMING_FROM_SERVER': {
      const s = action.payload;
      if (!s) return state;
      const nowMs = Date.now();
      const nextOffset =
        s.elapsedSeconds != null && s.startedAt && !s.pausedAt
          ? computeClockOffsetMs(s, nowMs)
          : state.clockOffsetMs || 0;
      return {
        ...state,
        startedAt: s.startedAt || state.startedAt,
        pausedAt: s.pausedAt || null,
        totalPausedSeconds: Number(s.totalPausedSeconds) || 0,
        clockOffsetMs: nextOffset,
        isPaused: Boolean(s.pausedAt),
        elapsedSeconds: computeElapsedFromSession(s, nowMs + nextOffset),
      };
    }

    case 'UPDATE_SET': {
      const { exerciseIndex, setIndex, field, value } = action.payload;
      const updatedExercises = state.exercises.map((exercise, eIdx) => {
        if (eIdx !== exerciseIndex) return exercise;
        const updatedSets = exercise.sets.map((set, sIdx) => {
          if (sIdx !== setIndex) return set;
          return { ...set, [field]: value };
        });
        return { ...exercise, sets: updatedSets };
      });
      return { ...state, exercises: updatedExercises };
    }

    case 'TOGGLE_SET_COMPLETE': {
      const { exerciseIndex, setIndex, autoFillFromGhost = false } = action.payload;
      const updatedExercises = state.exercises.map((exercise, eIdx) => {
        if (eIdx !== exerciseIndex) return exercise;
        const updatedSets = exercise.sets.map((set, sIdx) => {
          if (sIdx !== setIndex) return set;
          const nextCompleted = !set.isCompleted;
          let weightKg = set.weightKg;
          let reps = set.reps;

          // If autoFillFromGhost is enabled and values are 0, try to parse from ghost prev (e.g. "80kg × 8")
          if (autoFillFromGhost && nextCompleted && (!weightKg || !reps) && set.prev && set.prev !== '—') {
            const match = set.prev.match(/([\d.]+)\s*kg\s*[×x*]\s*(\d+)/i);
            if (match) {
              if (!weightKg) weightKg = parseFloat(match[1]);
              if (!reps) reps = parseInt(match[2], 10);
            }
          }

          return {
            ...set,
            weightKg,
            reps,
            isCompleted: nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : null,
          };
        });
        return { ...exercise, sets: updatedSets };
      });
      return { ...state, exercises: updatedExercises };
    }

    case 'ADD_SET': {
      const { exerciseIndex, defaultSet } = action.payload;
      const updatedExercises = state.exercises.map((exercise, eIdx) => {
        if (eIdx !== exerciseIndex) return exercise;
        const lastSet = exercise.sets[exercise.sets.length - 1];
        const newSetNumber = (exercise.sets.length || 0) + 1;
        const newSet = defaultSet || {
          id: generateClientSetId('set'),
          setNumber: newSetNumber,
          type: 'WORKING',
          prev: lastSet?.prev || '—',
          weightKg: lastSet?.weightKg || 0,
          reps: lastSet?.reps || 10,
          rpe: lastSet?.rpe || 8,
          laterality: exercise.laterality || 'BILATERAL',
          sidesMultiplier:
            exercise.laterality === 'UNILATERAL'
              ? (exercise.sidesMultiplier === 1 ? 1 : 2)
              : 1,
          isCompleted: false,
          completedAt: null,
        };
        return { ...exercise, sets: [...exercise.sets, newSet] };
      });
      return { ...state, exercises: updatedExercises };
    }

    case 'REMOVE_SET': {
      const { exerciseIndex, setIndex } = action.payload;
      const updatedExercises = state.exercises.map((exercise, eIdx) => {
        if (eIdx !== exerciseIndex) return exercise;
        const filteredSets = exercise.sets
          .filter((_, sIdx) => sIdx !== setIndex)
          .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
        return { ...exercise, sets: filteredSets };
      });
      return { ...state, exercises: updatedExercises };
    }

    case 'ADD_EXERCISE': {
      const { exercise, ghostPerformance } = action.payload;
      const newExerciseId = String(exercise._id || exercise.id);

      // Build default 3 sets, using ghost history if available
      const ghostSets = ghostPerformance?.sets || [];
      const defaultSets = [1, 2, 3].map((num, idx) => {
        const ghost = ghostSets[idx];
        const prevText = ghost ? `${ghost.weightKg}kg × ${ghost.repsCompleted}` : '—';
        return {
          id: generateClientSetId(`set-${idx + 1}`),
          setNumber: num,
          type: ghost?.setType || 'WORKING',
          prev: prevText,
          weightKg: ghost ? ghost.weightKg : 0,
          reps: ghost ? ghost.repsCompleted : 10,
          rpe: ghost ? (ghost.rpe || 8) : 8,
          isCompleted: false,
          completedAt: null,
        };
      });

      const laterality =
        String(exercise.laterality || '').toUpperCase() === 'UNILATERAL' ||
        /\b(single[- ]arm|one[- ]arm|single[- ]leg|one[- ]leg|unilateral|split squat|lunge|step[- ]up)\b/i.test(
          exercise.canonicalName || exercise.name || ''
        )
          ? 'UNILATERAL'
          : 'BILATERAL';
      const sidesMultiplier = laterality === 'UNILATERAL' ? 2 : 1;

      const newExercise = {
        id: newExerciseId,
        name: exercise.canonicalName || exercise.name || 'Exercise',
        exerciseCode: exercise.exerciseCode || '',
        equipment: exercise.equipmentRequired || exercise.equipment || 'BARBELL',
        equipmentRequired: exercise.equipmentRequired || exercise.equipment || '',
        movementPattern: exercise.movementPattern || '',
        exerciseType: exercise.exerciseType || '',
        mechanics: exercise.mechanics || '',
        force: exercise.force || '',
        primaryMuscle: exercise.primaryMuscle || '',
        secondaryMuscles: Array.isArray(exercise.secondaryMuscles) ? exercise.secondaryMuscles : [],
        targetMuscleGroups: Array.isArray(exercise.targetMuscleGroups) ? exercise.targetMuscleGroups : [],
        laterality,
        sidesMultiplier,
        imageDemoUrl: exercise.imageDemoUrl || null,
        videoDemoUrl: exercise.videoDemoUrl || null,
        coachingCues: Array.isArray(exercise.coachingCues) ? exercise.coachingCues : [],
        sets: defaultSets.map((s) => ({ ...s, laterality, sidesMultiplier })),
      };

      return {
        ...state,
        exercises: [...state.exercises, newExercise],
      };
    }

    case 'REMOVE_EXERCISE': {
      const { exerciseIndex } = action.payload;
      const updatedExercises = state.exercises.filter((_, idx) => idx !== exerciseIndex);
      return { ...state, exercises: updatedExercises };
    }

    case 'REORDER_EXERCISES': {
      const { fromIndex, toIndex } = action.payload;
      const exercises = [...state.exercises];
      const [moved] = exercises.splice(fromIndex, 1);
      exercises.splice(toIndex, 0, moved);
      return { ...state, exercises };
    }

    case 'TOGGLE_EXERCISE_SIDES': {
      const { exerciseIndex } = action.payload;
      const updatedExercises = state.exercises.map((ex, idx) => {
        if (idx !== exerciseIndex) return ex;
        if (String(ex.laterality || 'BILATERAL').toUpperCase() !== 'UNILATERAL') {
          return ex;
        }
        const nextSides = ex.sidesMultiplier === 2 ? 1 : 2;
        return {
          ...ex,
          laterality: 'UNILATERAL',
          sidesMultiplier: nextSides,
          sets: (ex.sets || []).map((s) => ({ ...s, laterality: 'UNILATERAL', sidesMultiplier: nextSides })),
        };
      });
      return { ...state, exercises: updatedExercises };
    }

    case 'APPLY_GHOST_PERFORMANCE': {
      const { exerciseId, ghostPerformance } = action.payload;
      if (!ghostPerformance?.sets?.length) return state;

      const updatedExercises = state.exercises.map((ex) => {
        if (String(ex.id) !== String(exerciseId)) return ex;
        const updatedSets = ex.sets.map((set, idx) => {
          const ghost = ghostPerformance.sets[idx];
          if (!ghost) return set;
          const prevStr = `${ghost.weightKg}kg × ${ghost.repsCompleted}`;
          return {
            ...set,
            prev: prevStr,
            weightKg: set.weightKg === 0 ? ghost.weightKg : set.weightKg,
            reps: set.reps === 0 ? ghost.repsCompleted : set.reps,
          };
        });
        return { ...ex, sets: updatedSets };
      });
      return { ...state, exercises: updatedExercises };
    }

    case 'SET_SAVE_STATUS':
      return {
        ...state,
        saveStatus: action.payload,
        lastSavedAt: action.payload === 'saved' ? Date.now() : state.lastSavedAt,
      };

    case 'SET_ERROR':
      return { ...state, workoutError: action.payload };

    case 'BUMP_REVISION':
      return { ...state, revision: (state.revision || 1) + 1 };

    case 'SET_REVISION':
      return { ...state, revision: action.payload };

    default:
      return state;
  }
}

export function useActiveWorkout(workoutId) {
  const [state, dispatch] = useReducer(activeWorkoutReducer, initialState);
  const saveTimeoutRef = useRef(null);
  const inFlightSyncPromiseRef = useRef(null);
  const autosaveCancelledRef = useRef(false);
  const isFirstRender = useRef(true);

  // Load active session from server and merge with any existing local backup
  useEffect(() => {
    let isMounted = true;
    async function loadSession() {
      if (!workoutId) return;
      try {
        let session = null;
        if (/^[a-f\d]{24}$/i.test(workoutId)) {
          const res = await workoutService.getById(workoutId);
          session = res?.data?.workout || res?.data || res?.workout || res;
        } else {
          const res = await workoutService.getActive();
          session = res?.data?.workout || res?.data || res?.workout || res;
        }

        if (!session) {
          throw new Error('Workout session not found on server.');
        }

        if (session.status && session.status !== 'IN_PROGRESS') {
          const terminalErr = new Error('This workout session is already completed or discarded.');
          terminalErr.isTerminalSession = true;
          throw terminalErr;
        }

        const backup = loadLocalBackup(session._id || workoutId);
        if (isMounted) {
          dispatch({
            type: 'INIT_WORKOUT',
            payload: { session, backup },
          });

          // Fetch ghost performance for all exercises asynchronously
          const exerciseList = session?.exercises?.length
            ? session.exercises
            : formatWorkoutExercises(session);
          for (const ex of exerciseList) {
            const exId = String(ex.exerciseId || ex.id);
            if (/^[a-f\d]{24}$/i.test(exId)) {
              exerciseService.getLastPerformance(exId)
                .then((perfRes) => {
                  const data = perfRes?.data || perfRes;
                  if (data?.sets?.length && isMounted) {
                    dispatch({
                      type: 'APPLY_GHOST_PERFORMANCE',
                      payload: { exerciseId: exId, ghostPerformance: data },
                    });
                  }
                })
                .catch(() => {
                  // Silently ignore ghost performance fetch errors
                });
            }
          }
        }
      } catch (err) {
        if (isMounted) {
          // Do not resurrect local backup if the server confirmed this session is already terminal
          const backup = err?.isTerminalSession ? null : loadLocalBackup(workoutId);
          if (backup) {
            dispatch({
              type: 'INIT_WORKOUT',
              payload: { session: { _id: workoutId }, backup },
            });
          } else {
            dispatch({
              type: 'SET_ERROR',
              payload: err?.message || 'Failed to load workout session.',
            });
          }
        }
      }
    }

    loadSession();
    return () => {
      isMounted = false;
    };
  }, [workoutId]);

  const {
    workoutLoaded,
    workoutId: activeWorkoutId,
    workoutTitle,
    effortMultiplier,
    workoutIntensity,
    workoutNotes,
    elapsedSeconds,
    isPaused,
    exercises,
    revision,
  } = state;

  const revisionRef = useRef(revision);
  useEffect(() => {
    revisionRef.current = revision;
  }, [revision]);

  const isPausedRef = useRef(isPaused);
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const hasHandledInitialLoadRef = useRef(false);
  useEffect(() => {
    hasHandledInitialLoadRef.current = false;
    autosaveCancelledRef.current = false;
  }, [activeWorkoutId]);

  const cancelPendingAutosave = useCallback(async () => {
    autosaveCancelledRef.current = true;
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    if (inFlightSyncPromiseRef.current) {
      try {
        await inFlightSyncPromiseRef.current;
      } catch {
        // Ignore in-flight autosave error when cancelling for completion/discard
      }
    }
  }, []);

  const resumeAutosave = useCallback(() => {
    autosaveCancelledRef.current = false;
  }, []);

  const elapsedSecondsRef = useRef(elapsedSeconds);
  useEffect(() => {
    elapsedSecondsRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  // Save to Zustand persisted workout store on content/pause changes (not every 1s timer tick)
  useEffect(() => {
    if (!workoutLoaded || !activeWorkoutId) return;
    saveLocalBackup(activeWorkoutId, {
      routineId: state.routineId,
      routineDayNumber: state.routineDayNumber,
      workoutTitle,
      effortMultiplier,
      workoutIntensity,
      workoutNotes,
      startedAt: state.startedAt,
      pausedAt: state.pausedAt,
      totalPausedSeconds: state.totalPausedSeconds,
      elapsedSeconds: elapsedSecondsRef.current,
      isPaused: state.isPaused,
      exercises,
      revision,
    });
  }, [
    workoutLoaded,
    activeWorkoutId,
    state.routineId,
    state.routineDayNumber,
    workoutTitle,
    effortMultiplier,
    workoutIntensity,
    workoutNotes,
    state.startedAt,
    state.pausedAt,
    state.totalPausedSeconds,
    state.isPaused,
    exercises,
    revision,
  ]);

  // Periodically sync timer progress (every 15s) and on tab hide so timer isn't lost without lagging every second
  useEffect(() => {
    if (!workoutLoaded || !activeWorkoutId) return undefined;
    const syncTimerBackup = () => {
      saveLocalBackup(activeWorkoutId, {
        routineId: state.routineId,
        routineDayNumber: state.routineDayNumber,
        workoutTitle,
        effortMultiplier,
        workoutIntensity,
        workoutNotes,
        startedAt: state.startedAt,
        pausedAt: state.pausedAt,
        totalPausedSeconds: state.totalPausedSeconds,
        elapsedSeconds: elapsedSecondsRef.current,
        isPaused: state.isPaused,
        exercises,
        revision,
      });
    };
    const intervalId = setInterval(syncTimerBackup, 15000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') syncTimerBackup();
      if (document.visibilityState === 'visible') dispatch({ type: 'TICK_TIMER' });
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', syncTimerBackup);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', syncTimerBackup);
    };
  }, [
    workoutLoaded,
    activeWorkoutId,
    state.routineId,
    state.routineDayNumber,
    workoutTitle,
    effortMultiplier,
    workoutIntensity,
    workoutNotes,
    state.startedAt,
    state.pausedAt,
    state.totalPausedSeconds,
    state.isPaused,
    exercises,
    revision,
  ]);

  // Debounced network autosave to backend
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!workoutLoaded || !activeWorkoutId || !/^[a-f\d]{24}$/i.test(activeWorkoutId)) {
      return;
    }
    if (!hasHandledInitialLoadRef.current) {
      hasHandledInitialLoadRef.current = true;
      return;
    }

    if (autosaveCancelledRef.current) {
      return;
    }

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      if (autosaveCancelledRef.current) return;
      const syncPromise = (async () => {
        dispatch({ type: 'SET_SAVE_STATUS', payload: 'saving' });
        try {
          const payload = getWorkoutSetPayload(exercises);
          const res = await workoutService.syncSets(activeWorkoutId, payload, revisionRef.current, {
            title: workoutTitle,
            notes: workoutNotes,
          });
          const serverRevision = res?.data?.workout?.revision || res?.workout?.revision;
          if (serverRevision) {
            dispatch({ type: 'SET_REVISION', payload: serverRevision });
          } else {
            dispatch({ type: 'BUMP_REVISION' });
          }
          dispatch({ type: 'SET_SAVE_STATUS', payload: 'saved' });
        } catch (err) {
          console.warn('Autosave sync failed:', err);
          if (err?.status === 409 && !autosaveCancelledRef.current) {
            try {
              const latestRes = await workoutService.getById(activeWorkoutId);
              const latestSession = latestRes?.data?.workout || latestRes?.data || latestRes?.workout || latestRes;
              if (latestSession?.revision) {
                dispatch({ type: 'SET_REVISION', payload: latestSession.revision });
              }
            } catch {
              // Keep error status if revision refresh also fails
            }
          }
          dispatch({ type: 'SET_SAVE_STATUS', payload: 'error' });
        }
      })();
      inFlightSyncPromiseRef.current = syncPromise;
      syncPromise.finally(() => {
        if (inFlightSyncPromiseRef.current === syncPromise) {
          inFlightSyncPromiseRef.current = null;
        }
      });
    }, 800);

    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [exercises, workoutTitle, workoutNotes, workoutLoaded, activeWorkoutId]);

  // Elapsed timer tick interval
  useEffect(() => {
    if (!state.workoutLoaded || state.isPaused) return;
    const interval = setInterval(() => {
      dispatch({ type: 'TICK_TIMER' });
    }, 1000);
    return () => clearInterval(interval);
  }, [state.workoutLoaded, state.isPaused]);

  // Action Creators
  const updateTitle = useCallback((title) => dispatch({ type: 'UPDATE_TITLE', payload: title }), []);
  const setEditingTitle = useCallback((isEditing) => dispatch({ type: 'SET_EDITING_TITLE', payload: isEditing }), []);
  const updateNotes = useCallback((notes) => dispatch({ type: 'UPDATE_NOTES', payload: notes }), []);
  const setEffort = useCallback((effort) => dispatch({ type: 'SET_EFFORT', payload: effort }), []);
  const setIntensity = useCallback((intensity) => dispatch({ type: 'SET_INTENSITY', payload: intensity }), []);
  const togglePause = useCallback(async () => {
    const nextPaused = !isPausedRef.current;
    dispatch({ type: 'SET_PAUSED', payload: nextPaused });
    if (activeWorkoutId && /^[a-f\d]{24}$/i.test(activeWorkoutId)) {
      try {
        const res = nextPaused
          ? await workoutService.pause(activeWorkoutId)
          : await workoutService.resume(activeWorkoutId);
        const serverSession = res?.data?.workout || res?.workout;
        if (serverSession) {
          dispatch({ type: 'SYNC_TIMING_FROM_SERVER', payload: serverSession });
        }
      } catch (err) {
        console.warn('Pause/resume sync failed:', err);
        dispatch({ type: 'SET_PAUSED', payload: !nextPaused });
      }
    }
  }, [activeWorkoutId]);
  
  const updateSet = useCallback((exerciseIndex, setIndex, field, value) => {
    dispatch({ type: 'UPDATE_SET', payload: { exerciseIndex, setIndex, field, value } });
  }, []);

  const toggleSetComplete = useCallback((exerciseIndex, setIndex, autoFillFromGhost = true) => {
    dispatch({ type: 'TOGGLE_SET_COMPLETE', payload: { exerciseIndex, setIndex, autoFillFromGhost } });
  }, []);

  const addSet = useCallback((exerciseIndex, defaultSet) => {
    dispatch({ type: 'ADD_SET', payload: { exerciseIndex, defaultSet } });
  }, []);

  const removeSet = useCallback((exerciseIndex, setIndex) => {
    dispatch({ type: 'REMOVE_SET', payload: { exerciseIndex, setIndex } });
  }, []);

  const addExercise = useCallback((exercise, ghostPerformance) => {
    dispatch({ type: 'ADD_EXERCISE', payload: { exercise, ghostPerformance } });
  }, []);

  const applyGhostPerformance = useCallback((exerciseId, ghostPerformance) => {
    dispatch({ type: 'APPLY_GHOST_PERFORMANCE', payload: { exerciseId, ghostPerformance } });
  }, []);

  const removeExercise = useCallback((exerciseIndex) => {
    dispatch({ type: 'REMOVE_EXERCISE', payload: { exerciseIndex } });
  }, []);

  const reorderExercises = useCallback((fromIndex, toIndex) => {
    dispatch({ type: 'REORDER_EXERCISES', payload: { fromIndex, toIndex } });
  }, []);

  const toggleExerciseSides = useCallback((exerciseIndex) => {
    dispatch({ type: 'TOGGLE_EXERCISE_SIDES', payload: { exerciseIndex } });
  }, []);

  const flushSync = useCallback(async () => {
    if (!activeWorkoutId || !/^[a-f\d]{24}$/i.test(activeWorkoutId)) return;
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    if (inFlightSyncPromiseRef.current) {
      try {
        await inFlightSyncPromiseRef.current;
      } catch {
        // Proceed with fresh sync
      }
    }
    dispatch({ type: 'SET_SAVE_STATUS', payload: 'saving' });
    try {
      const payload = getWorkoutSetPayload(exercises);
      const res = await workoutService.syncSets(activeWorkoutId, payload, revisionRef.current, {
        title: workoutTitle,
        notes: workoutNotes,
      });
      const serverRevision = res?.data?.workout?.revision || res?.workout?.revision;
      if (serverRevision) {
        dispatch({ type: 'SET_REVISION', payload: serverRevision });
      } else {
        dispatch({ type: 'BUMP_REVISION' });
      }
      dispatch({ type: 'SET_SAVE_STATUS', payload: 'saved' });
    } catch (err) {
      dispatch({ type: 'SET_SAVE_STATUS', payload: 'error' });
      throw err;
    }
  }, [activeWorkoutId, exercises, workoutTitle, workoutNotes]);

  const clearSessionBackup = useCallback(() => {
    if (state.workoutId) {
      clearLocalBackup(state.workoutId);
    }
  }, [state.workoutId]);

  return {
    state,
    dispatch,
    actions: {
      updateTitle,
      setEditingTitle,
      updateNotes,
      setEffort,
      setIntensity,
      togglePause,
      updateSet,
      toggleSetComplete,
      addSet,
      removeSet,
      addExercise,
      applyGhostPerformance,
      removeExercise,
      reorderExercises,
      toggleExerciseSides,
      clearSessionBackup,
      cancelPendingAutosave,
      resumeAutosave,
      flushSync,
    },
  };
}
