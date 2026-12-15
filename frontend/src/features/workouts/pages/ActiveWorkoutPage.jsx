import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Play,
  Pause,
  Plus,
  Check,
  Edit2,
  Zap,
  Loader2,
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  Clock,
  Timer,
} from 'lucide-react';
import { workoutService, exerciseService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { queryKeys } from '../../../lib/queryKeys';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { useToast } from '../../../hooks/useToast';
import { formatVolume } from '../../../utils/formatters';
import { calculateSessionXpEstimate } from '../../../constants/progression';
import { computeWorkoutTotals, getWorkoutRewardDisplay } from '../utils/workoutCalculations';
import {
  formatClockTime,
  formatTimerDuration,
  computeLivePausedSeconds,
} from '../utils/workoutTimeDisplay';
import { useActiveWorkout, getWorkoutSetPayload } from '../hooks/useActiveWorkout';
import { useRestTimer } from '../hooks/useRestTimer';
import ExerciseCard from '../components/ExerciseCard';
import RestTimerDock from '../components/RestTimerDock';
import PlateCalculatorModal from '../components/PlateCalculatorModal';
import ExercisePickerModal from '../components/ExercisePickerModal';
import SaveWorkoutRoutineModal from '../components/routines/SaveWorkoutRoutineModal';
import ConfirmModal from '../../../components/shared/ConfirmModal';
import InfoTooltip from '../../../components/shared/InfoTooltip';

export const ActiveWorkoutPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workoutId = searchParams.get('id') || 'active-session';

  const { profile, refetchProfile, isXpMaxed } = useAuthContext();
  const preferredUnits = profile?.preferredUnits || 'METRIC_KG';
  const toast = useToast();
  const { state, actions } = useActiveWorkout(workoutId);
  const restTimer = useRestTimer(workoutId);

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isPlatesOpen, setIsPlatesOpen] = useState(false);
  const [plateInitialWeight, setPlateInitialWeight] = useState(100);
  const [isCompleting, setIsCompleting] = useState(false);
  const [finishError, setFinishError] = useState('');
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [isSaveRoutineOpen, setIsSaveRoutineOpen] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(() => Date.now());

  useEffect(() => {
    const intervalMs = state.isPaused ? 1000 : 10000;
    const id = setInterval(() => {
      setCurrentTimeMs(Date.now());
    }, intervalMs);
    return () => clearInterval(id);
  }, [state.isPaused]);

  const startedAtLabel = useMemo(() => formatClockTime(state.startedAt), [state.startedAt]);
  const currentTimeLabel = useMemo(() => formatClockTime(currentTimeMs), [currentTimeMs]);
  const livePausedSeconds = useMemo(
    () =>
      computeLivePausedSeconds(
        {
          totalPausedSeconds: state.totalPausedSeconds,
          isPaused: state.isPaused,
          pausedAt: state.pausedAt,
        },
        currentTimeMs
      ),
    [state.totalPausedSeconds, state.isPaused, state.pausedAt, currentTimeMs]
  );

  // Calculate live total working volume (respecting unilateral 2-side multiplier & excluding warmup), working sets, and working reps
  const {
    totalVolumeKg,
    completedSetsCount,
    totalReps,
    warmupSetsCount,
    totalExercises,
    musclesWorked,
    equipmentUsed,
  } = useMemo(() => computeWorkoutTotals(state.exercises), [state.exercises]);

  const estimatedXp = useMemo(
    () =>
      calculateSessionXpEstimate({
        completedWorkingSets: completedSetsCount,
        totalReps,
        totalVolumeKg,
        durationSeconds: state.elapsedSeconds,
        effortMultiplier: state.effortMultiplier,
        intensityNumber: state.workoutIntensity,
        streakDays: profile?.currentStreak || 0,
      }),
    [completedSetsCount, totalReps, totalVolumeKg, state.elapsedSeconds, state.effortMultiplier, state.workoutIntensity, profile?.currentStreak]
  );

  const handleOpenPlates = useCallback((weight) => {
    setPlateInitialWeight(Number(weight) || 100);
    setIsPlatesOpen(true);
  }, []);

  const handleFinishWorkout = async () => {
    if (!/^[a-f\d]{24}$/i.test(state.workoutId)) {
      setFinishError('Workout session identifier is invalid. Reload this page and try again.');
      return;
    }

    setIsCompleting(true);
    setFinishError('');
    await actions.cancelPendingAutosave?.();

    try {
      const res = await workoutService.complete(state.workoutId, {
        title: state.workoutTitle,
        perceivedRpe: state.effortMultiplier >= 2.0 ? 10 : state.effortMultiplier >= 1.5 ? 9 : 7,
        effortMultiplier: state.effortMultiplier,
        ...(state.workoutIntensity > 1.0 ? { intensityNumber: state.workoutIntensity } : {}),
        notes: state.workoutNotes,
        durationSeconds: state.elapsedSeconds,
        totalRestSeconds: restTimer.totalRestSeconds,
        sets: getWorkoutSetPayload(state.exercises),
      });

      const backendResult = res?.data || res;
      if (!backendResult?.workout) {
        throw new Error('Server did not return confirmation of completed workout.');
      }

      actions.clearSessionBackup();
      restTimer.clearSessionRestTotal();
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.routines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });

      try {
        await refetchProfile?.();
      } catch (err) {
        console.warn('Profile refetch warning:', err);
      }

      const reward = getWorkoutRewardDisplay(backendResult.workout, backendResult);
      const badgesCount = (backendResult?.badgesUnlocked || []).length;
      const badgeSuffix = badgesCount ? ` · ${badgesCount} new badge${badgesCount > 1 ? 's' : ''}` : '';

      if (reward.xpCapReached && reward.value === 0) {
        toast.success(`Workout complete! Daily ${reward.shortLabel} cap reached${badgeSuffix}`);
      } else {
        toast.success(`Workout complete! +${reward.value} ${reward.label}${badgeSuffix}`);
      }

      navigate(`/workouts/${state.workoutId}?completed=1`, {
        replace: true,
        state: {
          completionResult: backendResult,
          justCompleted: true,
        },
      });
    } catch (err) {
      actions.resumeAutosave?.();
      setFinishError(err?.message || 'Could not complete this workout. Please retry.');
    } finally {
      setIsCompleting(false);
    }
  };

  const handleDiscardWorkout = async () => {
    setIsDiscarding(true);
    await actions.cancelPendingAutosave?.();
    try {
      if (/^[a-f\d]{24}$/i.test(state.workoutId)) {
        await workoutService.discard(state.workoutId);
      }
      actions.clearSessionBackup();
      restTimer.clearSessionRestTotal();
      setIsDiscardConfirmOpen(false);
      navigate('/workouts');
    } catch (err) {
      actions.resumeAutosave?.();
      setFinishError(err?.message || 'Unable to discard this workout right now. Please try again.');
      setIsDiscardConfirmOpen(false);
    } finally {
      setIsDiscarding(false);
    }
  };

  const formatTimer = formatTimerDuration;

  if (!state.workoutLoaded) {
    return (
      <div className="min-h-screen bg-app text-ink flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-4">
          {state.workoutError ? (
            <>
              <AlertTriangle className="w-10 h-10 text-brand mx-auto" />
              <p className="text-sm text-brand-ink" role="alert">{state.workoutError}</p>
              <button
                type="button"
                onClick={() => navigate('/workouts')}
                className="min-h-[42px] px-5 py-2 bg-surface-2 hover:bg-surface-3 border border-line text-ink text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                Back to Workouts
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-brand" />
              <span className="text-xs text-muted font-medium">
                Loading workout...
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app text-ink pb-32">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-line px-4 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/workouts')}
              className="min-w-[42px] min-h-[42px] rounded-lg bg-surface-2 hover:bg-surface-3 border border-line flex items-center justify-center text-ink-2 hover:text-ink transition-colors cursor-pointer shrink-0"
              aria-label="Back to workouts"
              title="Back to workouts"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              {state.isEditingTitle ? (
                <input
                  type="text"
                  defaultValue={state.workoutTitle}
                  autoFocus
                  onBlur={(e) => actions.updateTitle(e.target.value.trim() || 'Workout')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') actions.updateTitle(e.currentTarget.value.trim() || 'Workout');
                    if (e.key === 'Escape') actions.setEditingTitle(false);
                  }}
                  className="bg-input border border-brand rounded-lg px-2.5 py-1 text-sm sm:text-base font-bold text-ink focus:outline-none w-full"
                />
              ) : (
                <button
                  type="button"
                  className="flex items-center gap-1.5 group cursor-pointer text-left max-w-full"
                  onClick={() => actions.setEditingTitle(true)}
                  aria-label="Edit workout title"
                >
                  <h1 className="text-sm sm:text-base font-bold text-ink tracking-tight truncate">
                    {state.workoutTitle}
                  </h1>
                  <Edit2 className="w-3.5 h-3.5 text-muted opacity-60 group-hover:opacity-100 transition-opacity shrink-0" />
                </button>
              )}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs text-muted">
                <span className={state.saveStatus === 'error' ? 'text-brand-ink font-medium' : state.saveStatus === 'saving' ? 'text-[var(--warn-ink)]' : 'text-muted'}>
                  {state.saveStatus === 'saving' ? 'Saving...' : state.saveStatus === 'error' ? 'Sync error' : 'Saved'}
                </span>
                <span>·</span>
                <span className="tabular-nums">{state.exercises.length} {state.exercises.length === 1 ? 'exercise' : 'exercises'}</span>
                {(startedAtLabel || currentTimeLabel) && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-ink-2">
                      <Clock className="w-3 h-3 text-muted shrink-0" />
                      {startedAtLabel ? `Started ${startedAtLabel} · ` : ''}
                      {currentTimeLabel ? `Now ${currentTimeLabel}` : ''}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {state.exercises.length > 0 && (
              <button
                type="button"
                onClick={() => setIsSaveRoutineOpen(true)}
                title="Save as new routine or update an existing routine"
                className="min-h-[42px] px-3 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink-2 hover:text-ink flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-brand" />
                <span className="hidden sm:inline">{state.routineId ? 'Save / Update Routine' : 'Save Routine'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (!restTimer.isRestActive) {
                  restTimer.startRest();
                } else if (restTimer.isPaused) {
                  restTimer.resumeRest();
                } else {
                  restTimer.pauseRest();
                }
              }}
              aria-label={
                restTimer.isRestActive
                  ? `Rest timer ${formatTimer(restTimer.restRemaining)}${restTimer.isPaused ? ' (paused)' : ''}`
                  : 'Start rest timer'
              }
              title={restTimer.isRestActive ? 'Pause or resume rest timer' : 'Start rest timer'}
              className={`min-h-[42px] px-3 rounded-lg border flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                restTimer.isRestActive
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-brand-ink'
                  : 'bg-surface-2 border-line text-ink-2 hover:text-ink hover:bg-surface-3'
              }`}
            >
              <Timer className={`w-3.5 h-3.5 ${restTimer.isRestActive ? 'text-brand' : 'text-muted'}`} />
              <span className="tabular-nums font-bold">
                {restTimer.isRestActive ? formatTimer(restTimer.restRemaining) : 'Rest'}
              </span>
            </button>
            <button
              type="button"
              onClick={actions.togglePause}
              aria-label={state.isPaused ? 'Resume workout timer' : 'Pause workout timer'}
              title={state.isPaused ? 'Resume workout timer' : 'Pause workout timer'}
              className={`min-h-[42px] px-3.5 rounded-lg border flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                state.isPaused
                  ? 'border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-ink)]'
                  : 'bg-surface-2 border-line text-ink hover:bg-surface-3'
              }`}
            >
              {state.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5 text-muted" />}
              <span className="tabular-nums font-bold">{formatTimer(state.elapsedSeconds)}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-5 space-y-5">
        {/* Metric Summary & Effort */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-surface border border-line rounded-xl p-3.5 text-center">
            <div className="text-xs font-medium text-muted">Working Volume</div>
            <div className="text-base sm:text-lg font-bold text-ink mt-0.5 tabular-nums">
              {formatVolume(totalVolumeKg, preferredUnits)}
            </div>
          </div>

          <div className="bg-surface border border-line rounded-xl p-3.5 text-center">
            <div className="text-xs font-medium text-muted">Sets · Reps</div>
            <div className="text-base sm:text-lg font-bold text-ink mt-0.5 tabular-nums">
              {completedSetsCount} <span className="text-xs font-medium text-muted">({totalReps} reps)</span>
            </div>
          </div>

          <div className="col-span-2 bg-surface border border-line rounded-xl p-2 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <div className="shrink-0">
                <InfoTooltip label="Explain workout effort and XP" align="left">
                  Effort tiers estimate workout XP: 1.0x Normal = normal effort, 1.5x Hard = harder training, 2.0x Max = near-maximal effort. Complete 3 working sets to unlock the session reward.
                </InfoTooltip>
              </div>
              {[
                { val: 1.0, label: '1.0x Normal' },
                { val: 1.5, label: '1.5x Hard' },
                { val: 2.0, label: '2.0x Max', icon: Zap },
              ].map((tier) => (
                <button
                  key={tier.val}
                  type="button"
                  onClick={() => actions.setEffort(tier.val)}
                  className={`flex-1 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1 border ${
                    state.effortMultiplier === tier.val
                      ? 'bg-brand border-brand text-white'
                      : 'bg-surface-2 border-line text-ink-2 hover:text-ink'
                  }`}
                >
                  {tier.icon && <tier.icon className="w-3.5 h-3.5" />}
                  <span>{tier.label}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between px-1 text-[11px] text-muted tabular-nums">
              <span>
                {completedSetsCount === 0
                  ? 'Check off at least 1 working set to earn XP'
                  : totalReps <= 0 && state.elapsedSeconds < 60
                    ? 'Log reps (> 0) or train 60s+ to earn XP'
                    : completedSetsCount < 3
                      ? `Proportional XP · ${3 - completedSetsCount} more set${3 - completedSetsCount === 1 ? '' : 's'} for full base`
                      : 'PRs add +2 base XP'}
              </span>
              <span className="font-semibold text-ink">
                Est. +{estimatedXp} {isXpMaxed ? 'Blood' : 'XP'}
              </span>
            </div>
          </div>
        </div>

        {/* Session Timing Breakdown */}
        <div className="bg-surface border border-line rounded-xl px-3.5 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-ink-2">
            <Clock className="w-3.5 h-3.5 text-muted shrink-0" />
            <span className="font-medium">
              {startedAtLabel && currentTimeLabel
                ? `${startedAtLabel} – ${currentTimeLabel}`
                : startedAtLabel || currentTimeLabel || 'Live'}
            </span>
          </span>
          <span className="text-muted">
            Active <strong className="text-ink font-semibold">{formatTimer(state.elapsedSeconds)}</strong>
          </span>
          <span className="text-muted">
            Paused <strong className={`font-semibold ${state.isPaused ? 'text-[var(--warn-ink)]' : 'text-ink'}`}>{formatTimer(livePausedSeconds)}</strong>
          </span>
          <span className="text-muted">
            Rest taken <strong className={`font-semibold ${restTimer.isRestActive ? 'text-brand-ink' : 'text-ink'}`}>{formatTimer(restTimer.totalRestSeconds)}</strong>
          </span>
        </div>

        {(totalExercises > 0 || musclesWorked.length > 0 || equipmentUsed.length > 0 || warmupSetsCount > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-2">
            {totalExercises > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-surface border border-line font-medium tabular-nums">
                {totalExercises} active {totalExercises === 1 ? 'exercise' : 'exercises'}
              </span>
            )}
            {warmupSetsCount > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-surface border border-line text-muted tabular-nums">
                {warmupSetsCount} warmup {warmupSetsCount === 1 ? 'set' : 'sets'}
              </span>
            )}
            {musclesWorked.slice(0, 5).map((m) => (
              <span key={m} className="px-2 py-0.5 rounded-md bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink font-medium">
                {m}
              </span>
            ))}
            {equipmentUsed.slice(0, 4).map((eq) => (
              <span key={eq} className="px-2 py-0.5 rounded-md bg-surface-2 border border-line text-muted uppercase">
                {eq.replaceAll('_', ' ')}
              </span>
            ))}
          </div>
        )}

        {finishError && (
          <div className="p-3.5 rr-alert-danger rounded-lg text-xs sm:text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{finishError}</span>
          </div>
        )}

        {/* Exercises */}
        <div className="space-y-4">
          {state.exercises.map((exercise, exerciseIndex) => (
            <ExerciseCard
              key={`${exercise.id || 'exercise'}-${exerciseIndex}`}
              exercise={exercise}
              exerciseIndex={exerciseIndex}
              preferredUnits={preferredUnits}
              onUpdateSet={actions.updateSet}
              onToggleSetComplete={actions.toggleSetComplete}
              onAddSet={actions.addSet}
              onRemoveSet={actions.removeSet}
              onRemoveExercise={actions.removeExercise}
              onOpenPlates={handleOpenPlates}
              onStartRestTimer={() => restTimer.startRest()}
              onToggleSides={actions.toggleExerciseSides}
            />
          ))}

          {state.exercises.length === 0 && (
            <div className="text-center py-12 bg-surface border border-line rounded-xl p-8 space-y-4">
              <p className="text-ink-2 text-sm">
                No exercises added yet. Add an exercise to start logging sets.
              </p>
              <button
                type="button"
                onClick={() => setIsPickerOpen(true)}
                className="min-h-[42px] px-5 bg-brand hover:bg-brand-hover text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                Add exercise
              </button>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => setIsPickerOpen(true)}
            className="flex-1 min-h-[46px] rounded-xl bg-surface hover:bg-surface-2 border border-line text-ink text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-brand" />
            <span>Add exercise</span>
          </button>

          <button
            type="button"
            onClick={handleFinishWorkout}
            disabled={isCompleting}
            className="flex-1 min-h-[46px] rounded-xl bg-brand hover:bg-brand-hover disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isCompleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Finishing...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Finish workout</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsDiscardConfirmOpen(true)}
            className="sm:w-auto px-5 min-h-[46px] rounded-xl bg-surface hover:bg-surface-2 border border-line hover:border-brand/40 text-ink-2 hover:text-brand-ink text-sm font-medium transition-colors cursor-pointer"
          >
            Discard
          </button>
        </div>
      </main>

      <RestTimerDock
        restRemaining={restTimer.restRemaining}
        totalRest={restTimer.totalRest}
        isRestActive={restTimer.isRestActive}
        isPaused={restTimer.isPaused}
        onPause={restTimer.pauseRest}
        onResume={restTimer.resumeRest}
        onSkip={restTimer.skipRest}
        onAddRest={restTimer.addRest}
        onStartRest={restTimer.startRest}
      />

      <ExercisePickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelectExercise={(exercise, ghostPerformance) => {
          actions.addExercise(exercise, ghostPerformance);
          const exId = String(exercise?._id || exercise?.id || '');
          if (!ghostPerformance && /^[a-f\d]{24}$/i.test(exId)) {
            exerciseService.getLastPerformance(exId)
              .then((perfRes) => {
                const data = perfRes?.data || perfRes;
                if (data?.sets?.length) {
                  actions.applyGhostPerformance(exId, data);
                }
              })
              .catch(() => {});
          }
        }}
      />

      <PlateCalculatorModal
        isOpen={isPlatesOpen}
        onClose={() => setIsPlatesOpen(false)}
        initialWeight={plateInitialWeight}
      />

      <SaveWorkoutRoutineModal
        isOpen={isSaveRoutineOpen}
        onClose={() => setIsSaveRoutineOpen(false)}
        workoutId={state.workoutId}
        workoutTitle={state.workoutTitle}
        sourceRoutineId={state.routineId}
        sourceDayNumber={state.routineDayNumber}
        exercises={state.exercises}
        onFlushSync={actions.flushSync}
        onSaved={({ message }) => toast.success(message)}
      />

      <ConfirmModal
        isOpen={isDiscardConfirmOpen}
        onCancel={() => setIsDiscardConfirmOpen(false)}
        onConfirm={handleDiscardWorkout}
        isLoading={isDiscarding}
        title="Discard workout?"
        message="All sets logged in this session will be deleted. This cannot be undone."
        confirmLabel="Discard"
        cancelLabel="Keep"
        variant="danger"
      />
    </div>
  );
};

export default ActiveWorkoutPage;
