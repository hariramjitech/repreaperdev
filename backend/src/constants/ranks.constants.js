/**
 * RepReaper — 7 Canonical Levels & 7 Blood Ascendance Tiers
 * Brand Specification: RepReaper_Brand_Guidelines.pdf (Obsidian #0B0B0B, Steel #1F1F1F, White #FFFFFF, Reaper Red #E10600)
 *
 * 7 XP Levels ("7 leaves"):
 * Level 1: 0 – 989 XP      (990 XP)  | Trainee
 * Level 2: 990 – 1,979 XP  (990 XP)  | Iron Initiate
 * Level 3: 1,980 – 2,969 XP (990 XP) | Bronze Berserker
 * Level 4: 2,970 – 3,959 XP (990 XP) | Silver Slayer
 * Level 5: 3,960 – 4,949 XP (990 XP) | Gold Gladiator
 * Level 6: 4,950 – 5,939 XP (990 XP) | Obsidian Overlord
 * Level 7: 5,940 – 7,440 XP (1500 XP)| Grim Reaper (MAX XP = 7,440)
 *
 * After MAX XP is achieved, the 7 Blood Tiers unlock ("7 blood leaves", 1,000 Blood each, 7,000 MAX):
 * Blood Lv 1: 0 – 999 Blood        | Sanguine Initiate
 * Blood Lv 2: 1,000 – 1,999 Blood  | Crimson Stalker
 * Blood Lv 3: 2,000 – 2,999 Blood  | Blood Forger
 * Blood Lv 4: 3,000 – 3,999 Blood  | Gore Executioner
 * Blood Lv 5: 4,000 – 4,999 Blood  | Scarlet Sovereign
 * Blood Lv 6: 5,000 – 5,999 Blood  | Blood Overlord
 * Blood Lv 7: 6,000 – 7,000 Blood  | Ascended Blood God
 *
 * Daily Pacing:
 * Best daily gain is calibrated to ~10 XP / Blood per day (~744 days of daily training to reach MAX XP).
 */

const MAX_XP = 7440;
const MAX_BLOOD = 7000;
const PARAGON_STEP = 1000;

