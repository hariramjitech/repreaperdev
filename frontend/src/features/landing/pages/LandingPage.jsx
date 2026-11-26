import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import {
  Trophy,
  Dumbbell,
  ArrowRight,
  ShieldCheck,
  Check,
} from 'lucide-react';

export const LandingPage = () => {
  const { isSignedIn } = useAuthContext();
  const [selectedRankIndex, setSelectedRankIndex] = useState(3);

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
      perks: ['Custom Routine Builder', 'Split Generator', 'Personal Record Tracking'],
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

  const pillars = [
    {
      icon: Dumbbell,
      title: 'Gym-floor set logging',
      desc: 'Log weight, reps, and RPE in seconds with plate steppers, an automatic rest timer, and offline sync.',
    },
    {
      icon: Trophy,
      title: 'Verified competitions',
      desc: 'Enter open leaderboards or private gym events scored by DOTS and total volume with coach review.',
    },
    {
      icon: ShieldCheck,
      title: 'Consistent progression',
      desc: 'Server-validated PRs and rank milestones, plus daily recovery XP so rest days never break momentum.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white selection:bg-[#E10600] selection:text-white overflow-x-hidden font-sans pb-24 lg:pb-0">
      {/* Hero */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-24 pb-14 sm:pb-20">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#E10600] mb-4">
            Strength &amp; Competition Platform
          </p>

          <h1 className="font-brand text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.03em] leading-[1.06] text-white">
            Track every rep.
            <br />
            <span className="text-neutral-400">Earn every rank.</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-neutral-400 max-w-xl leading-relaxed">
            Fast workout logging, progressive overload analytics, nutrition tracking, and coach-verified gym competitions in one place.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Link
              to={isSignedIn ? '/dashboard' : '/register'}
              className="min-h-[46px] px-6 py-2.5 bg-[#E10600] hover:bg-[#C40500] active:scale-[0.99] text-white font-semibold text-sm rounded-[8px] transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>{isSignedIn ? 'Open Dashboard' : 'Start training free'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {!isSignedIn && (
              <Link
                to="/login"
                className="min-h-[46px] px-6 py-2.5 bg-[#161616] hover:bg-[#1F1F1F] active:scale-[0.99] border border-[#2A2A2A] text-neutral-200 font-medium text-sm rounded-[8px] transition-colors inline-flex items-center justify-center"
              >
                Sign in
              </Link>
            )}
          </div>

          <div className="mt-10 pt-6 border-t border-[#1F1F1F] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-neutral-500">
            <span>Offline-ready workout logger</span>
            <span className="text-neutral-700">/</span>
            <span>DOTS &amp; volume leaderboards</span>
            <span className="text-neutral-700">/</span>
            <span>Rest-day recovery XP</span>
          </div>
        </div>
      </section>

      {/* Core Platform */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#1F1F1F]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-6 rounded-[10px] bg-[#141414] border border-[#242424] flex flex-col justify-between"
              >
                <div>
                  <Icon className="w-5 h-5 text-[#E10600] mb-4" />
                  <h2 className="font-brand text-base font-semibold text-white tracking-tight">
                    {item.title}
                  </h2>
                  <p className="text-sm text-neutral-400 mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7 Reaper Ranks */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 border-t border-[#1F1F1F]">
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#E10600]">
            Progression
          </p>
          <h2 className="mt-2 font-brand text-2xl sm:text-3xl font-bold text-white tracking-[-0.02em]">
            7 Reaper Ranks
          </h2>
          <p className="mt-2 text-sm text-neutral-400 max-w-lg">
            Advance from Level 1 to Level 7 (7,440 XP) through consistent training and verified PRs, then unlock Blood Ascendance.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Rank Selector List */}
          <div className="lg:col-span-5 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 no-scrollbar">
            {officialRanks.map((r, i) => {
              const selected = selectedRankIndex === i;
              return (
                <button
                  key={r.name}
                  type="button"
                  onClick={() => setSelectedRankIndex(i)}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-[8px] text-left transition-colors cursor-pointer flex items-center justify-between gap-4 shrink-0 border ${
                    selected
                      ? 'bg-[#1A1A1A] border-[#E10600]/60 text-white'
                      : 'bg-transparent border-transparent text-neutral-400 hover:text-white hover:bg-[#141414]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`font-mono text-xs tabular-nums ${selected ? 'text-[#E10600]' : 'text-neutral-600'}`}>
                      0{i + 1}
                    </span>
                    <span className="text-sm font-medium whitespace-nowrap">{r.name}</span>
                  </div>
                  <span className="hidden sm:inline font-mono text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                    {r.lifetimeXp}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Rank Detail */}
          {activeRank && (
            <div className="lg:col-span-7 p-6 sm:p-8 rounded-[10px] bg-[#141414] border border-[#242424]">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#242424]">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="px-2 py-0.5 rounded-[4px] bg-[#E10600]/15 text-[#FF4D47] font-medium">
                    {activeRank.phase}
                  </span>
                  <span className="text-neutral-300 font-medium">{activeRank.levelRange}</span>
                </div>
                <span className="font-mono text-xs text-neutral-400 tabular-nums">
                  {activeRank.lifetimeXp}
                </span>
              </div>

              <h3 className="mt-5 font-brand text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {activeRank.name}
              </h3>
              <p className="mt-2.5 text-sm text-neutral-400 leading-relaxed">
                {activeRank.description}
              </p>

              <div className="mt-6 pt-5 border-t border-[#242424] space-y-2.5">
                <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                  Unlocked at this rank
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {activeRank.perks.map((perk) => (
                    <div
                      key={perk}
                      className="px-3 py-2.5 rounded-[6px] bg-[#0B0B0B] border border-[#242424] text-xs text-neutral-200 flex items-center gap-2"
                    >
                      <Check className="w-3.5 h-3.5 text-[#E10600] shrink-0" />
                      <span>{perk}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1F1F1F] bg-[#0B0B0B] py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-neutral-500">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper Emblem"
              width="24"
              height="24"
              className="w-6 h-6 object-contain"
            />
            <img
              src="/brand/RepReaper_Wordmark_White_600x150.png"
              alt="RepReaper"
              width="104"
              height="26"
              className="h-4 w-auto object-contain opacity-90"
            />
            <span className="sm:pl-3 sm:border-l border-[#242424]">
              © 2026 RepReaper Inc.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs">
            <Link to="/about" className="hover:text-white transition-colors">About</Link>
            <Link to="/competitions" className="hover:text-white transition-colors">Arena</Link>
            <Link to="/leaderboards" className="hover:text-white transition-colors">Leaderboards</Link>
            <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy</Link>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky CTA */}
      {!isSignedIn && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 p-3 bg-[#0B0B0B]/95 backdrop-blur-md border-t border-[#1F1F1F] safe-area-inset-bottom">
          <Link
            to="/register"
            className="w-full min-h-[46px] px-6 py-2.5 bg-[#E10600] active:bg-[#C40500] text-white font-semibold text-sm rounded-[8px] transition-colors flex items-center justify-center gap-2"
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
