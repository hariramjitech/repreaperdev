import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BookOpen,
  Calculator,
  Dumbbell,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const PILLARS = [
  {
    icon: Dumbbell,
    title: 'Fast set logging',
    desc: 'Log weight, reps, and RPE in seconds with quick steppers, rest timers, and offline local backup.',
    meta: 'Works offline',
  },
  {
    icon: Activity,
    title: '2,800+ exercise library',
    desc: 'Browse exercises by target muscle, equipment, and movement pattern with clear form notes.',
    meta: '15 muscle groups',
  },
  {
    icon: Utensils,
    title: 'Indian & global food log',
    desc: 'Search 1,800+ everyday foods—from paneer and masala dosa to chicken breast and whey—to hit your macros.',
    meta: '1,800+ foods',
  },
  {
    icon: TrendingUp,
    title: 'Automatic progressive overload',
    desc: 'Track estimated 1RM (Epley) and get clear +2.5 kg or +1 rep targets based on your last session.',
    meta: 'Epley 1RM',
  },
  {
    icon: Calculator,
    title: 'Barbell plate calculator',
    desc: 'See the exact plates to load per side on a 20 kg Olympic barbell without doing math between sets.',
    meta: '20 kg standard',
  },
  {
    icon: BookOpen,
    title: 'Complete workout history',
    desc: 'Every completed session, working set, and total volume is saved so you can review training blocks anytime.',
    meta: 'Full logbook',
  },
];

export function TrainingSystemSection() {
  const reduced = usePrefersReducedMotion();

  return (
    <section
      id="system"
      className="w-full bg-[#080808] border-b border-white/[0.08] py-20 lg:py-24"
    >
      <div className="w-full max-w-[1120px] mx-auto px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mb-12 max-w-2xl"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#E10600] mb-2">
            Features
          </p>
          <h2 className="font-sans text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] leading-[1.1] text-white">
            Built for the gym floor.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
            No clutter between sets. Log your lifts quickly and know what you need to beat next time.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {PILLARS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.article
                key={item.title}
                initial={reduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={reduced ? undefined : { y: -4 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.45,
                  delay: reduced ? 0 : idx * 0.05,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group rounded-2xl bg-[#0D0D10] border border-white/[0.08] hover:border-[#E10600]/40 p-6 flex flex-col justify-between gap-6 transition-colors shadow-[0_8px_24px_-12px_rgba(0,0,0,0.6)]"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#E10600] group-hover:bg-[#E10600]/10 group-hover:border-[#E10600]/40 transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-medium text-[#71717A]">
                      {item.meta}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-white tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#A1A1AA] mt-1.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default TrainingSystemSection;
