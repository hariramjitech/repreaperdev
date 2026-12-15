/**
 * RepReaper — Arise-Inspired Linear Leveling (500 XP / Lv) & 7 Rank Tiers (E-Rank -> Shadow Monarch)
 *
 * Linear Level Progression:
 * Lv 1: 0 – 499 XP
 * Lv 2: 500 – 999 XP
 * Lv 3: 1,000 – 1,499 XP
 * ... endlessly linear: Lv N = Math.floor(totalXp / 500) + 1
 *
 * 7 Arise-Style Hunter / Reaper Ranks:
 * E-Rank (Lv 1–4):    0 – 1,999 XP       | E-Rank Trainee
 * D-Rank (Lv 5–9):    2,000 – 4,499 XP   | D-Rank Striker
 * C-Rank (Lv 10–19):  4,500 – 9,499 XP   | C-Rank Berserker
 * B-Rank (Lv 20–34):  9,500 – 16,999 XP  | B-Rank Slayer
 * A-Rank (Lv 35–49):  17,000 – 24,499 XP | A-Rank Gladiator
 * S-Rank (Lv 50–69):  24,500 – 34,499 XP | S-Rank Reaper
 * Monarch (Lv 70+):   34,500+ XP         | Shadow Monarch
 */

const XP_PER_LEVEL = 500;
const MAX_XP = 500000;
const MAX_BLOOD = 7000;
const PARAGON_STEP = 1000;

const RANK_BANDS = Object.freeze([
  {
    stage: 1,
    id: 'E_RANK',
    rankBadge: 'E-Rank',
    name: 'E-Rank Trainee',
    firstLevel: 1,
    lastLevel: 4,
    minXp: 0,
    nextBandXp: 2000,
    title: 'Awakened Initiate',
    description: 'System awakened. Master foundational lifts and build your daily training streak.',
    feats: [
      'Fundamental Barbell & Dumbbell Codex',
      'Live Workout Logger & Rest Timer',
      'Daily System Quests & Streak Shields',
    ],
    badgeColor: '#9CA3AF',
    borderStyle: 'Steel Gray Border',
    cosmetics: ['Awakened Initiate Title', 'E-Rank System Frame'],
  },
  {
    stage: 2,
    id: 'D_RANK',
    rankBadge: 'D-Rank',
    name: 'D-Rank Striker',
    firstLevel: 5,
    lastLevel: 9,
    minXp: 2000,
    nextBandXp: 4500,
    title: 'Iron Striker',
    description: 'Consistency awakens power. Custom splits and 1RM PR tracking unlock.',
    feats: [
      'Custom Routine Splits & Builder',
      'Automated Epley 1RM PR Tracking',
      'Streak XP Multiplier Scaling',
    ],
    badgeColor: '#34D399',
    borderStyle: 'Emerald Striker Border',
    cosmetics: ['Iron Striker Emblem', 'Custom Routine Slots (+5)'],
  },
  {
    stage: 3,
    id: 'C_RANK',
    rankBadge: 'C-Rank',
    name: 'C-Rank Berserker',
    firstLevel: 10,
    lastLevel: 19,
    minXp: 4500,
    nextBandXp: 9500,
    title: 'Dungeon Berserker',
    description: 'Volume multiplies into raw strength. Enter Arena Challenges and Volume Gauntlets.',
    feats: [
      'Volume Gauntlet Arena Access',
      'Syndicate Squad Challenges',
      'Progressive Overload Velocity Charts',
    ],
    badgeColor: '#38BDF8',
    borderStyle: 'Cobalt Berserker Crest',
    cosmetics: ['C-Rank Cobalt Crest', 'Berserker Arena Banner'],
  },
  {
    stage: 4,
    id: 'B_RANK',
    rankBadge: 'B-Rank',
    name: 'B-Rank Slayer',
    firstLevel: 20,
    lastLevel: 34,
    minXp: 9500,
    nextBandXp: 17000,
    title: 'Steel Slayer',
    description: 'Form is law; heavy working sets shatter training plateaus.',
    feats: [
      'Advanced Tonnage & Overload Analytics',
      'Biomechanical Exercise Substitution Codex',
      'Public Arena Video Proof Submission',
    ],
    badgeColor: '#A855F7',
    borderStyle: 'Violet Slayer Crest',
    cosmetics: ['B-Rank Violet Scythe', 'Advanced Volume Charts'],
  },
  {
    stage: 5,
    id: 'A_RANK',
    rankBadge: 'A-Rank',
    name: 'A-Rank Gladiator',
    firstLevel: 35,
    lastLevel: 49,
    minXp: 17000,
    nextBandXp: 24500,
    title: 'Arena Gladiator',
    description: 'Elite contender across regional leaderboards and verified strength trials.',
    feats: [
      'Competitive Arena Podium Eligibility',
      'Referee Video Queue Review Access',
      'Host Private Gym Invitational Tournaments',
    ],
    badgeColor: '#F59E0B',
    borderStyle: 'Gold Gladiator Seal',
    cosmetics: ['A-Rank Arena Crown', 'Gold System Aura'],
  },
  {
    stage: 6,
    id: 'S_RANK',
    rankBadge: 'S-Rank',
    name: 'S-Rank Reaper',
    firstLevel: 50,
    lastLevel: 69,
    minXp: 24500,
    nextBandXp: 34500,
    title: 'S-Rank Reaper',
    description: 'Apex percentile. Master of heavy squats, deadlifts, and relentless discipline.',
    feats: [
      'S-Rank Elite League Invitation',
      'Obsidian & Crimson Profile Heraldry',
      'Hall of Reapers Distinction',
    ],
    badgeColor: '#E10600',
    borderStyle: 'Obsidian & Crimson Seal',
    cosmetics: ['S-Rank Crimson Banner', 'Elite League Access'],
  },
  {
    stage: 7,
    id: 'MONARCH',
    rankBadge: 'Monarch',
    name: 'Shadow Monarch',
    firstLevel: 70,
    lastLevel: 999,
    minXp: 34500,
    nextBandXp: 500000,
    title: 'Monarch of Iron',
    description: 'Ascended Sovereign of the Crucible. Endless linear levels beyond Lv 70.',
    feats: [
      'Supreme Shadow Monarch Title',
      'Hall of Reapers Immortal Plaque',
      'Endless Linear Level Scaling (Lv 70+)',
    ],
    badgeColor: '#E10600',
    borderStyle: 'Monarch Pure Crimson Seal',
    cosmetics: ['Mythic Shadow Monarch Crest', 'Immortal Crimson Aura'],
  },
]);

