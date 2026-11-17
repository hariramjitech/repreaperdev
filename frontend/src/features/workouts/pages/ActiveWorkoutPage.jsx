import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { workoutService, exerciseService } from '../../../services/api';
import { DEFAULT_EXERCISES, EQUIPMENT_FILTERS } from '../../../constants/defaultExercises';
import {
  Clock,
  Dumbbell,
  Check,
  Plus,
  Trash2,
  Sparkles,
  Trophy,
  Flame,
  ArrowRight,
  Volume2,
  VolumeX,
  X,
  Search,
  Loader2
} from 'lucide-react';

function formatWorkoutExercises(session) {
  const groupedExercises = session?.exercises?.length
    ? session.exercises
    : (session?.sets || []).reduce((groups, set) => {
        const key = String(set.exerciseId);
        let exercise = groups.find((item) => item.id === key);
        if (!exercise) {
          exercise = {
            id: key,
            name: set.exerciseName || 'Exercise',
            sets: [],
          };
          groups.push(exercise);
        }
        exercise.sets.push(set);
        return groups;
      }, []);

  return groupedExercises.map((exercise) => ({
    id: String(exercise.exerciseId || exercise.id),
    name: exercise.exerciseName || exercise.name || 'Exercise',
    equipment: exercise.equipmentRequired || exercise.equipment || '—',
    movementPattern: exercise.movementPattern || '—',
    sets: (exercise.sets || []).map((set, index) => ({
      id: set.setId || set._id || `set-${index}-${Date.now()}`,
      setNumber: set.setNumber || index + 1,
      type: set.setType || 'WORKING',
      prev: '—',
      weightKg: Number(set.weightKg) || 0,
      reps: Number(set.repsCompleted ?? set.reps) || 0,
      rpe: Number(set.rpe) || 8,
      isCompleted: Boolean(set.isCompleted),
    })),
  }));
}

function getWorkoutSetPayload(exercises) {
  return exercises.flatMap((exercise) =>
    exercise.sets.map((set) => ({
      setId: set.id,
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      setNumber: set.setNumber,
      setType: set.type === 'WARMUP' ? 'WARMUP' : 'WORKING',
      weightKg: Number(set.weightKg) || 0,
      repsCompleted: Number(set.reps) || 0,
      rpe: Number(set.rpe) || 8,
      isCompleted: Boolean(set.isCompleted),
    }))
  );
}

