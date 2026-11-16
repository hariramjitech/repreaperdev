/**
 * RepReaper — 7 Reaper Ranks
 *
 * Canonical rank definitions with XP thresholds calibrated for a 3+ year
 * mastery curve.  At realistic training (4×/week, ~72 000 XP/year) the
 * mythic "Grim Reaper" rank requires ≈2.8–3+ years of consistent effort.
 *
 * Level curve:  XP_for_level(L) = 100 × L^1.65
 *
 * XP sources (daily caps):
 *   Workout session:  max 500 XP/day
 *   Daily quests:     max 200 XP/day
 *   Rest-day claim:    75 XP
 *   ──────────────────────────
 *   Theoretical max:  700 XP/day
 */

// ───────────────────────── Rank Definitions ─────────────────────────

const REAPER_RANKS = Object.freeze([
  {
    id: 'TRAINEE',
    name: 'Trainee',
    minLevel: 1,
    maxLevel: 9,
    minXp: 0,
    maxXp: 2_499,
    badgeColor: '#94A3B8',
    borderStyle: 'Worn Iron Border',
    title: 'Initiate of the Forge',
    cosmetics: ['Basic Dark Theme'],
  },
  {
    id: 'IRON_INITIATE',
    name: 'Iron Initiate',
    minLevel: 10,
    maxLevel: 24,
    minXp: 2_500,
    maxXp: 9_999,
    badgeColor: '#CBD5E1',
    borderStyle: 'Cold Steel Runes',
    title: 'Iron Initiate',
    cosmetics: ['Iron Aura Profile Card', '+3 Custom Routine Slots'],
  },
  {
    id: 'BRONZE_BERSERKER',
    name: 'Bronze Berserker',
    minLevel: 25,
    maxLevel: 49,
    minXp: 10_000,
    maxXp: 39_999,
    badgeColor: '#D97706',
    borderStyle: 'Aged Bronze Crest',
    title: 'Bronze Berserker',
    cosmetics: ['Bronze Scythe Icon', 'Advanced Volume Analytics'],
  },
  {
    id: 'SILVER_SLAYER',
    name: 'Silver Slayer',
    minLevel: 50,
    maxLevel: 74,
    minXp: 40_000,
    maxXp: 79_999,
    badgeColor: '#94A3B8',
    borderStyle: 'Polished Steel & Runes',
    title: 'Silver Slayer',
    cosmetics: ['Silver Reaper Title', 'Tournament Organizer Badge'],
  },
  {
    id: 'GOLD_GLADIATOR',
    name: 'Gold Gladiator',
    minLevel: 75,
    maxLevel: 89,
    minXp: 80_000,
    maxXp: 129_999,
    badgeColor: '#FFD166',
    borderStyle: 'Gleaming Gold Filigree',
    title: 'Gold Gladiator',
    cosmetics: ['Gold Frame', 'Custom Sound FX for PRs'],
  },
  {
    id: 'OBSIDIAN_OVERLORD',
    name: 'Obsidian Overlord',
    minLevel: 90,
    maxLevel: 99,
    minXp: 130_000,
    maxXp: 199_999,
    badgeColor: '#A855F7',
    borderStyle: 'Obsidian & Purple Nebula',
    title: 'Obsidian Overlord',
    cosmetics: ['Obsidian Player Card', 'Exclusive Diamond Tournaments'],
  },
  {
    id: 'GRIM_REAPER',
    name: 'Grim Reaper',
    minLevel: 100,
    maxLevel: Infinity,
    minXp: 200_000,
    maxXp: Infinity,
    badgeColor: '#E63946',
    borderStyle: 'Cursed Ethereal Flame',
    title: 'Harbinger of Iron',
    cosmetics: ['Mythic Player Banner', 'Grim Reaper Crown'],
  },
]);

// ───────────────────── XP / Level Constants ─────────────────────

