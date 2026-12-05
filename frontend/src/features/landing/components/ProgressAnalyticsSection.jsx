import React from 'react';
import { motion } from 'framer-motion';
import {
  BLOOD_RANK_TIERS,
  DAILY_WORKOUT_CAP,
  LANDING_RANK_SUMMARY,
  MAX_BLOOD,
  MAX_XP,
  PARAGON_STEP,
  REST_DAY_XP,
} from '../../../constants/progression';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export function ProgressAnalyticsSection() {
  const reduced = usePrefersReducedMotion();

  return (
    <section
      id="analytics"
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
            Progression
          </p>
          <h2 className="font-sans text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] leading-[1.1] text-white">
            Consistency that compounds.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
            Every completed session, personal record, and rest-day check-in earns XP through Mortal, Blood, and Paragon ranks.
          </p>
        </motion.div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 sm:grid-cols-3 rounded-2xl bg-[#0D0D10] border border-white/[0.08] divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] mb-8 overflow-hidden"
        >
          <div className="p-6">
            <div className="text-xs font-medium text-[#71717A]">Daily workout cap</div>
            <div className="text-2xl font-bold text-white mt-1 tabular-nums">
              {DAILY_WORKOUT_CAP} XP / day
            </div>
            <p className="text-xs text-[#A1A1AA] mt-1.5 leading-relaxed">
              High-effort 1.5x and 2.0x sessions raise your daily cap.
            </p>
          </div>
          <div className="p-6">
            <div className="text-xs font-medium text-[#71717A]">Rest day check-in</div>
            <div className="text-2xl font-bold text-[#E10600] mt-1 tabular-nums">
              +{REST_DAY_XP} XP / day
            </div>
            <p className="text-xs text-[#A1A1AA] mt-1.5 leading-relaxed">
              Keep your streak alive on scheduled recovery days.
            </p>
          </div>
          <div className="p-6">
            <div className="text-xs font-medium text-[#71717A]">Paragon prestige</div>
            <div className="text-2xl font-bold text-white mt-1 tabular-nums">
              {PARAGON_STEP.toLocaleString()} Essence
            </div>
            <p className="text-xs text-[#A1A1AA] mt-1.5 leading-relaxed">
              Continues indefinitely after {MAX_XP.toLocaleString()} XP and {MAX_BLOOD.toLocaleString()} Blood.
            </p>
          </div>
        </motion.div>

        <div className="space-y-5">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl bg-[#0C0C0E] border border-white/[0.08] p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <span className="text-xs font-semibold text-[#E10600]">Mortal ranks</span>
                <h3 className="text-lg font-semibold text-white mt-0.5">
                  0 to {MAX_XP.toLocaleString()} XP
                </h3>
              </div>
              <span className="text-xs text-[#71717A]">7 tiers</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
              {LANDING_RANK_SUMMARY.map((r) => (
                <div
                  key={r.level}
                  className="rounded-xl bg-[#080808] border border-white/[0.07] p-3.5 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#71717A]">Lv {r.level}</span>
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: r.colorVar }} />
                  </div>
                  <div className="text-sm font-semibold text-white leading-snug">{r.name}</div>
                  <div className="text-xs font-medium text-[#E10600] tabular-nums">{r.xp}</div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl bg-[#0C0C0E] border border-white/[0.08] p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <span className="text-xs font-semibold text-[#E10600]">Blood tiers</span>
                <h3 className="text-lg font-semibold text-white mt-0.5">
                  0 to {MAX_BLOOD.toLocaleString()} Blood Essence
                </h3>
              </div>
              <span className="text-xs text-[#71717A]">7 tiers + Paragon ∞</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
              {BLOOD_RANK_TIERS.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl bg-[#080808] border border-white/[0.07] p-3.5 flex flex-col justify-between gap-2"
                >
                  <span className="text-[11px] font-medium text-[#E10600]">Tier {b.level}</span>
                  <div className="text-sm font-semibold text-white leading-snug">{b.name}</div>
                  <div className="text-xs text-[#A1A1AA] tabular-nums">
                    {b.minBlood.toLocaleString()}–{b.maxBlood.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default ProgressAnalyticsSection;
