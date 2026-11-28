import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import { formatNumber, formatKg, formatXp, formatBlood } from '../../../utils/formatters';
import {
  questService,
  progressionService,
  workoutService,
} from '../../../services/api';
import {
  Flame,
  Trophy,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Loader2,
  AlertCircle,
  Play,
  ChevronRight,
  TrendingUp,
  RotateCcw,
  Dumbbell,
  Droplets,
  Trash2,
  Shield,
  Target,
} from 'lucide-react';
import ConfirmModal from '../../../components/shared/ConfirmModal';
import { StatCard } from '../../../components/ui';

export const DashboardPage = () => {
  const {
    clerkUser,
    profile,
    rank,
    level,
    xp,
    rankInfo,
    levelProgress,
    nextRankInfo,
    isOnboardingCompleted,
    refetchProfile,
  } = useAuthContext();

  const navigate = useNavigate();

  const [quests, setQuests] = useState([]);
  const [personalRecords, setPersonalRecords] = useState([]);
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [dashboardReloadKey, setDashboardReloadKey] = useState(0);
  const [isClaimingRest, setIsClaimingRest] = useState(false);
  const [claimingQuestId, setClaimingQuestId] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setIsLoadingDashboard(true);
      setDashboardError('');
      try {
        const [questRes, prRes, workoutRes] = await Promise.allSettled([
          questService.getDaily(),
          progressionService.getRecords(),
          workoutService.getActive(),
        ]);

        if (isMounted) {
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
      setFeedbackMessage({
        type: 'SUCCESS',
        text: res.message || 'Rest day credit claimed (+5 XP).',
      });
      await refetchProfile();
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
      setFeedbackMessage({
        type: 'SUCCESS',
        text: res.message || 'Goal reward claimed.',
      });
      const updatedQuests = await questService.getDaily();
      if (updatedQuests?.data?.quests) {
        setQuests(updatedQuests.data.quests);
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

  const activeSessionDateInfo = useMemo(() => {
    if (!activeWorkout) return null;
    const sessionDate = new Date(activeWorkout.startedAt || activeWorkout.createdAt || Date.now());
    const today = new Date();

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
  }, [activeWorkout]);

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
      navigate('/workouts');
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

  return (
    <div className="min-h-screen bg-app text-ink pb-28 lg:pb-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-5">
        {dashboardError && (
          <div className="flex flex-col gap-3 rounded-xl rr-alert-warn p-4 text-sm sm:flex-row sm:items-center sm:justify-between" role="alert">
            <span>{dashboardError}</span>
            <button
              onClick={() => setDashboardReloadKey((key) => key + 1)}
              disabled={isLoadingDashboard}
              className="min-h-[38px] rounded-lg bg-surface border border-line px-4 py-1.5 text-xs font-semibold text-ink hover:bg-surface-2 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {isLoadingDashboard ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        )}

        {!isOnboardingCompleted && (
          <div className="p-4 sm:p-5 rounded-xl bg-surface border border-brand/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[var(--shadow-card)]">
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
              onClick={() => setFeedbackMessage(null)}
              className="text-xs font-medium opacity-80 hover:opacity-100 ml-3 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Athlete Overview Card */}
        <section className="p-5 sm:p-6 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <div
                  className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl border-2 flex items-center justify-center font-brand font-bold text-2xl overflow-hidden bg-surface-2"
                  style={{ borderColor: rankInfo?.badgeColor || '#94A3B8' }}
                >
                  {profile?.avatarUrl || clerkUser?.imageUrl ? (
                    <img
                      src={profile?.avatarUrl || clerkUser?.imageUrl}
                      alt={athleteName}
                      width="72"
                      height="72"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span style={{ color: rankInfo?.badgeColor || '#94A3B8' }}>
                      {athleteName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div
                  className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold border bg-surface tabular-nums"
                  style={{
                    borderColor: rankInfo?.badgeColor || '#94A3B8',
                    color: rankInfo?.badgeColor || '#94A3B8',
                  }}
                >
                  Lv {level || 1}
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded bg-surface-2 border"
                    style={{
                      color: rankInfo?.badgeColor || '#94A3B8',
                      borderColor: `${rankInfo?.badgeColor || '#94A3B8'}40`,
                    }}
                  >
                    {rank || 'Trainee'}
                  </span>
                  {rankInfo?.title && (
                    <span className="text-xs text-muted truncate">{rankInfo.title}</span>
                  )}
                </div>
                <h1 className="font-brand text-xl sm:text-2xl font-bold text-ink mt-1 truncate">
                  {athleteName}
                </h1>
                <div className="flex items-center gap-3 text-xs text-ink-2 mt-0.5">
                  <span>
                    Total XP: <strong className="text-ink font-mono tabular-nums">{formatXp(xp)}</strong>
                  </span>
                  {Number(profile?.blood) > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-brand-ink font-semibold flex items-center gap-1 font-mono tabular-nums">
                        <Droplets className="w-3.5 h-3.5 fill-current" />
                        {formatBlood(profile?.blood)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
              {activeWorkout ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
                    className={`min-h-[44px] px-4 py-2 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 ${
                      activeSessionDateInfo?.isYesterday || activeSessionDateInfo?.isOld
                        ? 'bg-amber-500 hover:bg-amber-400 text-black'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current shrink-0" />
                    <span>{activeSessionDateInfo?.label || 'Resume workout'}</span>
                  </button>
                  <button
                    onClick={() => setIsDiscardConfirmOpen(true)}
                    title="Discard active workout"
                    aria-label="Discard active workout"
                    className="min-h-[44px] min-w-[44px] p-2.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink-2 hover:text-brand-ink transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleStartWorkout}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start workout</span>
                </button>
              )}

              <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
                <Link
                  to="/workouts"
                  className="min-h-[42px] px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Dumbbell className="w-3.5 h-3.5 text-brand shrink-0" />
                  <span>Routines</span>
                </Link>
                <Link
                  to="/workouts?tab=history"
                  className="min-h-[42px] px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span>History</span>
                </Link>
                <Link
                  to="/overload"
                  className="min-h-[42px] px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-medium text-ink transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>Progress</span>
                </Link>
              </div>
            </div>
          </div>

          {activeSessionDateInfo?.notice && (
            <div className="mt-5 p-3.5 rounded-lg rr-alert-warn text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{activeSessionDateInfo.notice}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  onClick={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
                  className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs transition-colors cursor-pointer"
                >
                  Resume
                </button>
                <button
                  onClick={() => setIsDiscardConfirmOpen(true)}
                  className="px-3 py-1.5 rounded-md bg-surface border border-line text-ink font-medium text-xs transition-colors cursor-pointer"
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          {profile?.isXpMaxed || xp >= 7440 ? (
            <div className="mt-5 pt-5 border-t border-line">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-medium mb-2 gap-1">
                <span className="text-brand-ink flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 fill-current shrink-0" />
                  Blood Ascendance · Tier {profile?.bloodLevel || 1} ({profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : 'Sanguine Initiate'})
                </span>
                <span className="text-ink font-mono font-semibold tabular-nums">
                  {formatNumber(profile?.blood)} / 7,000 Blood
                </span>
              </div>
              <div className="w-full bg-surface-2 h-2 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${Math.min(100, Math.round(((profile?.blood || 0) / 7000) * 100))}%` }}
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-muted mt-2 gap-1 tabular-nums">
                <span>Daily cap: 10 Blood/day</span>
                <span>{formatNumber(Math.max(0, 7000 - Number(profile?.blood || 0)))} Blood to max tier</span>
              </div>
            </div>
          ) : (
            <div className="mt-5 pt-5 border-t border-line">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-medium mb-2 gap-1">
                <span className="text-ink-2">
                  Level {level || 1} of 7
                </span>
                <span className="text-ink font-mono tabular-nums">
                  {formatNumber(levelProgress?.currentLevelXp)} / {formatNumber(levelProgress?.nextLevelXp, '990')} XP ({progressPercent}%)
                </span>
              </div>
              <div className="w-full bg-surface-2 h-2 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-muted mt-2 gap-1 tabular-nums">
                <span>
                  {nextRankInfo ? (
                    <>
                      Next rank: <strong className="text-ink font-medium">{nextRankInfo.name}</strong>
                    </>
                  ) : (
                    <span className="text-brand font-semibold">Max level reached</span>
                  )}
                </span>
                <span>
                  <strong className="text-ink font-mono">{formatNumber(Math.max(0, 7440 - Number(xp || 0)))} XP</strong> to Blood Ascendance
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <StatCard
            label="Rank"
            value={rank || 'Trainee'}
            sublabel={`Level ${level || 1}`}
            icon={Trophy}
            highlight
          />
          <StatCard
            label="Total XP"
            value={formatNumber(xp || 0)}
            sublabel={nextRankInfo ? `Next: ${nextRankInfo.name}` : 'Blood Ascendance'}
            icon={Flame}
          />
          <StatCard
            label="Today's goals"
            value={`${completedQuestsCount} / ${quests.length || 0}`}
            sublabel="Daily targets"
            icon={Target}
          />
          <StatCard
            label="Personal records"
            value={personalRecords.length}
            sublabel="Logged PRs"
            icon={TrendingUp}
          />
        </div>

        {/* Goals & Rest Day */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <section className="lg:col-span-2 rounded-xl bg-surface border border-line overflow-hidden shadow-[var(--shadow-card)]">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-2">
              <div>
                <h2 className="font-brand text-base font-bold text-ink">
                  Today's goals
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Up to 10 XP per day
                </p>
              </div>
              <span className="font-mono text-xs text-muted shrink-0">
                Resets 00:00 UTC
              </span>
            </div>

            {isLoadingDashboard ? (
              <div className="p-5 space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 skeleton" />
                ))}
              </div>
            ) : quests.length === 0 ? (
              <div className="p-8 text-center text-sm text-ink-2">
                Log a workout today to see your daily goals.
              </div>
            ) : (
              <div className="divide-y divide-line">
                {quests.map((q) => {
                  const isClaiming = claimingQuestId === q._id;
                  return (
                    <div
                      key={q._id}
                      className={`px-5 py-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        q.isClaimed ? 'opacity-60' : ''
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-ink">{q.title}</span>
                          <span className="font-mono text-xs font-medium px-2 py-0.5 rounded rr-alert-danger tabular-nums">
                            +{q.xpReward} XP
                          </span>
                        </div>
                        <p className="text-xs text-ink-2">{q.description}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end sm:justify-start">
                        {q.isClaimed ? (
                          <span className="text-xs font-medium text-ink-2 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            Claimed
                          </span>
                        ) : q.isCompleted ? (
                          <button
                            onClick={() => handleClaimQuest(q._id)}
                            disabled={isClaiming}
                            className="w-full sm:w-auto min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {isClaiming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            Claim
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-muted px-2.5 py-1 rounded-md bg-surface-2 border border-line">
                            In progress
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="p-5 sm:p-6 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)] flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-brand text-base font-bold text-ink">
                  Rest day
                </h2>
                <span className="font-mono text-xs font-medium px-2 py-0.5 rounded rr-alert-danger tabular-nums">
                  +5 XP
                </span>
              </div>
              <p className="text-xs sm:text-sm text-ink-2 mt-2 leading-relaxed">
                Taking a rest day today? Check in once per day to earn recovery XP without training.
              </p>
            </div>

            <button
              onClick={handleClaimRest}
              disabled={isClaimingRest}
              className="w-full min-h-[42px] py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line hover:border-line-strong text-xs font-semibold text-ink transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isClaimingRest ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-brand" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5 text-brand" />
                  <span>Claim rest day (+5 XP)</span>
                </>
              )}
            </button>
          </section>
        </div>

        {/* PRs & Competitions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className="p-5 sm:p-6 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-brand text-base font-bold text-ink">
                Personal records
              </h2>
              <Link to="/workouts" className="text-xs text-ink-2 hover:text-ink flex items-center gap-1 font-medium transition-colors">
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {personalRecords.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted border-t border-line">
                No personal records yet. Finish a workout to record your baseline PRs.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {personalRecords.slice(0, 4).map((pr) => (
                  <div
                    key={pr._id}
                    className="p-3.5 rounded-lg bg-surface-2 border border-line"
                  >
                    <div className="text-xs text-ink-2 truncate font-medium">{pr.exerciseName}</div>
                    <div className="font-mono text-lg font-bold text-ink mt-1 tabular-nums">
                      {formatKg(pr.value)}
                      {pr.reps > 1 && <span className="text-xs font-normal text-muted ml-1.5">× {pr.reps}</span>}
                    </div>
                    <span className="text-[11px] text-muted uppercase">
                      {pr.recordType?.replace('_', ' ') || '1RM estimate'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="p-5 sm:p-6 rounded-xl bg-surface border border-line shadow-[var(--shadow-card)] flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Shield className="w-4 h-4 text-brand" />
                <h2 className="font-brand text-base font-bold text-ink">
                  Competitions
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
                Enter open leaderboards or private gym events scored by total volume, reps, or DOTS with referee video review.
              </p>
            </div>

            <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
              <div className="text-xs text-ink-2">
                Public events open
              </div>
              <Link
                to="/competitions"
                className="min-h-[40px] px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0"
              >
                <span>Browse events</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </div>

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
