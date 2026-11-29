import React, { useState, useMemo, useCallback } from 'react';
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
} from 'lucide-react';
import { workoutService, exerciseService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { formatKg } from '../../../utils/formatters';
import { calculateSessionXpEstimate } from '../../../constants/progression';
import { useActiveWorkout, getWorkoutSetPayload } from '../hooks/useActiveWorkout';
import { useRestTimer } from '../hooks/useRestTimer';
import ExerciseCard from '../components/ExerciseCard';
import RestTimerDock from '../components/RestTimerDock';
import PlateCalculatorModal from '../components/PlateCalculatorModal';
import ExercisePickerModal from '../components/ExercisePickerModal';
import WorkoutCelebrationModal from '../components/WorkoutCelebrationModal';
import ConfirmModal from '../../../components/shared/ConfirmModal';

export const ActiveWorkoutPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workoutId = searchParams.get('id') || 'active-session';

  const { profile, refetchProfile, isXpMaxed } = useAuthContext();
  const { state, actions } = useActiveWorkout(workoutId);
  const restTimer = useRestTimer();

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isPlatesOpen, setIsPlatesOpen] = useState(false);
  const [plateInitialWeight, setPlateInitialWeight] = useState(100);
  const [celebration, setCelebration] = useState(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [finishError, setFinishError] = useState('');
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);

  // Calculate live total volume and completed working sets
  const { totalVolumeKg, completedSetsCount } = useMemo(() => {
    let volume = 0;
    let sets = 0;
    for (const ex of state.exercises) {
      for (const s of ex.sets || []) {
        if (s.isCompleted) {
          volume += (Number(s.weightKg) || 0) * (Number(s.reps) || 0);
          if (s.type !== 'WARMUP') {
            sets += 1;
          }
        }
      }
    }
    return { totalVolumeKg: Math.round(volume), completedSetsCount: sets };
  }, [state.exercises]);

  const estimatedXp = useMemo(
    () =>
      calculateSessionXpEstimate({
        completedWorkingSets: completedSetsCount,
        effortMultiplier: state.effortMultiplier,
        intensityNumber: state.workoutIntensity,
      }),
    [completedSetsCount, state.effortMultiplier, state.workoutIntensity]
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

    actions.cancelPendingAutosave?.();
    setIsCompleting(true);
    setFinishError('');

    try {
      const res = await workoutService.complete(state.workoutId, {
        title: state.workoutTitle,
        perceivedRpe: state.effortMultiplier >= 2.0 ? 10 : state.effortMultiplier >= 1.5 ? 9 : 7,
        effortMultiplier: state.effortMultiplier,
        ...(state.workoutIntensity > 1.0 ? { intensityNumber: state.workoutIntensity } : {}),
        notes: state.workoutNotes,
        durationSeconds: state.elapsedSeconds,
        sets: getWorkoutSetPayload(state.exercises),
      });

      const backendResult = res?.data || res;
      if (!backendResult?.workout) {
        throw new Error('Server did not return confirmation of completed workout.');
      }

      actions.clearSessionBackup();

      try {
        await refetchProfile?.();
      } catch (err) {
        console.warn('Profile refetch warning:', err);
      }

      const bloodEarned = Number(backendResult?.bloodAwarded ?? backendResult?.bloodGranted ?? 0);
      const xpEarned = Number(backendResult?.xpAwarded ?? backendResult?.xpGranted ?? 0);
      const isBloodSession = Boolean(isXpMaxed || backendResult?.isXpMaxed || bloodEarned > 0);

      setCelebration({
        xpEarned,
        bloodEarned,
        isBloodSession,
        level: backendResult?.level ?? (profile?.currentLevel || 1),
        rank: backendResult?.rank ?? (profile?.reaperRank || 'Trainee'),
        bloodLevel: backendResult?.bloodLevel ?? (profile?.bloodLevel || 1),
        bloodRank: backendResult?.bloodRank ?? (profile?.bloodRank || 'SANGUINE_INITIATE'),
        isXpMaxed: backendResult?.isXpMaxed || isBloodSession,
        totalVolumeKg: backendResult.workout?.totalVolumeKg ?? totalVolumeKg,
        completedSetsCount: backendResult.workout?.totalSetsCount ?? completedSetsCount,
        durationMinutes: Math.max(1, Math.round(state.elapsedSeconds / 60)),
        prCount: backendResult?.prCount || 0,
        effortMultiplier: state.effortMultiplier,
        isLevelUp: Boolean(backendResult?.progression?.isLevelUp || backendResult?.isLevelUp),
        isRankUp: Boolean(backendResult?.progression?.isRankUp || backendResult?.isRankUp),
        isBloodLevelUp: Boolean(backendResult?.progression?.isBloodLevelUp),
        isBloodRankUp: Boolean(backendResult?.progression?.isBloodRankUp),
        promotedRank: backendResult?.progression?.celebration?.promotedRank || null,
        promotedBloodRank: backendResult?.progression?.celebration?.promotedBloodRank || null,
        cosmeticsUnlocked: backendResult?.progression?.celebration?.cosmeticsUnlocked || [],
        newTotalXp: backendResult?.progression?.newTotalXp ?? (profile?.totalXp || 0),
        newTotalBlood: backendResult?.progression?.newTotalBlood ?? (profile?.blood || 0),
      });
    } catch (err) {
      setFinishError(err?.message || 'Could not complete this workout. Please retry.');
    } finally {
      setIsCompleting(false);
    }
  };

  const handleDiscardWorkout = async () => {
    actions.cancelPendingAutosave?.();
    setIsDiscarding(true);
    try {
      if (/^[a-f\d]{24}$/i.test(state.workoutId)) {
        await workoutService.discard(state.workoutId);
      }
      actions.clearSessionBackup();
      setIsDiscardConfirmOpen(false);
      navigate('/workouts');
    } catch (err) {
      setFinishError(err?.message || 'Unable to discard this workout right now. Please try again.');
      setIsDiscardConfirmOpen(false);
    } finally {
      setIsDiscarding(false);
    }
  };

  const formatTimer = (secs) => {
    const hours = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const remainder = secs % 60;
    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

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
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/workouts')}
              className="min-w-[42px] min-h-[42px] rounded-lg bg-surface-2 hover:bg-surface-3 border border-line flex items-center justify-center text-ink-2 hover:text-ink transition-colors cursor-pointer shrink-0"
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
                <div className="flex items-center gap-1.5 group cursor-pointer" onClick={() => actions.setEditingTitle(true)}>
                  <h1 className="text-sm sm:text-base font-bold text-ink tracking-tight truncate">
                    {state.workoutTitle}
                  </h1>
                  <Edit2 className="w-3.5 h-3.5 text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              )}
              <div className="flex items-center gap-2 mt-0.5 text-xs text-muted">
                <span className={state.saveStatus === 'error' ? 'text-brand-ink font-medium' : state.saveStatus === 'saving' ? 'text-amber-500' : 'text-muted'}>
                  {state.saveStatus === 'saving' ? 'Saving...' : state.saveStatus === 'error' ? 'Sync error' : 'Saved'}
                </span>
                <span>·</span>
                <span className="tabular-nums">{state.exercises.length} {state.exercises.length === 1 ? 'exercise' : 'exercises'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={actions.togglePause}
              className={`min-h-[42px] px-3.5 rounded-lg border flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                state.isPaused
                  ? 'rr-alert-warn'
                  : 'bg-surface-2 border-line text-ink hover:bg-surface-3'
              }`}
            >
              {state.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5 text-muted" />}
              <span className="tabular-nums font-mono font-bold">{formatTimer(state.elapsedSeconds)}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-5 space-y-5">
        {/* Metric Summary & Effort */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-surface border border-line rounded-xl p-3.5 text-center">
            <div className="text-xs font-medium text-muted">Volume</div>
            <div className="text-base sm:text-lg font-mono font-bold text-ink mt-0.5 tabular-nums">
              {formatKg(totalVolumeKg)}
            </div>
          </div>

          <div className="bg-surface border border-line rounded-xl p-3.5 text-center">
            <div className="text-xs font-medium text-muted">Sets done</div>
            <div className="text-base sm:text-lg font-mono font-bold text-ink mt-0.5 tabular-nums">
              {completedSetsCount}
            </div>
          </div>

          <div className="col-span-2 bg-surface border border-line rounded-xl p-2 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1.5">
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
            <div className="flex items-center justify-between px-1 text-[11px] font-mono text-muted">
              <span>
                {completedSetsCount < 3
                  ? `Complete ${3 - completedSetsCount} more working set${3 - completedSetsCount === 1 ? '' : 's'} to unlock session reward`
                  : 'PRs during session add +2 base XP'}
              </span>
              <span className="font-semibold text-brand-ink">
                Est. +{estimatedXp} {isXpMaxed ? 'Blood' : 'XP'}
              </span>
            </div>
          </div>
        </div>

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
              key={exercise.id || `exercise-${exerciseIndex}`}
              exercise={exercise}
              exerciseIndex={exerciseIndex}
              onUpdateSet={actions.updateSet}
              onToggleSetComplete={actions.toggleSetComplete}
              onAddSet={actions.addSet}
              onRemoveSet={actions.removeSet}
              onRemoveExercise={actions.removeExercise}
              onOpenPlates={handleOpenPlates}
              onStartRestTimer={() => restTimer.startRest(90)}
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

      <WorkoutCelebrationModal
        celebration={celebration}
        onViewSummary={() => navigate(`/workouts/${state.workoutId}`)}
        onGoDashboard={() => navigate('/dashboard')}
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
