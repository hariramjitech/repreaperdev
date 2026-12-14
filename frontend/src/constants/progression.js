export const MAX_XP = 7440;
export const MAX_BLOOD = 7000;
export const PARAGON_STEP = 1000;
export const XP_LEVEL_STEP = 990;
export const FINAL_LEVEL_THRESHOLD = 5940;
export const FINAL_LEVEL_XP = 1500;
export const BLOOD_LEVEL_STEP = 1000;
export const DAILY_WORKOUT_CAP = 8;
export const DAILY_QUEST_CAP = 3;
export const DAILY_BLOOD_CAP = 10;
export const DAILY_XP_CAP = 10;
export const REST_DAY_XP = 5;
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

export const XP_RANK_NAMES = [
  'Trainee',
  'Iron Initiate',
  'Bronze Berserker',
  'Silver Slayer',
  'Gold Gladiator',
  'Obsidian Overlord',
];

export const REAPER_RANK_TIERS = [
  {
    level: 1,
    id: 'TRAINEE',
    name: 'Trainee',
    minXp: 0,
    maxXp: 989,
    title: 'Initiate of the Crucible',
    badgeColor: '#FFFFFF',
    focus: 'Exercise library & offline-safe set logger',
    feats: ['Fundamental Barbell Movement Access', 'Starter Armory Split Protocols', 'Core Volume Tracking'],
  },
  {
    level: 2,
    id: 'IRON_INITIATE',
    name: 'Iron Initiate',
    minXp: 990,
    maxXp: 1979,
    title: 'Iron Initiate',
    badgeColor: '#FFFFFF',
    focus: 'Custom routines & automatic PR tracking',
    feats: ['Custom Routine Creation & Management', 'Rest Interval Presets & Audio Chimes', 'Automated Epley 1RM Personal Record Tracking'],
  },
  {
    level: 3,
    id: 'BRONZE_BERSERKER',
    name: 'Bronze Berserker',
    minXp: 1980,
    maxXp: 2969,
    title: 'Bronze Berserker',
    badgeColor: '#CD7F32',
    focus: 'Volume challenges & team rosters',
    feats: ['Volume Gauntlet Tournaments', 'Syndicate Guild Membership', 'Daily Grim Quest Multipliers'],
  },
  {
    level: 4,
    id: 'SILVER_SLAYER',
    name: 'Silver Slayer',
    minXp: 2970,
    maxXp: 3959,
    title: 'Silver Slayer',
    badgeColor: '#C0C0C0',
    focus: 'Public athlete profile & overload analytics',
    feats: ['Advanced Tonnage & Velocity Analytics', '1-to-1 Biomechanical Equipment Substitution Codex', 'Public Tournament Entry & Video Proof Submission'],
  },
  {
    level: 5,
    id: 'GOLD_GLADIATOR',
    name: 'Gold Gladiator',
    minXp: 3960,
    maxXp: 4949,
    title: 'Gold Gladiator',
    badgeColor: '#FFD700',
    focus: 'Open gym events & video verification',
    feats: ['Competitive Arena Podium Eligibility', 'Referee Video Queue Review Access', 'Host Private Gym Invitational Tournaments'],
  },
  {
    level: 6,
    id: 'OBSIDIAN_OVERLORD',
    name: 'Obsidian Overlord',
    minXp: 4950,
    maxXp: 5939,
    title: 'Obsidian Overlord',
    badgeColor: '#7C3AED',
    focus: 'Private gym challenges & strength history',
    feats: ['Prestige Armory Splits', 'Hall of Reapers Leaderboard Distinction', 'Obsidian Heraldry Badge'],
  },
  {
    level: 7,
    id: 'GRIM_REAPER',
    name: 'Grim Reaper',
    minXp: 5940,
    maxXp: 7440,
    title: 'Harbinger of Iron',
    badgeColor: '#E10600',
    focus: 'Unlocks 7-tier Blood Ascendance ladder',
    feats: ['Supreme Harbinger of Iron Accolade', 'Hall of Reapers Apex Dominator', 'Unlock Blood Ascendance Realm'],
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
  level: String(tier.level).padStart(2, '0'),
  name: tier.name,
  xp: `${tier.minXp.toLocaleString('en-US')} – ${tier.maxXp.toLocaleString('en-US')} XP`,
  focus: tier.focus,
  colorVar:
    tier.level === 1 ? 'var(--rank-trainee)' :
    tier.level === 2 ? 'var(--rank-iron)' :
    tier.level === 3 ? 'var(--rank-bronze)' :
    tier.level === 4 ? 'var(--rank-silver)' :
    tier.level === 5 ? 'var(--rank-gold)' :
    tier.level === 6 ? 'var(--rank-obsidian)' :
    'var(--rank-reaper)',
}));

export function formatRankLabel(rankValue, fallback = 'Trainee') {
  if (!rankValue || rankValue === 'NONE') return fallback;
  const str = String(rankValue).trim();
  if (!str) return fallback;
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
  durationSeconds = 0,
  effortMultiplier = 1.0,
  intensityNumber = 1.0,
  newPrCount = 0,
} = {}) {
  const multiplier = Math.max(Number(effortMultiplier) || 1.0, Number(intensityNumber) || 1.0);
  const cap = multiplier > 1.0 ? 22 : DAILY_WORKOUT_CAP;
  const hasZeroActivity =
    totalReps !== null && Number(totalReps) <= 0 && (Number(durationSeconds) || 0) < 60;
  if (completedWorkingSets <= 0 || hasZeroActivity) {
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
      metMinSets: false,
    };
  }
  if (completedWorkingSets < 3) {
    const baseXp = Math.max(2, completedWorkingSets * 2);
    const prBonus = Math.min(1, Number(newPrCount) || 0) * 2;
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
      metMinSets: false,
    };
  }
  const baseXp = 6;
  const setsBonus = Math.min(2, Math.floor(completedWorkingSets / 3));
  const prBonus = Math.min(1, Number(newPrCount) || 0) * 2;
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

  const xp = Math.max(0, Number(totalXp) || 0);
  if (xp >= MAX_XP) {
    return {
      level: 7,
      rankName: 'Grim Reaper',
      currentInLevel: FINAL_LEVEL_XP,
      maxInLevel: FINAL_LEVEL_XP,
      percent: 100,
      isBlood: false,
    };
  }

  if (xp < FINAL_LEVEL_THRESHOLD) {
    const level = Math.floor(xp / XP_LEVEL_STEP) + 1;
    const currentInLevel = xp % XP_LEVEL_STEP;
    const percent = Math.min(100, Math.round((currentInLevel / XP_LEVEL_STEP) * 100));
    return {
      level,
      rankName: XP_RANK_NAMES[level - 1] || XP_RANK_NAMES[0],
      currentInLevel,
      maxInLevel: XP_LEVEL_STEP,
      percent,
      isBlood: false,
    };
  }

  const currentInLevel = xp - FINAL_LEVEL_THRESHOLD;
  const percent = Math.min(100, Math.round((currentInLevel / FINAL_LEVEL_XP) * 100));
  return {
    level: 7,
    rankName: 'Grim Reaper',
    currentInLevel,
    maxInLevel: FINAL_LEVEL_XP,
    percent,
    isBlood: false,
  };
}
