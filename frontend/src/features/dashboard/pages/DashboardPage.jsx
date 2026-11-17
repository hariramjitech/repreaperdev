import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import { ReaperAiCoachModal } from '../../ai/components/ReaperAiCoachModal';
import {
  questService,
  progressionService,
  workoutService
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
  Skull,
  Droplets
} from 'lucide-react';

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
  const [isClaimingRest, setIsClaimingRest] = useState(false);
  const [claimingQuestId, setClaimingQuestId] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [isAiCoachOpen, setIsAiCoachOpen] = useState(false);

  // Load Dashboard Data
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setIsLoadingDashboard(true);
      try {
        const [questRes, prRes, workoutRes] = await Promise.allSettled([
          questService.getDaily(),
          progressionService.getRecords(),
          workoutService.getActive(),
        ]);

        if (isMounted) {
          const qList = questRes.value?.data?.quests || questRes.value?.quests;
          if (questRes.status === 'fulfilled' && Array.isArray(qList)) {
            setQuests(qList);
          }
          const prList = prRes.value?.data?.records || prRes.value?.records;
          if (prRes.status === 'fulfilled' && Array.isArray(prList)) {
            setPersonalRecords(prList);
          }
          const wObj = workoutRes.value?.data?.workout || workoutRes.value?.workout;
          if (workoutRes.status === 'fulfilled' && wObj) {
            setActiveWorkout(wObj);
          }
        }
      } catch (err) {
        console.warn('[Dashboard] Data loading warning:', err);
      } finally {
        if (isMounted) setIsLoadingDashboard(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Claim Sanctuary of Rest (+75 XP)
  const handleClaimRest = async () => {
    setIsClaimingRest(true);
    setFeedbackMessage(null);
    try {
      const res = await progressionService.claimSanctuaryOfRest();
      setFeedbackMessage({
        type: 'SUCCESS',
        text: res.message || 'Sanctuary of Rest claimed! +75 Recovery XP awarded.',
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

  // Start new empty workout
  const handleStartWorkout = async () => {
    try {
      const res = await workoutService.start({
        title: `Crucible Session • ${new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`,
      });
      navigate(`/workouts/${res.data.workout._id}`);
    } catch (err) {
      console.error('[Start Workout Failed]:', err);
      navigate('/workouts');
    }
  };

  const athleteName =
    profile?.displayName ||
    clerkUser?.fullName ||
    clerkUser?.primaryEmailAddress?.emailAddress?.split('@')[0] ||
    'Athlete';

  const progressPercent = levelProgress?.progressPercent || 0;

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#FFFFFF] pb-20 selection:bg-[#E10600] selection:text-white">
      {/* Background Ambience */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#E10600]/5 rounded-full blur-[150px] pointer-events-none" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Onboarding Incomplete Alert */}
        {!isOnboardingCompleted && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-red-950/60 to-[#1F1F1F] border border-[#E10600]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3.5">
              <Sparkles className="w-6 h-6 text-[#E10600] shrink-0" />
              <div>
                <h3 className="font-bold text-white text-base">Onboarding Protocol Incomplete</h3>
                <p className="text-xs text-[#A3A3A3] mt-0.5">
                  Configure your equipment, primary goals, and frequency to unlock auto-generated routines.
                </p>
              </div>
            </div>
            <Link
              to="/onboarding"
              className="px-5 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase tracking-wider shrink-0 flex items-center justify-center gap-2 transition-all shadow-md shadow-red-950/50"
            >
              Calibrate Setup
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Global Feedback Banner */}
        {feedbackMessage && (
          <div
            className={`p-4 rounded-xl border text-sm flex items-center justify-between transition-all ${
              feedbackMessage.type === 'SUCCESS'
                ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                : 'bg-red-950/40 border-red-500/50 text-red-300'
            }`}
          >
            <div className="flex items-center gap-3">
              {feedbackMessage.type === 'SUCCESS' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
              )}
              <span>{feedbackMessage.text}</span>
            </div>
            <button
              onClick={() => setFeedbackMessage(null)}
              className="text-xs opacity-75 hover:opacity-100 uppercase tracking-wider"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ── TOP HERO REAPER CARD ── */}
        <section className="relative p-6 sm:p-8 rounded-3xl bg-[#1F1F1F] border border-[#2E2E2E] overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-[#E10600]/15 via-transparent to-transparent pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Athlete Info & Crest */}
            <div className="flex items-center gap-5">
              <div className="relative">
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
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span style={{ color: rankInfo?.badgeColor || '#94A3B8' }}>
                      {athleteName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div
                  className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full text-[10px] font-brand font-black tracking-wider border uppercase bg-[#0B0B0B]"
                  style={{
                    borderColor: rankInfo?.badgeColor || '#94A3B8',
                    color: rankInfo?.badgeColor || '#94A3B8',
                  }}
                >
                  LVL {level}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2.5">
                  <span
                    className="text-xs font-brand tracking-widest font-black uppercase px-2.5 py-0.5 rounded-md bg-[#0B0B0B] border"
                    style={{
                      color: rankInfo?.badgeColor || '#94A3B8',
                      borderColor: `${rankInfo?.badgeColor || '#94A3B8'}40`,
                    }}
                  >
                    {rank}
                  </span>
                  <span className="text-xs text-[#A3A3A3] font-medium hidden sm:inline">
                    {rankInfo?.title || 'Initiate of the Forge'}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-white mt-1 tracking-tight">
                  {athleteName}
                </h1>
                <p className="text-xs text-[#A3A3A3] mt-0.5">
                  Lifetime XP: <span className="font-mono text-white font-bold">{xp.toLocaleString()} XP</span>
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-3">
              {activeWorkout ? (
                <button
                  onClick={() => navigate(`/workouts/${activeWorkout._id}`)}
                  className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-emerald-950/40 transition-all touch-target"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Resume Workout ({activeWorkout.title})
                </button>
              ) : (
                <button
                  onClick={handleStartWorkout}
                  className="px-5 py-3 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-red-950/40 transition-all touch-target"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start New Session
                </button>
              )}

              <button
                onClick={() => setIsAiCoachOpen(true)}
                className="px-4 py-3 rounded-xl bg-gradient-to-r from-red-950 to-[#1F1F1F] border border-[#E10600]/60 hover:border-[#E10600] text-xs font-bold uppercase tracking-wider text-red-200 hover:text-white transition-all touch-target flex items-center gap-2 shadow-md shadow-red-950/40"
              >
                <Skull className="w-4 h-4 text-[#E10600]" />
                Reaper AI Coach
              </button>

              <Link
                to="/workouts"
                className="px-4 py-3 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] hover:border-[#424242] text-xs font-semibold uppercase tracking-wider text-white transition-colors touch-target flex items-center gap-2"
              >
                <Calendar className="w-4 h-4 text-[#A3A3A3]" />
                History
              </Link>
            </div>
          </div>

          {/* Blood Ascendance or XP Progression Progress Bar */}
          {profile?.isXpMaxed || xp >= 7440 ? (
            <div className="mt-8 pt-6 border-t border-[#E10600]/30 bg-gradient-to-r from-red-950/20 via-transparent to-transparent p-4 rounded-2xl">
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <span className="text-red-400 font-bold flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-[#E10600] fill-current animate-pulse" />
                  Blood Ascendance • Tier {profile?.bloodLevel || 1} ({profile?.bloodRank ? profile.bloodRank.replace('_', ' ') : 'Sanguine Initiate'})
                </span>
                <span className="font-mono text-red-300 font-bold">
                  {(profile?.blood || 0).toLocaleString()} / 7,000 Blood
                </span>
              </div>
              <div className="w-full bg-[#0B0B0B] h-3 rounded-full overflow-hidden border border-[#E10600]/50 shadow-inner">
                <div
                  className="h-full bg-gradient-to-r from-[#8B0000] via-[#E10600] to-[#FF4D4D] transition-all duration-500 ease-out shadow-lg shadow-red-600/50"
                  style={{ width: `${Math.min(100, Math.round(((profile?.blood || 0) / 7000) * 100))}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#A3A3A3] mt-2">
                <span className="text-red-400/80">
                  Daily Blood Pacing: Max 10 Blood/day (~700 days to Apex God)
                </span>
                <span className="text-white font-mono font-bold">
                  {7000 - (profile?.blood || 0)} Blood to Apex God
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-8 pt-6 border-t border-[#2E2E2E]">
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <span className="text-[#A3A3A3] flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-[#E10600]" />
                  Level {level} of 7 Progress
                </span>
                <span className="font-mono text-white">
                  {levelProgress?.currentLevelXp?.toLocaleString() || 0} /{' '}
                  {levelProgress?.nextLevelXp?.toLocaleString() || 990} XP ({progressPercent}%)
                </span>
              </div>
              <div className="w-full bg-[#0B0B0B] h-2.5 rounded-full overflow-hidden border border-[#2E2E2E]">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-[#E10600] transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#A3A3A3] mt-2">
                <span>
                  {nextRankInfo ? (
                    <>Next: <strong className="text-white font-bold">{nextRankInfo.name}</strong></>
                  ) : (
                    <span className="text-[#E10600] font-bold">Final Crucible Level</span>
                  )}
                </span>
                <span>
                  <strong className="font-mono text-white">
                    {7440 - xp > 0 ? (7440 - xp).toLocaleString() : 0} XP
                  </strong>{' '}
                  to Blood Ascendance (Max 10 XP/day)
                </span>
              </div>
            </div>
          )}
        </section>

        {/* ── GRID: DAILY QUESTS & SANCTUARY OF REST ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* DAILY QUESTS PANEL (2 COLUMNS) */}
          <section className="lg:col-span-2 reaper-card p-6 rounded-2xl bg-[#1F1F1F] border border-[#2E2E2E] space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Flame className="w-5 h-5 text-[#E10600]" />
                  Today's Daily Quests
                </h2>
                <p className="text-xs text-[#A3A3A3] mt-0.5">
                  Server-generated daily training objectives. Max 200 XP/day.
                </p>
              </div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#A3A3A3] bg-[#0B0B0B] px-2.5 py-1 rounded-md border border-[#2E2E2E]">
                Resets 00:00 UTC
              </span>
            </div>

            {isLoadingDashboard ? (
              <div className="space-y-3 pt-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-18 bg-[#0B0B0B] rounded-xl animate-pulse" />
                ))}
              </div>
            ) : quests.length === 0 ? (
              <div className="p-8 text-center bg-[#0B0B0B] rounded-xl border border-[#2E2E2E] text-sm text-[#A3A3A3]">
                Log a workout today to trigger your daily quest sequence.
              </div>
            ) : (
              <div className="space-y-3">
                {quests.map((q) => {
                  const isClaiming = claimingQuestId === q._id;
                  return (
                    <div
                      key={q._id}
                      className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        q.isClaimed
                          ? 'bg-[#0B0B0B]/50 border-[#2E2E2E] opacity-60'
                          : q.isCompleted
                          ? 'bg-emerald-950/20 border-emerald-500/40 shadow-md shadow-emerald-950/30'
                          : 'bg-[#0B0B0B] border-[#2E2E2E]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{q.title}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#1F1F1F] text-[#E10600] border border-[#2E2E2E]">
                            +{q.xpReward} XP
                          </span>
                        </div>
                        <p className="text-xs text-[#A3A3A3] mt-1">{q.description}</p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {q.isClaimed ? (
                          <span className="text-xs font-bold text-[#A3A3A3] flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            Claimed
                          </span>
                        ) : q.isCompleted ? (
                          <button
                            onClick={() => handleClaimQuest(q._id)}
                            disabled={isClaiming}
                            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-black uppercase tracking-wider transition-all shadow-md flex items-center gap-1.5 touch-target"
                          >
                            {isClaiming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                            Claim Reward
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-[#A3A3A3] flex items-center gap-1 bg-[#1F1F1F] px-3 py-1.5 rounded-lg border border-[#2E2E2E]">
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
          <section className="reaper-card p-6 rounded-2xl bg-[#1F1F1F] border border-[#2E2E2E] flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center gap-2.5">
                <HeartPulse className="w-6 h-6 text-[#E10600]" />
                <h2 className="text-base font-bold text-white">Sanctuary of Rest</h2>
              </div>
              <p className="text-xs text-[#A3A3A3] mt-2 leading-relaxed">
                RepReaper rejects streak punishment. Scheduled recovery repairs muscle tissue and restores central nervous system output. Claim recovery progression once per day.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] space-y-2 text-center">
              <span className="text-2xl font-black font-brand text-[#E10600]">+75 XP</span>
              <div className="text-xs font-semibold text-white">Active Recovery Progression</div>
              <div className="text-[11px] text-[#A3A3A3]">Preserves streak adherence without lifting</div>
            </div>

            <button
              onClick={handleClaimRest}
              disabled={isClaimingRest}
              className="w-full py-3 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] hover:border-[#E10600] text-xs font-bold uppercase tracking-wider text-white transition-all flex items-center justify-center gap-2 touch-target shadow-inner"
            >
              {isClaimingRest ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#E10600]" />
                  Recording Recovery...
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4 text-[#E10600]" />
                  Claim Rest Progression
                </>
              )}
            </button>
          </section>
        </div>

        {/* ── PERSONAL RECORDS & COMPETITIONS BANNER ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* PERSONAL RECORDS (PRs) */}
          <section className="reaper-card p-6 rounded-2xl bg-[#1F1F1F] border border-[#2E2E2E] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                All-Time Personal Records (PRs)
              </h2>
              <Link to="/workouts" className="text-xs text-[#E10600] hover:underline flex items-center gap-1 font-semibold">
                View All
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {personalRecords.length === 0 ? (
              <div className="p-6 text-center bg-[#0B0B0B] rounded-xl border border-[#2E2E2E] text-xs text-[#A3A3A3]">
                No personal records logged yet. Complete your first workout session to set baseline PRs!
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {personalRecords.slice(0, 4).map((pr) => (
                  <div key={pr._id} className="p-3.5 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E]">
                    <div className="text-xs text-[#A3A3A3] truncate font-medium">{pr.exerciseName}</div>
                    <div className="text-lg font-black font-mono text-white mt-1">
                      {pr.value} kg
                      {pr.reps > 1 && <span className="text-xs font-normal text-[#A3A3A3] ml-1">× {pr.reps} reps</span>}
                    </div>
                    <span className="text-[10px] font-bold text-amber-400/90 uppercase tracking-wider">
                      {pr.recordType.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ARENA & TOURNAMENTS BANNER */}
          <section className="reaper-card p-6 rounded-2xl bg-[#1F1F1F] border border-[#2E2E2E] flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold text-white">Competitive Crucible Arena</h2>
              </div>
              <p className="text-xs text-[#A3A3A3] mt-2 leading-relaxed">
                Test your strength against verified lifters. Compete in Volume Heavyweight, Rep Reaper, and DOTS Relative Strength divisions.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">Public Tournaments Active</div>
                <div className="text-[11px] text-[#A3A3A3]">Submissions verified by certified referees</div>
              </div>
              <Link
                to="/competitions"
                className="px-4 py-2 rounded-xl bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase tracking-wider transition-colors touch-target flex items-center gap-1.5"
              >
                Enter Arena
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </div>

        {/* Reaper AI Coach Modal */}
        <ReaperAiCoachModal
          isOpen={isAiCoachOpen}
          onClose={() => setIsAiCoachOpen(false)}
        />
      </main>
    </div>
  );
};

export default DashboardPage;