export const ActiveWorkoutPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workoutId = searchParams.get('id') || 'active-session';

  // Workout state
  const [workoutTitle, setWorkoutTitle] = useState('Training Session');
  const [exercises, setExercises] = useState([]);
  const [workoutLoaded, setWorkoutLoaded] = useState(false);
  const [workoutError, setWorkoutError] = useState('');
  const [saveStatus, setSaveStatus] = useState('saved');
  const [isCompleting, setIsCompleting] = useState(false);
  const saveTimerRef = useRef(null);

  // Timer & Session state
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isFinishing, setIsFinishing] = useState(false);
  const [effortMultiplier, setEffortMultiplier] = useState(1.1); // 1.0 to 1.2
  const [workoutNotes, setWorkoutNotes] = useState('');

  // Rest Timer state
  const [restDuration] = useState(90);
  const [restRemaining, setRestRemaining] = useState(0);
  const [isRestActive, setIsRestActive] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Exercise Picker Modal
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const [availableExercises, setAvailableExercises] = useState(DEFAULT_EXERCISES);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState('ALL');

  // Celebration state
  const [celebration, setCelebration] = useState(null); // { xpEarned, level, rank, prCount }

  // Audio tone generator (Web Audio API)
  const playChime = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
      osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch {
      // AudioContext fallback
    }
  }, [soundEnabled]);

  // Session elapsed timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Rest countdown timer
  useEffect(() => {
    let restTimer = null;
    if (isRestActive && restRemaining > 0) {
      restTimer = setInterval(() => {
        setRestRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(restTimer);
            setIsRestActive(false);
            playChime();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (restTimer) clearInterval(restTimer);
    };
  }, [isRestActive, restRemaining, playChime]);

  // Load the selected session, or resume/create one when the route has no valid ID.
  useEffect(() => {
    let cancelled = false;
    async function loadActive() {
      try {
        const hasSessionId = /^[a-f\d]{24}$/i.test(workoutId);
        let response;
        if (hasSessionId) {
          response = await workoutService.getById(workoutId);
        } else {
          response = await workoutService.getActive();
          let session = response?.data?.workout || response?.workout;
          if (!session) {
            response = await workoutService.start({ title: 'Free Training Session' });
            session = response?.data?.workout || response?.workout;
          }
          if (session?._id) {
            navigate(`/workouts/active?id=${session._id}`, { replace: true });
            return;
          }
        }

        const session = response?.data?.workout || response?.workout || response?.data;
        if (!session) throw new Error('The active workout could not be loaded.');
        if (cancelled) return;

        setWorkoutTitle(session.title || 'Training Session');
        setWorkoutNotes(session.notes || '');
        setExercises(formatWorkoutExercises(session));
        if (session.startedAt) {
          setElapsedSeconds(Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000)));
        }
        setWorkoutLoaded(true);
      } catch (err) {
        if (!cancelled) {
          setWorkoutError(err?.message || 'Could not load the workout session.');
        }
      }
    }
    loadActive();
    return () => {
      cancelled = true;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [workoutId, navigate]);

  useEffect(() => {
    if (!workoutLoaded || !/^[a-f\d]{24}$/i.test(workoutId) || isCompleting) return undefined;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      setSaveStatus('saving');
      try {
        await workoutService.syncSets(workoutId, getWorkoutSetPayload(exercises));
        setSaveStatus('saved');
        setWorkoutError('');
      } catch (err) {
        setSaveStatus('error');
        setWorkoutError(`Autosave failed: ${err?.message || 'Please retry before ending the workout.'}`);
      }
    }, 500);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [workoutId, workoutLoaded, exercises, isCompleting]);

  // Calculate Net Volume
  const totalVolumeKg = exercises.reduce((acc, ex) => {
    return (
      acc +
      ex.sets.reduce((sAcc, s) => {
        return s.isCompleted ? sAcc + (Number(s.weightKg) || 0) * (Number(s.reps) || 0) : sAcc;
      }, 0)
    );
  }, 0);

  const completedSetsCount = exercises.reduce((acc, ex) => {
    return acc + ex.sets.filter((s) => s.isCompleted).length;
  }, 0);

  const updateSet = (exIndex, setIndex, updates) => {
    setExercises((previous) =>
      previous.map((exercise, index) =>
        index === exIndex
          ? {
              ...exercise,
              sets: exercise.sets.map((set, currentSetIndex) =>
                currentSetIndex === setIndex ? { ...set, ...updates } : set
              ),
            }
          : exercise
      )
    );
  };

  // Steppers handlers
  const handleWeightDelta = (exIndex, setIndex, delta) => {
    const targetSet = exercises[exIndex].sets[setIndex];
    const newWeight = Math.max(0, Math.min(500, (Number(targetSet.weightKg) || 0) + delta));
    updateSet(exIndex, setIndex, { weightKg: Math.round(newWeight * 10) / 10 });
  };

  const handleRepsDelta = (exIndex, setIndex, delta) => {
    const targetSet = exercises[exIndex].sets[setIndex];
    const newReps = Math.max(1, Math.min(100, (Number(targetSet.reps) || 0) + delta));
    updateSet(exIndex, setIndex, { reps: newReps });
  };

  const handleToggleSetComplete = (exIndex, setIndex) => {
    const willComplete = !exercises[exIndex].sets[setIndex].isCompleted;
    updateSet(exIndex, setIndex, { isCompleted: willComplete });
    if (willComplete) {
      setRestRemaining(restDuration);
      setIsRestActive(true);
    }
  };

  const handleAddSet = (exIndex) => {
    setExercises((previous) => previous.map((exercise, index) => {
      if (index !== exIndex) return exercise;
      const ex = exercise;
      const lastSet = ex.sets[ex.sets.length - 1];
      const newSetNumber = ex.sets.length + 1;
      const newSet = {
        id: `set-${Date.now()}-${newSetNumber}`,
        setNumber: newSetNumber,
        type: 'WORKING',
        prev: lastSet ? `${lastSet.weightKg} kg × ${lastSet.reps}` : '20 kg × 8',
        weightKg: lastSet ? lastSet.weightKg : 0,
        reps: lastSet ? lastSet.reps : 8,
        rpe: 8,
        isCompleted: false
      };
      return { ...exercise, sets: [...exercise.sets, newSet] };
    }));
  };

  const handleDeleteSet = (exIndex, setIndex) => {
    setExercises((previous) =>
      previous.map((exercise, index) =>
        index === exIndex
          ? { ...exercise, sets: exercise.sets.filter((_, currentIndex) => currentIndex !== setIndex) }
          : exercise
      )
    );
  };

  // Add exercise from catalog modal
  const handleOpenAddExercise = async () => {
    setIsAddExerciseOpen(true);
    try {
      const res = await exerciseService.list({ limit: 500 });
      const exList = res?.data?.exercises || res?.exercises || res?.data;
      if (Array.isArray(exList) && exList.length > 0) {
        setAvailableExercises(exList);
      } else {
        setAvailableExercises(DEFAULT_EXERCISES);
      }
    } catch {
      setAvailableExercises(DEFAULT_EXERCISES);
    }
  };

  const filteredAvailableExercises = useMemo(() => {
    return availableExercises.filter((ex) => {
      const name = (ex.canonicalName || ex.name || '').toLowerCase();
      const muscle = (ex.primaryMuscle || '').toLowerCase();
      const searchMatch = !exerciseSearch || name.includes(exerciseSearch.toLowerCase()) || muscle.includes(exerciseSearch.toLowerCase());
      
      const equip = (ex.equipmentRequired || ex.equipment || '').toUpperCase();
      const filter = equipmentFilter.toUpperCase();
      let equipMatch = filter === 'ALL' || equip.includes(filter);
      if (filter === 'DUMBBELLS' && equip.includes('DUMBBELL')) equipMatch = true;
      if (filter === 'CABLES' && equip.includes('CABLE')) equipMatch = true;
      if (filter === 'MACHINES' && equip.includes('MACHINE')) equipMatch = true;
      return searchMatch && equipMatch;
    });
  }, [availableExercises, exerciseSearch, equipmentFilter]);

  const handleSelectNewExercise = (ex) => {
    if (!ex._id) {
      setWorkoutError('This exercise is missing its database ID. Reload the exercise catalog and try again.');
      return;
    }
    const exName = ex.canonicalName || ex.name || 'New Exercise';
    const exEquip = ex.equipmentRequired || ex.equipment || 'BARBELL';
    const exPattern = ex.movementPattern || 'COMPOUND';
    setExercises((prev) => [
      ...prev,
      {
        id: ex._id,
        name: exName,
        equipment: exEquip,
        movementPattern: exPattern,
        sets: [
          { id: `set-${Date.now()}-1`, setNumber: 1, type: 'WORKING', prev: '—', weightKg: 0, reps: 10, rpe: 8, isCompleted: false },
          { id: `set-${Date.now()}-2`, setNumber: 2, type: 'WORKING', prev: '—', weightKg: 0, reps: 10, rpe: 8, isCompleted: false },
          { id: `set-${Date.now()}-3`, setNumber: 3, type: 'WORKING', prev: '—', weightKg: 0, reps: 10, rpe: 8.5, isCompleted: false }
        ]
      }
    ]);
    setIsAddExerciseOpen(false);
    setExerciseSearch('');
  };

  // Finish Workout Submission
  const handleFinishWorkout = async () => {
    if (!/^[a-f\d]{24}$/i.test(workoutId)) {
      setWorkoutError('Workout session is not ready to save. Reload this page and try again.');
      return;
    }

    setIsCompleting(true);
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    try {
      const res = await workoutService.complete(workoutId, {
        title: workoutTitle,
        perceivedRpe: effortMultiplier >= 1.2 ? 10 : effortMultiplier >= 1.1 ? 9 : 8,
        notes: workoutNotes,
        durationSeconds: elapsedSeconds,
        sets: getWorkoutSetPayload(exercises),
      });
      const backendResult = res?.data || res;
      if (!backendResult?.workout) {
        throw new Error('The server did not confirm the completed workout.');
      }

      setCelebration({
        xpEarned: backendResult.xpAwarded ?? 0,
        bloodEarned: backendResult?.bloodAwarded ?? 0,
        level: backendResult?.level,
        rank: backendResult?.rank,
        bloodLevel: backendResult?.bloodLevel,
        bloodRank: backendResult?.bloodRank,
        isXpMaxed: backendResult?.isXpMaxed || false,
        totalVolumeKg: backendResult.workout.totalVolumeKg ?? totalVolumeKg,
        completedSetsCount: backendResult.workout.totalSetsCount ?? completedSetsCount,
        durationMinutes: Math.max(1, Math.round(elapsedSeconds / 60)),
        prCount: backendResult?.prCount || 0,
      });
      setWorkoutError('');
      setIsFinishing(false);
    } catch (err) {
      setWorkoutError(err?.message || 'Could not save this workout. Your session is still open; please retry.');
    } finally {
      setIsCompleting(false);
    }
  };

  const formatTimer = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  if (!workoutLoaded) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-white flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-4">
          {workoutError ? (
            <>
              <p className="text-sm text-red-200" role="alert">{workoutError}</p>
              <button
                onClick={() => navigate('/workouts')}
                className="min-h-[44px] px-5 rounded-xl bg-[#E10600] text-xs font-bold uppercase"
              >
                Back to Workouts
              </button>
            </>
          ) : (
            <>
              <Loader2 className="w-8 h-8 animate-spin text-[#E10600] mx-auto" />
              <p className="text-sm text-[#A3A3A3]">Loading your saved workout...</p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white pb-32">
      {/* Sticky Top Timer Bar (Gym Floor Ergonomics) */}
      <div className="sticky top-16 z-40 bg-[#0B0B0B]/95 backdrop-blur-md border-b border-[#333333] px-4 py-3 shadow-xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            {/* Elapsed Time */}
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#E10600] animate-pulse" />
              <div>
                <div className="text-[10px] uppercase font-mono tracking-wider text-[#A3A3A3]">
                  Duration
                </div>
                <div className="text-xl font-bold font-mono tracking-wider text-white tabular-nums">
                  {formatTimer(elapsedSeconds)}
                </div>
              </div>
            </div>

            {/* Total Volume */}
            <div className="hidden sm:flex items-center gap-2 border-l border-[#333333] pl-6">
              <Dumbbell className="w-5 h-5 text-white/70" />
              <div>
                <div className="text-[10px] uppercase font-mono tracking-wider text-[#A3A3A3]">
                  Volume
                </div>
                <div className="text-xl font-bold font-mono text-white tabular-nums">
                  {totalVolumeKg.toLocaleString()} <span className="text-xs text-[#A3A3A3]">kg</span>
                </div>
              </div>
            </div>

            {/* Sets Count */}
            <div className="hidden md:flex items-center gap-2 border-l border-[#333333] pl-6">
              <Check className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="text-[10px] uppercase font-mono tracking-wider text-[#A3A3A3]">
                  Sets Done
                </div>
                <div className="text-xl font-bold font-mono text-white tabular-nums">
                  {completedSetsCount}
                </div>
              </div>
            </div>
          </div>

          {/* Finish Workout Action */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsFinishing(true)}
              className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C00500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/40 transition-transform active:scale-95 flex items-center gap-2"
            >
              <Trophy className="w-4 h-4 fill-white" />
              Finish Workout
            </button>
          </div>
        </div>
      </div>

      {workoutError && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 w-full">
          <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-sm text-red-200" role="alert">
            {workoutError}
          </div>
        </div>
      )}

      {/* Main Logger Workspace */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Title & Routine Info */}
        <div className="flex items-center justify-between border-b border-[#333333] pb-4">
          <input
            type="text"
            value={workoutTitle}
            onChange={(e) => setWorkoutTitle(e.target.value)}
            className="text-2xl font-bold font-brand tracking-tight bg-transparent text-white border-none focus:outline-none focus:ring-1 focus:ring-[#E10600] rounded px-1"
          />
          <span className="text-[11px] font-mono text-[#A3A3A3]" aria-live="polite">
            {!workoutLoaded ? 'Loading session…' : saveStatus === 'saving' ? 'Saving…' : saveStatus === 'error' ? 'Save failed' : 'Saved'}
          </span>
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-white"
            title={soundEnabled ? 'Disable Audio Chimes' : 'Enable Audio Chimes'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5 text-emerald-400" /> : <VolumeX className="w-5 h-5 text-[#A3A3A3]" />}
          </button>
        </div>

        {exercises.length === 0 && (
          <div className="rounded-2xl border border-[#333333] bg-[#1F1F1F] p-6 text-center">
            <p className="text-sm text-[#A3A3A3]">
              This workout has no exercises yet. Add movements from the exercise library to start logging sets.
            </p>
          </div>
        )}

        {/* Exercises List */}
        {exercises.map((ex, exIndex) => (
          <div
            key={ex.id || exIndex}
            className="bg-[#1F1F1F] border border-[#333333] rounded-2xl p-5 shadow-lg space-y-4"
          >
            {/* Exercise Header */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>{ex.name}</span>
                </h3>
                <div className="flex items-center gap-2 text-[11px] font-mono text-[#A3A3A3] uppercase mt-1">
                  <span className="px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#333333]">
                    {ex.equipment}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#333333]">
                    {ex.movementPattern}
                  </span>
                </div>
              </div>
            </div>

            {/* Set Table (Gym-Floor Ergonomics) */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#333333] text-[#A3A3A3] font-mono uppercase text-[11px]">
                    <th className="py-2 px-2 text-center w-12">SET</th>
                    <th className="py-2 px-3 text-left">PREV</th>
                    <th className="py-2 px-2 text-center w-36">KG</th>
                    <th className="py-2 px-2 text-center w-36">REPS</th>
                    <th className="py-2 px-2 text-center w-20">RPE</th>
                    <th className="py-2 px-2 text-center w-16">DONE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2A2A]">
                  {ex.sets.map((set, setIndex) => (
                    <tr
                      key={set.id || setIndex}
                      className={`transition-colors ${
                        set.isCompleted ? 'bg-emerald-950/20 text-emerald-200' : 'hover:bg-[#252525]'
                      }`}
                    >
                      {/* Set Number */}
                      <td className="py-3 px-2 text-center font-mono font-bold">
                        <span className="w-7 h-7 rounded-full bg-[#0B0B0B] border border-[#333333] inline-flex items-center justify-center text-xs text-white">
                          {set.setNumber}
                        </span>
                      </td>

                      {/* Prev Record */}
                      <td className="py-3 px-3 text-left font-mono text-[#A3A3A3] text-xs">
                        {set.prev || '—'}
                      </td>

                      {/* Weight Stepper (-2.5 / +2.5 kg) */}
                      <td className="py-3 px-2">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleWeightDelta(exIndex, setIndex, -2.5)}
                            className="min-h-[44px] min-w-[44px] rounded-lg bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] font-bold text-white flex items-center justify-center transition-colors"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            step="0.5"
                            value={set.weightKg}
                            onChange={(e) => updateSet(exIndex, setIndex, {
                              weightKg: Math.min(500, Math.max(0, parseFloat(e.target.value) || 0)),
                            })}
                            className="w-16 min-h-[44px] bg-[#0B0B0B] border border-[#333333] rounded-lg text-center font-mono text-base font-bold text-white focus:outline-none focus:border-[#E10600] tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => handleWeightDelta(exIndex, setIndex, 2.5)}
                            className="min-h-[44px] min-w-[44px] rounded-lg bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] font-bold text-white flex items-center justify-center transition-colors"
                          >
                            +
                          </button>
                        </div>
                      </td>

                      {/* Reps Stepper (-1 / +1 rep) */}
                      <td className="py-3 px-2">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleRepsDelta(exIndex, setIndex, -1)}
                            className="min-h-[44px] min-w-[44px] rounded-lg bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] font-bold text-white flex items-center justify-center transition-colors"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            value={set.reps}
                            onChange={(e) => updateSet(exIndex, setIndex, {
                              reps: Math.min(100, Math.max(1, parseInt(e.target.value, 10) || 1)),
                            })}
                            className="w-16 min-h-[44px] bg-[#0B0B0B] border border-[#333333] rounded-lg text-center font-mono text-base font-bold text-white focus:outline-none focus:border-[#E10600] tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => handleRepsDelta(exIndex, setIndex, 1)}
                            className="min-h-[44px] min-w-[44px] rounded-lg bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] font-bold text-white flex items-center justify-center transition-colors"
                          >
                            +
                          </button>
                        </div>
                      </td>

                      {/* RPE Selector */}
                      <td className="py-3 px-2 text-center">
                        <select
                          value={set.rpe || 8}
                          onChange={(e) => updateSet(exIndex, setIndex, {
                            rpe: parseFloat(e.target.value),
                          })}
                          className="min-h-[44px] bg-[#0B0B0B] border border-[#333333] rounded-lg px-2 text-xs font-mono text-white text-center focus:outline-none focus:border-[#E10600]"
                        >
                          <option value="6">6</option>
                          <option value="7">7</option>
                          <option value="7.5">7.5</option>
                          <option value="8">8</option>
                          <option value="8.5">8.5</option>
                          <option value="9">9</option>
                          <option value="9.5">9.5</option>
                          <option value="10">10</option>
                        </select>
                      </td>

                      {/* 48x48 Checkmark Button */}
                      <td className="py-3 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleSetComplete(exIndex, setIndex)}
                          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${
                            set.isCompleted
                              ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-900/50 scale-105'
                              : 'bg-[#0B0B0B] border border-[#333333] text-[#A3A3A3] hover:text-white hover:border-[#E10600]'
                          }`}
                        >
                          <Check className="w-6 h-6 stroke-[3]" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Exercise Footer: Add Set Button */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => handleAddSet(exIndex)}
                className="min-h-[44px] px-4 py-2 bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] rounded-xl text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4 text-[#E10600]" />
                Add Set
              </button>
              {ex.sets.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteSet(exIndex, ex.sets.length - 1)}
                  className="min-h-[44px] px-3 text-xs text-[#A3A3A3] hover:text-red-400 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Set
                </button>
              )}
            </div>
          </div>
        ))}

        {/* Add Exercise to Session Button */}
        <div className="pt-4">
          <button
            onClick={handleOpenAddExercise}
            className="w-full min-h-[52px] bg-[#1F1F1F] hover:bg-[#2A2A2A] border-2 border-dashed border-[#333333] hover:border-[#E10600] rounded-2xl text-xs font-bold uppercase tracking-wider text-white flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-5 h-5 text-[#E10600]" />
            Add Movement to Session
          </button>
        </div>
      </div>

      {/* Floating Rest Timer Bottom Sheet */}
      {isRestActive && (
        <div className="fixed bottom-0 inset-x-0 z-50 bg-[#1F1F1F] border-t-2 border-[#E10600] p-4 shadow-2xl backdrop-blur-md">
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative w-14 h-14 rounded-full bg-[#0B0B0B] border-2 border-emerald-500 flex items-center justify-center font-mono font-bold text-lg text-emerald-400 tabular-nums">
                {restRemaining}s
              </div>
              <div>
                <div className="text-xs uppercase font-mono font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#E10600]" />
                  Sanctuary Rest Interval
                </div>
                <div className="text-[11px] text-[#A3A3A3]">
                  Recovery heart rate stabilizing for next set
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setRestRemaining((prev) => prev + 30)}
                className="min-h-[44px] px-3.5 py-2 bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] rounded-lg text-xs font-mono font-bold text-white transition-colors"
              >
                +30s
              </button>
              <button
                onClick={() => setIsRestActive(false)}
                className="min-h-[44px] px-4 py-2 bg-[#E10600] hover:bg-[#C00500] rounded-lg text-xs font-bold uppercase text-white shadow-md transition-colors"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Exercise Modal */}
      {isAddExerciseOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1F1F1F] border border-[#333333] rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 border-b border-[#333333] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Dumbbell className="w-5 h-5 text-[#E10600]" />
                <h3 className="text-base font-bold text-white font-brand">Add Exercise to Session</h3>
              </div>
              <button
                onClick={() => {
                  setIsAddExerciseOpen(false);
                  setExerciseSearch('');
                }}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Filter Bar */}
            <div className="p-4 border-b border-[#2A2A2A] space-y-3 bg-[#151515]">
              <div className="relative">
                <Search className="w-4 h-4 text-[#A3A3A3] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exerciseSearch}
                  onChange={(e) => setExerciseSearch(e.target.value)}
                  placeholder="Search exercise by name or muscle (e.g. Squat, Chest)..."
                  className="w-full pl-9 pr-4 py-2 bg-[#0B0B0B] border border-[#333333] focus:border-[#E10600] rounded-lg text-xs text-white placeholder-[#737373] outline-none transition-colors"
                />
                {exerciseSearch && (
                  <button
                    onClick={() => setExerciseSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#A3A3A3] hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Equipment Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                {EQUIPMENT_FILTERS.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setEquipmentFilter(cat)}
                    className={`min-h-[32px] px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider shrink-0 transition-colors ${
                      equipmentFilter === cat
                        ? 'bg-[#E10600] text-white shadow-sm shadow-red-950'
                        : 'bg-[#222222] text-[#A3A3A3] hover:text-white border border-[#333333]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Exercise List */}
            <div className="p-3 overflow-y-auto divide-y divide-[#2A2A2A] flex-1 max-h-[50vh]">
              {filteredAvailableExercises.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#A3A3A3] space-y-2">
                  <p>No exercises matching "{exerciseSearch}"</p>
                  <button
                    onClick={() => {
                      setExerciseSearch('');
                      setEquipmentFilter('ALL');
                    }}
                    className="text-[#E10600] font-semibold hover:underline"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                filteredAvailableExercises.map((ex) => {
                  const exName = ex.canonicalName || ex.name || 'Exercise';
                  const equip = ex.equipmentRequired || ex.equipment || 'BARBELL';
                  const muscle = ex.primaryMuscle || ex.movementPattern || 'STRENGTH';
                  return (
                    <div
                      key={ex._id || exName}
                      onClick={() => handleSelectNewExercise(ex)}
                      className="py-3 px-3 flex items-center justify-between hover:bg-[#2A2A2A] rounded-xl cursor-pointer transition-colors group"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white group-hover:text-[#E10600] transition-colors">
                          {exName}
                        </div>
                        <div className="text-[11px] font-mono text-[#A3A3A3] flex items-center gap-2 mt-0.5">
                          <span className="px-1.5 py-0.5 rounded bg-[#111111] border border-[#333333] text-[10px] text-zinc-300">
                            {equip}
                          </span>
                          <span>{muscle}</span>
                        </div>
                      </div>
                      <div className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#E10600] group-hover:scale-110 transition-transform">
                        <Plus className="w-5 h-5" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Finish Workout Dialog Modal */}
      {isFinishing && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1F1F1F] border border-[#333333] rounded-2xl w-full max-w-md p-6 space-y-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <Trophy className="w-6 h-6 text-[#E10600]" />
              <h2 className="text-xl font-bold text-white font-brand">Conclude Battle Session</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] block mb-2">
                  Subjective Effort Multiplier (RPE)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Moderate', mult: 1.0, desc: 'RPE 7-8' },
                    { label: 'High', mult: 1.1, desc: 'RPE 8-9' },
                    { label: 'Max Effort', mult: 1.2, desc: 'RPE 10' }
                  ].map((tier) => (
                    <button
                      key={tier.mult}
                      type="button"
                      onClick={() => setEffortMultiplier(tier.mult)}
                      className={`min-h-[44px] p-2.5 rounded-xl border text-center transition-all ${
                        effortMultiplier === tier.mult
                          ? 'border-[#E10600] bg-red-950/30 text-white'
                          : 'border-[#333333] bg-[#0B0B0B] text-[#A3A3A3] hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-bold">{tier.label}</div>
                      <div className="text-[10px] font-mono text-[#A3A3A3]">{tier.mult}x XP</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] block mb-2">
                  Session Notes (Optional)
                </label>
                <textarea
                  rows="3"
                  placeholder="Form felt crisp on bench; locked out final double cleanly..."
                  value={workoutNotes}
                  onChange={(e) => setWorkoutNotes(e.target.value)}
                  className="w-full bg-[#0B0B0B] border border-[#333333] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3 flex justify-between text-xs font-mono">
                <span className="text-[#A3A3A3]">Accumulated Volume:</span>
                <span className="text-white font-bold">{totalVolumeKg.toLocaleString()} kg</span>
              </div>
              {completedSetsCount === 0 && (
                <p className="text-xs text-amber-300">
                  No sets are marked complete. The workout will be recorded with no training volume or workout XP.
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsFinishing(false)}
                className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] rounded-xl text-xs font-semibold uppercase text-white"
              >
                Back to Session
              </button>
              <button
                type="button"
                onClick={handleFinishWorkout}
                disabled={isCompleting}
                className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C00500] disabled:opacity-60 rounded-xl text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-red-950/40"
              >
                {isCompleting ? 'Saving Workout…' : 'Save & End Workout'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PG-23: Celebration Modal */}
      {celebration && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-[#1F1F1F] border-2 border-[#E10600] rounded-3xl w-full max-w-lg p-8 text-center space-y-6 shadow-2xl relative overflow-hidden">
            {/* Ambient Red Glow */}
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#E10600]/20 rounded-full blur-3xl pointer-events-none" />

            <div className="w-20 h-20 mx-auto rounded-full bg-[#E10600]/10 border-2 border-[#E10600] flex items-center justify-center animate-bounce">
              <Flame className="w-10 h-10 text-[#E10600]" />
            </div>

            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-[#E10600] font-bold">
                Session Complete • Iron Reaped
              </div>
              <h2 className="text-3xl font-brand font-black text-white mt-1">
                VICTORY ASCENSION
              </h2>
            </div>

            {/* Total XP Big Callout */}
            <div className="bg-[#0B0B0B] border border-[#333333] rounded-2xl p-6">
              <div className="text-4xl font-mono font-black text-white tracking-tight">
                +{celebration.xpEarned} <span className="text-xl text-[#E10600]">XP</span>
              </div>
              <div className="text-xs text-[#A3A3A3] mt-2 flex justify-center gap-4 font-mono">
                <span>Calculated from completed sets</span>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
                <div className="text-xs text-[#A3A3A3]">Volume</div>
                <div className="text-sm font-bold font-mono text-white mt-0.5">
                  {celebration.totalVolumeKg.toLocaleString()} kg
                </div>
              </div>
              <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
                <div className="text-xs text-[#A3A3A3]">Duration</div>
                <div className="text-sm font-bold font-mono text-white mt-0.5">
                  {celebration.durationMinutes}m
                </div>
              </div>
              <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
                <div className="text-xs text-[#A3A3A3]">Sets Done</div>
                <div className="text-sm font-bold font-mono text-white mt-0.5">
                  {celebration.completedSetsCount}
                </div>
              </div>
            </div>

            {/* CTA actions */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => navigate(`/workouts/${workoutId}`)}
                className="w-full min-h-[48px] bg-[#E10600] hover:bg-[#C00500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 flex items-center justify-center gap-2"
              >
                View Workout Summary
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActiveWorkoutPage;
