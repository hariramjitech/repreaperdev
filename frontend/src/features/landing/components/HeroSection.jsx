import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthContext } from '../../auth/context/useAuthContext';
import KineticGrid from '@/components/ui/kinetic-grid';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const HERO_SPECS = [
  { value: '2,800+', label: 'Exercises' },
  { value: '1,800+', label: 'Verified foods' },
  { value: '42', label: 'Badges to unlock' },
  { value: 'Offline', label: 'Gym-ready logging' },
];

export function HeroSection() {
  const { isSignedIn } = useAuthContext();
  const reduced = usePrefersReducedMotion();

  const scrollToSystem = () => {
    const el = document.querySelector('#system');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <KineticGrid
      globalColor="monochrome"
      className="min-h-[86vh] border-b border-white/[0.08] flex items-center"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 48% at 50% 0%, rgba(225, 6, 0, 0.13), transparent 70%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[1120px] mx-auto px-5 sm:px-8 lg:px-12 py-20 sm:py-24 lg:py-28">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center text-center space-y-6 sm:space-y-7"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.1] backdrop-blur-sm text-xs font-medium text-[#D4D4D8]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E10600]" />
            <span>Strength &amp; nutrition log</span>
          </div>

          <h1 className="font-sans text-4xl sm:text-6xl lg:text-[4.5rem] font-bold tracking-[-0.035em] leading-[1.04] text-white max-w-4xl">
            Log your lifts.
            <br />
            <span className="text-[#E10600]">See your progress.</span>
          </h1>

          <p className="font-sans text-base sm:text-lg text-[#A1A1AA] max-w-xl leading-relaxed">
            Track sets, reps, progressive overload, and daily nutrition in one place. Built to stay fast and work offline in any gym.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto pt-1">
            <Link
              to={isSignedIn ? '/dashboard' : '/register'}
              className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-lg bg-[#E10600] hover:bg-[#c20500] text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 shadow-[0_10px_28px_-8px_rgba(225,6,0,0.6)]"
            >
              <span>{isSignedIn ? 'Open dashboard' : 'Create free account'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={scrollToSystem}
              className="min-h-[48px] px-6 py-3 rounded-lg bg-black/55 hover:bg-white/[0.06] border border-white/[0.12] hover:border-white/25 backdrop-blur-sm text-white text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>See how it works</span>
              <ArrowDown className="w-4 h-4 text-[#A1A1AA]" />
            </button>
          </div>

          <div className="w-full max-w-3xl pt-8 sm:pt-10">
            <div className="grid grid-cols-2 sm:grid-cols-4 rounded-2xl bg-black/60 backdrop-blur-md border border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] overflow-hidden">
              {HERO_SPECS.map((spec) => (
                <div
                  key={spec.label}
                  className="px-4 py-4 sm:py-5 flex flex-col items-center justify-center gap-0.5"
                >
                  <span className="text-xl sm:text-2xl font-bold text-white tracking-tight tabular-nums">
                    {spec.value}
                  </span>
                  <span className="text-xs text-[#8E8E98]">
                    {spec.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </KineticGrid>
  );
}

export default HeroSection;
