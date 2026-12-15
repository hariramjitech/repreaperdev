export const XP_PER_LEVEL = 500;
export const MAX_XP = 500000;
export const MAX_BLOOD = 7000;
export const PARAGON_STEP = 1000;
export const XP_LEVEL_STEP = XP_PER_LEVEL;
export const BLOOD_LEVEL_STEP = 1000;
export const DAILY_WORKOUT_CAP = 600;
export const MAX_DAILY_WORKOUT_CAP = 900;
export const DAILY_QUEST_CAP = 250;
export const DAILY_BLOOD_CAP = 50;
export const DAILY_XP_CAP = 850;
export const MAX_DAILY_XP_CAP = 1200;
export const REST_DAY_XP = 50;
export const MAX_DAILY_CALORIE_TARGET = 15000;

export const BLOOD_RANK_NAMES = [
  'Sanguine Initiate',
  'Crimson Stalker',
  'Blood Forger',
  'Gore Executioner',
  'Scarlet Sovereign',
  'Blood Overlord',
  'Ascended Blood God',
];

export const REAPER_RANK_TIERS = [
  {
    level: 1,
    firstLevel: 1,
    lastLevel: 4,
    id: 'E_RANK',
    rankBadge: 'E-Rank',
    name: 'E-Rank Trainee',
    minXp: 0,
    maxXp: 1999,
    title: 'Awakened Initiate',
    badgeColor: '#9CA3AF',
    focus: 'Foundational lifts, set logger & daily streak awakening',
    feats: ['Fundamental Barbell & Dumbbell Codex', 'Live Workout Logger & Rest Timer', 'Daily System Quests & Streak Shields'],
  },
  {
    level: 5,
    firstLevel: 5,
    lastLevel: 9,
    id: 'D_RANK',
    rankBadge: 'D-Rank',
    name: 'D-Rank Striker',
    minXp: 2000,
    maxXp: 4499,
    title: 'Iron Striker',
    badgeColor: '#34D399',
    focus: 'Custom splits, PR tracking & streak XP multipliers',
    feats: ['Custom Routine Splits & Builder', 'Automated Epley 1RM PR Tracking', 'Streak XP Multiplier Scaling'],
  },
  {
    level: 10,
    firstLevel: 10,
    lastLevel: 19,
    id: 'C_RANK',
    rankBadge: 'C-Rank',
    name: 'C-Rank Berserker',
    minXp: 4500,
    maxXp: 9499,
    title: 'Dungeon Berserker',
    badgeColor: '#38BDF8',
    focus: 'Volume gauntlets & progressive overload tracking',
    feats: ['Volume Gauntlet Arena Access', 'Syndicate Squad Challenges', 'Progressive Overload Velocity Charts'],
  },
  {
    level: 20,
    firstLevel: 20,
    lastLevel: 34,
    id: 'B_RANK',
    rankBadge: 'B-Rank',
    name: 'B-Rank Slayer',
    minXp: 9500,
    maxXp: 16999,
    title: 'Steel Slayer',
    badgeColor: '#A855F7',
    focus: 'Biomechanical substitutions & arena proof',
    feats: ['Advanced Tonnage & Overload Analytics', 'Biomechanical Exercise Substitution Codex', 'Public Arena Video Proof Submission'],
  },
  {
    level: 35,
    firstLevel: 35,
    lastLevel: 49,
    id: 'A_RANK',
    rankBadge: 'A-Rank',
    name: 'A-Rank Gladiator',
    minXp: 17000,
    maxXp: 24499,
    title: 'Arena Gladiator',
    badgeColor: '#F59E0B',
    focus: 'Competitive podiums & invitational tournaments',
    feats: ['Competitive Arena Podium Eligibility', 'Referee Video Queue Review Access', 'Host Private Gym Invitational Tournaments'],
  },
  {
    level: 50,
    firstLevel: 50,
    lastLevel: 69,
    id: 'S_RANK',
    rankBadge: 'S-Rank',
    name: 'S-Rank Reaper',
    minXp: 24500,
    maxXp: 34499,
    title: 'S-Rank Reaper',
    badgeColor: '#E10600',
    focus: 'Elite percentile & Hall of Reapers distinction',
    feats: ['S-Rank Elite League Invitation', 'Obsidian & Crimson Profile Heraldry', 'Hall of Reapers Distinction'],
  },
  {
    level: 70,
    firstLevel: 70,
    lastLevel: 999,
    id: 'MONARCH',
    rankBadge: 'Monarch',
    name: 'Shadow Monarch',
    minXp: 34500,
    maxXp: MAX_XP,
    title: 'Monarch of Iron',
    badgeColor: '#E10600',
    focus: 'Endless linear levels beyond Lv 70',
    feats: ['Supreme Shadow Monarch Title', 'Hall of Reapers Immortal Plaque', 'Endless Linear Level Scaling (Lv 70+)'],
  },
];

export const BLOOD_RANK_TIERS = BLOOD_RANK_NAMES.map((name, idx) => ({
  level: idx + 1,
  id: name.toUpperCase().replace(/\s+/g, '_'),
  name,
  minBlood: idx * BLOOD_LEVEL_STEP,
  maxBlood: Math.min(MAX_BLOOD, (idx + 1) * BLOOD_LEVEL_STEP - (idx === 6 ? 0 : 1)),
  badgeColor: idx >= 4 ? '#E10600' : '#B30000',
}));

