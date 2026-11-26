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
  Sparkles,
  ArrowRight,
  Loader2,
  AlertCircle,
  Play,
  HeartPulse,
  Award,
  ChevronRight,
  TrendingUp,
  RotateCcw,
  Dumbbell,
  Droplets,
  Trash2,
} from 'lucide-react';
import ConfirmModal from '../../../components/shared/ConfirmModal';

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

  // State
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

  // Load Dashboard Data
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
            failures.push('daily quests');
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
          if (failures.length) setDashboardError(`Some dashboard data could not be loaded: ${failures.join(', ')}.`);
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

  // Claim Sanctuary of Rest (+5 XP)
  const handleClaimRest = async () => {
    setIsClaimingRest(true);
    setFeedbackMessage(null);
    try {
      const res = await progressionService.claimSanctuaryOfRest();
      setFeedbackMessage({
        type: 'SUCCESS',
        text: res.message || 'Sanctuary of Rest claimed! Recovery XP awarded.',
      });
      await refetchProfile();
    } catch (err) {
      setFeedbackMessage({
        type: 'ERROR',
        text: err.message || 'Sanctuary of Rest has already been claimed today.',
      });
    } finally {
      setIsClaimingRest(false);
    }
  };

  // Claim Daily Quest Reward
  const handleClaimQuest = async (questId) => {
    setClaimingQuestId(questId);
    setFeedbackMessage(null);
    try {
      const res = await questService.claim(questId);
      setFeedbackMessage({
        type: 'SUCCESS',
        text: res.message || 'Quest reward added to your progression ledger!',
      });
      // Refresh quests and profile XP
      const updatedQuests = await questService.getDaily();
      if (updatedQuests?.data?.quests) {
        setQuests(updatedQuests.data.quests);
      }
      await refetchProfile();
    } catch (err) {
      setFeedbackMessage({
        type: 'ERROR',
        text: err.message || 'Failed to claim quest reward.',
      });
    } finally {
      setClaimingQuestId(null);
    }
  };

  // Active workout date intelligence: today vs yesterday vs older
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
      : 'Crucible Session';

    if (isToday) {
      const timeStr = sessionDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return {
        isToday: true,
        tag: 'Today',
        timeStr,
        label: 'Resume Workout',
        sessionName: cleanTitle,
        notice: null,
      };
    }

    if (isYesterday) {
      const yesterdayLabel = sessionDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      return {
        isYesterday: true,
        tag: 'Yesterday',
        label: "Resume Yesterday's Workout",
        sessionName: cleanTitle,
        dateLabel: yesterdayLabel,
        notice: `Unfinished workout from yesterday (${yesterdayLabel}). Resume to complete it, or discard to start fresh for today.`,
      };
    }

    const daysAgo = Math.max(2, Math.floor((today - sessionDate) / (1000 * 60 * 60 * 24)));
    const dateLabel = sessionDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return {
      isOld: true,
      tag: `${daysAgo}d ago`,
      label: `Resume Session (${dateLabel})`,
      sessionName: cleanTitle,
      dateLabel,
      notice: `Unfinished workout from ${dateLabel} (${daysAgo} days ago). Resume to complete or discard to start fresh.`,
    };
  }, [activeWorkout]);

  // Start new empty workout
  const handleStartWorkout = async () => {
    try {
      const res = await workoutService.start({
        title: 'Crucible Session',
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

  // Discard / Delete active workout session directly from dashboard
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
      setFeedbackMessage({ type: 'ERROR', text: err?.message || 'Failed to discard active session' });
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

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white pb-36 selection:bg-[#E10600] selection:text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {dashboardError && (
          <div className="flex flex-col gap-3 rounded-[8px] border border-amber-500/30 bg-amber-950/25 p-4 text-sm text-amber-100 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <span>{dashboardError} Empty sections may be incomplete, not empty.</span>
            <button
              onClick={() => setDashboardReloadKey((key) => key + 1)}
              disabled={isLoadingDashboard}
              className="min-h-[40px] rounded-[8px] bg-[#1F1F1F] border border-[#2E2E2E] px-4 py-2 text-xs font-semibold hover:bg-[#292929] disabled:opacity-50 cursor-pointer"
            >
              {isLoadingDashboard ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        )}
        
        {/* Onboarding Incomplete Alert */}
        {!isOnboardingCompleted && (
          <div className="p-4 sm:p-5 rounded-[12px] bg-[#1F1F1F] border border-[#E10600]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-[8px] bg-[#E10600]/15 border border-[#E10600]/30 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#E10600]" />
              </div>
              <div>
                <h3 className="font-semibold text-white text-sm sm:text-base">Complete your athlete setup</h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Configure your equipment, primary goals, and schedule to unlock automated routines.
                </p>
              </div>
            </div>
            <Link
              to="/onboarding"
              className="min-h-[44px] px-5 py-2.5 rounded-[8px] bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-semibold shrink-0 flex items-center justify-center gap-2 transition-colors"
            >
              <span>Complete setup</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Global Feedback Banner */}
        {feedbackMessage && (
          <div
            className={`p-4 rounded-[8px] border text-xs sm:text-sm flex items-center justify-between ${
              feedbackMessage.type === 'SUCCESS'
                ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/30 border-red-500/40 text-red-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedbackMessage.type === 'SUCCESS' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
              )}
              <span>{feedbackMessage.text}</span>
            </div>
            <button
              onClick={() => setFeedbackMessage(null)}
              className="text-xs font-medium uppercase tracking-wider opacity-80 hover:opacity-100 ml-2 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ── TOP HERO ATHLETE CARD ── */}
        <section className="p-5 sm:p-7 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Athlete Info & Crest */}
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="relative shrink-0">
                <div
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-[12px] border-2 flex items-center justify-center font-brand font-bold text-2xl sm:text-3xl overflow-hidden bg-[#0B0B0B]"
                  style={{ borderColor: rankInfo?.badgeColor || '#94A3B8' }}
                >
                  {profile?.avatarUrl || clerkUser?.imageUrl ? (
                    <img
                      src={profile?.avatarUrl || clerkUser?.imageUrl}
                      alt={athleteName}
                      width="80"
                      height="80"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span style={{ color: rankInfo?.badgeColor || '#94A3B8' }}>
                      {athleteName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div
                  className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-[4px] text-[10px] font-bold tracking-wider border uppercase bg-[#0B0B0B] tabular-nums"
                  style={{
                    borderColor: rankInfo?.badgeColor || '#94A3B8',
                    color: rankInfo?.badgeColor || '#94A3B8',
                  }}
                >
                  LVL {level || 1}
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="text-[11px] font-semibold tracking-wider uppercase px-2.5 py-0.5 rounded-[4px] bg-[#0B0B0B] border"
                    style={{
                      color: rankInfo?.badgeColor || '#94A3B8',
                      borderColor: `${rankInfo?.badgeColor || '#94A3B8'}40`,
                    }}
                  >
                    {rank || 'IRON'}
                  </span>
                  <span className="text-xs text-neutral-400 font-medium truncate">
                    {rankInfo?.title || 'Initiate of the Crucible'}
                  </span>
                </div>
                <h1 className="text-xl sm:text-3xl font-bold text-white mt-1 tracking-tight truncate">
                  {athleteName}
                </h1>
                <div className="flex items-center gap-3 text-xs text-neutral-400 mt-1">
                  <span>Lifetime: <strong className="text-white tabular-nums">{formatXp(xp)}</strong></span>
                  {Number(profile?.blood) > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-[#FF4D47] font-semibold flex items-center gap-1 tabular-nums">
                        <Droplets className="w-3.5 h-3.5 text-[#E10600] fill-current" />
                        {formatBlood(profile?.blood)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action Buttons (Gym Ergonomic 44px+) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
              {activeWorkout ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
                    className={`min-h-[46px] px-5 py-2.5 rounded-[8px] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 ${
                      activeSessionDateInfo?.isYesterday || activeSessionDateInfo?.isOld
                        ? 'bg-amber-500 hover:bg-amber-400 text-black'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-black'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current shrink-0" />
                    <span>{activeSessionDateInfo?.label || 'Resume Workout'}</span>
                    <span className="text-xs opacity-75 font-medium">
                      · {activeSessionDateInfo?.tag || 'Active'}
                    </span>
                  </button>
                  <button
                    onClick={() => setIsDiscardConfirmOpen(true)}
                    title="Discard Active Session"
                    aria-label="Discard Active Session"
                    className="min-h-[46px] min-w-[46px] p-2.5 rounded-[8px] bg-[#0B0B0B] hover:bg-red-950/40 border border-[#2E2E2E] hover:border-red-500/50 text-neutral-400 hover:text-red-400 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleStartWorkout}
                  className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-[8px] bg-[#E10600] hover:bg-[#C40500] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start session</span>
                </button>
              )}

              <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
                <Link
                  to="/workouts"
                  className="min-h-[44px] px-2.5 sm:px-3.5 py-2.5 rounded-[8px] bg-[#0B0B0B] hover:bg-[#292929] border border-[#2E2E2E] text-xs font-semibold text-neutral-200 hover:text-white transition-colors flex items-center justify-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap"
                >
                  <Dumbbell className="w-4 h-4 text-[#E10600] shrink-0" />
                  <span>Routines</span>
                </Link>

                <Link
                  to="/workouts?tab=history"
                  className="min-h-[44px] px-2.5 sm:px-3.5 py-2.5 rounded-[8px] bg-[#0B0B0B] hover:bg-[#292929] border border-[#2E2E2E] text-xs font-semibold text-neutral-200 hover:text-white transition-colors flex items-center justify-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap"
                >
                  <Calendar className="w-4 h-4 text-neutral-400 shrink-0" />
                  <span>History</span>
                </Link>

                <Link
                  to="/overload"
                  className="min-h-[44px] px-2.5 sm:px-3.5 py-2.5 rounded-[8px] bg-[#0B0B0B] hover:bg-[#292929] border border-[#2E2E2E] text-xs font-semibold text-neutral-200 hover:text-white transition-colors flex items-center justify-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap"
                >
                  <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Overload</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Unfinished Session Warning Banner */}
          {activeSessionDateInfo?.notice && (
            <div className="mt-4 p-3.5 rounded-[8px] bg-amber-950/30 border border-amber-500/35 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{activeSessionDateInfo.notice}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  onClick={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
                  className="px-3 py-1.5 rounded-[6px] bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs transition-colors cursor-pointer"
                >
                  Resume
                </button>
                <button
                  onClick={() => setIsDiscardConfirmOpen(true)}
                  className="px-3 py-1.5 rounded-[6px] bg-[#0B0B0B] hover:bg-red-950/50 border border-[#2E2E2E] text-neutral-300 hover:text-red-300 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          {/* Blood Ascendance or XP Progression Meter */}
          {profile?.isXpMaxed || xp >= 7440 ? (
            <div className="mt-6 pt-5 border-t border-[#2E2E2E]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-semibold mb-2 gap-1">
                <span className="text-[#FF4D47] font-semibold flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-[#E10600] fill-current shrink-0" />
                  Blood Ascendance · Tier {profile?.bloodLevel || 1} ({profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : 'Sanguine Initiate'})
                </span>
                <span className="text-white font-semibold tabular-nums">
                  {formatNumber(profile?.blood)} / 7,000 Blood
                </span>
              </div>
              <div className="w-full bg-[#0B0B0B] h-2.5 rounded-[4px] overflow-hidden border border-[#2E2E2E]">
                <div
                  className="h-full bg-[#E10600] transition-all duration-500 ease-out"
                  style={{ width: `${Math.min(100, Math.round(((profile?.blood || 0) / 7000) * 100))}%` }}
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-neutral-400 mt-2 gap-1 tabular-nums">
                <span>Daily Blood Pacing: Max 10 Blood/day</span>
                <span className="text-white font-medium">
                  {formatNumber(Math.max(0, 7000 - Number(profile?.blood || 0)))} Blood to Apex God
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-6 pt-5 border-t border-[#2E2E2E]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-semibold mb-2 gap-1">
                <span className="text-neutral-300 flex items-center gap-1.5 font-medium">
                  <TrendingUp className="w-4 h-4 text-[#E10600] shrink-0" />
                  Level {level || 1} of 7 Progression
                </span>
                <span className="text-white text-xs tabular-nums">
                  {formatNumber(levelProgress?.currentLevelXp)} /{' '}
                  {formatNumber(levelProgress?.nextLevelXp, '990')} XP ({progressPercent}%)
                </span>
              </div>
              <div className="w-full bg-[#0B0B0B] h-2.5 rounded-[4px] overflow-hidden border border-[#2E2E2E]">
                <div
                  className="h-full bg-[#E10600] transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-neutral-400 mt-2 gap-1 tabular-nums">
                <span>
                  {nextRankInfo ? (
                    <>Next Rank: <strong className="text-white font-semibold">{nextRankInfo.name}</strong></>
                  ) : (
                    <span className="text-[#E10600] font-semibold">Final Crucible Level</span>
                  )}
                </span>
                <span>
                  <strong className="text-white">
                    {formatNumber(Math.max(0, 7440 - Number(xp || 0)))} XP
                  </strong>{' '}
                  to Blood Ascendance
                </span>
              </div>
            </div>
          )}
        </section>

        {/* ── GRID: DAILY QUESTS & SANCTUARY OF REST ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* DAILY QUESTS PANEL (2 COLUMNS) */}
          <section className="lg:col-span-2 p-5 sm:p-6 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <Flame className="w-5 h-5 text-[#E10600]" />
                  Today's Goals
                </h2>
                <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                  Daily training objectives (up to 10 XP/day).
                </p>
              </div>
              <span className="text-[11px] font-medium text-neutral-400 bg-[#0B0B0B] px-2.5 py-1 rounded-[4px] border border-[#2E2E2E] shrink-0">
                Resets 00:00 UTC
              </span>
            </div>

            {isLoadingDashboard ? (
              <div className="space-y-3 pt-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-[#0B0B0B] rounded-[8px] animate-pulse border border-[#2E2E2E]" />
                ))}
              </div>
            ) : quests.length === 0 ? (
              <div className="p-8 text-center bg-[#0B0B0B] rounded-[8px] border border-[#2E2E2E] text-sm text-neutral-400">
                Log a workout today to trigger your daily quest sequence.
              </div>
            ) : (
              <div className="space-y-2.5">
                {quests.map((q) => {
                  const isClaiming = claimingQuestId === q._id;
                  return (
                    <div
                      key={q._id}
                      className={`p-4 rounded-[8px] border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        q.isClaimed
                          ? 'bg-[#0B0B0B]/60 border-[#2E2E2E] opacity-60'
                          : q.isCompleted
                          ? 'bg-emerald-950/20 border-emerald-500/40'
                          : 'bg-[#0B0B0B] border-[#2E2E2E]'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-white">{q.title}</span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#1F1F1F] text-[#FF4D47] border border-[#2E2E2E] tabular-nums">
                            +{q.xpReward} XP
                          </span>
                        </div>
                        <p className="text-xs text-neutral-400">{q.description}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end sm:justify-start">
                        {q.isClaimed ? (
                          <span className="text-xs font-semibold text-neutral-400 flex items-center gap-1.5 px-3 py-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            Claimed
                          </span>
                        ) : q.isCompleted ? (
                          <button
                            onClick={() => handleClaimQuest(q._id)}
                            disabled={isClaiming}
                            className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-[8px] bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {isClaiming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                            Claim reward
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-neutral-400 bg-[#1F1F1F] px-3 py-1.5 rounded-[4px] border border-[#2E2E2E]">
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

          {/* SANCTUARY OF REST & RECOVERY CARD */}
          <section className="p-5 sm:p-6 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[8px] bg-[#E10600]/15 border border-[#E10600]/30 flex items-center justify-center shrink-0">
                  <HeartPulse className="w-5 h-5 text-[#E10600]" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">Rest Day Recovery</h2>
                  <div className="text-xs font-medium text-[#E10600]">Streak Protection</div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-neutral-400 mt-3 leading-relaxed">
                Taking a scheduled rest day? Claim recovery credit once per day to protect your training streak without lifting.
              </p>
            </div>

            <div className="p-4 rounded-[8px] bg-[#0B0B0B] border border-[#2E2E2E] space-y-1 text-center">
              <span className="text-3xl font-bold font-brand text-[#E10600] tabular-nums">+5 XP</span>
              <div className="text-sm font-semibold text-white">Recovery Credit</div>
              <div className="text-xs text-neutral-400">Keeps your streak active</div>
            </div>

            <button
              onClick={handleClaimRest}
              disabled={isClaimingRest}
              className="w-full min-h-[44px] py-2.5 rounded-[8px] bg-[#0B0B0B] hover:bg-[#292929] border border-[#2E2E2E] hover:border-[#E10600] text-sm font-semibold text-white transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isClaimingRest ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#E10600]" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4 text-[#E10600]" />
                  <span>Claim rest day (+5 XP)</span>
                </>
              )}
            </button>
          </section>
        </div>

        {/* ── PERSONAL RECORDS & COMPETITIONS BANNER ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* PERSONAL RECORDS (PRs) */}
          <section className="p-5 sm:p-6 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-[#E10600]" />
                All-Time Personal Records
              </h2>
              <Link to="/workouts" className="text-xs text-[#E10600] hover:underline flex items-center gap-1 font-semibold">
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {personalRecords.length === 0 ? (
              <div className="p-6 text-center bg-[#0B0B0B] rounded-[8px] border border-[#2E2E2E] text-xs text-neutral-400">
                No personal records logged yet. Complete your first workout session to set baseline PRs.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {personalRecords.slice(0, 4).map((pr) => (
                  <div key={pr._id} className="p-3.5 rounded-[8px] bg-[#0B0B0B] border border-[#2E2E2E]">
                    <div className="text-xs text-neutral-400 truncate font-medium">{pr.exerciseName}</div>
                    <div className="text-lg font-bold text-white mt-1 tabular-nums">
                      {formatKg(pr.value)}
                      {pr.reps > 1 && <span className="text-xs font-normal text-neutral-400 ml-1.5">× {pr.reps} reps</span>}
                    </div>
                    <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                      {pr.recordType?.replace('_', ' ') || '1RM ESTIMATE'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ARENA & TOURNAMENTS BANNER */}
          <section className="p-5 sm:p-6 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#E10600]" />
                <h2 className="text-base font-bold text-white">Competition Arena</h2>
              </div>
              <p className="text-xs sm:text-sm text-neutral-400 mt-2 leading-relaxed">
                Test your strength against verified lifters. Compete in Volume Heavyweight, Rep Reaper, and DOTS Relative Strength divisions.
              </p>
            </div>

            <div className="p-4 rounded-[8px] bg-[#0B0B0B] border border-[#2E2E2E] flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Public Tournaments Active
                </div>
                <div className="text-xs text-neutral-400 mt-0.5">Referee-verified video submissions</div>
              </div>
              <Link
                to="/competitions"
                className="min-h-[44px] px-4 py-2 rounded-[8px] bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0"
              >
                <span>Enter Arena</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* Discard Active Session Confirm Modal */}
      <ConfirmModal
        isOpen={isDiscardConfirmOpen}
        onCancel={() => setIsDiscardConfirmOpen(false)}
        onConfirm={handleDiscardActiveWorkout}
        isLoading={isDiscarding}
        title="Discard Active Session?"
        message={`Permanently discard "${activeWorkout?.title || 'this session'}"? This cannot be undone.`}
        confirmLabel="Discard Session"
        cancelLabel="Keep Session"
        variant="danger"
      />
    </div>
  );
};

export default DashboardPage;
