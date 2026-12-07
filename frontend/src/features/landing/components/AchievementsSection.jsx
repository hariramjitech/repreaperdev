import React from 'react';
import { motion } from 'framer-motion';
import { Award, Flame, Shield, Trophy, Zap } from 'lucide-react';
import { WARRIOR_BADGES } from '../../../constants/badges';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const TIER_ACCENT = {
  BRONZE: { border: 'border-amber-700/40', tag: 'text-amber-300', dot: '#D97706' },
  SILVER: { border: 'border-zinc-400/35', tag: 'text-zinc-200', dot: '#D4D4D8' },
  GOLD: { border: 'border-yellow-500/40', tag: 'text-yellow-300', dot: '#EAB308' },
  CRIMSON: { border: 'border-[#E10600]/55', tag: 'text-[#E10600]', dot: '#E10600' },
  MYTHIC: { border: 'border-purple-500/45', tag: 'text-purple-300', dot: '#A855F7' },
};

const CATEGORY_ICON = {
  INTENSITY: Flame,
  VOLUME: Zap,
  STRENGTH: Trophy,
  DISCIPLINE: Shield,
};

const FEATURED_BADGE_INDEXES = [0, 6, 13, 19, 25, 31, 37, 41];

export function AchievementsSection() {
  const reduced = usePrefersReducedMotion();
  const featuredBadges = FEATURED_BADGE_INDEXES.map((i) => WARRIOR_BADGES[i]).filter(Boolean);

  return (
    <section
      id="achievements"
      className="w-full bg-[#0B0B0D] border-b border-white/[0.08] py-20 lg:py-24"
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
            Milestones
          </p>
          <h2 className="font-sans text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] leading-[1.1] text-white">
            {WARRIOR_BADGES.length} badges to unlock as you lift.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
            Unlocked automatically when you hit strength, volume, intensity, and consistency milestones.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredBadges.map((badge, idx) => {
            const style = TIER_ACCENT[badge.tier] || TIER_ACCENT.BRONZE;
            const Icon = CATEGORY_ICON[badge.category] || Award;

            return (
              <motion.div
                key={badge.id}
                initial={reduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={reduced ? undefined : { y: -3 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.4,
                  delay: reduced ? 0 : idx * 0.04,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`rounded-xl bg-[#080808] border ${style.border} hover:border-white/25 p-5 flex flex-col justify-between gap-4 transition-colors`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: style.dot }}
                    />
                    <span className={`text-[11px] font-semibold uppercase tracking-wider ${style.tag}`}>
                      {badge.tier}
                    </span>
                  </div>
                  <Icon className="w-4 h-4 text-[#71717A]" />
                </div>

                <div>
                  <div className="text-base font-semibold text-white leading-snug">
                    {badge.name}
                  </div>
                  <div className="text-xs font-medium text-[#E10600] mt-1">
                    {badge.targetLabel}
                  </div>
                </div>

                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  {badge.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default AchievementsSection;
