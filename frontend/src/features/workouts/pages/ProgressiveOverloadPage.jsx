import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { workoutService } from '../../../services/api';
import { formatKg, formatNumber } from '../../../utils/formatters';
import {
  TrendingUp,
  Dumbbell,
  ArrowLeft,
  Zap,
  Target,
  Trophy,
  ChevronRight,
  Sparkles,
  Search,
  AlertCircle,
  Loader2,
  Layers,
  LineChart,
} from 'lucide-react';

export default function ProgressiveOverloadPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchOverloadData = async (exerciseId = '') => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (exerciseId) params.exerciseId = exerciseId;
      const res = await workoutService.getProgressiveOverload(params);
      const payload = res?.data || res;
      setData(payload);
      if (payload?.selectedExercise?.exerciseId) {
        setSelectedExerciseId(payload.selectedExercise.exerciseId);
      }
    } catch (err) {
      console.error('[Progressive Overload Error]:', err);
      setError(err?.message || 'Could not load progressive overload telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    workoutService
      .getProgressiveOverload({})
      .then((res) => {
        if (!active) return;
        const payload = res?.data || res;
        setData(payload);
        if (payload?.selectedExercise?.exerciseId) {
          setSelectedExerciseId(payload.selectedExercise.exerciseId);
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error('[Progressive Overload Error]:', err);
        setError(err?.message || 'Could not load progressive overload telemetry.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectExercise = (exId) => {
    setSelectedExerciseId(exId);
    fetchOverloadData(exId);
  };

  const filteredExercises = (data?.exercises || []).filter((ex) =>
    (ex.exerciseName || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedEx = data?.selectedExercise;
  const historyList = selectedEx?.history || [];
  const nextTarget = data?.nextSessionTarget;

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans selection:bg-[#E10600] selection:text-white">
      {/* Background Ambience */}
      <div className="absolute top-0 right-0 w-[550px] h-[550px] pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.06),transparent_70%)]" />

      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 relative z-10">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between border-b border-[#2E2E2E] pb-4">
          <div className="flex items-center gap-3">
            <Link
              to="/workouts"
              className="min-h-[40px] px-2 text-xs font-semibold uppercase text-neutral-400 hover:text-white flex items-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#E10600]" />
              <span>Back to Workouts</span>
            </Link>
            <span className="text-neutral-600">•</span>
            <Link
              to="/workouts?tab=history"
              className="text-xs font-semibold text-neutral-400 hover:text-white transition-colors"
            >
              Workout History
            </Link>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-emerald-950/40 border border-emerald-500/40 text-emerald-400 font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Strength Analytics
          </span>
        </div>

        {/* Page Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              Volume &amp; 1RM Trends
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-brand font-black text-white tracking-tight">
            PROGRESSIVE OVERLOAD
          </h1>
          <p className="text-sm text-neutral-400 max-w-2xl leading-relaxed">
            Track your weight, volume, and estimated 1RM over time across every exercise.
          </p>
        </div>

        {/* High-Level Telemetry Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-[#1F1F1F] border border-[#2E2E2E] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5 text-[#E10600]" />
              Workouts Analyzed
            </div>
            <div className="text-2xl sm:text-3xl font-brand font-black text-white tabular-nums">
              {formatNumber(data?.totalWorkoutsCompleted || 0)}
            </div>
            <div className="text-[11px] text-neutral-500">Completed training sessions</div>
          </div>

          <div className="bg-[#1F1F1F] border border-[#2E2E2E] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-400" />
              Tracked Movements
            </div>
            <div className="text-2xl sm:text-3xl font-brand font-black text-white tabular-nums">
              {formatNumber(data?.trackedExercisesCount || 0)}
            </div>
            <div className="text-[11px] text-neutral-500">Unique exercises logged</div>
          </div>

          <div className="bg-[#1F1F1F] border border-[#2E2E2E] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              Selected 1RM Peak
            </div>
            <div className="text-2xl sm:text-3xl font-brand font-black text-amber-400 tabular-nums">
              {selectedEx ? formatKg(selectedEx.bestEstimated1RM) : '--'}
            </div>
            <div className="text-[11px] text-neutral-500">All-time estimated peak</div>
          </div>

          <div className="bg-[#1F1F1F] border border-[#2E2E2E] p-4 sm:p-5 rounded-2xl space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              Total Lifted Tonnage
            </div>
            <div className="text-2xl sm:text-3xl font-brand font-black text-emerald-400 tabular-nums">
              {selectedEx ? formatKg(selectedEx.totalVolumeAllTime) : '--'}
            </div>
            <div className="text-[11px] text-neutral-500">Selected exercise volume</div>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-950/40 border border-red-500/40 text-xs sm:text-sm text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
          
          {/* Left Column: Exercise Selector & Search */}
          <div className="lg:col-span-1 bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-[#E10600]" />
                Choose Exercise
              </h2>
              <span className="text-[11px] font-mono text-neutral-500">
                {filteredExercises.length} logged
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search logged movements..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#0B0B0B] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {loading && !data ? (
              <div className="py-8 flex items-center justify-center text-neutral-400 gap-2 text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Loading movements...</span>
              </div>
            ) : filteredExercises.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-500 space-y-2">
                <p>No logged exercises matching &ldquo;{searchQuery}&rdquo;.</p>
                <p className="text-[11px] text-neutral-600">Complete a workout with compound lifts to see overload telemetry.</p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[480px] overflow-y-auto scrollbar-none pr-1">
                {filteredExercises.map((ex) => {
                  const isSelected = ex.exerciseId === selectedExerciseId || ex.exerciseName === selectedEx?.exerciseName;
                  return (
                    <button
                      key={ex.exerciseId || ex.exerciseName}
                      onClick={() => handleSelectExercise(ex.exerciseId || ex.exerciseName)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between cursor-pointer active:scale-98 ${
                        isSelected
                          ? 'border-emerald-500/50 bg-emerald-950/20 shadow-md shadow-emerald-950/40 text-white'
                          : 'border-white/5 bg-[#0B0B0B] hover:border-white/20 text-neutral-300'
                      }`}
                    >
                      <div className="space-y-0.5 truncate pr-2">
                        <div className="font-bold text-xs sm:text-sm truncate">
                          {ex.exerciseName}
                        </div>
                        <div className="text-[10px] font-mono text-neutral-500 flex items-center gap-2">
                          <span>{ex.totalSessions} sessions</span>
                          <span>•</span>
                          <span>Peak 1RM: <strong className="text-white">{formatKg(ex.bestEstimated1RM)}</strong></span>
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isSelected ? 'text-emerald-400 translate-x-1' : 'text-neutral-600'}`} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Overload Analytics & Recommendations for Selected Exercise */}
          <div className="lg:col-span-2 space-y-6">
            {!selectedEx ? (
              <div className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-12 text-center space-y-4">
                <Dumbbell className="w-12 h-12 text-neutral-600 mx-auto" />
                <h3 className="text-lg font-bold text-white font-brand">No Exercise Selected</h3>
                <p className="text-xs sm:text-sm text-neutral-400 max-w-md mx-auto">
                  Log your workouts in the Crucible session logger to generate progressive overload targets and tracking.
                </p>
                <button
                  onClick={() => navigate('/workouts')}
                  className="px-5 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white font-bold text-xs uppercase cursor-pointer"
                >
                  Go to Routines
                </button>
              </div>
            ) : (
              <>
                {/* Selected Exercise Header Card */}
                <div className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-5 sm:p-6 space-y-4 relative overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-mono text-emerald-400 uppercase tracking-widest font-bold">
                        Target Movement
                      </div>
                      <h2 className="text-xl sm:text-2xl font-brand font-black text-white mt-0.5">
                        {selectedEx.exerciseName}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-black/40 border border-white/10 text-xs font-mono text-neutral-300">
                        {selectedEx.totalSessions} Recorded Sessions
                      </span>
                    </div>
                  </div>

                  {/* Progressive Overload Next Session Plan */}
                  {nextTarget && (
                    <div className="mt-4 pt-4 border-t border-[#2E2E2E] space-y-3">
                      <div className="flex items-center gap-2">
                        <Target className="w-4 h-4 text-emerald-400" />
                        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
                          Next Session Overload Targets
                        </h3>
                      </div>
                      
                      <p className="text-xs text-neutral-400 leading-relaxed">
                        To stimulate muscle growth and strength adaptation, achieve at least one of the three scientific overload pathways:
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                        {/* Pathway 1: Load */}
                        <div className="bg-[#0B0B0B] border border-emerald-500/30 rounded-2xl p-3 space-y-1">
                          <div className="text-[10px] font-mono text-emerald-400 font-bold uppercase">
                            Option A: Load Overload
                          </div>
                          <div className="text-lg font-brand font-black text-white tabular-nums">
                            {nextTarget.loadProgression.targetWeightKg} kg × {nextTarget.loadProgression.targetReps} reps
                          </div>
                          <div className="text-[10px] text-neutral-400 leading-tight">
                            {nextTarget.loadProgression.rationale}
                          </div>
                        </div>

                        {/* Pathway 2: Reps */}
                        <div className="bg-[#0B0B0B] border border-blue-500/30 rounded-2xl p-3 space-y-1">
                          <div className="text-[10px] font-mono text-blue-400 font-bold uppercase">
                            Option B: Rep Density
                          </div>
                          <div className="text-lg font-brand font-black text-white tabular-nums">
                            {nextTarget.repProgression.targetWeightKg} kg × {nextTarget.repProgression.targetReps} reps
                          </div>
                          <div className="text-[10px] text-neutral-400 leading-tight">
                            {nextTarget.repProgression.rationale}
                          </div>
                        </div>

                        {/* Pathway 3: Volume Drop-Set */}
                        <div className="bg-[#0B0B0B] border border-purple-500/30 rounded-2xl p-3 space-y-1">
                          <div className="text-[10px] font-mono text-purple-400 font-bold uppercase">
                            Option C: Volume Density
                          </div>
                          <div className="text-lg font-brand font-black text-white tabular-nums">
                            {nextTarget.volumeProgression.targetWeightKg} kg × {nextTarget.volumeProgression.targetReps} reps
                          </div>
                          <div className="text-[10px] text-neutral-400 leading-tight">
                            {nextTarget.volumeProgression.rationale}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Session-by-Session History Log */}
                <div className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
                      <LineChart className="w-4 h-4 text-emerald-400" />
                      Session Overload Timeline
                    </h3>
                    <span className="text-xs font-mono text-neutral-400">
                      {historyList.length} logs
                    </span>
                  </div>

                  {historyList.length === 0 ? (
                    <div className="py-8 text-center text-xs text-neutral-500">
                      No session history recorded for this movement.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {historyList.slice().reverse().map((hist, idx) => {
                        const isOverloaded = hist.overloadStatus === 'OVERLOADED';
                        const isMaintained = hist.overloadStatus === 'MAINTAINED';
                        return (
                          <div
                            key={hist.workoutId || idx}
                            className={`p-4 rounded-2xl border transition-all ${
                              isOverloaded
                                ? 'bg-emerald-950/20 border-emerald-500/30'
                                : 'bg-[#0B0B0B] border-white/5'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                              <div>
                                <div className="text-sm font-bold text-white flex items-center gap-2">
                                  <span>{hist.workoutTitle || 'Training Session'}</span>
                                  {isOverloaded && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                                      + {hist.deltaPercent > 0 ? `${hist.deltaPercent}%` : 'Overload'} ↗
                                    </span>
                                  )}
                                  {isMaintained && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-neutral-800 text-neutral-400 border border-neutral-700">
                                      Maintained ➔
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] font-mono text-neutral-400 mt-0.5">
                                  {hist.date} • {hist.setsCount} sets recorded
                                </div>
                              </div>

                              <div className="flex items-center gap-4 text-right">
                                <div>
                                  <div className="text-[10px] font-mono uppercase text-neutral-500">
                                    Peak Set
                                  </div>
                                  <div className="text-sm font-bold text-white font-mono tabular-nums">
                                    {hist.topWeightKg}kg × {hist.topReps} reps
                                  </div>
                                </div>

                                <div>
                                  <div className="text-[10px] font-mono uppercase text-neutral-500">
                                    Est. 1RM
                                  </div>
                                  <div className="text-sm font-bold text-emerald-400 font-mono tabular-nums">
                                    {formatKg(hist.estimated1RM)}
                                  </div>
                                </div>

                                <div>
                                  <div className="text-[10px] font-mono uppercase text-neutral-500">
                                    Volume
                                  </div>
                                  <div className="text-sm font-bold text-neutral-300 font-mono tabular-nums">
                                    {formatKg(hist.volumeKg)}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Render sets badges */}
                            {Array.isArray(hist.sets) && hist.sets.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/5">
                                {hist.sets.map((s, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="px-2 py-1 rounded-lg bg-black/50 border border-white/10 text-[10px] font-mono text-neutral-300 tabular-nums"
                                  >
                                    Set {s.setNumber}: <strong>{s.weightKg}kg</strong> × {s.repsCompleted}r
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Weekly Tonnage Trends */}
                {Array.isArray(data?.weeklyTrends) && data.weeklyTrends.length > 0 && (
                  <div className="bg-[#1F1F1F] border border-[#2E2E2E] rounded-[12px] p-5 sm:p-6 space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-400" />
                      Weekly Overall Tonnage Load (Last 8 Weeks)
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      {data.weeklyTrends.map((wTrend) => (
                        <div
                          key={wTrend.week}
                          className="p-3 rounded-2xl bg-[#0B0B0B] border border-white/5 text-center space-y-0.5"
                        >
                          <div className="text-[10px] font-mono uppercase text-neutral-500">
                            {wTrend.week}
                          </div>
                          <div className="text-base font-bold text-white font-mono tabular-nums">
                            {formatKg(wTrend.volumeKg)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