const XP_CONSTANTS = Object.freeze({
  LEVEL_EXPONENT: 1.65,
  LEVEL_BASE_MULTIPLIER: 100,

  // Workout XP
  BASE_SESSION_XP: 100,
  XP_PER_WORKING_SET: 10,
  MAX_COUNTED_SETS: 15,
  PR_BONUS_XP: 50,
  MAX_PR_BONUSES_PER_SESSION: 2,

  // Effort multipliers
  EFFORT_LIGHT: 1.0,       // RPE 1-6
  EFFORT_OPTIMAL: 1.2,     // RPE 7-9
  EFFORT_MAXIMAL: 1.1,     // RPE 10 (discourages ego lifting)

  // Daily caps
  DAILY_WORKOUT_XP_CAP: 500,
  DAILY_QUEST_XP_CAP: 200,
  DAILY_TOTAL_XP_CAP: 700,

  // Rest day
  REST_DAY_XP: 75,

  // Weekly adherence
  WEEKLY_ADHERENCE_BONUS: 200,
});

// ───────────────── Anti-Cheat Guardrail Constants ───────────────

const GUARDRAIL_CONSTANTS = Object.freeze({
  MAX_WEIGHT_KG: 500,
  MAX_REPS_PER_SET: 100,
  MAX_SETS_PER_EXERCISE: 12,
  MIN_SESSION_DURATION_SECONDS: 180,
  MAX_SETS_FOR_SHORT_SESSION: 3,
});

// ───────────────────── Calculation Functions ─────────────────────

/**
 * Calculates the XP required to advance FROM level L to level L+1.
 *
 *   XP_for_level(L) = floor(100 × L^1.65)
 */
function xpRequiredForLevel(level) {
  return Math.floor(
    XP_CONSTANTS.LEVEL_BASE_MULTIPLIER * Math.pow(level, XP_CONSTANTS.LEVEL_EXPONENT)
  );
}

/**
 * Given a lifetime XP total, returns the current level, XP progress
 * within that level, and XP needed for the next level.
 */
function calculateLevelFromXp(lifetimeXp) {
  let level = 1;
  let xpAccumulated = 0;

  while (true) {
    const xpForNext = xpRequiredForLevel(level);
    if (lifetimeXp < xpAccumulated + xpForNext) {
      return {
        level,
        currentLevelXp: lifetimeXp - xpAccumulated,
        nextLevelXp: xpForNext,
        progressPercent: Math.round(
          ((lifetimeXp - xpAccumulated) / xpForNext) * 100
        ),
      };
    }
    xpAccumulated += xpForNext;
    level++;
  }
}

/**
 * Returns the Reaper Rank object for a given level.
 */
function getRankForLevel(level) {
  const rank = REAPER_RANKS.find(
    (r) => level >= r.minLevel && level <= r.maxLevel
  );
  return rank || REAPER_RANKS[0];
}

/**
 * Returns the Reaper Rank id string for a given level.
 */
function getRankIdForLevel(level) {
  return getRankForLevel(level).id;
}

/**
 * Returns the effort multiplier for a given RPE value.
 */
function getEffortMultiplier(rpe) {
  if (rpe == null || rpe < 1) return XP_CONSTANTS.EFFORT_LIGHT;
  if (rpe >= 10) return XP_CONSTANTS.EFFORT_MAXIMAL;
  if (rpe >= 7) return XP_CONSTANTS.EFFORT_OPTIMAL;
  return XP_CONSTANTS.EFFORT_LIGHT;
}

/**
 * Calculates session XP from workout data.
 *
 * Formula:
 *   sessionXp = min(500, (baseXP + workingSets×10 + prBonus) × effortMultiplier)
 */
function calculateSessionXp({ completedWorkingSets, avgRpe, newPrCount }) {
  const cappedSets = Math.min(completedWorkingSets || 0, XP_CONSTANTS.MAX_COUNTED_SETS);
  const cappedPrs = Math.min(newPrCount || 0, XP_CONSTANTS.MAX_PR_BONUSES_PER_SESSION);

  const rawXp =
    XP_CONSTANTS.BASE_SESSION_XP +
    cappedSets * XP_CONSTANTS.XP_PER_WORKING_SET +
    cappedPrs * XP_CONSTANTS.PR_BONUS_XP;

  const multiplier = getEffortMultiplier(avgRpe);
  const totalXp = Math.floor(rawXp * multiplier);

  return Math.min(totalXp, XP_CONSTANTS.DAILY_WORKOUT_XP_CAP);
}

module.exports = {
  REAPER_RANKS,
  XP_CONSTANTS,
  GUARDRAIL_CONSTANTS,
  xpRequiredForLevel,
  calculateLevelFromXp,
  getRankForLevel,
  getRankIdForLevel,
  getEffortMultiplier,
  calculateSessionXp,
};
