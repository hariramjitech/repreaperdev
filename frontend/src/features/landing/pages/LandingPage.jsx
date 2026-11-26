import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthContext } from '../../auth/context/AuthContext';
import { ArrowRight, Check } from 'lucide-react';

export const LandingPage = () => {
  const { isSignedIn } = useAuthContext();

  const ranks = [
    { level: '01', name: 'Trainee', xp: '0 – 989 XP', focus: 'Exercise library & offline set logger' },
    { level: '02', name: 'Bronze', xp: '990 – 1,979 XP', focus: 'Custom routines & personal records' },
    { level: '03', name: 'Silver', xp: '1,980 – 2,969 XP', focus: 'Public profile & global leaderboards' },
    { level: '04', name: 'Gold', xp: '2,970 – 3,959 XP', focus: 'Open gym tournaments & video verification' },
    { level: '05', name: 'Platinum', xp: '3,960 – 4,949 XP', focus: 'Overload analytics & team rosters' },
    { level: '06', name: 'Diamond', xp: '4,950 – 5,939 XP', focus: 'Private club challenges & strength curves' },
    { level: '07', name: 'Grim Reaper', xp: '5,940 – 7,440 XP', focus: 'Unlocks 7-tier Blood Ascendance ladder' },
  ];

  const sampleSets = [
    { set: 1, weight: '130', reps: '5', rpe: '7.5', done: true },
    { set: 2, weight: '140', reps: '5', rpe: '8.0', done: true },
    { set: 3, weight: '145', reps: '5', rpe: '8.5', done: false },
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white selection:bg-[#E10600] selection:text-white font-sans pb-20 lg:pb-0">
      {/* Split Hero with Realistic App Frame */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Copy */}
          <div className="lg:col-span-6">
            <h1 className="font-brand text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.06] text-white">
              Strength logging and verified gym competition.
            </h1>

            <p className="mt-5 text-base text-neutral-400 leading-relaxed max-w-lg">
              Log sets and RPE on the gym floor, track progressive overload and macros, and enter coach-verified leaderboards without losing your streak on rest days.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                to={isSignedIn ? '/dashboard' : '/register'}
                className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white font-medium text-sm rounded-[7px] transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>{isSignedIn ? 'Open Dashboard' : 'Start training free'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!isSignedIn && (
                <Link
                  to="/login"
                  className="min-h-[44px] px-5 py-2.5 bg-[#141414] hover:bg-[#1C1C1C] border border-[#262626] text-neutral-200 font-medium text-sm rounded-[7px] transition-colors inline-flex items-center justify-center"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>

          {/* Realistic Active Session Frame */}
          <div className="lg:col-span-6">
            <div className="rounded-[10px] bg-[#121212] border border-[#222222] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1E1E1E] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#E10600]" />
                  <span className="font-medium text-white">Lower Body · Strength</span>
                </div>
                <span className="font-mono text-neutral-400 tabular-nums">Rest 01:24</span>
              </div>

              <div className="p-4 sm:p-5">
                <div className="flex items-baseline justify-between mb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Barbell Back Squat</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">Target: 3 × 5 · Last session 140 kg</p>
                  </div>
                  <span className="font-mono text-xs text-neutral-400 tabular-nums">Vol 1,350 kg</span>
                </div>

                <div className="border border-[#1E1E1E] rounded-[7px] overflow-hidden">
                  <div className="grid grid-cols-12 px-3 py-2 bg-[#0E0E0E] text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
                    <div className="col-span-2">Set</div>
                    <div className="col-span-3">KG</div>
                    <div className="col-span-3">Reps</div>
                    <div className="col-span-2">RPE</div>
                    <div className="col-span-2 text-right">Log</div>
                  </div>
                  <div className="divide-y divide-[#1C1C1C]">
                    {sampleSets.map((row) => (
                      <div
                        key={row.set}
                        className={`grid grid-cols-12 items-center px-3 py-2.5 text-xs font-mono tabular-nums ${
                          row.done ? 'bg-[#161616] text-neutral-300' : 'text-white'
                        }`}
                      >
                        <div className="col-span-2 text-neutral-500">{row.set}</div>
                        <div className="col-span-3 font-medium">{row.weight}</div>
                        <div className="col-span-3 font-medium">{row.reps}</div>
                        <div className="col-span-2 text-neutral-400">{row.rpe}</div>
                        <div className="col-span-2 flex justify-end">
                          <span
                            className={`w-5 h-5 rounded-[4px] flex items-center justify-center ${
                              row.done
                                ? 'bg-[#E10600] text-white'
                                : 'border border-[#2E2E2E] bg-[#0B0B0B]'
                            }`}
                          >
                            {row.done && <Check className="w-3 h-3" />}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hairline 3-Column Capabilities */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-t border-[#1C1C1C]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-10">
          <div>
            <p className="font-mono text-xs text-neutral-500">01</p>
            <h2 className="mt-2 font-brand text-base font-semibold text-white">
              Built for the gym floor
            </h2>
            <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
              Large touch targets, plate steppers, automatic rest timers, and offline-safe logging that syncs when signal returns.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-neutral-500">02</p>
            <h2 className="mt-2 font-brand text-base font-semibold text-white">
              Verified gym competitions
            </h2>
            <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
              Open leaderboards and private club events scored by DOTS and total volume, backed by coach and referee video review.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-neutral-500">03</p>
            <h2 className="mt-2 font-brand text-base font-semibold text-white">
              No streak punishment
            </h2>
            <p className="mt-2 text-sm text-neutral-400 leading-relaxed">
              Server-validated PRs and daily training goals, plus rest-day recovery XP so scheduled deloads never hurt your rank.
            </p>
          </div>
        </div>
      </section>

      {/* Rank Ladder Table */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 border-t border-[#1C1C1C]">
        <div className="max-w-xl mb-8">
          <h2 className="font-brand text-2xl font-bold text-white tracking-[-0.02em]">
            Rank progression
          </h2>
          <p className="mt-2 text-sm text-neutral-400">
            Seven levels from Trainee to Grim Reaper (7,440 XP max), followed by the 7-tier Blood Ascendance ladder.
          </p>
        </div>

        <div className="border-t border-[#1E1E1E] divide-y divide-[#1A1A1A]">
          {ranks.map((r) => (
            <div
              key={r.level}
              className="py-3.5 grid grid-cols-12 items-center gap-3 text-sm"
            >
              <div className="col-span-2 sm:col-span-1 font-mono text-xs text-neutral-500 tabular-nums">
                {r.level}
              </div>
              <div className="col-span-5 sm:col-span-3 font-medium text-white">
                {r.name}
              </div>
              <div className="col-span-5 sm:col-span-3 font-mono text-xs text-neutral-400 tabular-nums text-right sm:text-left">
                {r.xp}
              </div>
              <div className="col-span-12 sm:col-span-5 text-xs text-neutral-500">
                {r.focus}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1C1C1C] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-3">
            <img
              src="/brand/RepReaper_Wordmark_White_600x150.png"
              alt="RepReaper"
              width="96"
              height="24"
              className="h-3.5 w-auto object-contain opacity-80"
            />
            <span className="pl-3 border-l border-[#222222]">© 2026 RepReaper Inc.</span>
          </div>
          <div className="flex items-center gap-6">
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
            className="w-full min-h-[44px] px-5 py-2.5 bg-[#E10600] active:bg-[#C40500] text-white font-medium text-sm rounded-[7px] transition-colors flex items-center justify-center gap-2"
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