const BLOOD_BANDS = Object.freeze([
  {
    stage: 1,
    id: 'SANGUINE_INITIATE',
    name: 'Sanguine Initiate',
    firstLevel: 1,
    lastLevel: 1,
    minBlood: 0,
    nextBandBlood: 1000,
    title: 'Sanguine Initiate',
    description: 'Blood essence binds to iron. The first pulse of immortality begins.',
    badgeColor: '#B30000',
    cosmetics: ['Sanguine Pulsing Glow', 'Blood Initiate Card Border'],
  },
  {
    stage: 2,
    id: 'CRIMSON_STALKER',
    name: 'Crimson Stalker',
    firstLevel: 2,
    lastLevel: 2,
    minBlood: 1000,
    nextBandBlood: 2000,
    title: 'Crimson Stalker',
    description: 'Vascular precision and deep stamina awaken through unyielding effort.',
    badgeColor: '#C40000',
    cosmetics: ['Blood Scythe Icon', 'Crimson Flame Footsteps'],
  },
  {
    stage: 3,
    id: 'BLOOD_FORGER',
    name: 'Blood Forger',
    firstLevel: 3,
    lastLevel: 3,
    minBlood: 2000,
    nextBandBlood: 3000,
    title: 'Blood Forger',
    description: 'The barbell is bathed in crimson willpower. Tonnage transmutes into vitality.',
    badgeColor: '#D60000',
    cosmetics: ['Blood Forged Heraldry', 'Gore Audio Soundpack'],
  },
  {
    stage: 4,
    id: 'GORE_EXECUTIONER',
    name: 'Gore Executioner',
    firstLevel: 4,
    lastLevel: 4,
    minBlood: 3000,
    nextBandBlood: 4000,
    title: 'Gore Executioner',
    description: 'Lifting heavy sets with ruthless execution. Plateaus are severed in two.',
    badgeColor: '#E10600',
    cosmetics: ['Executioner Plate Banner', 'Crimson Lightning Aura'],
  },
  {
    stage: 5,
    id: 'SCARLET_SOVEREIGN',
    name: 'Scarlet Sovereign',
    firstLevel: 5,
    lastLevel: 5,
    minBlood: 4000,
    nextBandBlood: 5000,
    title: 'Scarlet Sovereign',
    description: 'Supreme command of the iron cathedral. Lesser lifters revere your lineage.',
    badgeColor: '#F00000',
    cosmetics: ['Scarlet Sovereign Crown', 'Radiant Blood Halo'],
  },
  {
    stage: 6,
    id: 'BLOOD_OVERLORD',
    name: 'Blood Overlord',
    firstLevel: 6,
    lastLevel: 6,
    minBlood: 5000,
    nextBandBlood: 6000,
    title: 'Blood Overlord',
    description: 'Master of blood and iron. Tonnage flows like a torrent of crimson fire.',
    badgeColor: '#FF1A1A',
    cosmetics: ['Blood Citadel Theme', 'Blood Host Invitational Access'],
  },
  {
    stage: 7,
    id: 'ASCENDED_BLOOD_GOD',
    name: 'Ascended Blood God',
    firstLevel: 7,
    lastLevel: 7,
    minBlood: 6000,
    nextBandBlood: 7000,
    title: 'Apex Blood God',
    description: 'Supreme mythic perfection. Immortal champion of the RepReaper Pantheon.',
    badgeColor: '#FF3333',
    cosmetics: ['Apex Blood God Eternal Crest', 'Hall of Immortals Gold Plaque'],
  },
]);

