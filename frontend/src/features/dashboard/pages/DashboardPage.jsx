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

  const handleClaimQuest = async (questId) => {
    setClaimingQuestId(questId);
    setFeedbackMessage(null);
    try {
      const res = await questService.claim(questId);
      setFeedbackMessage({
        type: 'SUCCESS',
        text: res.message || 'Quest reward added to your progression ledger!',
      });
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
  const completedQuestsCount = quests.filter((q) => q.isCompleted || q.isClaimed).length;

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white pb-36 selection:bg-[#E10600] selection:text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        {dashboardError && (
          <div className="flex flex-col gap-3 rounded-[10px] border border-amber-500/30 bg-amber-950/25 p-4 text-sm text-amber-100 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <span>{dashboardError} Empty sections may be incomplete, not empty.</span>
            <button
              onClick={() => setDashboardReloadKey((key) => key + 1)}
              disabled={isLoadingDashboard}
              className="min-h-[40px] rounded-[8px] bg-[#1A1A1E] border border-[#2E2E36] px-4 py-2 text-xs font-semibold hover:bg-[#24242A] disabled:opacity-50 cursor-pointer"
            >
              {isLoadingDashboard ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        )}

        {/* Onboarding Incomplete Alert */}
        {!isOnboardingCompleted && (
          <div className="p-4 sm:p-5 rounded-[12px] bg-gradient-to-r from-[#1A1A20] to-[#131317] border border-[#E10600]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-[9px] bg-[#E10600]/15 border border-[#E10600]/35 flex items-center justify-center shrink-0">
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
              className="min-h-[44px] px-5 py-2.5 rounded-[8px] bg-[#E10600] hover:bg-[#C90500] text-white text-xs font-semibold shrink-0 flex items-center justify-center gap-2 transition-colors"
            >
              <span>Complete setup</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Global Feedback Banner */}
        {feedbackMessage && (
          <div
            className={`p-4 rounded-[10px] border text-xs sm:text-sm flex items-center justify-between ${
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

        {/* ── ATHLETE COMMAND HERO ── */}
        <section className="relative overflow-hidden p-5 sm:p-7 rounded-[14px] bg-gradient-to-b from-[#19191E] to-[#111114] border border-[#27272E] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_16px_40px_-16px_rgba(0,0,0,0.8)]">
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#E10600] via-[#FF4D47] to-transparent" />
          <div className="absolute inset-0 rr-grid-bg opacity-35 pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Athlete Crest & Identity */}
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="relative shrink-0">
                <div
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-[13px] border-2 flex items-center justify-center font-brand font-bold text-2xl sm:text-3xl overflow-hidden bg-[#0B0B0B] shadow-lg"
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
                  className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-[5px] text-[10px] font-bold tracking-wider border uppercase bg-[#0B0B0B] tabular-nums shadow-md"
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
                    className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-[5px] bg-[#0C0C0F] border"
                    style={{
                      color: rankInfo?.badgeColor || '#94A3B8',
                      borderColor: `${rankInfo?.badgeColor || '#94A3B8'}45`,
                    }}
                  >
                    {rank || 'IRON'}
                  </span>
                  <span className="text-xs text-neutral-400 font-medium truncate">
                    {rankInfo?.title || 'Initiate of the Crucible'}
                  </span>
                </div>
                <h1 className="font-brand text-xl sm:text-3xl font-bold text-white mt-1.5 tracking-tight truncate uppercase">
                  {athleteName}
                </h1>
                <div className="flex items-center gap-3 text-xs text-neutral-400 mt-1">
                  <span>
                    Lifetime: <strong className="text-white font-mono tabular-nums">{formatXp(xp)}</strong>
                  </span>
                  {Number(profile?.blood) > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-[#FF4D47] font-semibold flex items-center gap-1 font-mono tabular-nums">
                        <Droplets className="w-3.5 h-3.5 text-[#E10600] fill-current" />
                        {formatBlood(profile?.blood)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
              {activeWorkout ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/workouts/active?id=${activeWorkout._id}`)}
                    className={`min-h-[46px] px-5 py-2.5 rounded-[9px] font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 shadow-lg ${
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
                    className="min-h-[46px] min-w-[46px] p-2.5 rounded-[9px] bg-[#0D0D10] hover:bg-red-950/40 border border-[#2C2C34] hover:border-red-500/50 text-neutral-400 hover:text-red-400 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleStartWorkout}
                  className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-[9px] bg-[#E10600] hover:bg-[#C90500] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_22px_-6px_rgba(225,6,0,0.55)] transition-all cursor-pointer shrink-0 active:scale-[0.985]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Session</span>
                </button>
              )}

              <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
                <Link
                  to="/workouts"
                  className="min-h-[44px] px-3 sm:px-3.5 py-2.5 rounded-[9px] bg-[#121216] hover:bg-[#1E1E24] border border-[#2A2A32] text-xs font-semibold text-neutral-200 hover:text-white transition-colors flex items-center justify-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap"
                >
                  <Dumbbell className="w-4 h-4 text-[#E10600] shrink-0" />
                  <span>Routines</span>
                </Link>

                <Link
                  to="/workouts?tab=history"
                  className="min-h-[44px] px-3 sm:px-3.5 py-2.5 rounded-[9px] bg-[#121216] hover:bg-[#1E1E24] border border-[#2A2A32] text-xs font-semibold text-neutral-200 hover:text-white transition-colors flex items-center justify-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap"
                >
                  <Calendar className="w-4 h-4 text-neutral-400 shrink-0" />
                  <span>History</span>
                </Link>

                <Link
                  to="/overload"
                  className="min-h-[44px] px-3 sm:px-3.5 py-2.5 rounded-[9px] bg-[#121216] hover:bg-[#1E1E24] border border-[#2A2A32] text-xs font-semibold text-neutral-200 hover:text-white transition-colors flex items-center justify-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap"
                >
                  <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Overload</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Unfinished Session Warning Banner */}
          {activeSessionDateInfo?.notice && (
            <div className="relative z-10 mt-5 p-3.5 rounded-[9px] bg-amber-950/30 border border-amber-500/35 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

          {/* Progression Meter */}
          {profile?.isXpMaxed || xp >= 7440 ? (
            <div className="relative z-10 mt-6 pt-5 border-t border-[#25252C]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-semibold mb-2.5 gap-1">
                <span className="text-[#FF4D47] font-semibold flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-[#E10600] fill-current shrink-0" />
                  Blood Ascendance · Tier {profile?.bloodLevel || 1} ({profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : 'Sanguine Initiate'})
                </span>
                <span className="text-white font-mono font-semibold tabular-nums">
                  {formatNumber(profile?.blood)} / 7,000 Blood
                </span>
              </div>
              <div className="w-full bg-[#0B0B0D] h-2.5 rounded-full overflow-hidden border border-[#25252C]">
                <div
                  className="h-full bg-gradient-to-r from-[#E10600] to-[#FF4D47] transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${Math.min(100, Math.round(((profile?.blood || 0) / 7000) * 100))}%` }}
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-neutral-400 mt-2.5 gap-1 tabular-nums">
                <span>Daily Blood Pacing: Max 10 Blood/day</span>
                <span className="text-white font-medium">
                  {formatNumber(Math.max(0, 7000 - Number(profile?.blood || 0)))} Blood to Apex God
                </span>
              </div>
            </div>
          ) : (
            <div className="relative z-10 mt-6 pt-5 border-t border-[#25252C]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-semibold mb-2.5 gap-1">
                <span className="text-neutral-300 flex items-center gap-1.5 font-medium">
                  <TrendingUp className="w-4 h-4 text-[#E10600] shrink-0" />
                  Level {level || 1} of 7 Progression
                </span>
                <span className="text-white font-mono text-xs tabular-nums">
                  {formatNumber(levelProgress?.currentLevelXp)} /{' '}
                  {formatNumber(levelProgress?.nextLevelXp, '990')} XP ({progressPercent}%)
                </span>
              </div>
              <div className="w-full bg-[#0B0B0D] h-2.5 rounded-full overflow-hidden border border-[#25252C]">
                <div
                  className="h-full bg-gradient-to-r from-[#E10600] to-[#FF4D47] transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-neutral-400 mt-2.5 gap-1 tabular-nums">
                <span>
                  {nextRankInfo ? (
                    <>
                      Next Rank: <strong className="text-white font-semibold">{nextRankInfo.name}</strong>
                    </>
                  ) : (
                    <span className="text-[#E10600] font-semibold">Max Level Reached</span>
                  )}
                </span>
                <span>
                  <strong className="text-white font-mono">
                    {formatNumber(Math.max(0, 7440 - Number(xp || 0)))} XP
                  </strong>{' '}
                  to Blood Ascendance
                </span>
              </div>
            </div>
          )}
        </section>

        {/* ── TELEMETRY KPI STRIP ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <StatCard
            label="Current Rank"
            value={rank || 'Trainee'}
            sublabel={`Level ${level || 1} Athlete`}
            icon={Trophy}
            highlight
          />
          <StatCard
            label="Lifetime XP"
            value={formatNumber(xp || 0)}
            sublabel={nextRankInfo ? `Next: ${nextRankInfo.name}` : 'Blood Ascendance'}
            icon={Flame}
          />
          <StatCard
            label="Today's Goals"
            value={`${completedQuestsCount} / ${quests.length || 0}`}
            sublabel="Daily training objectives"
            icon={Target}
          />
          <StatCard
            label="Personal Records"
            value={personalRecords.length}
            sublabel="Verified strength PRs"
            icon={TrendingUp}
          />
        </div>

        {/* ── GRID: DAILY GOALS & RECOVERY ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* DAILY GOALS PANEL (2 COLUMNS) */}
          <section className="lg:col-span-2 rounded-[12px] bg-gradient-to-b from-[#17171B] to-[#111114] border border-[#25252C] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#222228] flex items-center justify-between gap-2">
              <div>
                <h2 className="font-brand text-sm sm:text-base font-bold text-white uppercase tracking-tight">
                  Today's Goals
                </h2>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Daily training objectives (up to 10 XP/day)
                </p>
              </div>
              <span className="font-mono text-[11px] px-2.5 py-1 rounded-[5px] bg-[#0D0D10] border border-[#24242B] text-neutral-400 shrink-0">
                Resets 00:00 UTC
              </span>
            </div>

            {isLoadingDashboard ? (
              <div className="p-5 space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-[#1B1B21] rounded-[8px] animate-pulse" />
                ))}
              </div>
            ) : quests.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-400">
                Log a workout today to unlock your daily training goals.
              </div>
            ) : (
              <div className="divide-y divide-[#1E1E24]">
                {quests.map((q) => {
                  const isClaiming = claimingQuestId === q._id;
                  return (
                    <div
                      key={q._id}
                      className={`px-5 py-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.015] ${
                        q.isClaimed ? 'opacity-55' : ''
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-white">{q.title}</span>
                          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#E10600]/12 text-[#FF5752] border border-[#E10600]/25 tabular-nums">
                            +{q.xpReward} XP
                          </span>
                        </div>
                        <p className="text-xs text-neutral-400">{q.description}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end sm:justify-start">
                        {q.isClaimed ? (
                          <span className="text-xs font-medium text-neutral-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            Claimed
                          </span>
                        ) : q.isCompleted ? (
                          <button
                            onClick={() => handleClaimQuest(q._id)}
                            disabled={isClaiming}
                            className="w-full sm:w-auto min-h-[38px] px-4 py-1.5 rounded-[8px] bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {isClaiming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            Claim
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-neutral-500 px-2.5 py-1 rounded-[5px] bg-[#0D0D10] border border-[#222228]">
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

          {/* REST DAY RECOVERY CARD */}
          <section className="relative overflow-hidden p-5 sm:p-6 rounded-[12px] bg-gradient-to-b from-[#17171B] to-[#111114] border border-[#25252C] flex flex-col justify-between space-y-5">
            <div className="absolute inset-0 rr-diagonal-stripes opacity-60 pointer-events-none" />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <h2 className="font-brand text-sm sm:text-base font-bold text-white uppercase tracking-tight">
                  Rest Day Recovery
                </h2>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-[4px] bg-[#E10600]/15 text-[#FF5752] border border-[#E10600]/30 tabular-nums">
                  +5 XP
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-2.5 leading-relaxed">
                Taking a scheduled rest day? Claim recovery credit once per day to keep your training streak active without lifting.
              </p>
            </div>

            <button
              onClick={handleClaimRest}
              disabled={isClaimingRest}
              className="relative z-10 w-full min-h-[44px] py-2.5 rounded-[9px] bg-[#1C1C22] hover:bg-[#25252C] border border-[#2E2E36] hover:border-[#42424D] text-xs font-semibold text-white transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isClaimingRest ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E10600]" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5 text-[#E10600]" />
                  <span>Claim rest day (+5 XP)</span>
                </>
              )}
            </button>
          </section>
        </div>

        {/* ── PERSONAL RECORDS & COMPETITIONS ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* PERSONAL RECORDS (PRs) */}
          <section className="p-5 sm:p-6 rounded-[12px] bg-gradient-to-b from-[#17171B] to-[#111114] border border-[#25252C] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-brand text-sm sm:text-base font-bold text-white uppercase tracking-tight">
                Personal Records
              </h2>
              <Link to="/workouts" className="text-xs text-neutral-400 hover:text-white flex items-center gap-1 font-medium transition-colors">
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {personalRecords.length === 0 ? (
              <div className="py-8 text-center text-xs text-neutral-500 border-t border-[#222228]">
                No personal records logged yet. Complete a workout to set baseline PRs.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {personalRecords.slice(0, 4).map((pr) => (
                  <div
                    key={pr._id}
                    className="p-3.5 rounded-[9px] bg-[#0D0D10] border border-[#222229] hover:border-[#34343D] transition-colors"
                  >
                    <div className="text-xs text-neutral-400 truncate font-medium">{pr.exerciseName}</div>
                    <div className="font-mono text-lg font-bold text-white mt-1 tabular-nums">
                      {formatKg(pr.value)}
                      {pr.reps > 1 && <span className="text-xs font-normal text-neutral-500 ml-1.5">× {pr.reps}</span>}
                    </div>
                    <span className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                      {pr.recordType?.replace('_', ' ') || '1RM ESTIMATE'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ARENA & TOURNAMENTS */}
          <section className="relative overflow-hidden p-5 sm:p-6 rounded-[12px] bg-gradient-to-b from-[#17171B] to-[#111114] border border-[#25252C] flex flex-col justify-between space-y-4">
            <div className="absolute -right-12 -top-12 w-40 h-40 bg-[radial-gradient(circle,rgba(225,6,0,0.12),transparent_70%)] pointer-events-none" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-4 h-4 text-[#E10600]" />
                <h2 className="font-brand text-sm sm:text-base font-bold text-white uppercase tracking-tight">
                  Competition Arena
                </h2>
              </div>
              <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
                Compete in Volume Heavyweight, Rep Reaper, and DOTS Relative Strength divisions with referee-verified video submissions.
              </p>
            </div>

            <div className="relative z-10 pt-4 border-t border-[#222228] flex items-center justify-between gap-3">
              <div className="text-xs text-neutral-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Public events open</span>
              </div>
              <Link
                to="/competitions"
                className="min-h-[40px] px-4 py-2 rounded-[8px] bg-[#E10600] hover:bg-[#C90500] text-white text-xs font-semibold shadow-[0_6px_16px_-4px_rgba(225,6,0,0.5)] transition-all flex items-center gap-1.5 shrink-0"
              >
                <span>Open Arena</span>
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
