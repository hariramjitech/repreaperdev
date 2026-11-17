import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { routineService, workoutService, exerciseService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/AuthContext';
import { EQUIPMENT_FILTERS } from '../../../constants/equipmentFilters';
import { formatKg, formatDate, formatNumber } from '../../../utils/formatters';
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
  Edit3,
  X,
  Search,
  Check,
} from 'lucide-react';

function getRoutineExercises(routine) {
  if (Array.isArray(routine?.schedule)) {
    return routine.schedule.flatMap((day) => day.exercises || []);
  }
  return routine?.exercises || [];
}

export const RoutinesPage = () => {
  const navigate = useNavigate();
  const { refetchProfile } = useAuthContext();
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
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [exerciseError, setExerciseError] = useState(null);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState('ALL');
  const [selectedExercises, setSelectedExercises] = useState([]);
  const [savingRoutine, setSavingRoutine] = useState(false);

  const handleDeleteWorkout = async (e, workoutItem) => {
    e.stopPropagation();
    if (
      !window.confirm(
        `Permanently delete "${workoutItem.title || 'Training Session'}"? All awarded XP and PRs will be deducted.`
      )
    ) {
      return;
    }
    try {
      await workoutService.delete(workoutItem._id);
      setHistory((prev) => prev.filter((item) => item._id !== workoutItem._id));
      if (refetchProfile) refetchProfile();
    } catch (err) {
      setError(err?.message || 'Failed to delete workout session');
    }
  };

  const fetchRoutinesAndHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [routinesRes, historyRes] = await Promise.allSettled([
        routineService.list(),
        workoutService.getHistory({ limit: 15 })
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

  const handleStartWorkout = async (routine = null) => {
    try {
      setLoading(true);
      setError(null);
      const payload = {
        title: routine ? routine.name : `Crucible Session • ${new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`,
        routineId: routine?._id,
        routineDayNumber: new Date().getDay() || 7,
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

  const handleGenerateSplit = async () => {
    try {
      setGenerating(true);
      await routineService.generate({ splitType: 'PUSH_PULL_LEGS', daysPerWeek: 6 });
      await fetchRoutinesAndHistory();
    } catch (err) {
      setError(err?.message || 'Could not auto-generate split. Try creating a routine manually.');
    } finally {
      setGenerating(false);
    }
  };

  const handleOpenCreateModal = async () => {
    setIsCreateOpen(true);
    setLoadingExercises(true);
    setExerciseError(null);
    setExercisesList([]);
    try {
      const res = await exerciseService.list({ limit: 500 });
      const exList = res?.data?.exercises || res?.exercises || res?.data;
      if (!Array.isArray(exList)) {
        throw new Error('The server returned an invalid exercise catalogue.');
      }
      setExercisesList(exList);
    } catch (err) {
      setExerciseError(err?.message || 'Unable to load the exercise catalogue.');
    } finally {
      setLoadingExercises(false);
    }
  };

  const filteredExercisesList = useMemo(() => {
    return exercisesList.filter((ex) => {
      const name = (ex.canonicalName || ex.name || '').toLowerCase();
      const muscle = (ex.primaryMuscle || '').toLowerCase();
      const searchMatch = !exerciseSearch || name.includes(exerciseSearch.toLowerCase()) || muscle.includes(exerciseSearch.toLowerCase());
      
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
    } catch (err) {
      setError(err?.message || 'Failed to save routine');
    } finally {
      setSavingRoutine(false);
    }
  };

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
              Choose an engineered battle plan, auto-generate a periodized split, or launch an empty workout to reap iron on the fly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto">
            <button
              onClick={handleGenerateSplit}
              disabled={generating}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2.5 bg-[#141414] hover:bg-[#1E1E1E] text-white border border-white/10 rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-[#E10600]" />
              <span>{generating ? 'Forging Split...' : 'Auto Split'}</span>
            </button>
            <button
              onClick={handleOpenCreateModal}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2.5 bg-[#141414] hover:bg-[#1E1E1E] text-white border border-white/10 rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 text-[#E10600]" />
              <span>New Routine</span>
            </button>
            <button
              onClick={() => handleStartWorkout(null)}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-red-950/60 transition-all cursor-pointer active:scale-95 border border-red-500/30"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Start Free Workout</span>
            </button>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex gap-2 sm:gap-4 border-b border-white/[0.08] overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('routines')}
            className={`min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer ${
              activeTab === 'routines'
                ? 'border-[#E10600] text-white'
                : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Routines ({routines.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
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
        ) : activeTab === 'routines' ? (
          /* Routines Grid */
          routines.length === 0 ? (
            <div className="text-center py-16 bg-[#141414] border border-white/[0.08] rounded-3xl p-8 max-w-lg mx-auto shadow-xl">
              <div className="w-16 h-16 rounded-2xl bg-[#1F1F1F] border border-white/10 mx-auto flex items-center justify-center text-[#E10600] mb-4 shadow-lg shadow-red-950/40">
                <Dumbbell className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 font-brand">Your Armory is Empty</h3>
              <p className="text-xs sm:text-sm text-neutral-400 mb-6 leading-relaxed">
                No battle routines have been forged yet. Create one customized to your gym or let the progression engine spin a split for you.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-3">
                <button
                  onClick={handleGenerateSplit}
                  className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase rounded-xl transition-all cursor-pointer shadow-lg shadow-red-950/50"
                >
                  Auto-Generate Split
                </button>
                <button
                  onClick={handleOpenCreateModal}
                  className="min-h-[44px] px-5 py-2.5 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-white/10 text-white text-xs font-bold uppercase rounded-xl transition-all cursor-pointer"
                >
                  Create Custom
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {routines.map((routine) => (
                <div
                  key={routine._id}
                  className="bg-[#141414] border border-white/[0.08] hover:border-[#E10600]/50 rounded-2xl p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 group shadow-xl"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#E10600] transition-colors">
                        {routine.name}
                      </h3>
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
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveRoutine} className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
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
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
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
                            className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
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

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {EQUIPMENT_FILTERS.map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setEquipmentFilter(cat)}
                        className={`min-h-[32px] px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider shrink-0 transition-colors cursor-pointer ${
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
                <div className="max-h-56 overflow-y-auto border border-white/10 rounded-2xl bg-[#0B0B0B] divide-y divide-white/[0.04]">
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
              <div className="pt-4 border-t border-white/[0.08] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="min-h-[44px] px-4 py-2 bg-[#0B0B0B] hover:bg-[#1F1F1F] border border-white/10 rounded-xl text-xs font-semibold uppercase text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRoutine || selectedExercises.length === 0}
                  className="min-h-[44px] px-5 py-2 bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-red-950/50 cursor-pointer active:scale-95"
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
