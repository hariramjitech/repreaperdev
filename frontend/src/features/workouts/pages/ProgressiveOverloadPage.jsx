import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { workoutService } from '../../../services/api';
import { formatKg, formatNumber } from '../../../utils/formatters';
import OverloadCharts from '../components/OverloadCharts';
import {
  TrendingUp,
  Dumbbell,
  ArrowLeft,
  Zap,
  Target,
  Trophy,
  ChevronRight,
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
      setError(err?.message || 'Could not load strength progress.');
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
        setError(err?.message || 'Could not load strength progress.');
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
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-32 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <Link
              to="/workouts"
              className="min-h-[38px] px-2 text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-ink-2" />
              <span>Workouts</span>
            </Link>
            <span className="text-muted">·</span>
            <Link
              to="/workouts?tab=history"
              className="text-xs font-medium text-ink-2 hover:text-ink transition-colors"
            >
              History
            </Link>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-ink">
            Progressive overload
          </h1>
          <p className="text-sm text-ink-2 max-w-2xl leading-relaxed">
            Weight, volume, and estimated 1RM progress over time for each exercise.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-surface border border-line p-4 sm:p-5 rounded-xl space-y-1 shadow-[var(--shadow-card)]">
            <div className="text-xs text-muted flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5 text-muted" />
              Workouts
            </div>
            <div className="text-2xl font-bold text-ink tabular-nums">
              {formatNumber(data?.totalWorkoutsCompleted || 0)}
            </div>
            <div className="text-xs text-muted">Completed</div>
          </div>

          <div className="bg-surface border border-line p-4 sm:p-5 rounded-xl space-y-1 shadow-[var(--shadow-card)]">
            <div className="text-xs text-muted flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-muted" />
              Exercises
            </div>
            <div className="text-2xl font-bold text-ink tabular-nums">
              {formatNumber(data?.trackedExercisesCount || 0)}
            </div>
            <div className="text-xs text-muted">Tracked</div>
          </div>

          <div className="bg-surface border border-l-[3px] border-l-brand border-line p-4 sm:p-5 rounded-xl space-y-1 shadow-[var(--shadow-card)]">
            <div className="text-xs text-muted flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-brand" />
              Best est. 1RM
            </div>
            <div className="text-2xl font-bold text-ink tabular-nums">
              {selectedEx ? formatKg(selectedEx.bestEstimated1RM) : '--'}
            </div>
            <div className="text-xs text-muted">Selected exercise</div>
          </div>

          <div className="bg-surface border border-line p-4 sm:p-5 rounded-xl space-y-1 shadow-[var(--shadow-card)]">
            <div className="text-xs text-muted flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-muted" />
              Total volume
            </div>
            <div className="text-2xl font-bold text-ink tabular-nums">
              {selectedEx ? formatKg(selectedEx.totalVolumeAllTime) : '--'}
            </div>
            <div className="text-xs text-muted">All-time</div>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl rr-alert-danger text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Mobile Quick Exercise Switcher */}
          {(data?.exercises || []).length > 0 && (
            <div className="lg:hidden bg-surface border border-line rounded-xl p-3.5 space-y-2 shadow-[var(--shadow-card)]">
              <label htmlFor="mobile-overload-select" className="text-xs font-semibold text-ink-2 block">
                Select tracked exercise ({data.exercises.length})
              </label>
              <select
                id="mobile-overload-select"
                value={selectedExerciseId || selectedEx?.exerciseId || selectedEx?.exerciseName || ''}
                onChange={(e) => handleSelectExercise(e.target.value)}
                className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3 text-sm text-ink focus:outline-none focus:border-brand"
              >
                {data.exercises.map((ex) => (
                  <option key={ex.exerciseId || ex.exerciseName} value={ex.exerciseId || ex.exerciseName}>
                    {ex.exerciseName} ({ex.totalSessions} sessions · 1RM {formatKg(ex.bestEstimated1RM)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Exercise Selector (Desktop) */}
          <div className="hidden lg:block lg:col-span-1 bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-muted" />
                Exercises
              </h2>
              <span className="text-xs text-muted tabular-nums">
                {filteredExercises.length}
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search logged exercises..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-input border border-line-strong rounded-lg pl-9 pr-3 py-2 text-xs sm:text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
              />
            </div>

            {loading && !data ? (
              <div className="py-8 flex items-center justify-center text-muted gap-2 text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-brand" />
                <span>Loading...</span>
              </div>
            ) : filteredExercises.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted space-y-1.5">
                <p>No exercises matching &ldquo;{searchQuery}&rdquo;.</p>
                <p>Log a workout to start tracking exercise progress.</p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[480px] overflow-y-auto pr-1">
                {filteredExercises.map((ex) => {
                  const isSelected = ex.exerciseId === selectedExerciseId || ex.exerciseName === selectedEx?.exerciseName;
                  return (
                    <button
                      type="button"
                      key={ex.exerciseId || ex.exerciseName}
                      onClick={() => handleSelectExercise(ex.exerciseId || ex.exerciseName)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'border-l-[3px] border-l-brand border-line-strong bg-surface-2 font-medium'
                          : 'border-line bg-app/40 hover:border-line-strong text-ink'
                      }`}
                    >
                      <div className="space-y-0.5 truncate pr-2">
                        <div className="font-semibold text-xs sm:text-sm truncate text-ink">
                          {ex.exerciseName}
                        </div>
                        <div className="text-xs text-muted flex items-center gap-2 tabular-nums">
                          <span>{ex.totalSessions} workouts</span>
                          <span>·</span>
                          <span>1RM: <strong className="text-ink-2 font-semibold">{formatKg(ex.bestEstimated1RM)}</strong></span>
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-brand' : 'text-muted'}`} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Exercise Details */}
          <div className="lg:col-span-2 space-y-6">
            {!selectedEx ? (
              <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-4">
                <Dumbbell className="w-10 h-10 text-muted mx-auto" />
                <h3 className="text-lg font-semibold text-ink">Select an exercise</h3>
                <p className="text-sm text-ink-2 max-w-md mx-auto">
                  Log workouts to see your estimated 1RM trends and next-session weight targets.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/workouts')}
                  className="px-5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white font-semibold text-xs cursor-pointer"
                >
                  Go to Workouts
                </button>
              </div>
            ) : (
              <>
                <OverloadCharts
                  history={historyList}
                  nextTarget={nextTarget}
                  weeklyTrends={data?.weeklyTrends || []}
                />

                <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4 shadow-[var(--shadow-card)]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-brand-ink">
                        Selected exercise
                      </div>
                      <h2 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
                        {selectedEx.exerciseName}
                      </h2>
                    </div>

                    <span className="px-3 py-1 rounded-md bg-surface-2 border border-line text-xs text-ink-2 self-start sm:self-auto tabular-nums">
                      {selectedEx.totalSessions} workouts logged
                    </span>
                  </div>

                  {nextTarget && (
                    <div className="mt-4 pt-4 border-t border-line space-y-3">
                      <div className="flex items-center gap-2">
                        <Target className="w-4 h-4 text-brand" />
                        <h3 className="text-xs font-semibold text-ink">
                          Next workout targets
                        </h3>
                      </div>

                      <p className="text-xs text-ink-2 leading-relaxed">
                        Aim for one of these targets next session:
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                        <div className="bg-surface-2 border border-line rounded-lg p-3 space-y-1">
                          <div className="text-xs font-semibold text-brand-ink">Add weight</div>
                          <div className="text-base font-bold text-ink tabular-nums">
                            {nextTarget.loadProgression.targetWeightKg} kg × {nextTarget.loadProgression.targetReps}
                          </div>
                          <div className="text-xs text-muted leading-tight">
                            {nextTarget.loadProgression.rationale}
                          </div>
                        </div>

                        <div className="bg-surface-2 border border-line rounded-lg p-3 space-y-1">
                          <div className="text-xs font-semibold text-ink-2">Add reps</div>
                          <div className="text-base font-bold text-ink tabular-nums">
                            {nextTarget.repProgression.targetWeightKg} kg × {nextTarget.repProgression.targetReps}
                          </div>
                          <div className="text-xs text-muted leading-tight">
                            {nextTarget.repProgression.rationale}
                          </div>
                        </div>

                        <div className="bg-surface-2 border border-line rounded-lg p-3 space-y-1">
                          <div className="text-xs font-semibold text-ink-2">More volume</div>
                          <div className="text-base font-bold text-ink tabular-nums">
                            {nextTarget.volumeProgression.targetWeightKg} kg × {nextTarget.volumeProgression.targetReps}
                          </div>
                          <div className="text-xs text-muted leading-tight">
                            {nextTarget.volumeProgression.rationale}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4 shadow-[var(--shadow-card)]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                      <LineChart className="w-4 h-4 text-muted" />
                      Session history
                    </h3>
                    <span className="text-xs text-muted tabular-nums">
                      {historyList.length} sessions
                    </span>
                  </div>

                  {historyList.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted">
                      No sessions recorded for this exercise yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {historyList.slice().reverse().map((hist, idx) => {
                        const isOverloaded = hist.overloadStatus === 'OVERLOADED';
                        const isMaintained = hist.overloadStatus === 'MAINTAINED';
                        return (
                          <div
                            key={hist.workoutId || idx}
                            className={`p-4 rounded-xl border transition-colors ${
                              isOverloaded
                                ? 'bg-surface-2 border-l-[3px] border-l-brand border-line-strong'
                                : 'bg-surface-2 border-line'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                              <div>
                                <div className="text-sm font-semibold text-ink flex items-center gap-2 flex-wrap">
                                  <span>{hist.workoutTitle || 'Workout'}</span>
                                  {isOverloaded && (
                                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink tabular-nums">
                                      +{hist.deltaPercent > 0 ? `${hist.deltaPercent}%` : 'Progress'}
                                    </span>
                                  )}
                                  {isMaintained && (
                                    <span className="px-2 py-0.5 rounded text-[11px] bg-surface border border-line text-muted">
                                      Maintained
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-muted mt-0.5 tabular-nums">
                                  {hist.date} · {hist.setsCount} sets
                                </div>
                              </div>

                              <div className="flex items-center gap-4 text-right tabular-nums">
                                <div>
                                  <div className="text-[11px] text-muted">Top set</div>
                                  <div className="text-sm font-bold text-ink">
                                    {hist.topWeightKg}kg × {hist.topReps}
                                  </div>
                                </div>

                                <div>
                                  <div className="text-[11px] text-muted">Est. 1RM</div>
                                  <div className="text-sm font-bold text-brand-ink">
                                    {formatKg(hist.estimated1RM)}
                                  </div>
                                </div>

                                <div>
                                  <div className="text-[11px] text-muted">Volume</div>
                                  <div className="text-sm font-bold text-ink-2">
                                    {formatKg(hist.volumeKg)}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {Array.isArray(hist.sets) && hist.sets.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-line">
                                {hist.sets.map((s, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="px-2 py-1 rounded bg-surface border border-line text-xs text-ink-2 tabular-nums"
                                  >
                                    #{s.setNumber}: <strong className="text-ink">{s.weightKg}kg</strong> × {s.repsCompleted}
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

                {Array.isArray(data?.weeklyTrends) && data.weeklyTrends.length > 0 && (
                  <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-3 shadow-[var(--shadow-card)]">
                    <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-muted" />
                      Weekly volume breakdown
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                      {data.weeklyTrends.map((wTrend) => (
                        <div
                          key={wTrend.week}
                          className="p-3 rounded-lg bg-surface-2 border border-line text-center space-y-0.5 tabular-nums"
                        >
                          <div className="text-xs text-muted">
                            {wTrend.week}
                          </div>
                          <div className="text-base font-bold text-ink">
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
