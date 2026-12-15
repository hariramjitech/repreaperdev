import React, { useState } from 'react';
import { useParams, useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { workoutService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { queryKeys } from '../../../lib/queryKeys';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { useToast } from '../../../hooks/useToast';
import {
  formatVolume,
  formatWeight,
  formatDuration,
  formatDate,
  formatNumber,
} from '../../../utils/formatters';
import { getExerciseMetadata } from '../../../utils/exerciseFormatters';
import { getLevelProgressInfo, formatRankLabel } from '../../../constants/progression';
import { getWorkoutRewardDisplay } from '../utils/workoutCalculations';
import { formatHumanDuration, formatTimeRange } from '../utils/workoutTimeDisplay';
import WorkoutFeedbackCard from '../components/WorkoutFeedbackCard';
import WarriorBadgesSection from '../components/WarriorBadgesSection';
import EditWorkoutModal from '../components/EditWorkoutModal';
import DeleteWorkoutModal from '../components/DeleteWorkoutModal';
import SaveWorkoutRoutineModal from '../components/routines/SaveWorkoutRoutineModal';
import {
  Flame,
  CheckCircle2,
  Trophy,
  ArrowLeft,
  AlertCircle,
  Edit3,
  Trash2,
  Play,
  Shield,
  Zap,
  BookmarkPlus,
  Clock,
} from 'lucide-react';

export const WorkoutSummaryPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { profile, refetchProfile } = useAuthContext();
  const preferredUnits = profile?.preferredUnits || 'METRIC_KG';
  const toast = useToast();
  const isJustCompleted =
    searchParams.get('completed') === '1' || Boolean(location.state?.justCompleted);
  const [isSaveRoutineOpen, setIsSaveRoutineOpen] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');
  const [editForm, setEditForm] = useState({
    title: '',
    notes: '',
    perceivedRpe: 8,
    durationMinutes: 30,
    exercises: [],
  });

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const {
    data: workout,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: queryKeys.workouts.summary(id),
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await workoutService.getById(id);
      const wData = res?.data?.workout || res?.workout || res?.data;
      if (!wData) {
        throw new Error('The server returned no workout details for this session.');
      }
      return wData;
    },
  });

  const error = queryError ? (queryError.message || 'Could not load workout details.') : null;

  const handleOpenEditModal = () => {
    if (!workout) return;
    setEditForm({
      title: workout.title || '',
      notes: workout.notes || '',
      perceivedRpe: workout.perceivedRpe ?? 8,
      durationMinutes: Math.max(1, Math.round((workout.durationSeconds || 0) / 60)),
      exercises: (workout.exercises || []).map((ex) => ({
        exerciseId: ex.exerciseId || ex.id,
        exerciseName: ex.exerciseName || ex.canonicalName || ex.name || 'Exercise',
        laterality: ex.laterality || 'BILATERAL',
        sets: (ex.sets || []).map((s, idx) => ({
          setId: s.setId || s.id || `set-${Date.now()}-${idx}`,
          setNumber: s.setNumber || idx + 1,
          setType: s.setType || 'WORKING',
          weightKg: Number(s.weightKg) || 0,
          repsCompleted: Number(s.repsCompleted ?? s.reps ?? 0),
          rpe: s.rpe ?? 8,
          isCompleted: s.isCompleted !== false,
          laterality: s.laterality || ex.laterality || 'BILATERAL',
          sidesMultiplier: s.sidesMultiplier === 2 ? 2 : 1,
        })),
      })),
    });
    setEditError('');
    setIsEditModalOpen(true);
  };

  const handleUpdateSet = (exIdx, sIdx, field, val) => {
    setEditForm((prev) => {
      const copy = { ...prev, exercises: [...prev.exercises] };
      const ex = { ...copy.exercises[exIdx], sets: [...copy.exercises[exIdx].sets] };
      ex.sets[sIdx] = { ...ex.sets[sIdx], [field]: val };
      copy.exercises[exIdx] = ex;
      return copy;
    });
  };

  const handleAddSet = (exIdx) => {
    setEditForm((prev) => {
      const copy = { ...prev, exercises: [...prev.exercises] };
      const ex = { ...copy.exercises[exIdx], sets: [...copy.exercises[exIdx].sets] };
      const lastSet = ex.sets[ex.sets.length - 1];
        ex.sets.push({
        setId: `set-${Date.now()}-${ex.sets.length}`,
        setNumber: ex.sets.length + 1,
        setType: 'WORKING',
        weightKg: lastSet ? lastSet.weightKg : 0,
        repsCompleted: lastSet ? lastSet.repsCompleted : 10,
        rpe: 8,
        isCompleted: true,
        laterality: ex.laterality || 'BILATERAL',
        sidesMultiplier: ex.laterality === 'UNILATERAL' ? (lastSet?.sidesMultiplier === 1 ? 1 : 2) : 1,
      });
      copy.exercises[exIdx] = ex;
      return copy;
    });
  };

  const handleRemoveSet = (exIdx, sIdx) => {
    setEditForm((prev) => {
      const copy = { ...prev, exercises: [...prev.exercises] };
      const ex = { ...copy.exercises[exIdx], sets: copy.exercises[exIdx].sets.filter((_, i) => i !== sIdx) };
      copy.exercises[exIdx] = ex;
      return copy;
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    setEditError('');

    try {
      const missingExercise = (editForm.exercises || []).find(
        (ex) => !/^[a-f\d]{24}$/i.test(String(ex.exerciseId || ''))
      );
      if (missingExercise) {
        setEditError(`Missing valid catalogue exercise ID for "${missingExercise.exerciseName || 'exercise'}".`);
        setSavingEdit(false);
        return;
      }

      const flattenedSets = (editForm.exercises || []).flatMap((ex) =>
        ex.sets.map((s, idx) => ({
          setId: s.setId,
          exerciseId: String(ex.exerciseId),
          exerciseName: ex.exerciseName,
          setNumber: idx + 1,
          setType: s.setType || 'WORKING',
          weightKg: Number(s.weightKg) || 0,
          repsCompleted: Number(s.repsCompleted) || 0,
          rpe: s.rpe !== '' && s.rpe !== null && s.rpe !== undefined ? Number(s.rpe) : null,
          isCompleted: Boolean(s.isCompleted),
          laterality: s.laterality || ex.laterality || 'BILATERAL',
          sidesMultiplier: s.sidesMultiplier === 2 ? 2 : 1,
        }))
      );

      const payload = {
        title: editForm.title.trim() || 'Iron Session',
        notes: editForm.notes,
        perceivedRpe: editForm.perceivedRpe ? Number(editForm.perceivedRpe) : null,
        durationSeconds: Math.max(0, Math.round(Number(editForm.durationMinutes || 0) * 60)),
        sets: flattenedSets,
      };

      const res = await workoutService.update(workout._id, payload);
      const updated = res?.data?.workout || res?.workout || res?.data;
      if (updated) {
        queryClient.setQueryData(queryKeys.workouts.summary(id), updated);
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.routines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
      queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard.all });
      if (refetchProfile) refetchProfile();
      setIsEditModalOpen(false);
    } catch (err) {
      setEditError(err?.message || 'Failed to update workout');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteWorkout = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await workoutService.delete(workout._id);
      queryClient.removeQueries({ queryKey: queryKeys.workouts.summary(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.routines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
      queryClient.invalidateQueries({ queryKey: queryKeys.leaderboard.all });
      if (refetchProfile) await refetchProfile();
      navigate('/workouts', { replace: true });
    } catch (err) {
      setDeleteError(err?.message || 'Failed to delete workout session');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app text-ink py-12 px-4 max-w-4xl mx-auto space-y-6">
        <div className="h-6 skeleton w-1/4" />
        <div className="h-40 skeleton" />
        <div className="space-y-4">
          <div className="h-28 skeleton" />
          <div className="h-28 skeleton" />
        </div>
      </div>
    );
  }

  if (error || !workout) {
    return (
      <div className="min-h-screen bg-app text-ink py-16 px-4 max-w-md mx-auto text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-brand mx-auto" />
        <h2 className="text-xl font-semibold text-ink">Workout not found</h2>
        <p className="text-sm text-ink-2">{error || 'Unable to load this workout.'}</p>
        <Link
          to="/workouts"
          className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 bg-surface-2 hover:bg-surface-3 border border-line text-ink rounded-lg text-sm font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Workouts</span>
        </Link>
      </div>
    );
  }

  const durationLabel = formatDuration(workout.durationSeconds || 0);
  const isInProgress = workout.status === 'IN_PROGRESS';
  const isDiscarded = workout.status === 'DISCARDED';

  const completion = location.state?.completionResult || workout.completionResult || {};
  const xpBreakdown = completion.xpBreakdown || workout.sessionMeta?.xpBreakdown || null;
  const reward = getWorkoutRewardDisplay(workout, completion);
  const rewardValue = reward.value;
  const rewardLabel = reward.label;
  const isBloodReward = reward.isBlood;

  const totalExercisesCount =
    workout.totalExercises ??
    completion.totalExercises ??
    workout.sessionMeta?.totalExercises ??
    workout.exercises?.length ??
    0;
  const totalSetsCount =
    workout.totalSetsCount ??
    workout.sessionMeta?.workingSetsCount ??
    (workout.exercises || []).reduce(
      (sum, ex) => sum + (ex.sets || []).filter((s) => s.isCompleted !== false && s.setType !== 'WARMUP').length,
      0
    );
  const totalRepsCount =
    workout.totalReps ??
    completion.totalReps ??
    workout.sessionMeta?.totalReps ??
    0;
  const warmupSetsCount = workout.sessionMeta?.warmupSetsCount ?? 0;
  const warmupVolumeKg = workout.sessionMeta?.warmupVolumeKg ?? 0;

  const hasFreshCompletion = Boolean(location.state?.completionResult);
  const displayXpTotal = isBloodReward
    ? (hasFreshCompletion ? (completion.newBlood ?? profile?.blood ?? 0) : (profile?.blood ?? completion.newBlood ?? 0))
    : (hasFreshCompletion ? (completion.newXp ?? profile?.totalXp ?? 0) : (profile?.totalXp ?? completion.newXp ?? 0));
  const activeProgress = getLevelProgressInfo(displayXpTotal, isBloodReward);
  const isPromoted = Boolean(
    completion.progression?.isLevelUp ||
    completion.progression?.isRankUp ||
    completion.progression?.isBloodRankUp
  );
  const sessionBadges = completion.sessionBadges || completion.badgesUnlocked || [];
  const nextBadges = completion.nextBadges || [];
  const unlockedBadges = profile?.badges || completion.badgesUnlocked || [];

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-32 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
          <button
            onClick={() => navigate('/workouts')}
            className="min-h-[40px] px-2 text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-2 transition-colors cursor-pointer self-start"
          >
            <ArrowLeft className="w-4 h-4 text-brand" />
            <span>Back to Workouts</span>
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono text-muted mr-2 hidden sm:inline">
              {formatDate(workout.startedAt || workout.createdAt)}
            </span>

            {isInProgress && (
              <button
                onClick={() => navigate(`/workouts/active?id=${workout._id}`)}
                className="min-h-[40px] px-3.5 py-1.5 bg-brand hover:bg-brand-hover text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Resume</span>
              </button>
            )}

            {!isDiscarded && (
              <>
                <button
                  onClick={() => setIsSaveRoutineOpen(true)}
                  className="min-h-[40px] px-3.5 py-1.5 bg-surface-2 hover:bg-surface-3 border border-line text-ink rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-brand" />
                  <span>{workout.routineId ? 'Save / Update Routine' : 'Save as Routine'}</span>
                </button>
                <button
                  onClick={handleOpenEditModal}
                  className="min-h-[40px] px-3.5 py-1.5 bg-surface-2 hover:bg-surface-3 border border-line text-ink rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-ink-2" />
                  <span>Edit</span>
                </button>
              </>
            )}

            <button
              onClick={() => setIsDeleteModalOpen(true)}
              aria-label="Delete workout"
              className="min-h-[40px] px-3.5 py-1.5 bg-surface-2 hover:bg-brand text-ink-2 hover:text-white border border-line hover:border-transparent rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {isInProgress && (
          <div className="rr-alert-warn rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-semibold">Workout in progress</p>
                <p className="text-xs opacity-90">
                  Resume logging sets, edit details, or finish this workout.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => navigate(`/workouts/active?id=${workout._id}`)}
                className="min-h-[38px] px-4 py-1.5 bg-brand hover:bg-brand-hover text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Resume</span>
              </button>
              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="min-h-[38px] px-3 py-1.5 bg-surface border border-line text-ink-2 hover:text-brand-ink text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        )}

        <div className="bg-surface border border-line rounded-xl p-5 sm:p-7 space-y-5 shadow-[var(--shadow-card)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Flame className="w-4 h-4 text-brand" />
                <span className="text-xs font-medium text-ink-2">
                  {isInProgress ? 'In progress' : 'Completed workout'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-display font-bold text-ink">
                {workout.title || 'Workout Session'}
              </h1>
              {workout.notes && (
                <p className="text-xs text-ink-2 mt-1.5 italic">"{workout.notes}"</p>
              )}
            </div>

            <div className="flex items-center gap-2.5 bg-surface-2 px-4 py-2.5 rounded-xl shrink-0 border border-line">
              <Trophy className="w-5 h-5 text-brand" />
              <div>
                <div className="text-[11px] text-muted">Earned</div>
                <div className="text-base sm:text-lg font-bold text-ink tabular-nums">
                  +{formatNumber(rewardValue)} {rewardLabel}
                </div>
              </div>
            </div>
          </div>

          {isJustCompleted && !isInProgress && (
            <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-brand text-white flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-ink">
                    {isPromoted ? 'Rank Promoted! Workout Recorded' : 'Workout Complete — Tribute Recorded'}
                  </div>
                  <div className="text-xs text-ink-2">
                    {isPromoted
                      ? `Promoted to ${formatRankLabel(completion.progression?.celebration?.promotedBloodRank || completion.progression?.celebration?.promotedRank || completion.rank, activeProgress.rankName)}`
                      : `${activeProgress.rankName} · ${activeProgress.isBlood ? `Blood Lv ${activeProgress.level}` : `Level ${activeProgress.level}`} (${activeProgress.percent}%)`}
                  </div>
                </div>
              </div>
              <Link
                to="/dashboard"
                className="min-h-[38px] px-4 py-1.5 rounded-lg bg-surface hover:bg-surface-2 border border-line text-xs font-semibold text-ink inline-flex items-center justify-center shrink-0"
              >
                Go to Dashboard
              </Link>
            </div>
          )}

          {xpBreakdown && (
            <div className="rounded-xl bg-surface-2 border border-line p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-semibold text-ink flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-brand" />
                  <span>XP Calculation Breakdown</span>
                </span>
                <span className="font-mono text-muted tabular-nums">
                  {xpBreakdown.totalXp > 0
                    ? reward.xpCapReached && rewardValue === 0
                      ? `(${xpBreakdown.baseXp} base + ${xpBreakdown.setsBonus} sets + ${xpBreakdown.prBonus} PR) × ${xpBreakdown.multiplier}x · Daily ${rewardLabel} cap reached`
                      : `(${xpBreakdown.baseXp} base + ${xpBreakdown.setsBonus} sets + ${xpBreakdown.prBonus} PR) × ${xpBreakdown.multiplier}x = +${rewardValue} ${rewardLabel}`
                    : 'Complete at least 1 working set with reps > 0 or 60s+ duration to earn XP'}
                </span>
              </div>
              {xpBreakdown.wasCapped && (
                <p className="text-[11px] text-muted">
                  Daily session ceiling of {xpBreakdown.cap} {rewardLabel} applied (raw score {xpBreakdown.uncappedTotal}).
                </p>
              )}
              {!xpBreakdown.wasCapped && rewardValue < (xpBreakdown.totalXp ?? 0) && (
                <p className="text-[11px] text-muted">
                  Daily {rewardLabel} cap applied ({xpBreakdown.totalXp} session {rewardLabel} capped to +{rewardValue} {rewardLabel} for today).
                </p>
              )}
              <div className="pt-1 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-ink-2 tabular-nums">
                  <span className="flex items-center gap-1">
                    <Shield className="w-3 h-3 text-brand" />
                    {activeProgress.rankName} · {activeProgress.isBlood ? `Blood Lv ${activeProgress.level}` : `Level ${activeProgress.level}`}
                  </span>
                  <span>
                    {activeProgress.currentInLevel} / {activeProgress.maxInLevel} ({activeProgress.percent}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden">
                  <div className="h-full bg-brand rounded-full transition-all" style={{ width: `${Math.max(4, activeProgress.percent)}%` }} />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-line">
            <div className="bg-surface-2 border border-line rounded-lg p-3.5">
              <div className="text-xs text-muted">Working Volume</div>
              <div className="text-base sm:text-lg font-bold font-mono text-ink mt-1 tabular-nums">
                {formatVolume(workout.totalVolumeKg, preferredUnits)}
              </div>
              {warmupVolumeKg > 0 && (
                <div className="text-[11px] text-muted mt-0.5 tabular-nums">
                  +{formatVolume(warmupVolumeKg, preferredUnits)} warmup
                </div>
              )}
            </div>

            <div className="bg-surface-2 border border-line rounded-lg p-3.5">
              <div className="text-xs text-muted">Duration</div>
              <div className="text-base sm:text-lg font-bold font-mono text-ink mt-1 tabular-nums">
                {durationLabel}
              </div>
            </div>

            <div className="bg-surface-2 border border-line rounded-lg p-3.5">
              <div className="text-xs text-muted">Exercises · Sets · Reps</div>
              <div className="text-base sm:text-lg font-bold font-mono text-ink mt-1 tabular-nums">
                {totalExercisesCount} · {totalSetsCount}s{' '}
                <span className="text-xs font-normal text-muted">({totalRepsCount} reps)</span>
              </div>
              {warmupSetsCount > 0 && (
                <div className="text-[11px] text-muted mt-0.5 tabular-nums">
                  +{warmupSetsCount} warmup {warmupSetsCount === 1 ? 'set' : 'sets'}
                </div>
              )}
            </div>

            <div className="bg-surface-2 border border-line rounded-lg p-3.5">
              <div className="text-xs text-muted">RPE</div>
              <div className="text-base sm:text-lg font-bold font-mono text-ink mt-1 tabular-nums">
                {workout.perceivedRpe ? `RPE ${workout.perceivedRpe}` : '—'}
              </div>
            </div>
          </div>

          {/* Rich Session Metadata */}
          <div className="pt-3 border-t border-line flex flex-wrap items-center gap-2 text-[11px] text-ink-2">
            {(workout.sessionMeta?.startedAtLocal || workout.startedAt) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-2 border border-line font-mono">
                <Clock className="w-3 h-3 text-muted" />
                {formatTimeRange(workout.startedAt, workout.endedAt || workout.completedAt, {
                  startLocal: workout.sessionMeta?.startedAtLocal?.localTime,
                  endLocal: workout.sessionMeta?.endedAtLocal?.localTime,
                })}
                {workout.timezone && workout.timezone !== 'UTC' ? ` (${workout.timezone})` : ''}
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-2 border border-line font-mono tabular-nums">
              Active {formatHumanDuration(workout.durationSeconds || 0)}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-2 border border-line font-mono tabular-nums">
              Paused {formatHumanDuration(workout.totalPausedSeconds ?? workout.sessionMeta?.totalPausedSeconds ?? 0)}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-2 border border-line font-mono tabular-nums">
              Rest taken {formatHumanDuration(workout.totalRestSeconds ?? workout.sessionMeta?.totalRestSeconds ?? 0)}
            </span>
            {(workout.musclesWorked || completion.musclesWorked || []).slice(0, 6).map((m) => (
              <span key={m} className="px-2 py-1 rounded-md bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink font-medium">
                {m}
              </span>
            ))}
            {(workout.equipmentUsed || completion.equipmentUsed || []).slice(0, 4).map((eq) => (
              <span key={eq} className="px-2 py-1 rounded-md bg-surface-2 border border-line text-muted uppercase">
                {String(eq).replaceAll('_', ' ')}
              </span>
            ))}
          </div>
        </div>

        <WorkoutFeedbackCard key={workout._id} workout={workout} autoAnalyze={isJustCompleted} />

        {!isInProgress && (
          <WarriorBadgesSection
            unlockedBadges={unlockedBadges}
            sessionBadges={sessionBadges}
            nextBadges={nextBadges}
          />
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-semibold text-ink">
              Exercises
            </h2>
            {!isDiscarded && (
              <button
                onClick={handleOpenEditModal}
                className="text-xs text-brand-ink hover:underline font-medium flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit sets</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {workout.exercises?.length ? (
              workout.exercises.map((ex, idx) => {
                const exMeta = getExerciseMetadata(ex);
                const isUnilateral = String(ex.laterality || '').toUpperCase() === 'UNILATERAL';
                const hasSingleSideSet = (ex.sets || []).some((s) => s.sidesMultiplier === 1);
                const metaTags = [
                  exMeta.exerciseType,
                  exMeta.mechanics,
                  exMeta.force,
                  ex.primaryMuscle,
                  exMeta.equipment !== 'Bodyweight' || ex.equipmentRequired ? exMeta.equipment : '',
                ].filter(Boolean);

                return (
                  <div
                    key={idx}
                    className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 shadow-[var(--shadow-card)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-2.5">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {exMeta.exerciseCode && (
                            <span className="px-1.5 py-0.5 rounded bg-surface-2 border border-line text-[11px] font-mono text-muted">
                              {exMeta.exerciseCode}
                            </span>
                          )}
                          <span className="font-semibold text-ink text-sm sm:text-base">
                            {ex.exerciseName || ex.canonicalName || ex.name}
                          </span>
                          {isUnilateral && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink">
                              {hasSingleSideSet ? '1-Side / Unilateral' : 'Unilateral (×2)'}
                            </span>
                          )}
                        </div>
                        {metaTags.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {metaTags.map((tag, tagIdx) => (
                              <span
                                key={`${tag}-${tagIdx}`}
                                className="text-[10px] px-1.5 py-0.5 rounded bg-surface-2 border border-line text-muted font-medium"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="text-xs font-mono text-muted shrink-0">
                        {ex.sets?.length || 0} sets
                      </div>
                    </div>

                    <div className="divide-y divide-line">
                      {ex.sets?.map((set, sIdx) => {
                        const isWarmup = set.setType === 'WARMUP';
                        const isDrop = set.setType === 'DROPSET' || set.setType === 'DROP';
                        return (
                          <div
                            key={sIdx}
                            className="py-2.5 flex items-center justify-between text-xs font-mono"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-6 h-6 rounded-md bg-surface-2 border border-line inline-flex items-center justify-center text-[11px] font-bold ${
                                  isWarmup ? 'text-[var(--warn-ink)]' : isDrop ? 'text-brand-ink' : 'text-ink'
                                }`}
                              >
                                {isWarmup ? 'W' : isDrop ? 'D' : set.setNumber || sIdx + 1}
                              </span>
                              <span className="text-ink font-semibold tabular-nums">
                                {formatWeight(set.weightKg, preferredUnits)} × {set.repsCompleted ?? set.reps ?? 0} reps
                              </span>
                              {set.sidesMultiplier === 2 && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-2 border border-line text-ink-2">
                                  ×2 sides
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3 text-muted">
                              {set.rpe && <span>RPE {set.rpe}</span>}
                              {set.isCompleted && (
                                <CheckCircle2 className="w-4 h-4 text-[var(--success-ink)]" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="rounded-xl border border-line bg-surface p-5 text-sm text-ink-2">
                No sets were saved for this workout.
              </p>
            )}
          </div>
        </div>
      </div>

      <EditWorkoutModal
        isOpen={isEditModalOpen}
        editForm={editForm}
        setEditForm={setEditForm}
        editError={editError}
        savingEdit={savingEdit}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveEdit}
        onUpdateSet={handleUpdateSet}
        onAddSet={handleAddSet}
        onRemoveSet={handleRemoveSet}
      />

      <DeleteWorkoutModal
        isOpen={isDeleteModalOpen}
        workout={workout}
        deleting={deleting}
        deleteError={deleteError}
        onCancel={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteWorkout}
      />

      <SaveWorkoutRoutineModal
        isOpen={isSaveRoutineOpen}
        onClose={() => setIsSaveRoutineOpen(false)}
        workoutId={workout._id}
        workoutTitle={workout.title}
        sourceRoutineId={workout.routineId}
        sourceDayNumber={workout.routineDayNumber}
        exercises={workout.exercises || []}
        onSaved={({ message }) => toast.success(message)}
      />
    </div>
  );
};

export default WorkoutSummaryPage;
