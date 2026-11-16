import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { workoutService, exerciseService } from '../../../services/api';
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
  X
} from 'lucide-react';

export const ActiveWorkoutPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workoutId = searchParams.get('id') || 'active-session';

  // Workout state
  const [workoutTitle, setWorkoutTitle] = useState('Training Session');
  const [exercises, setExercises] = useState([
    {
      id: 'ex-bench',
      name: 'Barbell Bench Press',
      equipment: 'BARBELL',
      movementPattern: 'PUSH',
      sets: [
        { id: 's1', setNumber: 1, type: 'NORMAL', prev: '80 kg × 8', weightKg: 80, reps: 8, rpe: 8, isCompleted: false },
        { id: 's2', setNumber: 2, type: 'NORMAL', prev: '80 kg × 8', weightKg: 80, reps: 8, rpe: 8.5, isCompleted: false },
        { id: 's3', setNumber: 3, type: 'NORMAL', prev: '80 kg × 7', weightKg: 80, reps: 8, rpe: 9, isCompleted: false }
      ]
    },
    {
      id: 'ex-incline',
      name: 'Incline Dumbbell Press',
      equipment: 'DUMBBELL',
      movementPattern: 'PUSH',
      sets: [
        { id: 's4', setNumber: 1, type: 'NORMAL', prev: '32 kg × 10', weightKg: 32, reps: 10, rpe: 8, isCompleted: false },
        { id: 's5', setNumber: 2, type: 'NORMAL', prev: '32 kg × 10', weightKg: 32, reps: 10, rpe: 8.5, isCompleted: false }
      ]
    }
  ]);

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

  // Load existing active workout from API if valid ID
  useEffect(() => {
    async function loadActive() {
      if (workoutId && workoutId !== 'active-session') {
        try {
          const res = await workoutService.getActive();
          if (res.data?.data) {
            const data = res.data.data;
            if (data.title) setWorkoutTitle(data.title);
            if (data.exercises && data.exercises.length > 0) {
              setExercises(
                data.exercises.map((e, idx) => ({
                  id: e.exerciseId || `ex-${idx}`,
                  name: e.exerciseName || 'Exercise',
                  equipment: e.equipment || 'BARBELL',
                  movementPattern: e.movementPattern || 'COMPOUND',
                  sets: e.sets?.map((s, sIdx) => ({
                    id: s._id || `s-${idx}-${sIdx}`,
                    setNumber: s.setNumber || sIdx + 1,
                    type: s.type || 'NORMAL',
                    prev: 'Previous record',
                    weightKg: s.weightKg || 20,
                    reps: s.reps || 8,
                    rpe: s.rpe || 8,
                    isCompleted: s.isCompleted || false
                  })) || []
                }))
              );
            }
          }
        } catch {
          // Keep initial template
        }
      }
    }
    loadActive();
  }, [workoutId]);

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

  // Steppers handlers
  const handleWeightDelta = (exIndex, setIndex, delta) => {
    setExercises((prev) => {
      const copy = [...prev];
      const targetSet = { ...copy[exIndex].sets[setIndex] };
      const newWeight = Math.max(0, Math.min(500, (Number(targetSet.weightKg) || 0) + delta));
      targetSet.weightKg = Math.round(newWeight * 10) / 10;
      copy[exIndex].sets[setIndex] = targetSet;
      return copy;
    });
  };

  const handleRepsDelta = (exIndex, setIndex, delta) => {
    setExercises((prev) => {
      const copy = [...prev];
      const targetSet = { ...copy[exIndex].sets[setIndex] };
      const newReps = Math.max(1, Math.min(100, (Number(targetSet.reps) || 0) + delta));
      targetSet.reps = newReps;
      copy[exIndex].sets[setIndex] = targetSet;
      return copy;
    });
  };

  const handleToggleSetComplete = (exIndex, setIndex) => {
    setExercises((prev) => {
      const copy = [...prev];
      const targetSet = { ...copy[exIndex].sets[setIndex] };
      const willComplete = !targetSet.isCompleted;
      targetSet.isCompleted = willComplete;
      copy[exIndex].sets[setIndex] = targetSet;

      // If marked complete, launch rest timer
      if (willComplete) {
        setRestRemaining(restDuration);
        setIsRestActive(true);
      }
      return copy;
    });
  };

  const handleAddSet = (exIndex) => {
    setExercises((prev) => {
      const copy = [...prev];
      const ex = copy[exIndex];
      const lastSet = ex.sets[ex.sets.length - 1];
      const newSetNumber = ex.sets.length + 1;
      const newSet = {
        id: `s-${Date.now()}`,
        setNumber: newSetNumber,
        type: 'NORMAL',
        prev: lastSet ? `${lastSet.weightKg} kg × ${lastSet.reps}` : '20 kg × 8',
        weightKg: lastSet ? lastSet.weightKg : 20,
        reps: lastSet ? lastSet.reps : 8,
        rpe: 8,
        isCompleted: false
      };
      copy[exIndex].sets = [...copy[exIndex].sets, newSet];
      return copy;
    });
  };

  const handleDeleteSet = (exIndex, setIndex) => {
    setExercises((prev) => {
      const copy = [...prev];
      copy[exIndex].sets = copy[exIndex].sets.filter((_, idx) => idx !== setIndex);
      return copy;
    });
  };

  // Add exercise from catalog modal
  const handleOpenAddExercise = async () => {
    setIsAddExerciseOpen(true);
    if (availableExercises.length === 0) {
      try {
        const res = await exerciseService.list({ limit: 40 });
        if (res.data?.data) {
          setAvailableExercises(res.data.data);
        }
      } catch {
        setAvailableExercises([
          { _id: 'e1', name: 'Barbell Romanian Deadlift', equipment: 'BARBELL', movementPattern: 'HINGE' },
          { _id: 'e2', name: 'Bulgarian Split Squat', equipment: 'DUMBBELL', movementPattern: 'LUNGE' },
          { _id: 'e3', name: 'Cable Lateral Raise', equipment: 'CABLE', movementPattern: 'PUSH' },
          { _id: 'e4', name: 'Lat Pulldown', equipment: 'CABLE', movementPattern: 'PULL' },
          { _id: 'e5', name: 'Standing Calf Raise', equipment: 'MACHINE', movementPattern: 'SQUAT' }
        ]);
      }
    }
  };

  const handleSelectNewExercise = (ex) => {
    setExercises((prev) => [
      ...prev,
      {
        id: ex._id,
        name: ex.name,
        equipment: ex.equipment,
        movementPattern: ex.movementPattern,
        sets: [
          { id: `s-${Date.now()}-1`, setNumber: 1, type: 'NORMAL', prev: 'New Exercise', weightKg: 20, reps: 10, rpe: 8, isCompleted: false },
          { id: `s-${Date.now()}-2`, setNumber: 2, type: 'NORMAL', prev: 'New Exercise', weightKg: 20, reps: 10, rpe: 8, isCompleted: false },
          { id: `s-${Date.now()}-3`, setNumber: 3, type: 'NORMAL', prev: 'New Exercise', weightKg: 20, reps: 10, rpe: 8.5, isCompleted: false }
        ]
      }
    ]);
    setIsAddExerciseOpen(false);
  };

  // Finish Workout Submission
  const handleFinishWorkout = async () => {
    try {
      // Calculate XP breakdown in accordance with specs
      const baseXP = 100;
      const workingSetsBonus = Math.min(150, completedSetsCount * 10);
      const prBonus = 50; // default PR bonus for completed workout
      const calculatedTotal = Math.min(500, Math.round((baseXP + workingSetsBonus + prBonus) * effortMultiplier));

      // Attempt backend completion
      if (workoutId && workoutId !== 'active-session') {
        try {
          await workoutService.complete(workoutId, {
            effortRating: effortMultiplier,
            notes: workoutNotes,
            durationSeconds: elapsedSeconds,
            totalVolumeKg
          });
        } catch {
          // Allow celebration locally if network is offline
        }
      }

      setCelebration({
        xpEarned: calculatedTotal,
        baseXP,
        setsBonus: workingSetsBonus,
        prBonus,
        effortMultiplier,
        totalVolumeKg,
        completedSetsCount,
        durationMinutes: Math.max(1, Math.round(elapsedSeconds / 60))
      });
      setIsFinishing(false);
    } catch {
      setIsFinishing(false);
    }
  };

  const formatTimer = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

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
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-white"
            title={soundEnabled ? 'Disable Audio Chimes' : 'Enable Audio Chimes'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5 text-emerald-400" /> : <VolumeX className="w-5 h-5 text-[#A3A3A3]" />}
          </button>
        </div>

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
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              setExercises((prev) => {
                                const copy = [...prev];
                                copy[exIndex].sets[setIndex].weightKg = Math.min(500, Math.max(0, val));
                                return copy;
                              });
                            }}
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
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10) || 1;
                              setExercises((prev) => {
                                const copy = [...prev];
                                copy[exIndex].sets[setIndex].reps = Math.min(100, Math.max(1, val));
                                return copy;
                              });
                            }}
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
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setExercises((prev) => {
                              const copy = [...prev];
                              copy[exIndex].sets[setIndex].rpe = val;
                              return copy;
                            });
                          }}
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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1F1F1F] border border-[#333333] rounded-2xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[#333333] flex items-center justify-between">
              <h3 className="text-base font-bold text-white font-brand">Add Exercise to Session</h3>
              <button
                onClick={() => setIsAddExerciseOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto divide-y divide-[#2A2A2A] flex-1">
              {availableExercises.map((ex) => (
                <div
                  key={ex._id}
                  onClick={() => handleSelectNewExercise(ex)}
                  className="py-3 px-2 flex items-center justify-between hover:bg-[#252525] rounded-lg cursor-pointer transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{ex.name}</div>
                    <div className="text-[11px] font-mono text-[#A3A3A3] uppercase">
                      {ex.equipment} • {ex.movementPattern}
                    </div>
                  </div>
                  <Plus className="w-4 h-4 text-[#E10600]" />
                </div>
              ))}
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
                className="flex-1 min-h-[44px] bg-[#E10600] hover:bg-[#C00500] rounded-xl text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-red-950/40"
              >
                Claim XP & End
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
                <span>Base: +{celebration.baseXP}</span>
                <span>Sets: +{celebration.setsBonus}</span>
                <span>PR Bonus: +{celebration.prBonus}</span>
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
                onClick={() => navigate('/dashboard')}
                className="w-full min-h-[48px] bg-[#E10600] hover:bg-[#C00500] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 flex items-center justify-center gap-2"
              >
                Return to Dashboard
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