export const LANDING_RANK_SUMMARY = REAPER_RANK_TIERS.map((tier) => ({
  level: `${tier.firstLevel}${tier.lastLevel < 999 ? `–${tier.lastLevel}` : '+'}`,
  rankBadge: tier.rankBadge,
  name: tier.name,
  xp: `${tier.minXp.toLocaleString('en-US')}+ XP`,
  focus: tier.focus,
  colorVar: tier.badgeColor,
}));

const LEGACY_RANK_LABELS = {
  E_RANK: 'E-Rank Trainee',
  D_RANK: 'D-Rank Striker',
  C_RANK: 'C-Rank Berserker',
  B_RANK: 'B-Rank Slayer',
  A_RANK: 'A-Rank Gladiator',
  S_RANK: 'S-Rank Reaper',
  MONARCH: 'Shadow Monarch',
  TRAINEE: 'E-Rank Trainee',
  IRON_INITIATE: 'D-Rank Striker',
  BRONZE_BERSERKER: 'C-Rank Berserker',
  SILVER_SLAYER: 'B-Rank Slayer',
  GOLD_GLADIATOR: 'A-Rank Gladiator',
  OBSIDIAN_OVERLORD: 'S-Rank Reaper',
  GRIM_REAPER: 'Shadow Monarch',
};

export function formatRankLabel(rankValue, fallback = 'E-Rank Trainee') {
  if (!rankValue || rankValue === 'NONE') return fallback;
  const str = String(rankValue).trim();
  if (!str) return fallback;
  const upper = str.toUpperCase();
  if (LEGACY_RANK_LABELS[upper]) return LEGACY_RANK_LABELS[upper];
  if (!str.includes('_')) return str;
  return str
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function calculateSessionXpBreakdown({
  completedWorkingSets = 0,
  totalReps = null,
  totalVolumeKg = 0,
  durationSeconds = 0,
  effortMultiplier = 1.0,
  intensityNumber = 1.0,
  newPrCount = 0,
  streakDays = 0,
} = {}) {
  const rawMult = Math.max(Number(effortMultiplier) || 1.0, Number(intensityNumber) || 1.0);
  const multiplier = rawMult >= 2.0 ? 1.5 : rawMult >= 1.5 ? 1.25 : Math.min(1.5, Math.max(1.0, rawMult));
  const streakMultiplier = 1 + Math.min(0.5, Math.max(0, Number(streakDays) || 0) * 0.05);
  const cap = multiplier > 1.0 ? MAX_DAILY_WORKOUT_CAP : DAILY_WORKOUT_CAP;
  const hasZeroActivity =
    totalReps !== null && Number(totalReps) <= 0 && (Number(durationSeconds) || 0) < 60;
  if (completedWorkingSets <= 0 || hasZeroActivity) {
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
      metMinSets: false,
    };
  }
  if (completedWorkingSets < 3) {
    const baseXp = Math.max(20, completedWorkingSets * 18);
    const prBonus = Math.min(2, Number(newPrCount) || 0) * 35;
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
      metMinSets: false,
    };
  }
  const baseXp = 50;
  const setsBonus = Math.min(120, completedWorkingSets * 8);
  const kgBonus = Math.min(80, Math.floor(Math.max(0, Number(totalVolumeKg) || 0) / 250) * 5);
  const timeBonus = Math.min(60, Math.floor(Math.max(0, Number(durationSeconds) || 0) / 300) * 5);
  const volumeBonus = Math.max(kgBonus, timeBonus);
  const prBonus = Math.min(3, Number(newPrCount) || 0) * 35;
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
    metMinSets: true,
  };
}

export function calculateSessionXpEstimate(params = {}) {
  return calculateSessionXpBreakdown(params).totalXp;
}

export function getLevelProgressInfo(totalXp, isBlood = false) {
  if (isBlood) {
    const blood = Math.max(0, Number(totalXp) || 0);
    const level = Math.min(7, Math.floor(blood / BLOOD_LEVEL_STEP) + 1);
    const currentInLevel = blood >= MAX_BLOOD ? BLOOD_LEVEL_STEP : blood % BLOOD_LEVEL_STEP;
    const percent = Math.min(100, Math.round((currentInLevel / BLOOD_LEVEL_STEP) * 100));
    return {
      level,
      rankName: BLOOD_RANK_NAMES[level - 1] || BLOOD_RANK_NAMES[0],
      currentInLevel,
      maxInLevel: BLOOD_LEVEL_STEP,
      percent,
      isBlood: true,
    };
  }

  const numericXp = Number(totalXp);
  const xp =
    numericXp === Infinity
      ? MAX_XP
      : Number.isFinite(numericXp)
        ? Math.max(0, Math.floor(numericXp))
        : 0;
  const clampedXp = Math.min(xp, MAX_XP);
  const isMaxXp = clampedXp >= MAX_XP;
  const level = Math.floor(clampedXp / XP_PER_LEVEL) + 1;
  const currentInLevel = isMaxXp ? XP_PER_LEVEL : clampedXp % XP_PER_LEVEL;
  const percent = isMaxXp ? 100 : Math.min(100, Math.round((currentInLevel / XP_PER_LEVEL) * 100));
  const band = [...REAPER_RANK_TIERS].reverse().find((t) => clampedXp >= t.minXp) || REAPER_RANK_TIERS[0];

  return {
    level,
    rankName: band.name,
    rankBadge: band.rankBadge,
    currentInLevel,
    maxInLevel: XP_PER_LEVEL,
    percent,
    isMaxXp,
    isBlood: false,
  };
}