const RANK_BANDS = Object.freeze([
  {
    stage: 1,
    id: 'TRAINEE',
    name: 'Trainee',
    firstLevel: 1,
    lastLevel: 1,
    minXp: 0,
    nextBandXp: 990,
    title: 'Initiate of the Crucible',
    description: 'The journey begins under the bar. Master fundamental movement patterns.',
    feats: [
      'Fundamental Barbell Movement Access',
      'Starter Armory Split Protocols',
      'Core Volume Tracking',
    ],
    badgeColor: '#FFFFFF',
    borderStyle: 'Steel Gray Border',
    cosmetics: ['Initiate Title', 'Basic Obsidian Interface'],
  },
  {
    stage: 2,
    id: 'IRON_INITIATE',
    name: 'Iron Initiate',
    firstLevel: 2,
    lastLevel: 2,
    minXp: 990,
    nextBandXp: 1980,
    title: 'Iron Initiate',
    description: 'Calluses form; technique solidifies under consistent compound load.',
    feats: [
      'Custom Routine Creation & Management',
      'Rest Interval Presets & Audio Chimes',
      'Automated Epley 1RM Personal Record Tracking',
    ],
    badgeColor: '#FFFFFF',
    borderStyle: 'Steel Reinforced Border',
    cosmetics: ['Iron Callus Badge', 'Routine Builder Slots (+5)'],
  },
  {
    stage: 3,
    id: 'BRONZE_BERSERKER',
    name: 'Bronze Berserker',
    firstLevel: 3,
    lastLevel: 3,
    minXp: 1980,
    nextBandXp: 2970,
    title: 'Bronze Berserker',
    description: 'Volume multiplies into raw power. The iron bends to your discipline.',
    feats: [
      'Volume Gauntlet Tournaments',
      'Syndicate Guild Membership',
      'Daily Grim Quest Multipliers',
    ],
    badgeColor: '#CD7F32',
    borderStyle: 'Forged Bronze Plate',
    cosmetics: ['Berserker Crest', 'Custom Effort Multiplier Rating'],
  },
  {
    stage: 4,
    id: 'SILVER_SLAYER',
    name: 'Silver Slayer',
    firstLevel: 4,
    lastLevel: 4,
    minXp: 2970,
    nextBandXp: 3960,
    title: 'Silver Slayer',
    description: 'Form is law; intermediate tonnage breaks through training plateaus.',
    feats: [
      'Advanced Tonnage & Velocity Analytics',
      '1-to-1 Biomechanical Equipment Substitution Codex',
      'Public Tournament Entry & Video Proof Submission',
    ],
    badgeColor: '#C0C0C0',
    borderStyle: 'Honed Silver Crest',
    cosmetics: ['Silver Scythe Icon', 'Advanced Volume Charts'],
  },
  {
    stage: 5,
    id: 'GOLD_GLADIATOR',
    name: 'Gold Gladiator',
    firstLevel: 5,
    lastLevel: 5,
    minXp: 3960,
    nextBandXp: 4950,
    title: 'Gold Gladiator',
    description: 'Tournament contender; local legend. Podium honors in regional arenas.',
    feats: [
      'Competitive Arena Podium Eligibility',
      'Referee Video Queue Review Access',
      'Host Private Gym Invitational Tournaments',
    ],
    badgeColor: '#FFD700',
    borderStyle: 'Reaper Red Accent Border',
    cosmetics: ['Gladiator Arena Crown', 'Referee Verification Queue Access'],
  },
  {
    stage: 6,
    id: 'OBSIDIAN_OVERLORD',
    name: 'Obsidian Overlord',
    firstLevel: 6,
    lastLevel: 6,
    minXp: 4950,
    nextBandXp: 5940,
    title: 'Obsidian Overlord',
    description: 'Elite percentile. Master of heavy squats, deadlifts, and overhead presses.',
    feats: [
      'Elite Arena League Invitation',
      'Obsidian Armory Profile Customization',
      'Syndicate Guild Captaincy',
    ],
    badgeColor: '#E10600',
    borderStyle: 'Obsidian & Crimson Inset',
    cosmetics: ['Obsidian Monolith Banner', 'Exclusive High-Tonnage Tournaments'],
  },
  {
    stage: 7,
    id: 'GRIM_REAPER',
    name: 'Grim Reaper',
    firstLevel: 7,
    lastLevel: 7,
    minXp: 5940,
    nextBandXp: 7440,
    title: 'Harbinger of Iron',
    description: 'Ascended deity of the crucible. 2+ years of iron discipline. Supreme glory.',
    feats: [
      'Supreme Harbinger of Iron Accolade',
      'Hall of Reapers Apex Dominator',
      'Immortal Player Card & Custom Heraldry',
      'Unlock Blood Ascendance Realm',
    ],
    badgeColor: '#E10600',
    borderStyle: 'Grim Reaper Pure Crimson Seal',
    cosmetics: ['Mythic "Harbinger of Iron" Title', 'Immortal Crimson Avatar Frame', 'Blood Realm Gate'],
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
  BASE_SESSION_XP: 6,
  XP_PER_SET_TIER: 1,
  PR_BONUS_XP: 2,

  EFFORT_LIGHT: 1.0,   // RPE <= 6
  EFFORT_OPTIMAL: 1.5, // RPE 7-9
  EFFORT_MAXIMAL: 2.0, // RPE 10 (2x XP / 2xp Max Effort)

  DAILY_WORKOUT_XP_CAP: 8,
  DAILY_QUEST_XP_CAP: 3,
  DAILY_TOTAL_XP_CAP: 10,

  REST_DAY_XP: 5,
  WEEKLY_ADHERENCE_BONUS: 10,

  MAX_XP,
  MAX_BLOOD,
  PARAGON_STEP,
  DAILY_BLOOD_CAP: 10,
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
 * Calculates level from total XP across the 7 canonical levels.
 */
function calculateLevelFromXp(lifetimeXp) {
  if (!Number.isFinite(lifetimeXp) || lifetimeXp < 0) {
    throw new RangeError('lifetimeXp must be a non-negative finite number');
  }
  const xp = Math.floor(lifetimeXp);

  // If capped at or beyond MAX_XP
  if (xp >= MAX_XP) {
    const lastBand = RANK_BANDS[RANK_BANDS.length - 1];
    return {
      stage: 7,
      rankId: lastBand.id,
      rank: lastBand.name,
      level: 7,
      currentLevelXp: 1500,
      nextLevelXp: 1500,
      progressPercent: 100,
      isMaxXp: true,
      description: lastBand.description,
      feats: lastBand.feats,
    };
  }

  const band = [...RANK_BANDS].reverse().find((b) => xp >= b.minXp) || RANK_BANDS[0];
  const levelWidth = band.nextBandXp - band.minXp;
  const currentLevelXp = xp - band.minXp;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / levelWidth) * 100));

  return {
    stage: band.stage,
    rankId: band.id,
    rank: band.name,
    level: band.firstLevel,
    currentLevelXp,
    nextLevelXp: levelWidth,
    progressPercent,
    isMaxXp: false,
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
 * Calibrated daily session XP calculation.
 * Standard baseline: ~8-10 XP/day (~4 months to 990 XP level boundary).
 * Intense training (intensityNumber / effortMultiplier >= 2.0): ~16.5-22 XP/session (~2 months to 990 XP level boundary).
 */
function calculateSessionXpBreakdown({
  completedWorkingSets = 0,
  totalReps = null,
  durationSeconds = 0,
  avgRpe = 8,
  newPrCount = 0,
  effortMultiplier = null,
  intensityNumber = null,
}) {
  const explicitMultiplier = (typeof intensityNumber === 'number' && intensityNumber > 0)
    ? intensityNumber
    : (typeof effortMultiplier === 'number' && effortMultiplier > 0)
      ? effortMultiplier
      : null;

  const multiplier = explicitMultiplier !== null
    ? explicitMultiplier
    : getEffortMultiplier(avgRpe);

  const cap = explicitMultiplier !== null && explicitMultiplier > 1.0
    ? 22
    : XP_CONSTANTS.DAILY_WORKOUT_XP_CAP;

  const hasTimedEffort = Number(durationSeconds) >= 60;
  const hasZeroReps = totalReps !== null && Number(totalReps) <= 0 && !hasTimedEffort;
  if (completedWorkingSets <= 0 || hasZeroReps) {
    return {
      totalXp: 0,
      baseXp: 0,
      setsBonus: 0,
      prBonus: 0,
      rawXp: 0,
      multiplier,
      uncappedTotal: 0,
      cap,
      wasCapped: false,
      minSetsRequired: XP_CONSTANTS.MIN_WORKING_SETS_FOR_BASE,
      metMinSets: false,
    };
  }

  // Proportional XP for 1–2 working sets so short workouts never silently yield 0 XP
  if (completedWorkingSets < XP_CONSTANTS.MIN_WORKING_SETS_FOR_BASE) {
    const baseXp = Math.max(2, completedWorkingSets * 2);
    const prBonus = Math.min(1, newPrCount) * XP_CONSTANTS.PR_BONUS_XP;
    const rawXp = baseXp + prBonus;
    const uncappedTotal = Math.floor(rawXp * multiplier);
    const totalXp = Math.min(uncappedTotal, cap);
    return {
      totalXp,
      baseXp,
      setsBonus: 0,
      prBonus,
      rawXp,
      multiplier,
      uncappedTotal,
      cap,
      wasCapped: uncappedTotal > cap,
      minSetsRequired: XP_CONSTANTS.MIN_WORKING_SETS_FOR_BASE,
      metMinSets: false,
    };
  }

  const baseXp = XP_CONSTANTS.BASE_SESSION_XP;
  const setsBonus = Math.min(2, Math.floor(completedWorkingSets / 3));
  const prBonus = Math.min(1, newPrCount) * XP_CONSTANTS.PR_BONUS_XP;
  const rawXp = baseXp + setsBonus + prBonus;
  const uncappedTotal = Math.floor(rawXp * multiplier);
  const totalXp = Math.min(uncappedTotal, cap);

  return {
    totalXp,
    baseXp,
    setsBonus,
    prBonus,
    rawXp,
    multiplier,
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
 * and progression state endpoints so rank, XP, and Blood Ascendance never diverge.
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

  return {
    ...profileObj,
    totalXp,
    totalWorkouts: Math.max(0, Number(profileObj.totalWorkouts) || 0),
    totalReps: Math.max(0, Number(profileObj.totalReps) || 0),
    totalVolumeKg: Math.max(0, Number(profileObj.totalVolumeKg) || 0),
    currentLevel: xpData.level,
    reaperRank: xpData.rankId,
    rankInfo: {
      id: currentRank.id,
      stage: xpData.stage,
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
          name: nextRank.name,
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
