/**
 * RepReaper — 7 Reaper Ranks & Level Progression
 * Document Reference: maindocs/specs/05_GAME_ECONOMY_AND_PROGRESSION_RULES.md (v1.1.0 authoritative)
 *
 * Rules:
 * 1. Each rank band's XP range is split into equal-sized levels (rounded up to whole XP),
 *    so a rank is always entered exactly on its first level.
 * 2. Level N of a band of n levels and width w starts at minXp + ceil((N - first) * w / n).
 * 3. Grim Reaper (Level 100+) has no upper band. Each level above 100 costs GRIM_XP_PER_LEVEL (5,000 XP).
 */

const RANK_BANDS = Object.freeze([
  {
    id: 'TRAINEE',
    name: 'Trainee',
    firstLevel: 1,
    lastLevel: 5,
    minXp: 0,
    nextBandXp: 2500,
    badgeColor: '#94A3B8',
    borderStyle: 'Worn Iron Border',
    title: 'Initiate of the Forge',
    cosmetics: ['Initiate Title', 'Basic Dark Theme'],
  },
  {
    id: 'BRONZE_REAPER',
    name: 'Bronze Reaper',
    firstLevel: 6,
    lastLevel: 15,
    minXp: 2500,
    nextBandXp: 10000,
    badgeColor: '#D97706',
    borderStyle: 'Aged Bronze Crest',
    title: 'Bronze Reaper',
    cosmetics: ['Bronze Aura Profile Card', 'Custom Routine Slots (+3)'],
  },
  {
    id: 'SILVER_REAPER',
    name: 'Silver Reaper',
    firstLevel: 16,
    lastLevel: 30,
    minXp: 10000,
    nextBandXp: 25000,
    badgeColor: '#CBD5E1',
    borderStyle: 'Polished Steel & Runes',
    title: 'Silver Reaper',
    cosmetics: ['Silver Scythe Icon', 'Advanced Volume Analytics'],
  },
  {
    id: 'GOLD_REAPER',
    name: 'Gold Reaper',
    firstLevel: 31,
    lastLevel: 50,
    minXp: 25000,
    nextBandXp: 50000,
    badgeColor: '#FFD166',
    borderStyle: 'Gleaming Gold Filigree',
    title: 'Gold Reaper',
    cosmetics: ['Gold Reaper Title', 'Tournament Organizer Badge'],
  },
  {
    id: 'PLATINUM_REAPER',
    name: 'Platinum Reaper',
    firstLevel: 51,
    lastLevel: 75,
    minXp: 50000,
    nextBandXp: 100000,
    badgeColor: '#A78BFA',
    borderStyle: 'Platinum Ghostfire',
    title: 'Platinum Reaper',
    cosmetics: ['Platinum Frame', 'Custom Sound FX for PRs'],
  },
  {
    id: 'DIAMOND_REAPER',
    name: 'Diamond Reaper',
    firstLevel: 76,
    lastLevel: 99,
    minXp: 100000,
    nextBandXp: 200000,
    badgeColor: '#38BDF8',
    borderStyle: 'Obsidian & Purple Nebula',
    title: 'Diamond Reaper',
    cosmetics: ['Obsidian Player Card', 'Exclusive Diamond Tournaments'],
  },
  {
    id: 'GRIM_REAPER',
    name: 'Grim Reaper',
    firstLevel: 100,
    lastLevel: null,
    minXp: 200000,
    nextBandXp: null,
    badgeColor: '#E10600',
    borderStyle: 'Cursed Ethereal Flame',
    title: 'Harbinger of Iron',
    cosmetics: ['Mythic "Harbinger of Iron" Title', 'Custom Profile Banner'],
  },
]);

const GRIM_XP_PER_LEVEL = 5000; // OPEN DECISION OD-07

const XP_CONSTANTS = Object.freeze({
  BASE_SESSION_XP: 100,
  XP_PER_WORKING_SET: 10,
  MAX_COUNTED_SETS: 15,
  MIN_WORKING_SETS_FOR_BASE: 3,
  PR_BONUS_XP: 50,
  MAX_PR_BONUSES_PER_SESSION: 2,

  EFFORT_LIGHT: 1.0,   // RPE <= 6
  EFFORT_OPTIMAL: 1.2, // RPE 7-9
  EFFORT_MAXIMAL: 1.1, // RPE 10 (discourages ego lifting)

  DAILY_WORKOUT_XP_CAP: 500,
  DAILY_QUEST_XP_CAP: 200,
  DAILY_TOTAL_XP_CAP: 700,

  REST_DAY_XP: 75,
  WEEKLY_ADHERENCE_BONUS: 200,
});