const XP_CONSTANTS = Object.freeze({
  XP_PER_LEVEL,
  BASE_SESSION_XP: 50,
  XP_PER_SET: 8,
  XP_PER_SET_TIER: 8,
  MAX_SETS_XP: 120,
  PR_BONUS_XP: 35,

  EFFORT_LIGHT: 1.0,    // RPE <= 6
  EFFORT_OPTIMAL: 1.25, // RPE 7-9
  EFFORT_MAXIMAL: 1.5,  // RPE 10 / 2.0x Boss Effort

  DAILY_WORKOUT_XP_CAP: 600,
  MAX_DAILY_WORKOUT_XP_CAP: 900,
  DAILY_QUEST_XP_CAP: 250,
  DAILY_TOTAL_XP_CAP: 850,
  MAX_DAILY_TOTAL_XP_CAP: 1200,

  REST_DAY_XP: 50,
  WEEKLY_ADHERENCE_BONUS: 100,

  MAX_XP,
  MAX_BLOOD,
  PARAGON_STEP,
  DAILY_BLOOD_CAP: 50,
  MIN_WORKING_SETS_FOR_BASE: 3,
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
 * Calculates strictly linear Lv 1, Lv 2, Lv 3... (500 XP per level)
 * paired with Arise-style Rank Bands (E-Rank -> Shadow Monarch).
 */
function calculateLevelFromXp(lifetimeXp) {
  if (!Number.isFinite(lifetimeXp) || lifetimeXp < 0) {
    throw new RangeError('lifetimeXp must be a non-negative finite number');
  }
  const xp = Math.floor(lifetimeXp);
  const clampedXp = Math.min(xp, MAX_XP);
  const isMaxXp = xp >= MAX_XP;
  const level = Math.floor(clampedXp / XP_PER_LEVEL) + 1;
  const currentLevelXp = isMaxXp ? XP_PER_LEVEL : clampedXp % XP_PER_LEVEL;
  const nextLevelXp = XP_PER_LEVEL;
  const progressPercent = isMaxXp ? 100 : Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));
  const band = [...RANK_BANDS].reverse().find((b) => clampedXp >= b.minXp) || RANK_BANDS[0];

  return {
    stage: band.stage,
    rankId: band.id,
    rankBadge: band.rankBadge,
    rank: band.name,
    level,
    currentLevelXp,
    nextLevelXp,
    progressPercent,
    isMaxXp,
    description: band.description,
    feats: band.feats,
  };
}

/**
 * Calculates Blood Level from total Blood across the 7 Blood tiers.
 */
