import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { DAILY_BLOOD_CAP, DAILY_XP_CAP } from '../../../constants/progression';
import {
  questService,
  progressionService,
  workoutService,
} from '../../../services/api';
import { useToast } from '../../../hooks/useToast';
import {
  Flame,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  TrendingUp,
  Target,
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

  const [quests, setQuests] = useState([]);
  const [personalRecords, setPersonalRecords] = useState([]);
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [progressionState, setProgressionState] = useState(null);
  const [rankModalTab, setRankModalTab] = useState(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [dashboardReloadKey, setDashboardReloadKey] = useState(0);
  const [isClaimingRest, setIsClaimingRest] = useState(false);
  const [claimingQuestId, setClaimingQuestId] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      await Promise.resolve();
      if (!isMounted) return;
      setIsLoadingDashboard(true);
      setDashboardError('');
      try {
        const [questRes, prRes, workoutRes, stateRes] = await Promise.allSettled([
          questService.getDaily(),
          progressionService.getRecords(),
          workoutService.getActive(),
          progressionService.getState(),
        ]);

        if (isMounted) {
          setNowMs(Date.now());
          const failures = [];
          const qList = questRes.value?.data?.quests || questRes.value?.quests;
          if (questRes.status === 'fulfilled' && Array.isArray(qList)) {
            setQuests(qList);
          } else {
            failures.push('daily goals');
          }
          const prList = prRes.value?.data?.records || prRes.value?.records;
          if (prRes.status === 'fulfilled' && Array.isArray(prList)) {
            setPersonalRecords(prList);
          } else {
            failures.push('personal records');
          }
          const wObj = workoutRes.value?.data?.workout || workoutRes.value?.workout;
          if (workoutRes.status === 'fulfilled' && wObj) {
            setActiveWorkout(wObj);
          } else if (workoutRes.status === 'fulfilled') {
            setActiveWorkout(null);
          } else {
            failures.push('active workout');
          }
          if (stateRes.status === 'fulfilled' && stateRes.value?.data) {
            setProgressionState(stateRes.value.data);
          }
          if (failures.length) setDashboardError(`Some data could not be loaded: ${failures.join(', ')}.`);
        }
      } catch (err) {
        if (isMounted) setDashboardError(err?.message || 'Dashboard data could not be loaded.');
      } finally {
        if (isMounted) setIsLoadingDashboard(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [dashboardReloadKey]);

  const handleClaimRest = async () => {
    setIsClaimingRest(true);
    setFeedbackMessage(null);
    try {
      const res = await progressionService.claimSanctuaryOfRest();
      const msg = res?.data?.message || res?.message || 'Rest day credit claimed (+5 XP).';
      setFeedbackMessage({
        type: 'SUCCESS',
        text: msg,
      });
      toast.success(msg);
      await refetchProfile();
      progressionService.getState().then((s) => s?.data && setProgressionState(s.data)).catch(() => {});
    } catch (err) {
      setFeedbackMessage({
        type: 'ERROR',
        text: err.message || 'Rest day credit has already been claimed today.',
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
      const [updatedQuests, stateRes] = await Promise.allSettled([
        questService.getDaily(),
        progressionService.getState(),
      ]);
      if (updatedQuests.status === 'fulfilled' && updatedQuests.value?.data?.quests) {
        setQuests(updatedQuests.value.data.quests);
      }
      if (stateRes.status === 'fulfilled' && stateRes.value?.data) {
        setProgressionState(stateRes.value.data);
      }
      await refetchProfile();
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
      const wId = res?.data?.workout?._id || res?.workout?._id || res?._id;
      if (wId) {
        navigate(`/workouts/active?id=${wId}`);
      } else {
        navigate('/workouts/active');
      }
    } catch (err) {
      console.error('[Start Workout Failed]:', err);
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
      await workoutService.delete(activeWorkout._id);
      setActiveWorkout(null);
      setIsDiscardConfirmOpen(false);
      if (refetchProfile) refetchProfile();
    } catch (err) {
      console.error('[Discard Workout Failed]:', err);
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

  const progressPercent = levelProgress?.progressPercent || 0;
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
              onClick={() => setDashboardReloadKey((key) => key + 1)}
              disabled={isLoadingDashboard}
              className="min-h-[38px] rounded-lg bg-surface border border-line px-4 py-1.5 text-xs font-semibold text-ink hover:bg-surface-2 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {isLoadingDashboard ? 'Retrying…' : 'Retry'}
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
            <button
              type="button"
              onClick={() => setFeedbackMessage(null)}
              className="text-xs font-medium opacity-80 hover:opacity-100 ml-3 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <AthleteOverviewCard
          athleteName={athleteName}
          profile={profile}
          clerkUser={clerkUser}
          rankInfo={rankInfo}
          rank={rank}
          level={level}
          xp={xp}
          levelProgress={levelProgress}
          progressPercent={progressPercent}
          nextRankInfo={nextRankInfo}
          dailyBudget={dailyBudget}
          activeWorkout={activeWorkout}
          activeSessionDateInfo={activeSessionDateInfo}
          onStartWorkout={handleStartWorkout}
          onResumeWorkout={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
          onRequestDiscard={() => setIsDiscardConfirmOpen(true)}
          onOpenRankModal={(tab) => setRankModalTab(tab || 'LADDER')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={() => setRankModalTab('ALLOCATION')}
            className="w-full h-full text-left cursor-pointer rounded-xl"
          >
            <StatCard
              label={`Daily ${dailyBudget?.currency || (isXpMaxed ? 'Blood' : 'XP')}`}
              value={
                dailyBudget
                  ? `${dailyBudget.totalEarned} / ${dailyBudget.totalCap}`
                  : `0 / ${isXpMaxed ? DAILY_BLOOD_CAP : DAILY_XP_CAP}`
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
          onClaimRest={handleClaimRest}
          isXpMaxed={isXpMaxed}
          dailyBudget={dailyBudget}
        />

        <RecentRecordsSection personalRecords={personalRecords} />
      </div>

      <RankRoadmapModal
        isOpen={Boolean(rankModalTab)}
        initialTab={rankModalTab || 'LADDER'}
        onClose={() => setRankModalTab(null)}
        xp={xp}
        level={level}
        rank={rank}
        isXpMaxed={isXpMaxed}
        blood={blood}
        bloodLevel={bloodLevel}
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
