import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const ANATOMY_CHAINS = [
  {
    title: 'Push & Upper Front',
    summary: 'Pressing strength, shoulder stability, and arm extension.',
    muscles: ['Chest (Upper, Mid, Lower)', 'Front & Side Delts', 'Triceps', 'Neck'],
    tip: 'Balance flat and incline pressing volume so your upper chest and shoulders progress together.',
  },
  {
    title: 'Pull & Back',
    summary: 'Vertical pull width, mid-back thickness, and grip strength.',
    muscles: ['Lats', 'Upper Back & Rhomboids', 'Traps & Rear Delts', 'Biceps & Forearms'],
    tip: 'Pair vertical pulldowns or pull-ups with horizontal rows for complete back development.',
  },
  {
    title: 'Legs & Core',
    summary: 'Squat and hinge strength, lower-leg power, and trunk stability.',
    muscles: ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves & Abs'],
    tip: 'Combine knee-dominant squats with hip hinges like RDLs to cover both front and back chains.',
  },
];

export function MuscleIntelligenceSection() {
  const { isSignedIn } = useAuthContext();
  const reduced = usePrefersReducedMotion();

  return (
    <section
      id="anatomy"
      className="w-full bg-[#0B0B0D] border-b border-white/[0.08] py-20 lg:py-24 overflow-hidden"
    >
      <div className="w-full max-w-[1120px] mx-auto px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#E10600] mb-2">
              Muscle Coverage
            </p>
            <h2 className="font-sans text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] leading-[1.1] text-white">
              Train every muscle group evenly.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
              Browse lifts by movement pattern and target region so nothing gets neglected across your training week.
            </p>
          </div>

          <Link
            to={isSignedIn ? '/exercises' : '/register'}
            className="self-start md:self-auto min-h-[42px] px-4 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-white text-sm font-medium transition-colors inline-flex items-center gap-2 shrink-0"
          >
            <span>{isSignedIn ? 'Open exercise library' : 'Browse exercises'}</span>
            <ArrowRight className="w-4 h-4 text-[#E10600]" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {ANATOMY_CHAINS.map((chain, idx) => (
            <motion.div
              key={chain.title}
              initial={reduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={reduced ? undefined : { y: -4 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.45,
                delay: reduced ? 0 : idx * 0.06,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="rounded-2xl bg-[#080808] border border-white/[0.08] hover:border-white/20 p-6 flex flex-col justify-between gap-6 transition-colors"
            >
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-white tracking-tight">
                    {chain.title}
                  </h3>
                  <p className="text-sm text-[#A1A1AA] mt-1 leading-relaxed">
                    {chain.summary}
                  </p>
                </div>

                <ul className="space-y-1.5 pt-1">
                  {chain.muscles.map((muscle) => (
                    <li
                      key={muscle}
                      className="flex items-center gap-2.5 text-sm text-[#E4E4E7] py-1.5 border-b border-white/[0.05] last:border-b-0"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E10600] shrink-0" />
                      <span>{muscle}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] border-l-2 border-l-[#E10600]">
                <p className="text-xs text-[#A1A1AA] leading-relaxed">{chain.tip}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default MuscleIntelligenceSection;