function calculateBloodLevelFromBlood(lifetimeBlood) {
  if (!Number.isFinite(lifetimeBlood) || lifetimeBlood < 0) {
    throw new RangeError('lifetimeBlood must be a non-negative finite number');
  }
  const blood = Math.floor(lifetimeBlood);

  if (blood >= MAX_BLOOD) {
    const lastBloodBand = BLOOD_BANDS[BLOOD_BANDS.length - 1];
    return {
      stage: 7,
      bloodRankId: lastBloodBand.id,
      bloodRank: lastBloodBand.name,
      bloodLevel: 7,
      currentLevelBlood: 1000,
      nextLevelBlood: 1000,
      progressPercent: 100,
      isMaxBlood: true,
      description: lastBloodBand.description,
      cosmetics: lastBloodBand.cosmetics,
    };
  }

  const band = [...BLOOD_BANDS].reverse().find((b) => blood >= b.minBlood) || BLOOD_BANDS[0];
  const levelWidth = band.nextBandBlood - band.minBlood;
  const currentLevelBlood = blood - band.minBlood;
  const progressPercent = Math.min(100, Math.round((currentLevelBlood / levelWidth) * 100));

  return {
    stage: band.stage,
    bloodRankId: band.id,
    bloodRank: band.name,
    bloodLevel: band.firstLevel,
    currentLevelBlood,
    nextLevelBlood: levelWidth,
    progressPercent,
    isMaxBlood: false,
    description: band.description,
    cosmetics: band.cosmetics,
  };
}

