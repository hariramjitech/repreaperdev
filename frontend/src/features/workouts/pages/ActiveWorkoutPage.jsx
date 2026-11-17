import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { workoutService, exerciseService } from '../../../services/api';
import { EQUIPMENT_FILTERS } from '../../../constants/equipmentFilters';
import { formatNumber, formatKg } from '../../../utils/formatters';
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
  Loader2,
  CheckCircle2,
  Edit2,
  Zap,
  RotateCcw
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
    equipment: exercise.equipmentRequired || exercise.equipment || 'BARBELL',
    movementPattern: exercise.movementPattern || 'COMPOUND',
    sets: (exercise.sets || []).map((set, index) => ({
      id: set.setId || set._id || `set-${index}-${Date.now()}`,
      setNumber: set.setNumber || index + 1,
      type: set.setType || 'WORKING',
      prev: set.prev || '—',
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

// Quick Staple Movements for 1-Tap Ingestion
const QUICK_STAPLES = [
  { name: 'Barbell Bench Press', equipment: 'BARBELL', pattern: 'PUSH_HORIZONTAL' },
  { name: 'Barbell Back Squat', equipment: 'BARBELL', pattern: 'SQUAT' },
  { name: 'Conventional Deadlift', equipment: 'BARBELL', pattern: 'HINGE' },
  { name: 'Standing Overhead Press', equipment: 'BARBELL', pattern: 'PUSH_VERTICAL' },
  { name: 'Weighted Pull-Up', equipment: 'BODYWEIGHT', pattern: 'PULL_VERTICAL' }
];

export const ActiveWorkoutPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workoutId = searchParams.get('id') || 'active-session';

  // Workout state
  const [workoutTitle, setWorkoutTitle] = useState('Crucible Session');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [exercises, setExercises] = useState([]);
  const [workoutLoaded, setWorkoutLoaded] = useState(false);
  const [workoutError, setWorkoutError] = useState('');
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'saving' | 'error'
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
  const [availableExercises, setAvailableExercises] = useState([]);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState('ALL');

  // Celebration state
  const [celebration, setCelebration] = useState(null);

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
            response = await workoutService.start({ title: 'Crucible Session' });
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

        setWorkoutTitle(session.title || 'Crucible Session');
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

  // Autosave sets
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
        setWorkoutError(`Autosave: ${err?.message || 'Changes waiting to sync.'}`);
      }
    }, 600);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [workoutId, workoutLoaded, exercises, isCompleting]);

  // Discard / Delete Session Handler
  const handleDiscardActiveWorkout = async () => {
    if (
      !window.confirm(
        `Discard this active session "${workoutTitle}"? All recorded sets will be permanently deleted.`
      )
    ) {
      return;
    }
    try {
      if (/^[a-f\d]{24}$/i.test(workoutId)) {
        await workoutService.delete(workoutId);
      }
      navigate('/workouts', { replace: true });
    } catch (err) {
      setWorkoutError(err?.message || 'Could not discard workout.');
    }
  };

  // Calculate Net Volume & Completed Sets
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

  const totalSetsCount = exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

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

  // Stepper handlers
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

  const handleDeleteExercise = (exIndex) => {
    setExercises((previous) => previous.filter((_, idx) => idx !== exIndex));
  };

  // Add exercise from catalog modal
  const handleOpenAddExercise = async () => {
    setIsAddExerciseOpen(true);
    setAvailableExercises([]);
    try {
      const res = await exerciseService.list({ limit: 500 });
      const exList = res?.data?.exercises || res?.exercises || res?.data;
      if (!Array.isArray(exList)) {
        throw new Error('The server returned an invalid exercise catalogue.');
      }
      setAvailableExercises(exList);
    } catch (err) {
      setWorkoutError(err?.message || 'Unable to load the exercise catalogue.');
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
    const exId = ex._id || `ex-${Date.now()}`;
    const exName = ex.canonicalName || ex.name || 'New Exercise';
    const exEquip = ex.equipmentRequired || ex.equipment || 'BARBELL';
    const exPattern = ex.movementPattern || 'COMPOUND';
    setExercises((prev) => [
      ...prev,
      {
        id: exId,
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
                className="min-h-[44px] px-5 rounded-xl bg-[#E10600] text-xs font-bold uppercase cursor-pointer"
              >
                Back to Workouts
              </button>
            </>
          ) : (
            <>
              <Loader2 className="w-8 h-8 animate-spin text-[#E10600] mx-auto" />
              <p className="text-sm text-neutral-400 font-mono">Igniting Crucible Session...</p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white pb-36 font-sans select-none">
      
      {/* ── STICKY GYM FLOOR HUD (Tactile, High-Utility Top Bar) ── */}
      <header className="sticky top-16 z-30 bg-[#0B0B0B]/95 backdrop-blur-xl border-b border-white/[0.08] px-3.5 sm:px-6 py-2.5 shadow-2xl">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          
          {/* Left: Telemetry Meters (Duration, Volume, Sets) */}
          <div className="flex items-center gap-3 sm:gap-6">
            {/* Live Clock Timer */}
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E10600] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E10600]" />
              </span>
              <div>
                <div className="text-[9px] uppercase font-mono tracking-wider text-neutral-400">
                  Duration
                </div>
                <div className="text-sm sm:text-base font-bold font-mono text-white tabular-nums">
                  {formatTimer(elapsedSeconds)}
                </div>
              </div>
            </div>

            {/* Total Volume */}
            <div className="flex items-center gap-2 border-l border-white/[0.08] pl-3 sm:pl-6">
              <Dumbbell className="w-4 h-4 text-neutral-400 shrink-0" />
              <div>
                <div className="text-[9px] uppercase font-mono tracking-wider text-neutral-400">
                  Volume
                </div>
                <div className="text-sm sm:text-base font-bold font-mono text-white tabular-nums">
                  {formatNumber(totalVolumeKg)} <span className="text-[10px] text-neutral-400">kg</span>
                </div>
              </div>
            </div>

            {/* Sets Progress */}
            <div className="hidden xs:flex items-center gap-2 border-l border-white/[0.08] pl-3 sm:pl-6">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="text-[9px] uppercase font-mono tracking-wider text-neutral-400">
                  Sets Done
                </div>
                <div className="text-sm sm:text-base font-bold font-mono text-white tabular-nums">
                  {completedSetsCount} / {totalSetsCount}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Quick Finish & Discard */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleDiscardActiveWorkout}
              title="Discard Workout"
              aria-label="Discard Workout Session"
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-[#141414] hover:bg-red-950/40 border border-white/10 hover:border-red-500/40 text-neutral-400 hover:text-red-400 transition-all flex items-center justify-center cursor-pointer active:scale-95"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsFinishing(true)}
              className="min-h-[40px] px-4 sm:px-5 rounded-xl bg-gradient-to-r from-[#E10600] to-[#B80500] hover:from-[#F00E07] hover:to-[#D00500] text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/60 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer border border-red-500/30"
            >
              <Trophy className="w-3.5 h-3.5 fill-white" />
              <span>Finish</span>
            </button>
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {workoutError && (
        <div className="max-w-4xl mx-auto px-3.5 sm:px-6 pt-3 w-full">
          <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs sm:text-sm text-red-200 flex items-center justify-between" role="alert">
            <span>{workoutError}</span>
            <button onClick={() => setWorkoutError('')} className="text-xs uppercase font-bold text-red-300 ml-2">Dismiss</button>
          </div>
        </div>
      )}

      {/* ── WORKSPACE CONTENT ── */}
      <main className="max-w-4xl mx-auto px-3.5 sm:px-6 pt-5 space-y-6">
        
        {/* Workout Header Info */}
        <div className="bg-[#141414] border border-white/[0.08] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              {isEditingTitle ? (
                <input
                  type="text"
                  autoFocus
                  value={workoutTitle}
                  onChange={(e) => setWorkoutTitle(e.target.value)}
                  onBlur={() => setIsEditingTitle(false)}
                  onKeyDown={(e) => e.key === 'Enter' && setIsEditingTitle(false)}
                  className="bg-[#0B0B0B] border border-[#E10600] rounded-lg px-2.5 py-1 text-base sm:text-lg font-bold font-brand text-white focus:outline-none w-full max-w-sm"
                />
              ) : (
                <div className="flex items-center gap-2 group cursor-pointer" onClick={() => setIsEditingTitle(true)}>
                  <h1 className="text-base sm:text-xl font-bold font-brand tracking-wide text-white group-hover:text-red-400 transition-colors">
                    {workoutTitle}
                  </h1>
                  <Edit2 className="w-3.5 h-3.5 text-neutral-500 group-hover:text-white transition-colors" />
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-neutral-400">
              <span>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${saveStatus === 'saved' ? 'bg-emerald-400' : saveStatus === 'saving' ? 'bg-amber-400 animate-ping' : 'bg-red-400'}`} />
                <span className="text-[11px]">
                  {saveStatus === 'saving' ? 'Syncing...' : saveStatus === 'error' ? 'Sync Failed' : 'Saved to Ledger'}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? 'Audio Chimes Enabled' : 'Audio Chimes Muted'}
              className="min-h-[38px] px-3 rounded-xl bg-[#0B0B0B] border border-white/10 hover:border-white/30 text-xs font-mono text-neutral-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-neutral-500" />}
              <span className="text-[11px]">{soundEnabled ? 'Audio On' : 'Muted'}</span>
            </button>
          </div>
        </div>

        {/* ── EMPTY STATE: INSPIRING CRUCIBLE HERO ── */}
        {exercises.length === 0 && (
          <div className="rounded-3xl border border-white/[0.08] bg-[#141414] p-8 sm:p-12 text-center relative overflow-hidden shadow-2xl">
            {/* Background Ambient Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-[#E10600]/10 rounded-full blur-[100px] pointer-events-none" />

            <div className="w-16 h-16 rounded-2xl bg-[#1F1F1F] border border-white/10 mx-auto flex items-center justify-center text-[#E10600] mb-4 shadow-lg shadow-red-950/40">
              <Dumbbell className="w-8 h-8" />
            </div>

            <h2 className="font-brand text-xl sm:text-2xl font-bold text-white tracking-wide">
              The Crucible Awaits
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 max-w-md mx-auto mt-2 leading-relaxed">
              No movements loaded yet. Select exercises from the 150+ Codex or tap a staple below to start harvesting iron volume.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={handleOpenAddExercise}
                className="w-full sm:w-auto min-h-[48px] px-6 py-3 bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/60 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Movement</span>
              </button>
            </div>

            {/* Quick Staples 1-Tap Ingestion */}
            <div className="mt-8 pt-6 border-t border-white/[0.08]">
              <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-3">
                Quick-Start Staple Movements
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {QUICK_STAPLES.map((staple) => (
                  <button
                    key={staple.name}
                    onClick={() => handleSelectNewExercise({ canonicalName: staple.name, equipmentRequired: staple.equipment, movementPattern: staple.pattern, _id: `quick-${staple.name.replace(/\s+/g, '-').toLowerCase()}` })}
                    className="px-3 py-1.5 rounded-lg bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-white/10 hover:border-red-500/50 text-xs font-medium text-neutral-300 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Plus className="w-3 h-3 text-[#E10600]" />
                    <span>{staple.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── EXERCISE CARDS & SET LOGGING TABLES ── */}
        <div className="space-y-5">
          {exercises.map((ex, exIndex) => (
            <div
              key={ex.id || exIndex}
              className="bg-[#141414] border border-white/[0.08] rounded-2xl p-4 sm:p-5 shadow-xl space-y-4"
            >
              {/* Exercise Card Header */}
              <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#E10600]" />
                    <h3 className="text-base sm:text-lg font-bold text-white tracking-wide">
                      {ex.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono text-neutral-400 uppercase mt-1">
                    <span className="px-2 py-0.5 rounded bg-[#0B0B0B] border border-white/10">
                      {ex.equipment}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#0B0B0B] border border-white/10">
                      {ex.movementPattern}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleDeleteExercise(exIndex)}
                  title="Remove Movement"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center text-neutral-500 hover:text-red-400 hover:bg-[#1F1F1F] rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Set Table (Gym Floor Ergonomics) */}
              <div className="overflow-x-auto -mx-1 sm:mx-0">
                <table className="w-full text-left text-xs min-w-[420px]">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-neutral-400 font-mono uppercase text-[10px]">
                      <th className="py-2 px-2 text-center w-12">SET</th>
                      <th className="py-2 px-3 text-left w-24">PREV</th>
                      <th className="py-2 px-2 text-center">LOAD (KG)</th>
                      <th className="py-2 px-2 text-center">REPS</th>
                      <th className="py-2 px-2 text-center w-16">RPE</th>
                      <th className="py-2 px-2 text-center w-16">LOG</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {ex.sets.map((set, setIndex) => (
                      <tr
                        key={set.id || setIndex}
                        className={`transition-colors ${
                          set.isCompleted ? 'bg-emerald-950/20 text-emerald-200' : 'hover:bg-[#1A1A1A]'
                        }`}
                      >
                        {/* Set Number */}
                        <td className="py-3 px-2 text-center font-mono font-bold">
                          <span
                            className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-xs ${
                              set.isCompleted
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                                : 'bg-[#0B0B0B] border border-white/10 text-white'
                            }`}
                          >
                            {set.setNumber}
                          </span>
                        </td>

                        {/* Prev Record */}
                        <td className="py-3 px-3 text-left font-mono text-neutral-400 text-xs truncate max-w-[100px]">
                          {set.prev || '—'}
                        </td>

                        {/* Weight Stepper */}
                        <td className="py-3 px-2">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleWeightDelta(exIndex, setIndex, -2.5)}
                              className="w-8 h-9 rounded-lg bg-[#0B0B0B] hover:bg-[#222222] border border-white/10 font-bold text-white flex items-center justify-center transition-colors cursor-pointer active:scale-90"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              step="0.5"
                              value={set.weightKg}
                              onChange={(e) =>
                                updateSet(exIndex, setIndex, {
                                  weightKg: Math.min(500, Math.max(0, parseFloat(e.target.value) || 0)),
                                })
                              }
                              className="w-16 h-9 bg-[#0B0B0B] border border-white/10 focus:border-[#E10600] rounded-lg text-center font-mono text-sm font-bold text-white focus:outline-none tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => handleWeightDelta(exIndex, setIndex, 2.5)}
                              className="w-8 h-9 rounded-lg bg-[#0B0B0B] hover:bg-[#222222] border border-white/10 font-bold text-white flex items-center justify-center transition-colors cursor-pointer active:scale-90"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* Reps Stepper */}
                        <td className="py-3 px-2">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleRepsDelta(exIndex, setIndex, -1)}
                              className="w-8 h-9 rounded-lg bg-[#0B0B0B] hover:bg-[#222222] border border-white/10 font-bold text-white flex items-center justify-center transition-colors cursor-pointer active:scale-90"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              value={set.reps}
                              onChange={(e) =>
                                updateSet(exIndex, setIndex, {
                                  reps: Math.min(100, Math.max(1, parseInt(e.target.value, 10) || 1)),
                                })
                              }
                              className="w-14 h-9 bg-[#0B0B0B] border border-white/10 focus:border-[#E10600] rounded-lg text-center font-mono text-sm font-bold text-white focus:outline-none tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => handleRepsDelta(exIndex, setIndex, 1)}
                              className="w-8 h-9 rounded-lg bg-[#0B0B0B] hover:bg-[#222222] border border-white/10 font-bold text-white flex items-center justify-center transition-colors cursor-pointer active:scale-90"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* RPE Selector */}
                        <td className="py-3 px-2 text-center">
                          <select
                            value={set.rpe || 8}
                            onChange={(e) =>
                              updateSet(exIndex, setIndex, {
                                rpe: parseFloat(e.target.value),
                              })
                            }
                            className="h-9 bg-[#0B0B0B] border border-white/10 focus:border-[#E10600] rounded-lg px-1.5 text-xs font-mono text-white text-center focus:outline-none cursor-pointer"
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

                        {/* 44x44 Checkmark Button */}
                        <td className="py-3 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleSetComplete(exIndex, setIndex)}
                            aria-label={`Mark Set ${set.setNumber} Complete`}
                            className={`w-11 h-11 rounded-xl mx-auto flex items-center justify-center transition-all cursor-pointer ${
                              set.isCompleted
                                ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-950/80 scale-105'
                                : 'bg-[#0B0B0B] border border-white/10 text-neutral-400 hover:text-white hover:border-[#E10600] active:scale-90'
                            }`}
                          >
                            <Check className={`w-5 h-5 ${set.isCompleted ? 'stroke-[3]' : 'stroke-2'}`} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Exercise Footer: Add Set / Remove Set */}
              <div className="flex items-center justify-between pt-2 border-t border-white/[0.04]">
                <button
                  type="button"
                  onClick={() => handleAddSet(exIndex)}
                  className="min-h-[40px] px-3.5 py-1.5 bg-[#1F1F1F] hover:bg-[#292929] border border-white/10 rounded-xl text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5 text-[#E10600]" />
                  <span>Add Set</span>
                </button>
                {ex.sets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSet(exIndex, ex.sets.length - 1)}
                    className="min-h-[40px] px-3 text-xs text-neutral-400 hover:text-red-400 flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Set</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* ── THUMB ZONE ACTION BAR: ADD MOVEMENT ── */}
        <div className="pt-2">
          <button
            onClick={handleOpenAddExercise}
            className="w-full min-h-[52px] bg-[#141414] hover:bg-[#1C1C1C] border border-dashed border-white/20 hover:border-[#E10600] rounded-2xl text-xs font-bold uppercase tracking-wider text-white flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg active:scale-[0.99]"
          >
            <Plus className="w-4 h-4 text-[#E10600]" />
            <span>Add Movement to Session</span>
          </button>
        </div>
      </main>

      {/* ── FLOATING REST TIMER DRAWER ── */}
      {isRestActive && (
        <aside
          aria-label="Rest Timer Interval"
          className="fixed bottom-0 inset-x-0 z-50 bg-[#121212]/95 border-t-2 border-[#E10600] p-4 shadow-2xl backdrop-blur-2xl animate-in slide-in-from-bottom-4 duration-200"
        >
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="relative w-12 h-12 rounded-full bg-[#0B0B0B] border-2 border-emerald-500 flex items-center justify-center font-mono font-bold text-base text-emerald-400 tabular-nums shadow-lg shadow-emerald-950/50">
                {restRemaining}s
              </div>
              <div>
                <div className="text-xs uppercase font-mono font-semibold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#E10600]" />
                  <span>Sanctuary Rest Interval</span>
                </div>
                <div className="text-[11px] text-neutral-400">
                  Recovery heart rate stabilizing for next set
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setRestRemaining((prev) => prev + 30)}
                className="min-h-[44px] px-3.5 py-2 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-white/10 rounded-xl text-xs font-mono font-bold text-white transition-colors cursor-pointer active:scale-95"
              >
                +30s
              </button>
              <button
                onClick={() => setIsRestActive(false)}
                className="min-h-[44px] px-4 py-2 bg-[#E10600] hover:bg-[#C00500] rounded-xl text-xs font-bold uppercase text-white shadow-md shadow-red-950 transition-colors cursor-pointer active:scale-95"
              >
                Skip
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* ── ADD EXERCISE MODAL ── */}
      {isAddExerciseOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3.5 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-white/10 rounded-3xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Dumbbell className="w-5 h-5 text-[#E10600]" />
                <h3 className="text-base font-bold text-white font-brand">Add Exercise to Session</h3>
              </div>
              <button
                onClick={() => {
                  setIsAddExerciseOpen(false);
                  setExerciseSearch('');
                }}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Filter Bar */}
            <div className="p-4 border-b border-white/[0.06] space-y-3 bg-[#0E0E0E]">
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exerciseSearch}
                  onChange={(e) => setExerciseSearch(e.target.value)}
                  placeholder="Search exercise by name or muscle (e.g. Squat, Chest)..."
                  className="w-full pl-9 pr-4 py-2.5 bg-[#171717] border border-white/10 focus:border-[#E10600] rounded-xl text-xs text-white placeholder-neutral-500 outline-none transition-colors"
                />
                {exerciseSearch && (
                  <button
                    onClick={() => setExerciseSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Equipment Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {EQUIPMENT_FILTERS.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setEquipmentFilter(cat)}
                    className={`min-h-[32px] px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
                      equipmentFilter === cat
                        ? 'bg-[#E10600] text-white shadow-sm shadow-red-950'
                        : 'bg-[#1C1C1C] text-neutral-400 hover:text-white border border-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Exercise List */}
            <div className="p-3 overflow-y-auto divide-y divide-white/[0.04] flex-1 max-h-[50vh]">
              {filteredAvailableExercises.length === 0 ? (
                <div className="py-12 text-center text-xs text-neutral-400 space-y-2">
                  <p>
                    {availableExercises.length === 0
                      ? 'No exercises are available in the catalogue yet.'
                      : `No exercises matching "${exerciseSearch}"`}
                  </p>
                  <button
                    onClick={() => {
                      setExerciseSearch('');
                      setEquipmentFilter('ALL');
                    }}
                    className="text-[#E10600] font-semibold hover:underline cursor-pointer"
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
                      className="py-3 px-3 flex items-center justify-between hover:bg-[#1F1F1F] rounded-xl cursor-pointer transition-colors group"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white group-hover:text-[#E10600] transition-colors">
                          {exName}
                        </div>
                        <div className="text-[11px] font-mono text-neutral-400 flex items-center gap-2 mt-0.5">
                          <span className="px-1.5 py-0.5 rounded bg-[#0B0B0B] border border-white/10 text-[10px] text-zinc-300">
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

      {/* ── FINISH WORKOUT DIALOG MODAL ── */}
      {isFinishing && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-white/10 rounded-3xl w-full max-w-md p-6 space-y-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <Trophy className="w-6 h-6 text-[#E10600]" />
              <h2 className="text-xl font-bold text-white font-brand">Conclude Battle Session</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-2">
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
                      className={`min-h-[44px] p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        effortMultiplier === tier.mult
                          ? 'border-[#E10600] bg-red-950/30 text-white'
                          : 'border-white/10 bg-[#0B0B0B] text-neutral-400 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-bold">{tier.label}</div>
                      <div className="text-[10px] font-mono text-neutral-400">{tier.mult}x XP</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-400 block mb-2">
                  Session Notes (Optional)
                </label>
                <textarea
                  rows="3"
                  placeholder="Form felt crisp on bench; locked out final double cleanly..."
                  value={workoutNotes}
                  onChange={(e) => setWorkoutNotes(e.target.value)}
                  className="w-full bg-[#0B0B0B] border border-white/10 focus:border-[#E10600] rounded-xl p-3 text-xs text-white outline-none transition-colors"
                />
              </div>

              <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-3 flex justify-between text-xs font-mono">
                <span className="text-neutral-400">Accumulated Volume:</span>
                <span className="text-white font-bold">{formatKg(totalVolumeKg)}</span>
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
                className="flex-1 min-h-[44px] bg-[#0B0B0B] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-semibold uppercase text-white transition-colors cursor-pointer"
              >
                Back to Session
              </button>
              <button
                type="button"
                onClick={handleFinishWorkout}
                disabled={isCompleting}
                className="flex-1 min-h-[44px] bg-gradient-to-r from-[#E10600] to-[#B80500] hover:from-[#F00E07] hover:to-[#D00500] disabled:opacity-60 rounded-xl text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-red-950/40 transition-all cursor-pointer"
              >
                {isCompleting ? 'Saving Workout…' : 'Save & End Workout'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CELEBRATION MODAL (VICTORY ASCENSION) ── */}
      {celebration && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-[#141414] border-2 border-[#E10600] rounded-3xl w-full max-w-lg p-8 text-center space-y-6 shadow-2xl relative overflow-hidden">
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
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-6">
              <div className="text-4xl font-mono font-black text-white tracking-tight">
                +{celebration.xpEarned} <span className="text-xl text-[#E10600]">XP</span>
              </div>
              <div className="text-xs text-neutral-400 mt-2 flex justify-center gap-4 font-mono">
                <span>Calculated from completed sets</span>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-3">
                <div className="text-xs text-neutral-400">Volume</div>
                <div className="text-sm font-bold font-mono text-white mt-0.5">
                  {formatKg(celebration.totalVolumeKg)}
                </div>
              </div>
              <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-3">
                <div className="text-xs text-neutral-400">Duration</div>
                <div className="text-sm font-bold font-mono text-white mt-0.5">
                  {celebration.durationMinutes}m
                </div>
              </div>
              <div className="bg-[#0B0B0B] border border-white/10 rounded-xl p-3">
                <div className="text-xs text-neutral-400">Sets Done</div>
                <div className="text-sm font-bold font-mono text-white mt-0.5">
                  {celebration.completedSetsCount}
                </div>
              </div>
            </div>

            {/* CTA actions */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => navigate(`/workouts/${workoutId}`)}
                className="w-full min-h-[48px] bg-[#E10600] hover:bg-[#C00500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <span>View Workout Summary</span>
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
