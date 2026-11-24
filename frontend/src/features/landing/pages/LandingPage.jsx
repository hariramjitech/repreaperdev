import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import {
  Trophy,
  Dumbbell,
  ArrowRight,
  ShieldCheck,
  Check,
  Timer,
  ChevronRight,
  HeartHandshake,
  TrendingUp
} from 'lucide-react';

/**
 * Reusable ScrollReveal wrapper for 60fps native scroll animations
 */
const ScrollReveal = ({ children, className = '', delay = 0, direction = 'up' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px'
      }
    );

    const el = ref.current;
    if (el) observer.observe(el);

    return () => {
      if (el) observer.unobserve(el);
    };
  }, []);

  const translateClasses = {
    up: 'translate-y-8',
    down: '-translate-y-8',
    left: 'translate-x-8',
    right: '-translate-x-8',
    none: ''
  };

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out transform ${
        isVisible
          ? 'opacity-100 translate-y-0 translate-x-0 scale-100'
          : `opacity-0 ${translateClasses[direction] || 'translate-y-8'} scale-[0.98]`
      } ${className}`}
    >
      {children}
    </div>
  );
};

export const LandingPage = () => {
  const { isSignedIn } = useAuthContext();

  // Active selected rank in the 7 Reaper Ranks progression explorer
  const [selectedRankIndex, setSelectedRankIndex] = useState(3); // Defaults to Gold

  // Live resting countdown simulation for cleaner hero telemetry card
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

  // Official 7 Reaper Ranks per specs/05_GAME_ECONOMY_AND_PROGRESSION_RULES.md
  const officialRanks = [
    {
      name: 'Trainee',
      levelRange: 'Levels 1 – 5',
      lifetimeXp: '0 – 2,499 XP',
      color: '#FFFFFF',
      phase: 'Stage 01: Foundations',
      description: 'Master compound barbell mechanics and establish baseline movement patterns. Zero punishment for rest days.',
      perks: ['Access to the reviewed Exercise Codex', 'Offline Dexie sync logging', 'Daily quest rewards']
    },
    {
      name: 'Bronze',
      levelRange: 'Levels 6 – 15',
      lifetimeXp: '2,500 – 9,999 XP',
      color: '#CD7F32',
      phase: 'Stage 02: Initiation',
      description: 'Calluses form; technique solidifies under consistent progressive overload. Work capacity multiplies.',
      perks: ['Weekly Split Adherence (+200 XP)', 'Custom routine templates', 'PR badges & historical curves']
    },
    {
      name: 'Silver',
      levelRange: 'Levels 16 – 30',
      lifetimeXp: '10,000 – 24,999 XP',
      color: '#C0C0C0',
      phase: 'Stage 03: Ascending',
      description: 'Intermediate tonnage breaks through training plateaus. High-contrast gym floor ergonomics become second nature.',
      perks: ['Public athlete profile persona', 'Community feed workout publishing', 'Leaderboard eligibility preview']
    },
    {
      name: 'Gold',
      levelRange: 'Levels 31 – 50',
      lifetimeXp: '25,000 – 49,999 XP',
      color: '#FFFFFF',
      phase: 'Stage 04: Contender',
      description: 'Tournament contender; local legend. Eligible for verified regional competitions and live arena podium honours.',
      perks: ['Open tournament registration', 'Official referee video submission', 'Global & regional leaderboard ranking']
    },
    {
      name: 'Platinum',
      levelRange: 'Levels 51 – 75',
      lifetimeXp: '50,000 – 99,999 XP',
      color: '#E5E7EB',
      phase: 'Stage 05: Veteran',
      description: 'Elite percentile. Barbell tonnage consistently surpasses advanced strength standards across squat, bench, and deadlift.',
      perks: ['Referee queue priority', 'Guild recruitment officer badge', 'Exportable training volume dossiers']
    },
    {
      name: 'Diamond',
      levelRange: 'Levels 76 – 99',
      lifetimeXp: '100,000 – 199,999 XP',
      color: '#FFFFFF',
      phase: 'Stage 06: Sovereign',
      description: 'Master of heavy iron. Volume accumulated commands respect across nationwide competition ladders.',
      perks: ['30-Athlete Guild Captaincy', 'Host private verified gym events', 'Early beta feature testing']
    },
    {
      name: 'Grim Reaper',
      levelRange: 'Level 100+',
      lifetimeXp: '200,000+ XP',
      color: '#E10600',
      phase: 'Stage 07: Apex Crucible',
      description: 'Ascended deity of the crucible. Unlocks the 7-Tier Blood Realm with specialized elite competitions.',
      perks: ['7-Tier Blood Realm Access', 'Immortalized on Hall of Reapers', 'Custom Player Card with holographic badge']
    }
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#FFFFFF] selection:bg-[#E10600] selection:text-white relative overflow-x-hidden font-sans pb-20 lg:pb-0">
      
      {/* Clean Divider */}
      <div className="relative w-full h-[1px] bg-[#2E2E2E]" />

      {/* Hero Section with Tactical Engineering Grid */}
      <section className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-8 sm:pt-20 pb-12 sm:pb-16 tactical-grid">
        {/* Ambient Crimson Aura */}
        <div className="absolute top-16 left-1/2 -translate-x-1/2 w-[550px] max-w-full h-[320px] pointer-events-none -z-10 bg-[radial-gradient(ellipse_at_center,rgba(225,6,0,0.1),transparent_70%)]" />

        <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
          
          {/* Tactical Status Pill */}
          <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-[#161616]/90 backdrop-blur-md border border-white/10 text-[10px] sm:text-xs font-mono uppercase tracking-wider text-neutral-300 mb-6 sm:mb-8 shadow-inner max-w-full truncate">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E10600] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E10600]" />
            </span>
            <span className="truncate">SYSTEM OPERATIONAL • ETHICAL NON-PUNITIVE RPG</span>
          </div>

          {/* Master Headline (Solid Typography, No Gradient) */}
          <h1 className="font-brand text-3xl xs:text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.12] sm:leading-[1.08] text-[#FFFFFF]">
            TURN SWEAT INTO SOVEREIGNTY.<br />
            <span className="text-[#E10600]">ENTER REPREAPER.</span>
          </h1>

          {/* Value Proposition */}
          <p className="mt-4 sm:mt-6 text-sm sm:text-lg text-neutral-300 max-w-2xl leading-relaxed font-normal px-2">
            Transform raw barbell volume into verifiable dark-fantasy RPG progression. Ergonomic live workout logging, referee-verified strength competitions, and server-validated XP without punishing rest.
          </p>

          {/* Primary Action Controls */}
          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-center gap-3.5 w-full sm:w-auto px-2 sm:px-0">
            <Link
              to={isSignedIn ? '/dashboard' : '/register'}
              className="w-full sm:w-auto min-h-[50px] px-6 sm:px-8 py-3.5 bg-gradient-to-r from-[#E10600] to-[#B80500] hover:from-[#F00E07] hover:to-[#D00500] active:scale-[0.98] text-white font-bold uppercase tracking-wider text-xs sm:text-sm rounded-2xl transition-all flex items-center justify-center gap-2.5 shadow-xl shadow-red-950/60 border border-red-500/20 group cursor-pointer"
            >
              <span>{isSignedIn ? 'Open Athlete Dashboard' : 'Start Free • Forge Your Athlete'}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>

            {!isSignedIn && (
              <Link
                to="/login"
                className="w-full sm:w-auto min-h-[50px] px-8 py-3.5 bg-[#141414]/90 backdrop-blur-sm hover:bg-[#1E1E1E] active:scale-[0.98] border border-white/10 hover:border-white/30 text-[#FFFFFF] font-semibold uppercase tracking-wider text-xs sm:text-sm rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                Athlete Sign In
              </Link>
            )}
          </div>
        </div>

        {/* Engine Showcase with Accessible H2 Heading */}
        <div className="mt-14 max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#181818] border border-[#2E2E2E] text-xs font-mono uppercase tracking-wider text-neutral-300 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E10600] animate-pulse" />
              LIVE ENGINE ARCHITECTURE
            </span>
            <h2 className="font-brand text-2xl sm:text-3xl font-bold tracking-wide text-white">
              REAL-TIME WORKOUT LOGGING & PROGRESSION
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-neutral-400 max-w-xl mx-auto">
              Engineered for mobile athletes on busy gym floors and verifiable arena competitions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            
            {/* Cleaner Telemetry Card 1: Live Workout Player */}
            <ScrollReveal delay={0}>
              <div className="h-full p-6 rounded-2xl bg-[#141414] border border-[#2E2E2E] hover:border-neutral-500 transition-all flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-[#1F1F1F] border border-[#2E2E2E] text-white font-bold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E10600] animate-pulse" />
                      LIVE PLAYER
                    </span>
                    <span className="text-xs font-mono text-neutral-300 flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5 text-[#E10600]" />
                      <span className="tabular-nums font-bold text-white">{formatTimer(restSeconds)}</span>
                    </span>
                  </div>

                  <h3 className="font-brand text-lg font-bold text-white tracking-wide">
                    BARBELL BACK SQUAT
                  </h3>
                  <div className="text-xs text-neutral-400 mt-0.5">Heavy Strength Tier • Set 3 of 4</div>

                  {/* Clean Numerical Metric Display */}
                  <div className="mt-6 grid grid-cols-3 gap-2.5 p-3 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] text-center font-mono">
                    <div>
                      <span className="block text-xl font-bold text-white tabular-nums">140.0</span>
                      <span className="text-[10px] text-neutral-400">LOAD (KG)</span>
                    </div>
                    <div>
                      <span className="block text-xl font-bold text-white tabular-nums">5</span>
                      <span className="text-[10px] text-neutral-400">REPS</span>
                    </div>
                    <div>
                      <span className="block text-xl font-bold text-white tabular-nums">8.5</span>
                      <span className="text-[10px] text-neutral-400">RPE</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#2E2E2E] text-xs font-mono text-neutral-300 flex items-center justify-between">
                  <span>Session Volume:</span>
                  <span className="font-bold text-white tabular-nums">1,650.0 KG</span>
                </div>
              </div>
            </ScrollReveal>

            {/* Cleaner Telemetry Card 2: Server-Validated Progression */}
            <ScrollReveal delay={120}>
              <div className="h-full p-6 rounded-2xl bg-[#141414] border border-[#2E2E2E] hover:border-neutral-500 transition-all flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-[#1F1F1F] border border-[#2E2E2E] text-white font-bold flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-[#E10600]" />
                      REAPER PROGRESSION
                    </span>
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-[#E10600] text-white shadow-sm">+240 XP TODAY</span>
                  </div>

                  <h3 className="font-brand text-lg font-bold text-white tracking-wide">
                    GOLD REAPER • LVL 42
                  </h3>
                  <div className="text-xs text-neutral-400 mt-0.5">Arena Tournament Contender Band</div>

                  {/* Clean XP Progress Bar */}
                  <div className="mt-6 p-3 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E]">
                    <div className="flex justify-between text-xs font-mono mb-2">
                      <span className="text-neutral-400">XP TO PLATINUM</span>
                      <span className="font-bold text-white tabular-nums">28,450 / 50,000</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#1F1F1F] overflow-hidden">
                      <div className="h-full bg-[#E10600] rounded-full transition-all duration-1000" style={{ width: '56.9%' }} />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#2E2E2E] text-xs font-mono text-neutral-300 flex items-center justify-between">
                  <span>Recovery Status:</span>
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#E10600]" /> +75 Rest XP Guard
                  </span>
                </div>
              </div>
            </ScrollReveal>

            {/* Cleaner Telemetry Card 3: Live Arena Tournament Podium */}
            <ScrollReveal delay={240}>
              <div className="h-full p-6 rounded-2xl bg-[#141414] border border-[#2E2E2E] hover:border-neutral-500 transition-all flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-[#1F1F1F] border border-[#2E2E2E] text-white font-bold flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5 text-[#E10600]" />
                      ARENA PODIUM
                    </span>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-700 text-emerald-300 font-bold">LIVE EVENT</span>
                  </div>

                  <h3 className="font-brand text-lg font-bold text-white tracking-wide">
                    NORTH BOMBAY OPEN
                  </h3>
                  <div className="text-xs text-neutral-400 mt-0.5">Heavyweight Division • 2 Days Left</div>

                  {/* Clean Current 1st Place Highlight */}
                  <div className="mt-6 p-3 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#E10600] text-white flex items-center justify-center font-mono font-bold text-xs shadow-md">
                        01
                      </div>
                      <div>
                        <div className="text-xs font-bold font-mono text-white">Valkyrie_Lift</div>
                        <div className="text-[10px] text-neutral-400 font-mono">Diamond • 3 Lifts Verified</div>
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <span className="block text-sm font-bold text-white tabular-nums">18,450 KG</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#E10600] text-white font-bold inline-block mt-0.5">1st Place</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#2E2E2E] text-xs font-mono text-neutral-300 flex items-center justify-between">
                  <span>Referee Queue:</span>
                  <span className="font-bold text-white">100% Video Validated</span>
                </div>
              </div>
            </ScrollReveal>

          </div>
        </div>
      </section>

      {/* Live Telemetry Data Ribbon (Continuous Motion Graphic Ticker) */}
      <section className="relative z-10 w-full bg-[#141414] border-y border-[#2E2E2E] py-3.5 overflow-hidden">
        <div className="animate-ticker flex items-center gap-12 text-xs font-mono font-semibold uppercase tracking-wider text-[#A3A3A3]">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span className="text-white font-bold tabular-nums">14,821,450 KG</span> ACCUMULATED VOLUME
          </div>
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span className="text-white font-bold tabular-nums">1,000+</span> VERIFIED REGISTERED ATHLETES
          </div>
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span className="text-white font-bold tabular-nums">48,920</span> COMPLETED WORKOUT SESSIONS
          </div>
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span className="text-white font-bold tabular-nums">0% DATA LOSS</span> (OFFLINE DEXIE TRANSACTIONAL OUTBOX)
          </div>
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span className="text-white font-bold">7 REAPER RANKS</span> FROM TRAINEE TO GRIM REAPER
          </div>
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span className="text-white font-bold">100% NON-PUNITIVE REST</span> ARCHITECTURE
          </div>

          {/* Repeat set for seamless infinite scroll */}
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span className="text-white font-bold tabular-nums">14,821,450 KG</span> ACCUMULATED VOLUME
          </div>
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span className="text-white font-bold tabular-nums">1,000+</span> VERIFIED REGISTERED ATHLETES
          </div>
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span className="text-white font-bold tabular-nums">48,920</span> COMPLETED WORKOUT SESSIONS
          </div>
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <span className="text-white font-bold tabular-nums">0% DATA LOSS</span> (OFFLINE DEXIE TRANSACTIONAL OUTBOX)
          </div>
        </div>
      </section>

      {/* 4 Core Gym-Floor Engineering Pillars (With Scroll Animations) */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <ScrollReveal>
          <div className="text-center mb-14">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-[#E10600]">
              ENGINEERED FOR SERIOUS LIFTERS
            </span>
            <h2 className="mt-2 font-brand text-3xl sm:text-4xl font-bold tracking-wide text-white">
              BUILT ON SOUND TRAINING PRINCIPLES
            </h2>
            <p className="mt-3 text-sm text-[#A3A3A3] max-w-xl mx-auto">
              Gamification designed exclusively to reinforce progressive overload, adequate rest, and lifelong athletic consistency.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          
          {/* Pillar 1 */}
          <ScrollReveal delay={0}>
            <div className="h-full p-6 rounded-2xl bg-[#1F1F1F] border border-[#2E2E2E] hover:border-neutral-500 transition-all flex flex-col justify-between shadow-md">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] flex items-center justify-center text-white mb-5 shadow-inner">
                  <Dumbbell className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-brand text-lg font-bold text-white">Frictionless Gym Logger</h3>
                <p className="text-xs text-neutral-300 mt-2.5 leading-relaxed">
                  Log compound sets, repetitions, load in kg/lbs, and RPE with rapid steppers. Designed specifically for chalky hands on busy gym floors.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#2E2E2E] text-[11px] font-mono text-white flex items-center gap-1.5 font-semibold">
                <Check className="w-3.5 h-3.5 text-[#E10600]" /> Full Offline Dexie Queue
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 2 */}
          <ScrollReveal delay={100}>
            <div className="h-full p-6 rounded-2xl bg-[#1F1F1F] border border-[#2E2E2E] hover:border-neutral-500 transition-all flex flex-col justify-between shadow-md">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] flex items-center justify-center text-white mb-5 shadow-inner">
                  <Trophy className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-brand text-lg font-bold text-white">Verifiable Arena Competitions</h3>
                <p className="text-xs text-neutral-300 mt-2.5 leading-relaxed">
                  Compete in Volume Heavyweight, Rep Reaper, and Consistency tournaments with referee video queues and zero cheating tolerance.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#2E2E2E] text-[11px] font-mono text-white flex items-center gap-1.5 font-semibold">
                <Check className="w-3.5 h-3.5 text-[#E10600]" /> Referee Video Proof
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 3 */}
          <ScrollReveal delay={200}>
            <div className="h-full p-6 rounded-2xl bg-[#1F1F1F] border border-[#2E2E2E] hover:border-neutral-500 transition-all flex flex-col justify-between shadow-md">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] flex items-center justify-center text-white mb-5 shadow-inner">
                  <HeartHandshake className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-brand text-lg font-bold text-white">Sanctuary of Rest</h3>
                <p className="text-xs text-neutral-300 mt-2.5 leading-relaxed">
                  Never lose rank or suffer toxic streak resets when taking scheduled deloads or recovery days. Rest is recognized as a vital training discipline.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#2E2E2E] text-[11px] font-mono text-white flex items-center gap-1.5 font-semibold">
                <Check className="w-3.5 h-3.5 text-[#E10600]" /> +75 Non-Punitive Rest XP
              </div>
            </div>
          </ScrollReveal>

          {/* Pillar 4 */}
          <ScrollReveal delay={300}>
            <div className="h-full p-6 rounded-2xl bg-[#1F1F1F] border border-[#2E2E2E] hover:border-neutral-500 transition-all flex flex-col justify-between shadow-md">
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] flex items-center justify-center text-white mb-5 shadow-inner">
                  <ShieldCheck className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-brand text-lg font-bold text-white">Cryptographic XP Ledger</h3>
                <p className="text-xs text-neutral-300 mt-2.5 leading-relaxed">
                  Every XP point is computed server-side into an immutable audit journal with unique idempotency keys. No client-side manipulation possible.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#2E2E2E] text-[11px] font-mono text-white flex items-center gap-1.5 font-semibold">
                <Check className="w-3.5 h-3.5 text-[#E10600]" /> Immutable Outbox Events
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* The 7 Official Reaper Ranks (Interactive Progression System with Scroll Motion) */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-[#2E2E2E]">
        <ScrollReveal>
          <div className="text-center mb-14">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-neutral-300 px-3 py-1 rounded-full bg-[#1F1F1F] border border-[#2E2E2E]">
              THE PATH OF ASCENSION
            </span>
            <h2 className="mt-4 font-brand text-3xl sm:text-4xl font-bold tracking-wide text-white">
              7 OFFICIAL REAPER RANKS
            </h2>
            <p className="mt-3 text-sm text-neutral-400 max-w-xl mx-auto">
              From beginner under the bar to the apex Grim Reaper. Progression is governed strictly by server-validated tonnage.
            </p>
          </div>
        </ScrollReveal>

        {/* Interactive Rank Selector Bar with Smooth Mobile Snap-Scroll */}
        <ScrollReveal delay={100}>
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar scroll-smooth snap-x snap-mandatory">
            {officialRanks.map((r, i) => (
              <button
                key={r.name}
                onClick={() => setSelectedRankIndex(i)}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl font-mono text-xs uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer flex items-center gap-2 active:scale-95 snap-start shrink-0 ${
                  selectedRankIndex === i
                    ? 'bg-[#E10600] text-white font-bold shadow-lg shadow-red-950/60'
                    : 'bg-[#1F1F1F] text-neutral-300 hover:text-white border border-[#2E2E2E]'
                }`}
              >
                <span className="font-bold opacity-80">0{i + 1}</span>
                <span>{r.name}</span>
              </button>
            ))}
          </div>
        </ScrollReveal>

        {/* Active Selected Rank Inspector Card */}
        {officialRanks[selectedRankIndex] && (
          <ScrollReveal delay={200}>
            <div className="p-4 xs:p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#181818] border border-[#2E2E2E] shadow-xl relative">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-center">
                <div className="lg:col-span-2">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3 text-xs font-mono">
                    <span className="px-2.5 sm:px-3 py-1 rounded-md bg-[#E10600] text-white font-bold shadow-sm text-[11px] sm:text-xs">
                      {officialRanks[selectedRankIndex].phase}
                    </span>
                    <span className="text-neutral-300 font-semibold text-[11px] sm:text-xs">
                      {officialRanks[selectedRankIndex].levelRange}
                    </span>
                    <span className="text-neutral-400 text-[11px] sm:text-xs">
                      • {officialRanks[selectedRankIndex].lifetimeXp}
                    </span>
                  </div>

                  <h3 className="font-brand text-xl sm:text-3xl font-bold text-white tracking-wide">
                    {officialRanks[selectedRankIndex].name}
                  </h3>

                  <p className="mt-2.5 sm:mt-3 text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-2xl">
                    {officialRanks[selectedRankIndex].description}
                  </p>

                  {/* Unlocked Perks List */}
                  <div className="mt-5 sm:mt-6 pt-5 sm:pt-6 border-t border-[#2E2E2E]">
                    <div className="text-[11px] sm:text-xs font-mono font-bold text-white uppercase tracking-wider mb-3">
                      Crucible Unlocks & Privileges
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                      {officialRanks[selectedRankIndex].perks.map((perk) => (
                        <div key={perk} className="p-3 sm:p-3.5 rounded-xl bg-[#0B0B0B] border border-[#2E2E2E] text-xs font-mono text-white flex items-start gap-2 shadow-inner">
                          <Check className="w-4 h-4 text-[#E10600] shrink-0 mt-0.5" />
                          <span className="leading-snug">{perk}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Rank Insignia Visual */}
                <div className="p-5 sm:p-6 rounded-2xl bg-[#0B0B0B] border border-[#2E2E2E] text-center flex flex-col items-center justify-center shadow-lg">
                  <img
                    src="/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png"
                    alt="Rank Emblem"
                    width="80"
                    height="80"
                    className="w-16 h-16 sm:w-20 sm:h-20 object-contain mb-3"
                  />
                  <div className="font-brand text-lg sm:text-xl font-bold text-white tracking-wider">
                    {officialRanks[selectedRankIndex].name}
                  </div>
                  <div className="text-xs font-mono text-white font-bold px-2.5 py-0.5 rounded-md bg-[#E10600]/80 mt-1.5 inline-block">
                    {officialRanks[selectedRankIndex].levelRange}
                  </div>
                  <div className="text-[11px] font-mono text-neutral-400 mt-2">
                    Requirement: {officialRanks[selectedRankIndex].lifetimeXp}
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>
        )}
      </section>

      {/* Verified Live Competition Arena Preview (With Scroll Motion) */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-[#2E2E2E]">
        <div className="max-w-4xl mx-auto">
          <ScrollReveal>
            <div className="text-center mb-12">
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-neutral-300 px-3 py-1 rounded-full bg-[#1F1F1F] border border-[#2E2E2E]">
                VERIFIED TOURNAMENT ARENA
              </span>
              <h2 className="mt-4 font-brand text-3xl sm:text-4xl font-bold tracking-wide text-white">
                LIVE ARENA PODIUM STANDINGS
              </h2>
              <p className="mt-3 text-sm text-neutral-400">
                Every lift verified by appointed referee queues. Real tonnage, zero fabricated metrics.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={150}>
            <div className="rounded-2xl bg-[#181818] border border-[#2E2E2E] overflow-hidden shadow-xl">
              {/* Tournament Header Bar */}
              <div className="px-6 py-4 bg-[#121212] border-b border-[#2E2E2E] flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#E10600]" />
                  <span className="font-bold text-white">NORTH BOMBAY HEAVYWEIGHT OPEN</span>
                  <span className="px-2.5 py-0.5 rounded-md bg-red-950/80 border border-red-700 text-white font-semibold">
                    LIVE (2 DAYS REMAINING)
                  </span>
                </div>
                <div className="text-neutral-400">
                  Format: Volume Heavyweight (Squat + Bench + Deadlift)
                </div>
              </div>

              {/* Podium Roster Rows */}
              <div className="divide-y divide-[#2E2E2E] text-xs font-mono">
                {/* Rank 1 */}
                <div className="p-3.5 sm:p-5 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#E10600] text-white flex items-center justify-center font-bold shadow-md shrink-0 text-xs sm:text-sm">
                      01
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-white flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <span className="truncate">{`Valkyrie_Lift`}</span>
                        <span className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#2E2E2E] text-neutral-300 font-semibold shrink-0">
                          Diamond • Lvl 88
                        </span>
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-neutral-400 mt-0.5 truncate">Referee Status: Video Verified (3 Lifts)</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs sm:text-sm font-bold text-white tabular-nums">18,450.0 KG</div>
                    <div className="text-[9px] sm:text-[10px] font-mono text-neutral-300 font-semibold">Current 1st Podium</div>
                  </div>
                </div>

                {/* Rank 2 */}
                <div className="p-3.5 sm:p-5 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#2E2E2E] text-white flex items-center justify-center font-bold shrink-0 text-xs sm:text-sm">
                      02
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-white flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <span className="truncate">{`IronReaper_99`}</span>
                        <span className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#2E2E2E] text-neutral-300 font-semibold shrink-0">
                          Platinum • Lvl 64
                        </span>
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-neutral-400 mt-0.5 truncate">Referee Status: Video Verified (3 Lifts)</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs sm:text-sm font-bold text-white tabular-nums">16,800.0 KG</div>
                    <div className="text-[9px] sm:text-[10px] text-neutral-400">Current 2nd Podium</div>
                  </div>
                </div>

                {/* Rank 3 */}
                <div className="p-3.5 sm:p-5 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#2E2E2E] text-white flex items-center justify-center font-bold shrink-0 text-xs sm:text-sm">
                      03
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-white flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <span className="truncate">{`Titan_Kolkata`}</span>
                        <span className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#2E2E2E] text-neutral-300 font-semibold shrink-0">
                          Gold • Lvl 48
                        </span>
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-neutral-400 mt-0.5 truncate">Referee Status: Video Verified (3 Lifts)</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs sm:text-sm font-bold text-white tabular-nums">15,220.0 KG</div>
                    <div className="text-[9px] sm:text-[10px] text-neutral-400">Current 3rd Podium</div>
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="p-4 bg-[#121212] border-t border-[#2E2E2E] flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                <span className="text-neutral-400">Verified tournament entries updated every 15 minutes.</span>
                <Link
                  to="/competitions"
                  className="text-white hover:text-red-300 font-bold flex items-center gap-1.5 transition-colors"
                >
                  <span>Browse All 8 Tournaments</span>
                  <ChevronRight className="w-4 h-4 text-[#E10600]" />
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Bottom CTA Banner (Solid Styling, Clean Geometry) */}
      <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <ScrollReveal>
          <div className="p-8 sm:p-14 rounded-3xl bg-[#181818] border border-[#2E2E2E] shadow-2xl relative">
            
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B0B0B] border border-[#2E2E2E] text-xs font-mono uppercase tracking-wider text-neutral-300 mb-5">
              <span className="w-2 h-2 rounded-full bg-[#E10600]" />
              JOIN THE CRUCIBLE
            </div>

            <h2 className="font-brand text-3xl sm:text-5xl font-bold text-white max-w-2xl mx-auto tracking-wide">
              YOUR ASCENSION BEGINS UNDER THE BAR.
            </h2>
            
            <p className="mt-4 text-sm text-neutral-300 max-w-xl mx-auto leading-relaxed">
              Create your athlete profile today. Log your sets offline or online, claim starting quests, and begin earning verifiable XP through the 7 Reaper Ranks.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to={isSignedIn ? '/dashboard' : '/register'}
                className="w-full sm:w-auto min-h-[48px] px-8 py-3.5 bg-[#E10600] hover:bg-[#C40500] active:scale-[0.98] text-white font-semibold uppercase tracking-wider text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center gap-2.5 shadow-lg shadow-red-950/60"
              >
                <span>{isSignedIn ? 'Go to Athlete Dashboard' : 'Forge Athlete Account Free'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/about"
                className="w-full sm:w-auto min-h-[48px] px-8 py-3.5 bg-[#0B0B0B] hover:bg-[#141414] active:scale-[0.98] border border-[#2E2E2E] hover:border-neutral-400 text-[#FFFFFF] font-semibold uppercase tracking-wider text-xs sm:text-sm rounded-xl transition-all flex items-center justify-center"
              >
                Read Our Architecture
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Official Brand Footer */}
      <footer className="relative z-10 border-t border-[#2E2E2E] bg-[#0B0B0B] py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-neutral-400">
          {/* Official Lockup per Brand Guidelines */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3 text-center sm:text-left">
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
              className="h-4.5 sm:h-5 w-auto object-contain"
            />
            <span className="sm:pl-3 sm:border-l border-[#2E2E2E] text-[10px] sm:text-[11px] text-neutral-400 block w-full sm:w-auto mt-1 sm:mt-0">
              © 2026 RepReaper Inc. India DPDP Act Compliant.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-2 font-mono text-xs">
            <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-white transition-colors">Start Free</Link>
            <Link to="/competitions" className="hover:text-white transition-colors">Tournaments</Link>
            <Link to="/leaderboards" className="hover:text-white transition-colors">Leaderboard</Link>
            <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
            <Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy</Link>
          </div>
        </div>
      </footer>

      {/* Floating Bottom Action Bar for Mobile Visitors */}
      {!isSignedIn && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 p-3 bg-[#0B0B0B]/95 backdrop-blur-xl border-t border-[#262626] shadow-[0_-10px_25px_rgba(0,0,0,0.8)] safe-area-inset-bottom">
          <Link
            to="/register"
            className="w-full min-h-[48px] px-6 py-3 bg-[#E10600] active:bg-[#C40500] active:scale-[0.98] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-950/60"
          >
            <span>Forge Athlete Account Free</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