function calculateParagonFromOverflow(paragonXp = 0) {
  const safeXp = Math.max(0, Math.floor(Number(paragonXp) || 0));
  const paragonLevel = Math.floor(safeXp / PARAGON_STEP);
  const currentInTier = safeXp % PARAGON_STEP;
  const progressPercent = Math.min(100, Math.round((currentInTier / PARAGON_STEP) * 100));
  return {
    paragonXp: safeXp,
    paragonLevel,
    paragonTitle: paragonLevel > 0 ? `Eternal Paragon ${paragonLevel}` : 'Ascended Sovereign',
    currentInTier,
    nextTierStep: PARAGON_STEP,
    progressPercent,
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

/**
 * Arise-inspired session XP calculation (~100–350+ XP per real workout):
 * - Base session XP: 50 XP (>= 3 working sets; proportional for 1-2 sets)
 * - Set bonus: +8 XP per working set (up to 120 XP)
 * - Volume / Duration bonus: +5 XP per 250 kg lifted (up to 80 XP) or +5 XP per 5 mins (up to 60 XP)
 * - PR bonus: +35 XP per new PR (up to 3 PRs = 105 XP)
 * - Effort multiplier: 1.0x (Light), 1.25x (Hard), 1.5x (Max Effort)
 * - Streak bonus multiplier: +5% per active streak day (up to +50% at 10+ day streak)
 */
function calculateSessionXpBreakdown({
  completedWorkingSets = 0,
  totalReps = null,
  totalVolumeKg = 0,
  durationSeconds = 0,
  avgRpe = 8,
  newPrCount = 0,
  effortMultiplier = null,
  intensityNumber = null,
  streakDays = 0,
}) {
  const explicitRaw = (typeof intensityNumber === 'number' && intensityNumber > 0)
    ? intensityNumber
    : (typeof effortMultiplier === 'number' && effortMultiplier > 0)
      ? effortMultiplier
      : null;

  const multiplier = explicitRaw !== null
    ? (explicitRaw >= 2.0 ? XP_CONSTANTS.EFFORT_MAXIMAL : explicitRaw >= 1.5 ? XP_CONSTANTS.EFFORT_OPTIMAL : Math.min(1.5, Math.max(1.0, explicitRaw)))
    : getEffortMultiplier(avgRpe);

  const streakMultiplier = 1 + Math.min(0.5, Math.max(0, Number(streakDays) || 0) * 0.05);

  const cap = multiplier > 1.0
    ? XP_CONSTANTS.MAX_DAILY_WORKOUT_XP_CAP
    : XP_CONSTANTS.DAILY_WORKOUT_XP_CAP;

  const hasTimedEffort = Number(durationSeconds) >= 60;
  const hasZeroReps = totalReps !== null && Number(totalReps) <= 0 && !hasTimedEffort;
  if (completedWorkingSets <= 0 || hasZeroReps) {
    return {
      totalXp: 0,
      baseXp: 0,
      setsBonus: 0,
      volumeBonus: 0,
      prBonus: 0,
      streakBonus: 0,
      rawXp: 0,
      multiplier,
      streakMultiplier,
      uncappedTotal: 0,
      cap,
      wasCapped: false,
      minSetsRequired: XP_CONSTANTS.MIN_WORKING_SETS_FOR_BASE,
      metMinSets: false,
    };
  }

  // Proportional XP for 1–2 working sets so short workouts never silently yield 0 XP
  if (completedWorkingSets < XP_CONSTANTS.MIN_WORKING_SETS_FOR_BASE) {
    const baseXp = Math.max(20, completedWorkingSets * 18);
    const prBonus = Math.min(2, Number(newPrCount) || 0) * XP_CONSTANTS.PR_BONUS_XP;
    const rawXp = baseXp + prBonus;
    const effortTotal = Math.floor(rawXp * multiplier);
    const uncappedTotal = Math.floor(effortTotal * streakMultiplier);
    const streakBonus = Math.max(0, uncappedTotal - effortTotal);
    const totalXp = Math.min(uncappedTotal, cap);
    return {
      totalXp,
      baseXp,
      setsBonus: 0,
      volumeBonus: 0,
      prBonus,
      streakBonus,
      rawXp,
      multiplier,
      streakMultiplier,
      uncappedTotal,
      cap,
      wasCapped: uncappedTotal > cap,
      minSetsRequired: XP_CONSTANTS.MIN_WORKING_SETS_FOR_BASE,
      metMinSets: false,
    };
  }

  const baseXp = XP_CONSTANTS.BASE_SESSION_XP;
  const setsBonus = Math.min(XP_CONSTANTS.MAX_SETS_XP, completedWorkingSets * XP_CONSTANTS.XP_PER_SET);
  const kgBonus = Math.min(80, Math.floor(Math.max(0, Number(totalVolumeKg) || 0) / 250) * 5);
  const timeBonus = Math.min(60, Math.floor(Math.max(0, Number(durationSeconds) || 0) / 300) * 5);
  const volumeBonus = Math.max(kgBonus, timeBonus);
  const prBonus = Math.min(3, Number(newPrCount) || 0) * XP_CONSTANTS.PR_BONUS_XP;
  const rawXp = baseXp + setsBonus + volumeBonus + prBonus;
  const effortTotal = Math.floor(rawXp * multiplier);
  const uncappedTotal = Math.floor(effortTotal * streakMultiplier);
  const streakBonus = Math.max(0, uncappedTotal - effortTotal);
  const totalXp = Math.min(uncappedTotal, cap);

  return {
    totalXp,
    baseXp,
    setsBonus,
    volumeBonus,
    prBonus,
    streakBonus,
    rawXp,
    multiplier,
    streakMultiplier,
    uncappedTotal,
    cap,
    wasCapped: uncappedTotal > cap,
    minSetsRequired: XP_CONSTANTS.MIN_WORKING_SETS_FOR_BASE,
    metMinSets: true,
  };
}

function calculateSessionXp(params) {
  return calculateSessionXpBreakdown(params).totalXp;
}

/**
 * Builds canonical enriched profile metadata shared across /auth/me, /profile/me,
 * and progression state endpoints so rank, XP, and streaks never diverge.
 */
function buildEnrichedProfilePayload(profile) {
  if (!profile) return null;
  const profileObj = typeof profile.toObject === 'function' ? profile.toObject() : { ...profile };
  const totalXp = Math.max(0, Number(profileObj.totalXp) || 0);
  const blood = Math.max(0, Number(profileObj.blood) || 0);
  const xpData = calculateLevelFromXp(totalXp);
  const currentRank = getRankForXp(totalXp);
  const isXpMaxed = Boolean(xpData.isMaxXp || profileObj.isXpMaxed);
  const bloodData = calculateBloodLevelFromBlood(blood);
  const paragonXp = Math.max(0, Number(profileObj.paragonXp) || 0);
  const paragonData = calculateParagonFromOverflow(paragonXp);

  const currentRankIndex = RANK_BANDS.findIndex((b) => b.id === currentRank.id);
  const nextRank = currentRankIndex >= 0 && currentRankIndex < RANK_BANDS.length - 1
    ? RANK_BANDS[currentRankIndex + 1]
    : null;

  const rankXpEarned = totalXp - currentRank.minXp;
  const rankXpRange = currentRank.nextBandXp
    ? currentRank.nextBandXp - currentRank.minXp
    : null;
  const rankProgressPercent = rankXpRange
    ? Math.min(100, Math.round((rankXpEarned / rankXpRange) * 100))
    : 100;

  const currentStreak = Math.max(0, Number(profileObj.currentStreak) || 0);
  const longestStreak = Math.max(currentStreak, Number(profileObj.longestStreak) || 0);
  const streakFreezes = Math.max(0, Number(profileObj.streakFreezes ?? 1));
  const streakMultiplier = 1 + Math.min(0.5, currentStreak * 0.05);

  return {
    ...profileObj,
    totalXp,
    totalWorkouts: Math.max(0, Number(profileObj.totalWorkouts) || 0),
    totalReps: Math.max(0, Number(profileObj.totalReps) || 0),
    totalVolumeKg: Math.max(0, Number(profileObj.totalVolumeKg) || 0),
    currentLevel: xpData.level,
    reaperRank: xpData.rankId,
    currentStreak,
    longestStreak,
    streakFreezes,
    lastActivityDateKey: profileObj.lastActivityDateKey || null,
    streakWeekHistory: Array.isArray(profileObj.streakWeekHistory) ? profileObj.streakWeekHistory : [],
    streakInfo: {
      currentStreak,
      longestStreak,
      streakFreezes,
      maxStreakFreezes: 5,
      streakMultiplier,
      streakBonusPercent: Math.round((streakMultiplier - 1) * 100),
      lastActivityDateKey: profileObj.lastActivityDateKey || null,
      streakWeekHistory: Array.isArray(profileObj.streakWeekHistory) ? profileObj.streakWeekHistory : [],
    },
    rankInfo: {
      id: currentRank.id,
      stage: xpData.stage,
      rankBadge: currentRank.rankBadge,
      name: xpData.rank,
      title: currentRank.title,
      description: xpData.description,
      feats: xpData.feats,
      badgeColor: currentRank.badgeColor,
      borderStyle: currentRank.borderStyle,
      cosmetics: currentRank.cosmetics,
      rankProgressPercent,
    },
    levelProgress: {
      ...xpData,
      level: xpData.level,
      currentLevelXp: xpData.currentLevelXp,
      nextLevelXp: xpData.nextLevelXp,
      progressPercent: xpData.progressPercent,
    },
    nextRankInfo: nextRank
      ? {
          id: nextRank.id,
          stage: nextRank.stage,
          rankBadge: nextRank.rankBadge,
          name: nextRank.name,
          firstLevel: nextRank.firstLevel,
          minXp: nextRank.minXp,
          nextBandXp: nextRank.nextBandXp,
          xpRemaining: Math.max(0, nextRank.minXp - totalXp),
        }
      : null,
    isXpMaxed,
    blood,
    bloodLevel: isXpMaxed ? bloodData.bloodLevel : 0,
    bloodRank: isXpMaxed ? bloodData.bloodRankId : 'NONE',
    bloodInfo: isXpMaxed ? bloodData : null,
    paragonXp,
    paragonLevel: paragonData.paragonLevel,
    paragonInfo: isXpMaxed && bloodData.isMaxBlood ? paragonData : null,
  };
}

module.exports = {
  REAPER_RANKS: RANK_BANDS,
  RANK_BANDS,
  BLOOD_BANDS,
  XP_PER_LEVEL,
  MAX_XP,
  MAX_BLOOD,
  PARAGON_STEP,
  XP_CONSTANTS,
  GUARDRAIL_CONSTANTS,
  calculateLevelFromXp,
  calculateBloodLevelFromBlood,
  calculateParagonFromOverflow,
  getRankForXp,
  getEffortMultiplier,
  calculateSessionXp,
  calculateSessionXpBreakdown,
  buildEnrichedProfilePayload,
};
