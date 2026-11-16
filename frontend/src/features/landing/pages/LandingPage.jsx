import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import { publicService } from '../../../services/api';
import {
  Flame,
  Trophy,
  Dumbbell,
  Shield,
  ArrowRight,
  Sparkles,
  ChevronRight,
  HeartPulse,
  Swords,
  Timer,
  Check
} from 'lucide-react';

export const LandingPage = () => {
  const { isSignedIn } = useAuthContext();
  const [stats, setStats] = useState({
    totalAthletes: 1420,
    totalKilogramsLifted: 2489500,
    activeTournaments: 6,
  });

  useEffect(() => {
    publicService
      .getStats()
      .then((res) => {
        if (res?.data) {
          setStats(res.data);
        }
      })
      .catch((err) => {
        console.warn('Stats fetch notice:', err.message);
      });
  }, []);

  const ranks = [
    { rank: 'Trainee', lvl: 'Lv 1–9', color: '#94A3B8', desc: 'The journey begins under the bar. Master fundamental movement patterns.' },
    { rank: 'Iron Initiate', lvl: 'Lv 10–24', color: '#CBD5E1', desc: 'Calluses form; technique solidifies under consistent compound load.' },
    { rank: 'Bronze Berserker', lvl: 'Lv 25–49', color: '#D97706', desc: 'Volume multiplies into raw power. The iron bends to your discipline.' },
    { rank: 'Silver Slayer', lvl: 'Lv 50–74', color: '#E2E8F0', desc: 'Form is law; intermediate tonnage breaks through training plateaus.' },
    { rank: 'Gold Gladiator', lvl: 'Lv 75–89', color: '#FFD166', desc: 'Tournament contender; local legend. Podium honors in regional arenas.' },
    { rank: 'Obsidian Overlord', lvl: 'Lv 90–99', color: '#C084FC', desc: 'Elite percentile. Master of heavy squats, deadlifts, and overhead presses.' },
    { rank: 'Grim Reaper', lvl: 'Lv 100', color: '#E63946', desc: 'Ascended deity of the crucible. Undisputed strength, supreme glory.' },
  ];

  return (
    <div className="min-h-screen bg-[#090A0F] text-[#F8FAFC] selection:bg-[#E63946] selection:text-white relative overflow-x-hidden">
      {/* Dark-fantasy atmospheric aura */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[550px] bg-gradient-to-b from-[#E63946]/15 via-transparent to-transparent rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute top-[800px] right-0 w-[500px] h-[500px] bg-[#00F5D4]/5 rounded-full blur-[150px] pointer-events-none" />

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-20 text-center flex flex-col items-center">
        {/* Crucible Sub-headline Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#12151F] border border-[#23293B] text-xs font-semibold uppercase tracking-widest text-[#E63946] mb-8 shadow-inner">
          <Flame className="w-4 h-4 text-[#E63946] animate-pulse" />
          <span>Competitive Strength & Fitness Progression</span>
        </div>

        {/* Brand Emblem */}
        <div className="mb-6">
          <img
            src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
            alt="RepReaper"
            className="w-24 h-24 sm:w-32 sm:h-32 object-contain drop-shadow-[0_0_35px_rgba(230,57,70,0.5)]"
          />
        </div>

        {/* Master Headline (From SRS RR-SRS-001) */}
        <h1 className="font-brand text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.1] max-w-5xl">
          TURN SWEAT INTO SOVEREIGNTY. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F8FAFC] via-[#FFD166] to-[#E63946]">
            ENTER THE FORGE.
          </span>
        </h1>

        {/* Value Proposition Subtitle */}
        <p className="mt-6 text-base sm:text-lg text-[#94A3B8] max-w-2xl leading-relaxed">
          Transform raw gym training into an epic dark-fantasy RPG progression. Frictionless workout logging, verifiable strength competitions, and motivating progression without punishing rest.
        </p>

        {/* Primary Call to Action Controls */}
        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <Link
            to={isSignedIn ? '/dashboard' : '/register'}
            className="w-full sm:w-auto px-8 py-4 bg-[#E63946] hover:bg-[#D12735] text-white font-semibold uppercase tracking-wider text-xs sm:text-sm rounded-xl transition-all shadow-xl shadow-red-950/50 flex items-center justify-center gap-3 hover:scale-105 active:scale-95"
          >
            <span>{isSignedIn ? 'Open Athlete Dashboard' : 'Start Free • Forge Your Athlete'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          {!isSignedIn && (
            <Link
              to="/login"
              className="w-full sm:w-auto px-8 py-4 bg-[#12151F] hover:bg-[#181D2A] border border-[#23293B] hover:border-[#E63946] text-[#F8FAFC] font-semibold uppercase tracking-wider text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2"
            >
              Athlete Sign In
            </Link>
          )}
        </div>

        {/* Live Arena Statistics Ticker (PG-01 API: /api/v1/public/stats) */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-3xl">
          <div className="p-4 rounded-xl bg-[#12151F]/80 border border-[#23293B] backdrop-blur-md">
            <span className="font-brand text-3xl font-black text-[#FFD166] tabular-nums">
              {stats.totalAthletes.toLocaleString()}
            </span>
            <p className="text-xs uppercase font-semibold tracking-wider text-[#94A3B8] mt-1">Athletes in the Crucible</p>
          </div>
          <div className="p-4 rounded-xl bg-[#12151F]/80 border border-[#23293B] backdrop-blur-md">
            <span className="font-brand text-3xl font-black text-[#00F5D4] tabular-nums">
              {(stats.totalKilogramsLifted / 1000).toFixed(1)}k kg
            </span>
            <p className="text-xs uppercase font-semibold tracking-wider text-[#94A3B8] mt-1">Barbell Tonnage Logged</p>
          </div>
          <div className="p-4 rounded-xl bg-[#12151F]/80 border border-[#23293B] backdrop-blur-md">
            <span className="font-brand text-3xl font-black text-[#E63946] tabular-nums">
              {stats.activeTournaments} Active
            </span>
            <p className="text-xs uppercase font-semibold tracking-wider text-[#94A3B8] mt-1">Tournament Arenas</p>
          </div>
        </div>
      </section>

      {/* Core Product Pillars (Document: RR-DOC-000 Section 1) */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-[#23293B]">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#E63946]">Engineered for Serious Lifters</span>
          <h2 className="mt-2 font-brand text-3xl sm:text-4xl font-black tracking-wide text-[#F8FAFC]">
            BUILT ON SOUND TRAINING PRINCIPLES
          </h2>
          <p className="mt-3 text-sm text-[#94A3B8] max-w-xl mx-auto">
            Gamification designed exclusively to reinforce sound progressive overload, recovery, and long-term athletic consistency.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-2xl bg-[#12151F] border border-[#23293B] hover:border-[#E63946]/40 transition-all flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#E63946]/10 border border-[#E63946]/20 flex items-center justify-center text-[#E63946] mb-5">
                <Dumbbell className="w-6 h-6" />
              </div>
              <h3 className="font-brand text-lg font-bold text-[#F8FAFC]">Frictionless Gym Logger</h3>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                Log compound sets, repetitions, load in kg/lbs, and RPE with minimal taps. Designed for sweaty hands on noisy gym floors.
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#23293B]/60 text-[11px] font-mono text-[#E63946] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> Full Offline Support
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#12151F] border border-[#23293B] hover:border-[#FFD166]/40 transition-all flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#FFD166]/10 border border-[#FFD166]/20 flex items-center justify-center text-[#FFD166] mb-5">
                <Trophy className="w-6 h-6" />
              </div>
              <h3 className="font-brand text-lg font-bold text-[#F8FAFC]">Verified Competitions</h3>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                Compete in community tournaments, gym-hosted events, and regional leaderboards with referee review queues and zero cheating tolerance.
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#23293B]/60 text-[11px] font-mono text-[#FFD166] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> Live Tournament Podiums
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#12151F] border border-[#23293B] hover:border-[#00F5D4]/40 transition-all flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#00F5D4]/10 border border-[#00F5D4]/20 flex items-center justify-center text-[#00F5D4] mb-5">
                <HeartPulse className="w-6 h-6" />
              </div>
              <h3 className="font-brand text-lg font-bold text-[#F8FAFC]">Sanctuary of Rest</h3>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                Never lose rank or face toxic streak decay when taking scheduled recovery days or deload weeks. Rest is an essential part of growth.
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#23293B]/60 text-[11px] font-mono text-[#00F5D4] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> Non-Punitive Recovery XP
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#12151F] border border-[#23293B] hover:border-[#E63946]/40 transition-all flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#E63946]/10 border border-[#E63946]/20 flex items-center justify-center text-[#E63946] mb-5">
                <Swords className="w-6 h-6" />
              </div>
              <h3 className="font-brand text-lg font-bold text-[#F8FAFC]">Daily Grim Quests</h3>
              <p className="text-xs text-[#94A3B8] mt-2 leading-relaxed">
                Complete dynamic daily missions tailored to your training split. Earn immutable XP and ascend through the progression hierarchy.
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[#23293B]/60 text-[11px] font-mono text-[#E63946] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> Tailored to Your Split
            </div>
          </div>
        </div>
      </section>

      {/* The 7 Reaper Ranks Progression System */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-[#23293B]">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#E63946]">The Path of Ascension</span>
          <h2 className="mt-2 font-brand text-3xl sm:text-4xl font-black tracking-wide text-[#F8FAFC]">
            7 REAPER RANKS
          </h2>
          <p className="mt-3 text-sm text-[#94A3B8] max-w-xl mx-auto">
            From the humble beginner to the legendary Grim Reaper. Earn XP exclusively through verified training volume.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ranks.map((r, i) => (
            <div
              key={r.rank}
              className={`p-6 rounded-2xl bg-[#12151F] border border-[#23293B] hover:border-[#E63946]/50 transition-all flex flex-col justify-between ${
                i === 6 ? 'sm:col-span-2 lg:col-span-2 border-[#E63946]/50 bg-gradient-to-r from-[#12151F] via-[#1a1219] to-[#12151F]' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[11px] font-mono text-[#64748B]">STAGE 0{i + 1}</span>
                  <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-[#090A0F] border border-[#23293B] text-[#94A3B8]">
                    {r.lvl}
                  </span>
                </div>
                <h3 className="font-brand text-xl font-bold tracking-wider" style={{ color: r.color }}>
                  {r.rank}
                </h3>
                <p className="text-xs text-[#94A3B8] mt-2.5 leading-relaxed">
                  {r.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="p-10 sm:p-14 rounded-3xl bg-gradient-to-b from-[#12151F] to-[#090A0F] border border-[#23293B] shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-[#E63946]/5 pointer-events-none" />
          <h2 className="font-brand text-3xl sm:text-4xl font-black text-[#F8FAFC]">
            READY TO CLAIM YOUR PLACE IN THE ARENA?
          </h2>
          <p className="mt-4 text-sm text-[#94A3B8] max-w-xl mx-auto">
            Create your athlete profile today. Log your first workout, claim your starting quests, and begin your ascent through the Reaper Ranks.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              to={isSignedIn ? '/dashboard' : '/register'}
              className="px-8 py-4 bg-[#E63946] hover:bg-[#D12735] text-white font-semibold uppercase tracking-wider text-xs sm:text-sm rounded-xl transition-all shadow-xl shadow-red-950/60 inline-flex items-center gap-3 hover:scale-105 active:scale-95"
            >
              <span>{isSignedIn ? 'Go to Dashboard' : 'Enter the Crucible Free'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Brand Footer */}
      <footer className="relative z-10 border-t border-[#23293B] bg-[#090A0F] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-[#64748B]">
          <div className="flex items-center gap-3">
            <img
              src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
              alt="RepReaper"
              className="w-6 h-6 object-contain"
            />
            <span className="font-brand text-sm font-bold text-[#F8FAFC]">
              REP<span className="text-[#E63946]">REAPER</span>
            </span>
            <span className="pl-3 border-l border-[#23293B]">© 2026 RepReaper Inc. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6 text-[#94A3B8]">
            <Link to="/login" className="hover:text-[#E63946] transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-[#E63946] transition-colors">Start Free</Link>
            <a href="#terms" onClick={(e) => e.preventDefault()} className="hover:text-[#E63946] transition-colors">Terms of Service</a>
            <a href="#privacy" onClick={(e) => e.preventDefault()} className="hover:text-[#E63946] transition-colors">Privacy Policy</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
