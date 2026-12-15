import React, { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../lib/queryKeys';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { DAILY_BLOOD_CAP, DAILY_XP_CAP } from '../../../constants/progression';
import {
  questService,
  progressionService,
  workoutService,
} from '../../../services/api';
import useWorkoutStore from '../../../store/useWorkoutStore';
import { useToast } from '../../../hooks/useToast';
import {
  Flame,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  TrendingUp,
  Target,
  Dumbbell,
  Utensils,
  BookOpen,
  Play,
} from 'lucide-react';
import ConfirmModal from '../../../components/shared/ConfirmModal';
import { StatCard } from '../../../components/ui';
import AthleteOverviewCard from '../components/AthleteOverviewCard';
import DailyGoalsSection from '../components/DailyGoalsSection';
import RecentRecordsSection from '../components/RecentRecordsSection';
import RankRoadmapModal from '../components/RankRoadmapModal';

function computeSessionDateInfo(activeWorkout, nowMs) {
  if (!activeWorkout) return null;
  const sessionDate = new Date(activeWorkout.startedAt || activeWorkout.createdAt || nowMs);
  const today = new Date(nowMs);

  const isToday =
    sessionDate.getFullYear() === today.getFullYear() &&
    sessionDate.getMonth() === today.getMonth() &&
    sessionDate.getDate() === today.getDate();

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const isYesterday =
    sessionDate.getFullYear() === yesterday.getFullYear() &&
    sessionDate.getMonth() === yesterday.getMonth() &&
    sessionDate.getDate() === yesterday.getDate();

  const cleanTitle = activeWorkout.title
    ? activeWorkout.title.replace(/\s*•\s*[A-Za-z]+,\s*[A-Za-z]+\s*\d+/g, '').trim()
    : 'Training Session';

  if (isToday) {
    const timeStr = sessionDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return {
      isToday: true,
      tag: 'Today',
      timeStr,
      label: 'Resume workout',
      sessionName: cleanTitle,
      notice: null,
    };
  }

  if (isYesterday) {
    const yesterdayLabel = sessionDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    return {
      isYesterday: true,
      tag: 'Yesterday',
      label: 'Resume yesterday’s workout',
      sessionName: cleanTitle,
      dateLabel: yesterdayLabel,
      notice: `Unfinished workout from yesterday (${yesterdayLabel}). Resume to finish it, or discard to start a new session.`,
    };
  }

  const daysAgo = Math.max(2, Math.floor((today - sessionDate) / (1000 * 60 * 60 * 24)));
  const dateLabel = sessionDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return {
    isOld: true,
    tag: `${daysAgo}d ago`,
    label: `Resume workout (${dateLabel})`,
    sessionName: cleanTitle,
    dateLabel,
    notice: `Unfinished workout from ${dateLabel} (${daysAgo} days ago). Resume to finish or discard it.`,
  };
}

export const DashboardPage = () => {
  const {
    clerkUser,
    profile,
    rank,
    level,
    xp,
    blood,
    bloodLevel,
    isXpMaxed,
    rankInfo,
    levelProgress,
    nextRankInfo,
    isOnboardingCompleted,
    refetchProfile,
  } = useAuthContext();

  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [rankModalTab, setRankModalTab] = useState(null);
  const [isClaimingRest, setIsClaimingRest] = useState(false);
  const [claimingQuestId, setClaimingQuestId] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [restClaimedToday, setRestClaimedToday] = useState(null);

  const dashboardQuery = useQuery({
    queryKey: queryKeys.dashboard.overview(),
    queryFn: async () => {
      const [questRes, prRes, workoutRes, stateRes] = await Promise.allSettled([
        questService.getDaily(),
        progressionService.getRecords(),
        workoutService.getActive(),
        progressionService.getState(),
      ]);

      const failures = [];
      const qList = questRes.value?.data?.quests || questRes.value?.quests;
      const quests = questRes.status === 'fulfilled' && Array.isArray(qList) ? qList : [];
      if (!(questRes.status === 'fulfilled' && Array.isArray(qList))) failures.push('daily goals');

      const prList = prRes.value?.data?.records || prRes.value?.records;
      const personalRecords = prRes.status === 'fulfilled' && Array.isArray(prList) ? prList : [];
      if (!(prRes.status === 'fulfilled' && Array.isArray(prList))) failures.push('personal records');

      const wObj = workoutRes.value?.data?.workout || workoutRes.value?.workout || null;
      const activeWorkout = workoutRes.status === 'fulfilled' ? wObj : null;
      if (workoutRes.status !== 'fulfilled') failures.push('active workout');

      const progressionState = stateRes.status === 'fulfilled' && stateRes.value?.data ? stateRes.value.data : null;

      return {
        quests,
        personalRecords,
        activeWorkout,
        progressionState,
        errorText: failures.length ? `Some data could not be loaded: ${failures.join(', ')}.` : '',
        fetchedAt: Date.now(),
      };
    },
  });

  const quests = dashboardQuery.data?.quests ?? [];
  const personalRecords = dashboardQuery.data?.personalRecords ?? [];
  const activeWorkout = dashboardQuery.data?.activeWorkout ?? null;
  const progressionState = dashboardQuery.data?.progressionState ?? null;
  const nowMs = dashboardQuery.data?.fetchedAt ?? 0;
  const isLoadingDashboard = dashboardQuery.isLoading;
  const dashboardError =
    dashboardQuery.error?.message || dashboardQuery.data?.errorText || '';

  const handleClaimRest = async () => {
    if (
      isClaimingRest ||
      restClaimedToday === true ||
      progressionState?.dailyBudget?.restDayClaimedToday
    ) return;
    setIsClaimingRest(true);
    setRestClaimedToday(true);
    setFeedbackMessage(null);
    try {
      const res = await progressionService.claimSanctuaryOfRest();
      const msg = res?.data?.message || res?.message || 'Rest day credit claimed (+5 XP).';
      setFeedbackMessage({
        type: 'SUCCESS',
        text: msg,
      });
      toast.success(msg);
      await Promise.allSettled([
        refetchProfile(),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() }),
      ]);
    } catch (err) {
      const alreadyClaimed = err?.status === 400 ||
        /already|claimed today/i.test(err?.message || '');
      if (alreadyClaimed) {
        setRestClaimedToday(true);
        setFeedbackMessage({
          type: 'SUCCESS',
          text: 'Rest day credit has already been claimed today.',
        });
        await Promise.allSettled([
          refetchProfile(),
          queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() }),
        ]);
        return;
      }
      setRestClaimedToday(false);
      setFeedbackMessage({
        type: 'ERROR',
        text: `Rest-day claim failed: ${err?.message || 'Unable to reach the service.'}`,
        retryAction: 'REST',
      });
    } finally {
      setIsClaimingRest(false);
    }
  };

  const handleClaimQuest = async (questId) => {
    setClaimingQuestId(questId);
    setFeedbackMessage(null);
    try {
      const res = await questService.claim(questId);
      const msg = res?.data?.message || res?.message || 'Goal reward claimed.';
      setFeedbackMessage({
        type: 'SUCCESS',
        text: msg,
      });
      toast.success(msg);
      await Promise.allSettled([
        refetchProfile(),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() }),
      ]);
    } catch (err) {
      setFeedbackMessage({
        type: 'ERROR',
        text: err.message || 'Failed to claim reward.',
      });
    } finally {
      setClaimingQuestId(null);
    }
  };

  const activeSessionDateInfo = useMemo(
    () => computeSessionDateInfo(activeWorkout, nowMs),
    [activeWorkout, nowMs]
  );

  const handleStartWorkout = async () => {
    try {
      const res = await workoutService.start({
        title: 'Training Session',
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview() });
      const wId = res?.data?.workout?._id || res?.workout?._id || res?._id;
      if (wId) {
        navigate(`/workouts/active?id=${wId}`);
      } else {
        navigate('/workouts/active');
      }
    } catch (err) {
      setFeedbackMessage({
        type: 'ERROR',
        text: err?.message || 'Unable to start a new workout right now.',
      });
    }
  };

  const handleDiscardActiveWorkout = async () => {
    if (!activeWorkout?._id) return;
    setIsDiscarding(true);
    try {
      await workoutService.discard(activeWorkout._id);
      useWorkoutStore.getState().clearBackup(activeWorkout._id);
      queryClient.setQueryData(queryKeys.dashboard.overview(), (prev) =>
        prev ? { ...prev, activeWorkout: null } : prev
      );
      queryClient.setQueryData(queryKeys.workouts.active(), null);
      queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      setIsDiscardConfirmOpen(false);
      if (refetchProfile) refetchProfile();
    } catch (err) {
      setFeedbackMessage({ type: 'ERROR', text: err?.message || 'Failed to discard session' });
      setIsDiscardConfirmOpen(false);
    } finally {
      setIsDiscarding(false);
    }
  };

  const athleteName =
    profile?.displayName ||
    clerkUser?.fullName ||
    clerkUser?.primaryEmailAddress?.emailAddress?.split('@')[0] ||
    'Athlete';

  const liveXp = progressionState?.totalXp ?? xp;
  const liveLevel = progressionState?.currentLevel ?? level;
  const liveRank = progressionState?.rankInfo?.name || rank;
  const liveBlood = progressionState?.blood ?? blood;
  const liveBloodLevel = progressionState?.bloodLevel ?? bloodLevel;
  const liveIsXpMaxed = progressionState?.isXpMaxed ?? isXpMaxed;
  const liveRankInfo = progressionState?.rankInfo || rankInfo;
  const liveLevelProgress = progressionState?.levelProgress || levelProgress;
  const liveNextRankInfo = progressionState?.nextRankInfo || nextRankInfo;
  const liveStreakInfo = progressionState?.streakInfo || profile?.streakInfo || {
    currentStreak: profile?.currentStreak || 0,
    longestStreak: profile?.longestStreak || 0,
    streakFreezes: profile?.streakFreezes ?? 1,
    maxStreakFreezes: 5,
    streakBonusPercent: Math.min(50, (profile?.currentStreak || 0) * 5),
  };

  const progressPercent = liveLevelProgress?.progressPercent || 0;
  const completedQuestsCount = quests.filter((q) => q.isCompleted || q.isClaimed).length;
  const dailyBudget = progressionState?.dailyBudget || null;

  return (
    <div className="min-h-screen bg-app text-ink pb-28 lg:pb-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-5">
        {dashboardError && (
          <div className="flex flex-col gap-3 rounded-xl rr-alert-warn p-4 text-sm sm:flex-row sm:items-center sm:justify-between" role="alert">
            <span>{dashboardError}</span>
            <button
              type="button"
              onClick={() => dashboardQuery.refetch()}
              disabled={dashboardQuery.isFetching}
              className="min-h-[38px] rounded-lg bg-surface border border-line px-4 py-1.5 text-xs font-semibold text-ink hover:bg-surface-2 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {dashboardQuery.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        )}

        {!isOnboardingCompleted && (
          <div className="p-4 sm:p-5 rounded-xl bg-surface border border-l-[3px] border-l-brand border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[var(--shadow-card)]">
            <div>
              <h3 className="font-semibold text-ink text-sm sm:text-base">Finish setting up your profile</h3>
              <p className="text-xs text-ink-2 mt-0.5">
                Add your equipment, goal, and weekly schedule to tailor routine suggestions.
              </p>
            </div>
            <Link
              to="/onboarding"
              className="min-h-[40px] px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold shrink-0 flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Complete setup</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {feedbackMessage && (
          <div
            className={`p-3.5 rounded-xl text-sm flex items-center justify-between ${
              feedbackMessage.type === 'SUCCESS' ? 'rr-alert-success' : 'rr-alert-danger'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedbackMessage.type === 'SUCCESS' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedbackMessage.text}</span>
            </div>
            <div className="flex items-center gap-2 ml-3">
              {feedbackMessage.retryAction === 'REST' && (
                <button
                  type="button"
                  onClick={handleClaimRest}
                  className="text-xs font-semibold underline underline-offset-2 cursor-pointer"
                >
                  Retry claim
                </button>
              )}
              <button
                type="button"
                onClick={() => setFeedbackMessage(null)}
                className="text-xs font-medium opacity-80 hover:opacity-100 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <AthleteOverviewCard
          athleteName={athleteName}
          profile={
            progressionState
              ? {
                  ...profile,
                  totalWorkouts: progressionState.totalWorkouts ?? profile?.totalWorkouts,
                  totalReps: progressionState.totalReps ?? profile?.totalReps,
                  totalVolumeKg: progressionState.totalVolumeKg ?? profile?.totalVolumeKg,
                  currentStreak: liveStreakInfo.currentStreak,
                  longestStreak: liveStreakInfo.longestStreak,
                  streakFreezes: liveStreakInfo.streakFreezes,
                }
              : profile
          }
          clerkUser={clerkUser}
          rankInfo={liveRankInfo}
          rank={liveRank}
          level={liveLevel}
          xp={liveXp}
          levelProgress={liveLevelProgress}
          progressPercent={progressPercent}
          nextRankInfo={liveNextRankInfo}
          dailyBudget={dailyBudget}
          activeWorkout={activeWorkout}
          activeSessionDateInfo={activeSessionDateInfo}
          onStartWorkout={handleStartWorkout}
          onResumeWorkout={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
          onRequestDiscard={() => setIsDiscardConfirmOpen(true)}
          onOpenRankModal={(tab) => setRankModalTab(tab || 'LADDER')}
        />

        {/* Express 1-Tap Quick Actions */}
        <section aria-label="Quick actions" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={
              activeWorkout
                ? () => navigate(`/workouts/active?id=${activeWorkout._id}`)
                : handleStartWorkout
            }
            className="flex items-center gap-3 p-3.5 rounded-xl bg-surface hover:bg-surface-2 border border-line hover:border-brand/50 transition-all text-left cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] text-brand flex items-center justify-center shrink-0">
              {activeWorkout ? <Play className="w-4 h-4 fill-current" /> : <Dumbbell className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink truncate group-hover:text-brand-ink transition-colors">
                {activeWorkout ? 'Resume Session' : 'Start Workout'}
              </p>
              <p className="text-[11px] text-muted truncate">
                {activeWorkout ? 'Jump back in' : 'Empty or routine'}
              </p>
            </div>
          </button>

          <Link
            to="/nutrition"
            className="flex items-center gap-3 p-3.5 rounded-xl bg-surface hover:bg-surface-2 border border-line hover:border-line-strong transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-surface-2 text-ink-2 group-hover:text-ink flex items-center justify-center shrink-0">
              <Utensils className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink truncate">Log Meal</p>
              <p className="text-[11px] text-muted truncate">Macros &amp; water</p>
            </div>
          </Link>

          <Link
            to="/overload"
            className="flex items-center gap-3 p-3.5 rounded-xl bg-surface hover:bg-surface-2 border border-line hover:border-line-strong transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-surface-2 text-ink-2 group-hover:text-ink flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink truncate">Overload</p>
              <p className="text-[11px] text-muted truncate">1RM &amp; volume</p>
            </div>
          </Link>

          <Link
            to="/exercises"
            className="flex items-center gap-3 p-3.5 rounded-xl bg-surface hover:bg-surface-2 border border-line hover:border-line-strong transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-surface-2 text-ink-2 group-hover:text-ink flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink truncate">Exercises</p>
              <p className="text-[11px] text-muted truncate">Form &amp; muscles</p>
            </div>
          </Link>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={() => setRankModalTab('ALLOCATION')}
            className="w-full h-full text-left cursor-pointer rounded-xl"
          >
            <StatCard
              label={`Daily ${dailyBudget?.currency || (liveIsXpMaxed ? 'Blood' : 'XP')}`}
              value={
                dailyBudget
                  ? `${dailyBudget.totalEarned} / ${dailyBudget.totalCap}`
                  : `0 / ${liveIsXpMaxed ? DAILY_BLOOD_CAP : DAILY_XP_CAP}`
              }
              sublabel="View daily allocation & simulator"
              icon={Flame}
              highlight
              className="h-full"
            />
          </button>

          <StatCard
            label="Today's goals"
            value={`${completedQuestsCount} / ${quests.length || 0}`}
            sublabel={
              dailyBudget
                ? `${dailyBudget.questEarned}/${dailyBudget.questCap} ${dailyBudget.currency} from goals`
                : 'Daily training targets'
            }
            icon={Target}
            className="h-full"
          />

          <Link to="/overload" className="block h-full rounded-xl">
            <StatCard
              label="Personal records"
              value={personalRecords.length}
              sublabel="View strength overload →"
              icon={TrendingUp}
              className="h-full hover:border-line-strong transition-colors"
            />
          </Link>
        </div>

        <DailyGoalsSection
          quests={quests}
          isLoading={isLoadingDashboard}
          claimingQuestId={claimingQuestId}
          onClaimQuest={handleClaimQuest}
          isClaimingRest={isClaimingRest}
          restClaimedToday={restClaimedToday}
          onClaimRest={handleClaimRest}
          isXpMaxed={liveIsXpMaxed}
          dailyBudget={dailyBudget}
          streakInfo={liveStreakInfo}
        />

        <RecentRecordsSection personalRecords={personalRecords} />
      </div>

      <RankRoadmapModal
        isOpen={Boolean(rankModalTab)}
        initialTab={rankModalTab || 'LADDER'}
        onClose={() => setRankModalTab(null)}
        xp={liveXp}
        level={liveLevel}
        rank={liveRank}
        isXpMaxed={liveIsXpMaxed}
        blood={liveBlood}
        bloodLevel={liveBloodLevel}
        dailyBudget={dailyBudget}
      />

      <ConfirmModal
        isOpen={isDiscardConfirmOpen}
        onCancel={() => setIsDiscardConfirmOpen(false)}
        onConfirm={handleDiscardActiveWorkout}
        isLoading={isDiscarding}
        title="Discard active workout?"
        message={`Permanently discard "${activeWorkout?.title || 'this session'}"? This cannot be undone.`}
        confirmLabel="Discard"
        cancelLabel="Keep"
        variant="danger"
      />
    </div>
  );
};

export default DashboardPage;
