import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Play,
  Pause,
  Plus,
  Trash2,
  Check,
  Edit2,
  Flame,
  Zap,
  Loader2,
  AlertTriangle,
  ArrowLeft,
  Disc,
} from 'lucide-react';
import { workoutService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/AuthContext';
import { formatKg } from '../../../utils/formatters';
import { useActiveWorkout, getWorkoutSetPayload } from '../hooks/useActiveWorkout';
import { useRestTimer } from '../hooks/useRestTimer';
import ExerciseCard from '../components/ExerciseCard';
import RestTimerDock from '../components/RestTimerDock';
import PlateCalculatorModal from '../components/PlateCalculatorModal';
import ExercisePickerModal from '../components/ExercisePickerModal';
import WorkoutCelebrationModal from '../components/WorkoutCelebrationModal';
import ConfirmModal from '../../../components/shared/ConfirmModal';
import { useToast } from '../../../hooks/useToast';

export const ActiveWorkoutPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workoutId = searchParams.get('id') || 'active-session';

  const { profile, refetchProfile, isXpMaxed } = useAuthContext();
  const { state, actions } = useActiveWorkout(workoutId);
  const restTimer = useRestTimer();
  const toast = useToast();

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
    setIsDiscarding(true);
    try {
      if (/^[a-f\d]{24}$/i.test(state.workoutId)) {
        await workoutService.discard(state.workoutId);
      }
      actions.clearSessionBackup();
      setIsDiscardConfirmOpen(false);
      navigate('/workouts');
    } catch (err) {
      console.warn('Discard failed:', err);
      actions.clearSessionBackup();
      setIsDiscardConfirmOpen(false);
      navigate('/workouts');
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
      <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-4">
          {state.workoutError ? (
            <>
              <AlertTriangle className="w-10 h-10 text-red-500 mx-auto" />
              <p className="text-sm text-red-300 font-mono" role="alert">{state.workoutError}</p>
              <button
                type="button"
                onClick={() => navigate('/workouts')}
                className="px-6 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-white font-mono text-xs uppercase font-bold rounded-xl transition-colors cursor-pointer"
              >
                Back to Routines
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#E10600]" />
              <span className="text-xs font-mono uppercase tracking-widest text-neutral-400">
                Initializing Crucible Session...
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white pb-32">
      {/* Viewport Top App Bar */}
      <header className="sticky top-0 z-30 bg-[#0E0E0E]/90 backdrop-blur-md border-b border-white/10 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/workouts')}
              className="w-9 h-9 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-white/5 flex items-center justify-center text-neutral-400 hover:text-white transition-colors cursor-pointer shrink-0"
              title="Return to routines"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              {state.isEditingTitle ? (
                <input
                  type="text"
                  defaultValue={state.workoutTitle}
                  autoFocus
                  onBlur={(e) => actions.updateTitle(e.target.value.trim() || 'Crucible Session')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') actions.updateTitle(e.currentTarget.value.trim() || 'Crucible Session');
                    if (e.key === 'Escape') actions.setEditingTitle(false);
                  }}
                  className="bg-neutral-950 border border-[#E10600] rounded-lg px-2.5 py-1 text-sm sm:text-base font-bold text-white focus:outline-none w-full"
                />
              ) : (
                <div className="flex items-center gap-1.5 group cursor-pointer" onClick={() => actions.setEditingTitle(true)}>
                  <h1 className="text-sm sm:text-base font-bold text-white tracking-wide truncate">
                    {state.workoutTitle}
                  </h1>
                  <Edit2 className="w-3 h-3 text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              )}
              <div className="flex items-center gap-2 mt-0.5 text-xs text-neutral-400">
                <span className={state.saveStatus === 'error' ? 'text-red-400 font-semibold' : state.saveStatus === 'saving' ? 'text-amber-400' : 'text-neutral-400'}>
                  {state.saveStatus === 'saving' ? 'Saving...' : state.saveStatus === 'error' ? 'Sync Error' : 'Saved'}
                </span>
                <span>·</span>
                <span>{state.exercises.length} {state.exercises.length === 1 ? 'Exercise' : 'Exercises'}</span>
              </div>
            </div>
          </div>

          {/* Session Timer & Pause Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={actions.togglePause}
              className={`h-9 px-3 rounded-xl border flex items-center gap-1.5 font-mono text-xs font-bold transition-all cursor-pointer ${
                state.isPaused
                  ? 'bg-amber-950/50 border-amber-500/40 text-amber-300'
                  : 'bg-neutral-900 border-white/10 text-white hover:bg-neutral-800'
              }`}
            >
              {state.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5 text-neutral-400" />}
              <span className="tabular-nums">{formatTimer(state.elapsedSeconds)}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto px-4 pt-4 sm:pt-6 space-y-4 sm:space-y-6">
        {/* Metric Summary Ticker & Effort Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl p-3.5 text-center">
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">Total Volume</div>
            <div className="text-base sm:text-lg font-bold font-mono text-white mt-0.5 tabular-nums">
              {formatKg(totalVolumeKg)}
            </div>
          </div>

          <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl p-3.5 text-center">
            <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">Working Sets</div>
            <div className="text-base sm:text-lg font-bold font-mono text-white mt-0.5 tabular-nums">
              {completedSetsCount} Done
            </div>
          </div>

          {/* Effort Multiplier Selector */}
          <div className="col-span-2 bg-[#0E0E0E] border border-white/10 rounded-2xl p-2.5 flex items-center justify-between gap-1.5">
            {[
              { val: 1.0, label: '1.0x Base' },
              { val: 1.5, label: '1.5x Push' },
              { val: 2.0, label: '2.0x Berserk', icon: Zap },
            ].map((tier) => (
              <button
                key={tier.val}
                type="button"
                onClick={() => actions.setEffort(tier.val)}
                className={`flex-1 h-9 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 border ${
                  state.effortMultiplier === tier.val
                    ? 'bg-[#E10600] border-[#E10600] text-white shadow-md shadow-red-950/40'
                    : 'bg-neutral-900 border-white/5 text-neutral-400 hover:text-white'
                }`}
              >
                {tier.icon && <tier.icon className="w-3.5 h-3.5 text-amber-400" />}
                <span>{tier.label}</span>
              </button>
            ))}
          </div>
        </div>

        {finishError && (
          <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl text-red-200 text-xs font-mono flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{finishError}</span>
          </div>
        )}

        {/* Exercises Collection */}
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
            <div className="text-center py-16 bg-[#0E0E0E] border border-white/5 rounded-2xl p-8 space-y-3">
              <p className="text-neutral-400 font-mono text-xs">
                No exercises in this session yet. Add a movement from the armory to start logging.
              </p>
              <button
                type="button"
                onClick={() => setIsPickerOpen(true)}
                className="px-6 h-11 bg-[#E10600] hover:bg-[#C00500] text-white font-mono text-xs font-bold uppercase rounded-xl transition-colors cursor-pointer"
              >
                Add First Exercise
              </button>
            </div>
          )}
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => setIsPickerOpen(true)}
            className="flex-1 min-h-[48px] rounded-2xl bg-neutral-900 hover:bg-neutral-800 border border-white/10 hover:border-white/20 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4 text-[#E10600]" />
            <span>Add Exercise</span>
          </button>

          <button
            type="button"
            onClick={handleFinishWorkout}
            disabled={isCompleting}
            className="flex-1 min-h-[48px] rounded-2xl bg-[#E10600] hover:bg-[#C40500] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xl shadow-red-950/40 transition-all cursor-pointer active:scale-95"
          >
            {isCompleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Finishing...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Finish Workout</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsDiscardConfirmOpen(true)}
            className="sm:w-auto px-5 min-h-[48px] rounded-2xl bg-neutral-950 hover:bg-red-950/30 border border-white/10 hover:border-red-500/30 text-neutral-400 hover:text-red-400 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            Discard
          </button>
        </div>
      </main>

      {/* Floating Bottom Rest Timer Dock */}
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

      {/* Modals */}
      <ExercisePickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelectExercise={(exercise, ghostPerformance) => actions.addExercise(exercise, ghostPerformance)}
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

      {/* Discard Confirmation */}
      <ConfirmModal
        isOpen={isDiscardConfirmOpen}
        onCancel={() => setIsDiscardConfirmOpen(false)}
        onConfirm={handleDiscardWorkout}
        isLoading={isDiscarding}
        title="Discard Workout?"
        message="All sets logged in this session will be permanently discarded. This cannot be undone."
        confirmLabel="Discard Session"
        cancelLabel="Keep Training"
        variant="danger"
      />
    </div>
  );
};

export default ActiveWorkoutPage;