const GUARDRAIL_CONSTANTS = Object.freeze({
  MAX_WEIGHT_KG: 500,
  MAX_REPS_PER_SET: 100,
  MAX_SETS_PER_EXERCISE: 12,
  MIN_SESSION_DURATION_SECONDS: 180,
  MAX_SETS_FOR_SHORT_SESSION: 3,
  MAX_VOLUME_FOR_INSTANT_SESSION: 5000,
  INSTANT_SESSION_DURATION_THRESHOLD: 120,
});

/**
 * Exact level calculator from maindocs/specs/05_GAME_ECONOMY_AND_PROGRESSION_RULES.md
 */
function calculateLevelFromXp(lifetimeXp) {
  if (!Number.isFinite(lifetimeXp) || lifetimeXp < 0) {
    throw new RangeError('lifetimeXp must be a non-negative finite number');
  }
  const xp = Math.floor(lifetimeXp);
  const band = [...RANK_BANDS].reverse().find((b) => xp >= b.minXp);

  if (band.nextBandXp === null) {
    const above = Math.floor((xp - band.minXp) / GRIM_XP_PER_LEVEL);
    const start = band.minXp + above * GRIM_XP_PER_LEVEL;
    return {
      rankId: band.id,
      rank: band.name,
      level: band.firstLevel + above,
      currentLevelXp: xp - start,
      nextLevelXp: GRIM_XP_PER_LEVEL,
      progressPercent: Math.min(100, Math.round(((xp - start) / GRIM_XP_PER_LEVEL) * 100)),
    };
  }

  const n = band.lastLevel - band.firstLevel + 1;
  const width = band.nextBandXp - band.minXp;
  // Integer-exact thresholds: no floating-point drift at band edges.
  const idx = Math.min(n - 1, Math.floor(((xp - band.minXp) * n) / width));
  const start = band.minXp + Math.ceil((idx * width) / n);
  const end = idx === n - 1 ? band.nextBandXp : band.minXp + Math.ceil(((idx + 1) * width) / n);
  const levelWidth = end - start;

  return {
    rankId: band.id,
    rank: band.name,
    level: band.firstLevel + idx,
    currentLevelXp: xp - start,
    nextLevelXp: levelWidth,
    progressPercent: levelWidth > 0 ? Math.min(100, Math.round(((xp - start) / levelWidth) * 100)) : 100,
  };
}

function getRankForXp(lifetimeXp) {
  const result = calculateLevelFromXp(lifetimeXp);
  return RANK_BANDS.find((b) => b.id === result.rankId) || RANK_BANDS[0];
}

function getEffortMultiplier(rpe) {
  if (rpe == null || rpe <= 6) return XP_CONSTANTS.EFFORT_LIGHT;
  if (rpe >= 10) return XP_CONSTANTS.EFFORT_MAXIMAL;
  if (rpe >= 7) return XP_CONSTANTS.EFFORT_OPTIMAL;
  return XP_CONSTANTS.EFFORT_LIGHT;
}

function calculateSessionXp({ completedWorkingSets = 0, avgRpe = 8, newPrCount = 0 }) {
  if (completedWorkingSets < XP_CONSTANTS.MIN_WORKING_SETS_FOR_BASE) {
    return 0; // Needs at least 3 valid working sets for base session XP
  }

  const cappedSets = Math.min(completedWorkingSets, XP_CONSTANTS.MAX_COUNTED_SETS);
  const cappedPrs = Math.min(newPrCount, XP_CONSTANTS.MAX_PR_BONUSES_PER_SESSION);

  const rawXp =
    XP_CONSTANTS.BASE_SESSION_XP +
    cappedSets * XP_CONSTANTS.XP_PER_WORKING_SET +
    cappedPrs * XP_CONSTANTS.PR_BONUS_XP;

  const multiplier = getEffortMultiplier(avgRpe);
  const totalXp = Math.floor(rawXp * multiplier);

  return Math.min(totalXp, XP_CONSTANTS.DAILY_WORKOUT_XP_CAP);
}

module.exports = {
  REAPER_RANKS: RANK_BANDS,
  RANK_BANDS,
  GRIM_XP_PER_LEVEL,
  XP_CONSTANTS,
  GUARDRAIL_CONSTANTS,
  calculateLevelFromXp,
  getRankForXp,
  getEffortMultiplier,
  calculateSessionXp,
};
