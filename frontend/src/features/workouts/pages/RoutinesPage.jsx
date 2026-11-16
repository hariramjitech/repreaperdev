import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { routineService, workoutService, exerciseService } from '../../../services/api';
import {
  Flame,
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
  X
} from 'lucide-react';

export const RoutinesPage = () => {
  const navigate = useNavigate();
  const [routines, setRoutines] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('routines'); // 'routines' | 'history'
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  // Custom Routine Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [routineName, setRoutineName] = useState('');
  const [routineDesc, setRoutineDesc] = useState('');
  const [exercisesList, setExercisesList] = useState([]);
  const [selectedExercises, setSelectedExercises] = useState([]);
  const [savingRoutine, setSavingRoutine] = useState(false);

  const fetchRoutinesAndHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [routinesRes, historyRes] = await Promise.allSettled([
        routineService.list(),
        workoutService.getHistory({ limit: 10 })
      ]);

      if (routinesRes.status === 'fulfilled' && routinesRes.value?.data?.data) {
        setRoutines(routinesRes.value.data.data);
      } else {
        // Fallback default starter routines if empty/offline
        setRoutines([
          {
            _id: 'default-ppl-push',
            name: 'Reaper Push (Chest & Shoulders)',
            description: 'Hypertrophy and pressing strength split.',
            exercises: [
              { exerciseName: 'Barbell Bench Press', targetSets: 4, targetRepsMin: 6, targetRepsMax: 8 },
              { exerciseName: 'Incline Dumbbell Press', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12 },
              { exerciseName: 'Dumbbell Lateral Raise', targetSets: 4, targetRepsMin: 12, targetRepsMax: 15 },
              { exerciseName: 'Triceps Rope Pushdown', targetSets: 3, targetRepsMin: 10, targetRepsMax: 12 }
            ],
            estimatedDurationMinutes: 50
          },
          {
            _id: 'default-ppl-pull',
            name: 'Reaper Pull (Back & Biceps)',
            description: 'Lat width, mid-back density and arm volume.',
            exercises: [
              { exerciseName: 'Conventional Barbell Deadlift', targetSets: 3, targetRepsMin: 5, targetRepsMax: 5 },
              { exerciseName: 'Pull-Up', targetSets: 4, targetRepsMin: 6, targetRepsMax: 10 },
              { exerciseName: 'Chest-Supported Row', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12 },
              { exerciseName: 'Incline Dumbbell Curl', targetSets: 3, targetRepsMin: 10, targetRepsMax: 12 }
            ],
            estimatedDurationMinutes: 55
          },
          {
            _id: 'default-ppl-legs',
            name: 'Reaper Legs & Abs',
            description: 'Quad drive, posterior chain, and core armor.',
            exercises: [
              { exerciseName: 'Barbell Back Squat', targetSets: 4, targetRepsMin: 6, targetRepsMax: 8 },
              { exerciseName: 'Romanian Deadlift', targetSets: 3, targetRepsMin: 8, targetRepsMax: 10 },
              { exerciseName: 'Leg Press', targetSets: 3, targetRepsMin: 10, targetRepsMax: 12 },
              { exerciseName: 'Hanging Leg Raise', targetSets: 3, targetRepsMin: 12, targetRepsMax: 15 }
            ],
            estimatedDurationMinutes: 50
          }
        ]);
      }

      if (historyRes.status === 'fulfilled' && historyRes.value?.data?.data) {
        setHistory(historyRes.value.data.data);
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to retrieve routine data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchRoutinesAndHistory();
    });
  }, [fetchRoutinesAndHistory]);

  const handleStartWorkout = async (routine = null) => {
    try {
      setLoading(true);
      const payload = {
        title: routine ? routine.name : 'Free Training Session',
        routineId: routine?._id && !routine._id.startsWith('default') ? routine._id : undefined,
        exercises: routine?.exercises?.map((e, idx) => ({
          exerciseId: e.exerciseId || `custom-ex-${idx}`,
          exerciseName: e.exerciseName || 'Exercise',
          targetSets: e.targetSets || 3,
          sets: Array.from({ length: e.targetSets || 3 }, (_, sIdx) => ({
            setNumber: sIdx + 1,
            targetReps: e.targetRepsMin || 8,
            weightKg: 20,
            reps: e.targetRepsMin || 8,
            isCompleted: false
          }))
        })) || []
      };

      const res = await workoutService.start(payload);
      const workoutId = res.data?.data?._id || 'active-session';
      navigate(`/workouts/active?id=${workoutId}`);
    } catch {
      // If server is not reachable, open active logger in offline mode
      navigate('/workouts/active?id=active-session');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSplit = async () => {
    try {
      setGenerating(true);
      await routineService.generate({ splitType: 'PPL', experience: 'INTERMEDIATE' });
      await fetchRoutinesAndHistory();
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not auto-generate split. Try creating a routine manually.');
    } finally {
      setGenerating(false);
    }
  };

  const handleOpenCreateModal = async () => {
    setIsCreateOpen(true);
    if (exercisesList.length === 0) {
      try {
        const res = await exerciseService.list({ limit: 50 });
        if (res.data?.data) {
          setExercisesList(res.data.data);
        }
      } catch {
        // Fallback list
        setExercisesList([
          { _id: 'ex-1', name: 'Barbell Bench Press', equipment: 'BARBELL', movementPattern: 'PUSH' },
          { _id: 'ex-2', name: 'Barbell Back Squat', equipment: 'BARBELL', movementPattern: 'SQUAT' },
          { _id: 'ex-3', name: 'Conventional Deadlift', equipment: 'BARBELL', movementPattern: 'HINGE' },
          { _id: 'ex-4', name: 'Overhead Shoulder Press', equipment: 'BARBELL', movementPattern: 'PUSH' },
          { _id: 'ex-5', name: 'Barbell Bent-Over Row', equipment: 'BARBELL', movementPattern: 'PULL' },
          { _id: 'ex-6', name: 'Pull-Up', equipment: 'BODYWEIGHT', movementPattern: 'PULL' },
          { _id: 'ex-7', name: 'Dumbbell Incline Bench Press', equipment: 'DUMBBELL', movementPattern: 'PUSH' },
          { _id: 'ex-8', name: 'Dumbbell Biceps Curl', equipment: 'DUMBBELL', movementPattern: 'PULL' }
        ]);
      }
    }
  };

  const handleAddExerciseToRoutine = (ex) => {
    if (selectedExercises.some((item) => item.exerciseId === ex._id)) return;
    setSelectedExercises([
      ...selectedExercises,
      {
        exerciseId: ex._id,
        exerciseName: ex.name,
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
        exercises: selectedExercises,
        estimatedDurationMinutes: selectedExercises.length * 12
      });
      setIsCreateOpen(false);
      setRoutineName('');
      setRoutineDesc('');
      setSelectedExercises([]);
      await fetchRoutinesAndHistory();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to save routine');
    } finally {
      setSavingRoutine(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#FFFFFF] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Hero */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#333333] pb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Flame className="w-5 h-5 text-[#E10600]" />
              <span className="text-xs uppercase font-mono tracking-widest text-[#E10600]">
                Armory & Training Splits
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-brand font-black tracking-tight text-white">
              MY WORKOUTS
            </h1>
            <p className="text-sm text-[#A3A3A3] mt-1 max-w-xl">
              Choose an engineered battle plan, auto-generate a periodized split, or launch an empty workout to reap iron on the fly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleGenerateSplit}
              disabled={generating}
              className="min-h-[44px] px-4 py-2 bg-[#1F1F1F] hover:bg-[#2A2A2A] text-white border border-[#333333] rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-[#E10600]" />
              {generating ? 'Engine Spinning...' : 'Auto-Generate Split'}
            </button>
            <button
              onClick={handleOpenCreateModal}
              className="min-h-[44px] px-4 py-2 bg-[#1F1F1F] hover:bg-[#2A2A2A] text-white border border-[#333333] rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Routine
            </button>
            <button
              onClick={() => handleStartWorkout(null)}
              className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C00500] text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-red-950/40 transition-all hover:scale-[1.02]"
            >
              <Play className="w-4 h-4 fill-white" />
              Start Free Workout
            </button>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex gap-4 border-b border-[#333333]">
          <button
            onClick={() => setActiveTab('routines')}
            className={`min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
              activeTab === 'routines'
                ? 'border-[#E10600] text-white'
                : 'border-transparent text-[#A3A3A3] hover:text-white'
            }`}
          >
            Routines Library ({routines.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
              activeTab === 'history'
                ? 'border-[#E10600] text-white'
                : 'border-transparent text-[#A3A3A3] hover:text-white'
            }`}
          >
            Training Log History ({history.length})
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/30 border border-[#E10600]/40 flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-red-200">
              <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={fetchRoutinesAndHistory}
              className="min-h-[44px] px-3 py-1 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-[#333333] rounded text-xs uppercase font-semibold text-white flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Content Area */}
        {loading ? (
          /* Skeletons */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-[#1F1F1F] border border-[#333333] rounded-2xl p-6 space-y-4 animate-pulse"
              >
                <div className="h-5 bg-[#333333] rounded w-2/3" />
                <div className="h-4 bg-[#2A2A2A] rounded w-full" />
                <div className="space-y-2 pt-2">
                  <div className="h-3 bg-[#2A2A2A] rounded w-5/6" />
                  <div className="h-3 bg-[#2A2A2A] rounded w-4/6" />
                </div>
                <div className="h-10 bg-[#333333] rounded mt-4" />
              </div>
            ))}
          </div>
        ) : activeTab === 'routines' ? (
          /* Routines Grid */
          routines.length === 0 ? (
            <div className="text-center py-16 bg-[#1F1F1F]/40 border border-[#333333] rounded-2xl p-8 max-w-lg mx-auto">
              <Dumbbell className="w-12 h-12 text-[#A3A3A3] mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2 font-brand">Your Armory is Empty, Reaper</h3>
              <p className="text-sm text-[#A3A3A3] mb-6">
                No battle routines have been forged yet. Create one customized to your gym or let the progression engine spin a split for you.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  onClick={handleGenerateSplit}
                  className="min-h-[44px] px-4 py-2 bg-[#E10600] hover:bg-[#C00500] text-white text-xs font-bold uppercase rounded-lg"
                >
                  Auto-Generate Split
                </button>
                <button
                  onClick={handleOpenCreateModal}
                  className="min-h-[44px] px-4 py-2 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-[#333333] text-white text-xs font-bold uppercase rounded-lg"
                >
                  Create Custom
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {routines.map((routine) => (
                <div
                  key={routine._id}
                  className="bg-[#1F1F1F] border border-[#333333] hover:border-[#E10600]/60 rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 group shadow-lg"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-lg font-bold text-white group-hover:text-[#E10600] transition-colors">
                        {routine.name}
                      </h3>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#333333] text-[#A3A3A3] shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#E10600]" />
                        {routine.estimatedDurationMinutes || 45}m
                      </span>
                    </div>

                    <p className="text-xs text-[#A3A3A3] line-clamp-2 mb-4">
                      {routine.description || 'Custom powerlifting and bodybuilding protocol.'}
                    </p>

                    <div className="space-y-1.5 mb-6">
                      <div className="text-[11px] uppercase tracking-wider text-[#A3A3A3] font-semibold mb-1">
                        Exercises ({routine.exercises?.length || 0})
                      </div>
                      {routine.exercises?.slice(0, 4).map((ex, i) => (
                        <div
                          key={i}
                          className="text-xs text-white/90 flex items-center justify-between py-1 border-b border-[#2A2A2A]/50"
                        >
                          <span className="truncate pr-2">• {ex.exerciseName}</span>
                          <span className="font-mono text-[11px] text-[#A3A3A3] shrink-0">
                            {ex.targetSets} sets × {ex.targetRepsMin || 8}r
                          </span>
                        </div>
                      ))}
                      {routine.exercises?.length > 4 && (
                        <div className="text-[11px] text-[#A3A3A3] pt-1">
                          +{routine.exercises.length - 4} more exercises
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleStartWorkout(routine)}
                    className="w-full min-h-[44px] px-4 py-2.5 bg-[#E10600] hover:bg-[#C00500] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-red-950/30 transition-transform active:scale-[0.98]"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    Launch Routine
                  </button>
                </div>
              ))}
            </div>
          )
        ) : (
          /* History View */
          history.length === 0 ? (
            <div className="text-center py-16 bg-[#1F1F1F]/40 border border-[#333333] rounded-2xl p-8 max-w-lg mx-auto">
              <Calendar className="w-12 h-12 text-[#A3A3A3] mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2 font-brand">No Workouts Recorded</h3>
              <p className="text-sm text-[#A3A3A3] mb-6">
                You have not completed any training sessions yet. Complete your first session to unlock volume analytics and level progression.
              </p>
              <button
                onClick={() => handleStartWorkout(null)}
                className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C00500] text-white text-xs font-bold uppercase rounded-lg"
              >
                Start Workout
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((item) => (
                <div
                  key={item._id}
                  onClick={() => navigate(`/workouts/${item._id}`)}
                  className="bg-[#1F1F1F] border border-[#333333] hover:border-[#E10600]/50 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-all"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-base font-bold text-white">{item.title || 'Training Session'}</h3>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-500/40 text-emerald-400">
                        +{item.xpEarned || 0} XP
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#A3A3A3] mt-2 font-mono">
                      <span>{new Date(item.createdAt || item.startedAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span>Volume: {Number(item.totalVolumeKg || 0).toLocaleString()} kg</span>
                      <span>•</span>
                      <span>Sets: {item.completedSetsCount || item.exercises?.reduce((acc, e) => acc + (e.sets?.length || 0), 0) || 0}</span>
                      <span>•</span>
                      <span>Duration: {Math.round((item.durationSeconds || 1800) / 60)}m</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#A3A3A3] group">
                    <span>View Summary</span>
                    <ChevronRight className="w-4 h-4 text-[#E10600]" />
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* Create Routine Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1F1F1F] border border-[#333333] rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-5 border-b border-[#333333] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#E10600]" />
                <h2 className="text-lg font-bold text-white font-brand">Forge New Battle Routine</h2>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveRoutine} className="p-6 overflow-y-auto space-y-6 flex-1">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
                  Routine Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Heavy Upper Strength A"
                  value={routineName}
                  onChange={(e) => setRoutineName(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0B0B] border border-[#333333] rounded-lg px-4 text-sm text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
                  Description
                </label>
                <input
                  type="text"
                  placeholder="e.g., Focus on heavy compound bench and overhead drive"
                  value={routineDesc}
                  onChange={(e) => setRoutineDesc(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0B0B] border border-[#333333] rounded-lg px-4 text-sm text-white focus:outline-none focus:border-[#E10600]"
                />
              </div>

              {/* Selected Exercises */}
              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] flex items-center justify-between">
                  <span>Selected Exercises ({selectedExercises.length})</span>
                  <span className="text-[11px] text-[#A3A3A3]">Min 1 exercise</span>
                </label>

                {selectedExercises.length === 0 ? (
                  <div className="p-4 bg-[#0B0B0B] border border-[#333333] rounded-xl text-center text-xs text-[#A3A3A3]">
                    Click exercises from the list below to add them to this routine.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedExercises.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-[#0B0B0B] border border-[#333333] p-3 rounded-lg flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="font-semibold text-white truncate">{item.exerciseName}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[#A3A3A3]">
                            {item.targetSets} sets × {item.targetRepsMin}-{item.targetRepsMax} reps
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveExerciseFromRoutine(item.exerciseId)}
                            className="text-red-400 hover:text-red-300 p-1"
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
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
                  Available Library Exercises
                </label>
                <div className="max-h-48 overflow-y-auto border border-[#333333] rounded-xl bg-[#0B0B0B] divide-y divide-[#1F1F1F]">
                  {exercisesList.map((ex) => (
                    <div
                      key={ex._id}
                      className="p-3 flex items-center justify-between hover:bg-[#1F1F1F] transition-colors cursor-pointer text-xs"
                      onClick={() => handleAddExerciseToRoutine(ex)}
                    >
                      <div>
                        <div className="font-medium text-white">{ex.name}</div>
                        <div className="text-[11px] text-[#A3A3A3] font-mono uppercase">
                          {ex.equipment} • {ex.movementPattern}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#E10600] font-bold"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-[#333333] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="min-h-[44px] px-4 py-2 bg-[#0B0B0B] hover:bg-[#2A2A2A] border border-[#333333] rounded-lg text-xs font-semibold uppercase text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRoutine || selectedExercises.length === 0}
                  className="min-h-[44px] px-5 py-2 bg-[#E10600] hover:bg-[#C00500] disabled:opacity-50 text-white rounded-lg text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/40"
                >
                  {savingRoutine ? 'Forging...' : 'Save Routine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoutinesPage;
