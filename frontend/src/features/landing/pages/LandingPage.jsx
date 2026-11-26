import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import {
  Trophy,
  Dumbbell,
  ArrowRight,
  ShieldCheck,
  Check,
  Timer,
  HeartHandshake,
  TrendingUp,
} from 'lucide-react';

export const LandingPage = () => {
  const { isSignedIn } = useAuthContext();
  const [selectedRankIndex, setSelectedRankIndex] = useState(3);
  const [restSeconds, setRestSeconds] = useState(84);

  useEffect(() => {
    const interval = setInterval(() => {
      setRestSeconds((prev) => (prev > 0 ? prev - 1 : 90));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Official 7 Reaper Ranks (7-Level System: 990 XP per level, 7,440 XP max -> Blood Ascendance)
  const officialRanks = [
    {
      name: 'Trainee',
      levelRange: 'Level 1',
      lifetimeXp: '0 – 989 XP',
      phase: 'Stage 01 · Foundation',
      description: 'Learn proper movement mechanics and build a steady weekly training habit without pressure.',
      perks: ['Full Exercise Library', 'Offline-safe Workout Logger', 'Daily Training Goals'],
    },
    {
      name: 'Bronze',
      levelRange: 'Level 2',
      lifetimeXp: '990 – 1,979 XP',
      phase: 'Stage 02 · Consistency',
      description: 'Technique locks in and weekly volume climbs steadily across your core lifts.',
      perks: ['Custom Routine Builder', 'AI Split Generator', 'Personal Record Tracking'],
    },
    {
      name: 'Silver',
      levelRange: 'Level 3',
      lifetimeXp: '1,980 – 2,969 XP',
      phase: 'Stage 03 · Momentum',
      description: 'Intermediate strength milestones and measurable progressive overload week over week.',
      perks: ['Public Athlete Profile', 'Community Feed Posts', 'Global Leaderboard Access'],
    },
    {
      name: 'Gold',
      levelRange: 'Level 4',
      lifetimeXp: '2,970 – 3,959 XP',
      phase: 'Stage 04 · Contender',
      description: 'Ready for gym-floor challenges, regional tournaments, and verified leaderboard runs.',
      perks: ['Open Gym Tournaments', 'Video-Verified Lifts', 'Division Rankings'],
    },
    {
      name: 'Platinum',
      levelRange: 'Level 5',
      lifetimeXp: '3,960 – 4,949 XP',
      phase: 'Stage 05 · Veteran',
      description: 'Proven consistency across squat, bench, deadlift, and accessory volume.',
      perks: ['Overload Analytics', 'Club & Team Roster Access', 'Arena Podium Contention'],
    },
    {
      name: 'Diamond',
      levelRange: 'Level 6',
      lifetimeXp: '4,950 – 5,939 XP',
      phase: 'Stage 06 · Sovereign',
      description: 'Top-tier strength and discipline recognized across partner gyms and public ladders.',
      perks: ['Private Gym Challenges', 'Team Leadership Tools', 'Full Strength Curves'],
    },
    {
      name: 'Grim Reaper',
      levelRange: 'Level 7 (Max)',
      lifetimeXp: '5,940 – 7,440 XP',
      phase: 'Stage 07 · Apex',
      description: 'Maxed XP progression. Reaching 7,440 XP unlocks the 7-Tier Blood Ascendance ladder.',
      perks: ['7-Tier Blood Realm', 'Blood Leaderboard Access', 'Apex Athlete Badge'],
    },
  ];

  const activeRank = officialRanks[selectedRankIndex];

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white selection:bg-[#E10600] selection:text-white overflow-x-hidden font-sans pb-24 lg:pb-0">
      {/* Hero Section */}
      <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-20 pb-14 sm:pb-20">
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[520px] max-w-full h-[280px] pointer-events-none -z-10 bg-[radial-gradient(ellipse_at_center,rgba(225,6,0,0.12),transparent_70%)]" />

        <div className="max-w-3xl mx-auto text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] bg-[#1F1F1F] border border-[#2E2E2E] text-xs font-medium text-neutral-300 mb-6">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span>Built for Gym Members &amp; Open to All Athletes</span>
          </div>

          <h1 className="font-brand text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] text-white uppercase">
            Track every rep.<br />
            <span className="text-[#E10600]">Earn every rank.</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-neutral-300 max-w-2xl leading-relaxed">
            Fast, chalk-friendly workout logging, smart nutrition &amp; routine tracking, and verified gym competitions — without punishing rest days.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3.5 w-full sm:w-auto">
            <Link
              to={isSignedIn ? '/dashboard' : '/register'}
              className="w-full sm:w-auto min-h-[48px] px-7 py-3 bg-[#E10600] hover:bg-[#C40500] active:scale-[0.99] text-white font-semibold text-sm rounded-[8px] transition-colors flex items-center justify-center gap-2"
            >
              <span>{isSignedIn ? 'Open Dashboard' : 'Start training free'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {!isSignedIn && (
              <Link
                to="/login"
                className="w-full sm:w-auto min-h-[48px] px-7 py-3 bg-[#1F1F1F] hover:bg-[#292929] active:scale-[0.99] border border-[#2E2E2E] text-white font-semibold text-sm rounded-[8px] transition-colors flex items-center justify-center"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>

        {/* Clean 3-Card Product Preview */}
        <div className="mt-14 sm:mt-16 grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Preview 1: Live Workout Logger */}
          <div className="p-6 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-[#0B0B0B] border border-[#2E2E2E] text-neutral-200 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#E10600]" />
                  Live Logger
                </span>
                <span className="text-xs font-mono text-neutral-300 flex items-center gap-1.5 tabular-nums">
                  <Timer className="w-3.5 h-3.5 text-[#E10600]" />
                  {formatTimer(restSeconds)}
                </span>
              </div>

              <h3 className="text-lg font-bold text-white">Barbell Back Squat</h3>
              <p className="text-sm text-neutral-400 mt-1">Working Set 3 of 4</p>

              <div className="mt-5 grid grid-cols-3 gap-2.5 p-3.5 rounded-[8px] bg-[#0B0B0B] border border-[#2E2E2E] text-center">
                <div>
                  <span className="block text-xl font-bold text-white tabular-nums">140</span>
                  <span className="text-xs text-neutral-400">KG</span>
                </div>
                <div>
                  <span className="block text-xl font-bold text-white tabular-nums">5</span>
                  <span className="text-xs text-neutral-400">Reps</span>
                </div>
                <div>
                  <span className="block text-xl font-bold text-white tabular-nums">8.5</span>
                  <span className="text-xs text-neutral-400">RPE</span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#2E2E2E] text-sm text-neutral-300 flex items-center justify-between">
              <span>Session Volume</span>
              <span className="font-semibold text-white tabular-nums">1,650 kg</span>
            </div>
          </div>

          {/* Preview 2: Progression */}
          <div className="p-6 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-[#0B0B0B] border border-[#2E2E2E] text-neutral-200 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#E10600]" />
                  Progression
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-[#E10600] text-white tabular-nums">
                  +10 XP / day max
                </span>
              </div>

              <h3 className="text-lg font-bold text-white">Gold · Level 4</h3>
              <p className="text-sm text-neutral-400 mt-1">Steady, server-verified rank growth</p>

              <div className="mt-5 p-3.5 rounded-[8px] bg-[#0B0B0B] border border-[#2E2E2E]">
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-neutral-400">Next Rank: Platinum</span>
                  <span className="font-semibold text-white tabular-nums">3,420 / 3,960 XP</span>
                </div>
                <div className="w-full h-2 rounded-[4px] bg-[#1F1F1F] overflow-hidden">
                  <div className="h-full bg-[#E10600]" style={{ width: '68%' }} />
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#2E2E2E] text-sm text-neutral-300 flex items-center justify-between">
              <span>Rest Day Bonus</span>
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#E10600]" /> +5 XP Recovery
              </span>
            </div>
          </div>

          {/* Preview 3: Gym Arena */}
          <div className="p-6 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-[#0B0B0B] border border-[#2E2E2E] text-neutral-200 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#E10600]" />
                  Gym Arena
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                  Live Event
                </span>
              </div>

              <h3 className="text-lg font-bold text-white">Club Strength Open</h3>
              <p className="text-sm text-neutral-400 mt-1">Open &amp; Private Gym Divisions</p>

              <div className="mt-5 p-3.5 rounded-[8px] bg-[#0B0B0B] border border-[#2E2E2E] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-[8px] bg-[#E10600] text-white flex items-center justify-center font-bold text-sm shrink-0 tabular-nums">
                    #1
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">Valkyrie_Lift</div>
                    <div className="text-xs text-neutral-400">Diamond · Verified</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-sm font-bold text-white tabular-nums">18,450 kg</span>
                  <span className="text-xs text-neutral-400">Total Volume</span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#2E2E2E] text-sm text-neutral-300 flex items-center justify-between">
              <span>Verification</span>
              <span className="font-semibold text-white">Coach &amp; Referee Review</span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-[#2E2E2E]">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E10600]">Built for Real Training</p>
          <h2 className="mt-2 font-brand text-2xl sm:text-4xl font-bold text-white uppercase">
            Everything you need on the gym floor
          </h2>
          <p className="mt-3 text-sm sm:text-base text-neutral-400">
            Simple enough for your first day in the gym, accurate enough for competitive lifters and coaches.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Dumbbell,
              title: 'Fast Set Logging',
              desc: 'Tap to log weight, reps, and RPE with quick plate steppers and an automatic rest timer.',
              tag: 'Works offline & online',
            },
            {
              icon: Trophy,
              title: 'Gym Competitions',
              desc: 'Join open leaderboards or private gym challenges with coach-verified lift submissions.',
              tag: 'Fair DOTS & Volume scoring',
            },
            {
              icon: HeartHandshake,
              title: 'No Streak Punishment',
              desc: 'Rest days keep your momentum alive. Claim daily recovery XP without forced burnout.',
              tag: '+5 XP on rest days',
            },
            {
              icon: ShieldCheck,
              title: 'Verified Progression',
              desc: 'Every PR, workout, and rank milestone is validated server-side for clean leaderboards.',
              tag: 'Private by default',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="p-6 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-[8px] bg-[#0B0B0B] border border-[#2E2E2E] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-[#E10600]" />
                  </div>
                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  <p className="text-sm text-neutral-300 mt-2 leading-relaxed">{item.desc}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#2E2E2E] text-xs font-medium text-neutral-300 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-[#E10600] shrink-0" />
                  <span>{item.tag}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7 Reaper Ranks Explorer */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-[#2E2E2E]">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E10600]">Progression System</p>
          <h2 className="mt-2 font-brand text-2xl sm:text-4xl font-bold text-white uppercase">
            7 Reaper Ranks
          </h2>
          <p className="mt-3 text-sm sm:text-base text-neutral-400">
            Progress steadily from Level 1 to Level 7 (7,440 XP) and unlock Blood Ascendance.
          </p>
        </div>

        {/* Rank Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar">
          {officialRanks.map((r, i) => (
            <button
              key={r.name}
              type="button"
              onClick={() => setSelectedRankIndex(i)}
              className={`min-h-[44px] px-4 py-2 rounded-[8px] text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 shrink-0 ${
                selectedRankIndex === i
                  ? 'bg-[#E10600] text-white'
                  : 'bg-[#1F1F1F] text-neutral-300 hover:text-white border border-[#2E2E2E]'
              }`}
            >
              <span className="opacity-75 tabular-nums">0{i + 1}</span>
              <span>{r.name}</span>
            </button>
          ))}
        </div>

        {/* Active Rank Card */}
        {activeRank && (
          <div className="p-6 sm:p-8 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <div className="lg:col-span-2">
              <div className="flex flex-wrap items-center gap-2.5 mb-3 text-xs">
                <span className="px-2.5 py-1 rounded-[4px] bg-[#E10600] text-white font-semibold">
                  {activeRank.phase}
                </span>
                <span className="text-neutral-200 font-medium">{activeRank.levelRange}</span>
                <span className="text-neutral-400 tabular-nums">· {activeRank.lifetimeXp}</span>
              </div>

              <h3 className="font-brand text-2xl sm:text-3xl font-bold text-white uppercase">{activeRank.name}</h3>
              <p className="mt-2.5 text-sm sm:text-base text-neutral-300 leading-relaxed max-w-2xl">
                {activeRank.description}
              </p>

              <div className="mt-6 pt-5 border-t border-[#2E2E2E] grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activeRank.perks.map((perk) => (
                  <div
                    key={perk}
                    className="p-3.5 rounded-[8px] bg-[#0B0B0B] border border-[#2E2E2E] text-sm text-neutral-200 flex items-center gap-2"
                  >
                    <Check className="w-4 h-4 text-[#E10600] shrink-0" />
                    <span>{perk}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-[12px] bg-[#0B0B0B] border border-[#2E2E2E] text-center flex flex-col items-center justify-center">
              <img
                src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
                alt="Rank Emblem"
                width="72"
                height="72"
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain mb-3"
              />
              <div className="font-brand text-xl font-bold text-white uppercase">{activeRank.name}</div>
              <div className="text-xs font-semibold text-white px-3 py-1 rounded-[4px] bg-[#E10600] mt-2">
                {activeRank.levelRange}
              </div>
              <div className="text-xs text-neutral-400 mt-2 tabular-nums">{activeRank.lifetimeXp}</div>
            </div>
          </div>
        )}
      </section>

      {/* Final CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="p-8 sm:p-12 rounded-[12px] bg-[#1F1F1F] border border-[#2E2E2E] text-center">
          <h2 className="font-brand text-2xl sm:text-4xl font-bold text-white uppercase">
            Ready to train?
          </h2>
          <p className="mt-3 text-sm sm:text-base text-neutral-300 max-w-xl mx-auto">
            Create your free athlete profile in under a minute. Track workouts, nutrition, routines, and gym challenges in one place.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              to={isSignedIn ? '/dashboard' : '/register'}
              className="w-full sm:w-auto min-h-[48px] px-7 py-3 bg-[#E10600] hover:bg-[#C40500] text-white font-semibold text-sm rounded-[8px] transition-colors flex items-center justify-center gap-2"
            >
              <span>{isSignedIn ? 'Go to Dashboard' : 'Create free account'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/about"
              className="w-full sm:w-auto min-h-[48px] px-7 py-3 bg-[#0B0B0B] hover:bg-[#1F1F1F] border border-[#2E2E2E] text-white font-semibold text-sm rounded-[8px] transition-colors flex items-center justify-center"
            >
              About RepReaper
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#2E2E2E] bg-[#0B0B0B] py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-neutral-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper Emblem"
              width="28"
              height="28"
              className="w-7 h-7 object-contain"
            />
            <img
              src="/brand/RepReaper_Wordmark_White_600x150.png"
              alt="RepReaper"
              width="120"
              height="30"
              className="h-5 w-auto object-contain"
            />
            <span className="sm:pl-3 sm:border-l border-[#2E2E2E]">
              © 2026 RepReaper Inc.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs">
            <Link to="/login" className="hover:text-white transition-colors">Sign in</Link>
            <Link to="/register" className="hover:text-white transition-colors">Sign up</Link>
            <Link to="/competitions" className="hover:text-white transition-colors">Arena</Link>
            <Link to="/leaderboards" className="hover:text-white transition-colors">Leaderboards</Link>
            <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy</Link>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky CTA */}
      {!isSignedIn && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 p-3 bg-[#0B0B0B]/95 backdrop-blur-md border-t border-[#2E2E2E] safe-area-inset-bottom">
          <Link
            to="/register"
            className="w-full min-h-[48px] px-6 py-3 bg-[#E10600] active:bg-[#C40500] text-white font-semibold text-sm rounded-[8px] transition-colors flex items-center justify-center gap-2"
          >
            <span>Start training free</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
