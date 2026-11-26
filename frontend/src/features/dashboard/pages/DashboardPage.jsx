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
    <div className="min-h-screen bg-[#0B0B0B] text-[#FFFFFF] pb-36 selection:bg-[#E10600] selection:text-white relative">
      {/* Background Ambience */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.06),transparent_70%)]" />

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-8 space-y-6 sm:space-y-8">
        {dashboardError && (
          <div className="flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-950/30 p-4 text-sm text-amber-100 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <span>{dashboardError} Empty sections may be incomplete, not empty.</span>
            <button
              onClick={() => setDashboardReloadKey((key) => key + 1)}
              disabled={isLoadingDashboard}
              className="min-h-[40px] rounded-lg bg-zinc-800 px-4 py-2 text-xs font-bold hover:bg-zinc-700 disabled:opacity-50"
            >
              {isLoadingDashboard ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        )}
        
        {/* Onboarding Incomplete Alert */}
        {!isOnboardingCompleted && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-red-950/60 via-[#181818] to-[#121212] border border-[#E10600]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-950/80 border border-red-500/30 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#E10600]" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm sm:text-base">Onboarding Protocol Incomplete</h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Configure your equipment, primary goals, and frequency to unlock automated routines.
                </p>
              </div>
            </div>
            <Link
              to="/onboarding"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase tracking-wider shrink-0 flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-950/50 active:scale-95"
            >
              <span>Calibrate Setup</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Global Feedback Banner */}
        {feedbackMessage && (
          <div
            className={`p-4 rounded-xl border text-xs sm:text-sm flex items-center justify-between transition-all ${
              feedbackMessage.type === 'SUCCESS'
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/40 border-red-500/40 text-red-200'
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
              className="text-xs font-mono uppercase tracking-wider opacity-75 hover:opacity-100 ml-2"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ── TOP HERO REAPER ATHLETE CARD ── */}
        <section className="relative p-5 sm:p-7 rounded-3xl bg-[#141414] border border-white/[0.08] overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-[#E10600]/15 via-transparent to-transparent pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            
            {/* Athlete Info & Crest */}
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="relative shrink-0">
                <div
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 flex items-center justify-center font-brand font-black text-2xl sm:text-3xl shadow-xl overflow-hidden bg-[#0B0B0B]"
                  style={{
                    borderColor: rankInfo?.badgeColor || '#94A3B8',
                    boxShadow: `0 0 25px -5px ${rankInfo?.badgeColor || '#94A3B8'}40`,
                  }}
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
                  className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full text-[10px] font-brand font-black tracking-wider border uppercase bg-[#0B0B0B] shadow-md"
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
                    className="text-[11px] font-brand tracking-widest font-black uppercase px-2.5 py-0.5 rounded-md bg-[#0B0B0B] border"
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
                <h1 className="text-xl sm:text-3xl font-black text-white mt-1 tracking-tight truncate">
                  {athleteName}
                </h1>
                <div className="flex items-center gap-3 text-xs text-neutral-400 mt-1">
                  <span>Lifetime: <strong className="font-mono text-white">{formatXp(xp)}</strong></span>
                  {Number(profile?.blood) > 0 && (
                    <>
                      <span>•</span>
                      <span className="text-red-400 font-bold flex items-center gap-1">
                        <Droplets className="w-3 h-3 text-[#E10600] fill-current" />
                        {formatBlood(profile?.blood)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action Buttons (Gym Ergonomic 44px) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
              {activeWorkout ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
                    className={`min-h-[46px] px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer active:scale-95 shrink-0 ${
                      activeSessionDateInfo?.isYesterday || activeSessionDateInfo?.isOld
                        ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black shadow-amber-950/50'
                        : 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-black shadow-emerald-950/50'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current shrink-0" />
                    <span>{activeSessionDateInfo?.label || 'Resume Workout'}</span>
                    <span className="text-[10px] opacity-75 font-mono font-normal">
                      • {activeSessionDateInfo?.tag || 'Active'}
                    </span>
                  </button>
                  <button
                    onClick={() => setIsDiscardConfirmOpen(true)}
                    title="Discard Active Session"
                    aria-label="Discard Active Session"
                    className="min-h-[46px] min-w-[46px] p-2.5 rounded-xl bg-[#0B0B0B] hover:bg-red-950/50 border border-white/10 hover:border-red-500/50 text-neutral-400 hover:text-red-400 transition-colors flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleStartWorkout}
                  className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-red-950/60 transition-all cursor-pointer active:scale-95 border border-red-500/30 shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start New Session</span>
                </button>
              )}

              <div className="flex items-center gap-2 flex-nowrap overflow-x-auto">
                <Link
                  to="/workouts"
                  className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#1A1A1A] hover:bg-[#222222] border border-white/10 hover:border-white/20 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:text-white transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                >
                  <Dumbbell className="w-4 h-4 text-[#E10600]" />
                  <span>Routines</span>
                </Link>

                <Link
                  to="/workouts?tab=history"
                  className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-white/10 hover:border-white/20 text-xs font-semibold uppercase tracking-wider text-white transition-colors flex items-center justify-center gap-2 active:scale-95 shrink-0 whitespace-nowrap"
                >
                  <Calendar className="w-4 h-4 text-neutral-400" />
                  <span>History</span>
                </Link>

                <Link
                  to="/overload"
                  className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#141414] hover:bg-[#1E1E1E] border border-emerald-500/30 hover:border-emerald-500/60 text-xs font-bold uppercase tracking-wider text-emerald-400 hover:text-emerald-300 transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                >
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span>Overload</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Unfinished Session Warning Banner */}
          {activeSessionDateInfo?.notice && (
            <div className="mt-4 p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{activeSessionDateInfo.notice}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  onClick={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase font-mono transition-colors cursor-pointer"
                >
                  Resume
                </button>
                <button
                  onClick={() => setIsDiscardConfirmOpen(true)}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-red-950/60 text-neutral-300 hover:text-red-300 font-bold text-xs uppercase font-mono transition-colors cursor-pointer"
                >
                  Discard & Start Fresh
                </button>
              </div>
            </div>
          )}

          {/* Blood Ascendance or XP Progression Meter */}
          {profile?.isXpMaxed || xp >= 7440 ? (
            <div className="mt-6 pt-5 border-t border-[#E10600]/30 bg-gradient-to-r from-red-950/20 via-transparent to-transparent p-3.5 sm:p-4 rounded-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-semibold mb-2 gap-1">
                <span className="text-red-400 font-bold flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-[#E10600] fill-current animate-pulse shrink-0" />
                  Blood Ascendance • Tier {profile?.bloodLevel || 1} ({profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : 'Sanguine Initiate'})
                </span>
                <span className="font-mono text-red-300 font-bold">
                  {formatNumber(profile?.blood)} / 7,000 Blood
                </span>
              </div>
              <div className="w-full bg-[#0B0B0B] h-3 rounded-full overflow-hidden border border-[#E10600]/50 shadow-inner">
                <div
                  className="h-full bg-gradient-to-r from-[#8B0000] via-[#E10600] to-[#FF4D4D] transition-all duration-500 ease-out shadow-lg shadow-red-600/50"
                  style={{ width: `${Math.min(100, Math.round(((profile?.blood || 0) / 7000) * 100))}%` }}
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-neutral-400 mt-2 gap-1 font-mono">
                <span className="text-red-400/80">
                  Daily Blood Pacing: Max 10 Blood/day (~700 days to Apex God)
                </span>
                <span className="text-white font-bold">
                  {formatNumber(Math.max(0, 7000 - Number(profile?.blood || 0)))} Blood to Apex God
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-6 pt-5 border-t border-white/[0.08]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-semibold mb-2 gap-1">
                <span className="text-neutral-300 flex items-center gap-1.5 font-medium">
                  <TrendingUp className="w-4 h-4 text-[#E10600] shrink-0" />
                  Level {level || 1} of 7 Progression
                </span>
                <span className="font-mono text-white text-xs">
                  {formatNumber(levelProgress?.currentLevelXp)} /{' '}
                  {formatNumber(levelProgress?.nextLevelXp, '990')} XP ({progressPercent}%)
                </span>
              </div>
              <div className="w-full bg-[#0B0B0B] h-2.5 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-[#E10600] transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-neutral-400 mt-2 gap-1 font-mono">
                <span>
                  {nextRankInfo ? (
                    <>Next Rank: <strong className="text-white font-bold">{nextRankInfo.name}</strong></>
                  ) : (
                    <span className="text-[#E10600] font-bold">Final Crucible Level</span>
                  )}
                </span>
                <span>
                  <strong className="text-white">
                    {formatNumber(Math.max(0, 7440 - Number(xp || 0)))} XP
                  </strong>{' '}
                  to Blood Ascendance (Max 10 XP/day)
                </span>
              </div>
            </div>
          )}
        </section>

        {/* ── GRID: DAILY QUESTS & SANCTUARY OF REST ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          
          {/* DAILY QUESTS PANEL (2 COLUMNS) */}
          <section className="lg:col-span-2 p-5 sm:p-6 rounded-3xl bg-[#141414] border border-white/[0.08] shadow-xl space-y-4">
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
              <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-neutral-400 bg-[#0B0B0B] px-2.5 py-1 rounded-lg border border-white/10 shrink-0">
                Resets 00:00 UTC
              </span>
            </div>

            {isLoadingDashboard ? (
              <div className="space-y-3 pt-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-[#0B0B0B] rounded-xl animate-pulse border border-white/5" />
                ))}
              </div>
            ) : quests.length === 0 ? (
              <div className="p-8 text-center bg-[#0B0B0B] rounded-2xl border border-white/5 text-xs sm:text-sm text-neutral-400">
                Log a workout today to trigger your daily quest sequence.
              </div>
            ) : (
              <div className="space-y-2.5">
                {quests.map((q) => {
                  const isClaiming = claimingQuestId === q._id;
                  return (
                    <div
                      key={q._id}
                      className={`p-3.5 sm:p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        q.isClaimed
                          ? 'bg-[#0B0B0B]/60 border-white/5 opacity-60'
                          : q.isCompleted
                          ? 'bg-emerald-950/20 border-emerald-500/40 shadow-md shadow-emerald-950/30'
                          : 'bg-[#0B0B0B] border-white/[0.06] hover:border-white/10'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs sm:text-sm font-bold text-white">{q.title}</span>
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#1F1F1F] text-[#E10600] border border-white/10">
                            +{q.xpReward} XP
                          </span>
                        </div>
                        <p className="text-xs text-neutral-400">{q.description}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end sm:justify-start">
                        {q.isClaimed ? (
                          <span className="text-xs font-bold text-neutral-400 flex items-center gap-1.5 px-3 py-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            Claimed
                          </span>
                        ) : q.isCompleted ? (
                          <button
                            onClick={() => handleClaimQuest(q._id)}
                            disabled={isClaiming}
                            className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-black uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                          >
                            {isClaiming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                            Claim Reward
                          </button>
                        ) : (
                          <span className="text-[11px] font-mono text-neutral-400 flex items-center gap-1 bg-[#1A1A1A] px-3 py-1.5 rounded-lg border border-white/10">
                            In Progress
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
          <section className="p-5 sm:p-6 rounded-3xl bg-[#141414] border border-white/[0.08] shadow-xl flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-950/50 border border-red-500/30 flex items-center justify-center shrink-0">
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

            <div className="p-4 rounded-2xl bg-[#0B0B0B] border border-white/10 space-y-1.5 text-center shadow-inner">
              <span className="text-3xl font-black font-brand text-[#E10600] tracking-wide">+5 XP</span>
              <div className="text-sm font-semibold text-white">Recovery Credit</div>
              <div className="text-xs text-neutral-400">Keeps your streak active</div>
            </div>

            <button
              onClick={handleClaimRest}
              disabled={isClaimingRest}
              className="w-full min-h-[46px] py-3 rounded-xl bg-[#0B0B0B] hover:bg-[#1A1A1A] border border-white/10 hover:border-[#E10600] text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95"
            >
              {isClaimingRest ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#E10600]" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4 text-[#E10600]" />
                  <span>Claim Rest Day (+5 XP)</span>
                </>
              )}
            </button>
          </section>
        </div>

        {/* ── PERSONAL RECORDS & COMPETITIONS BANNER ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          
          {/* PERSONAL RECORDS (PRs) */}
          <section className="p-5 sm:p-6 rounded-3xl bg-[#141414] border border-white/[0.08] shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                All-Time Personal Records
              </h2>
              <Link to="/workouts" className="text-xs text-[#E10600] hover:underline flex items-center gap-1 font-semibold">
                <span>View All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {personalRecords.length === 0 ? (
              <div className="p-6 text-center bg-[#0B0B0B] rounded-2xl border border-white/5 text-xs text-neutral-400">
                No personal records logged yet. Complete your first workout session to set baseline PRs!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {personalRecords.slice(0, 4).map((pr) => (
                  <div key={pr._id} className="p-3.5 rounded-xl bg-[#0B0B0B] border border-white/10 hover:border-white/20 transition-colors">
                    <div className="text-xs text-neutral-400 truncate font-medium">{pr.exerciseName}</div>
                    <div className="text-lg font-black font-mono text-white mt-1">
                      {formatKg(pr.value)}
                      {pr.reps > 1 && <span className="text-xs font-normal text-neutral-400 ml-1.5">× {pr.reps} reps</span>}
                    </div>
                    <span className="text-[10px] font-mono font-bold text-amber-400/90 uppercase tracking-wider">
                      {pr.recordType?.replace('_', ' ') || '1RM ESTIMATE'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ARENA & TOURNAMENTS BANNER */}
          <section className="p-5 sm:p-6 rounded-3xl bg-[#141414] border border-white/[0.08] shadow-xl flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold text-white">Competitive Crucible Arena</h2>
              </div>
              <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                Test your strength against verified lifters. Compete in Volume Heavyweight, Rep Reaper, and DOTS Relative Strength divisions.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#0B0B0B] border border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Public Tournaments Active
                </div>
                <div className="text-[11px] text-neutral-400 font-mono mt-0.5">Referee-verified video submissions</div>
              </div>
              <Link
                to="/competitions"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 shadow-lg shadow-red-950/50"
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
