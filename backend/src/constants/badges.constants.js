/**
 * RepReaper — 42 Warrior & Crucible Badges
 * Awarded dynamically on workout completion based on effort, tonnage, PRs,
 * consistency, split mastery, and Blood/Paragon ascendance.
 */

const WARRIOR_BADGES = Object.freeze([
  // ── INTENSITY & PUSH (10) ──
  {
    id: 'FIRST_BLOOD_EFFORT',
    name: 'First Blood Effort',
    category: 'INTENSITY',
    tier: 'BRONZE',
    icon: 'flame',
    description: 'Completed a valid workout with at least 3 working sets.',
    targetLabel: '3 working sets in 1 session',
  },
  {
    id: 'IRON_PUSH',
    name: 'Iron Pusher',
    category: 'INTENSITY',
    tier: 'SILVER',
    icon: 'zap',
    description: 'Trained at 1.5x Hard Effort or averaged RPE 8.5+.',
    targetLabel: '1.5x effort or RPE ≥ 8.5',
  },
  {
    id: 'ABYSS_BREAKER',
    name: 'Abyss Breaker',
    category: 'INTENSITY',
    tier: 'GOLD',
    icon: 'skull',
    description: 'Pushed to 2.0x Max Effort / RPE 10 in a completed session.',
    targetLabel: '2.0x Max Effort or RPE 10',
  },
  {
    id: 'RPE_EXECUTIONER',
    name: 'Edge Executioner',
    category: 'INTENSITY',
    tier: 'GOLD',
    icon: 'target',
    description: 'Logged 5+ working sets at high intensity (RPE ≥ 8.5).',
    targetLabel: '5+ high-RPE sets in 1 session',
  },
  {
    id: 'DROPSET_DESTROYER',
    name: 'Drop-Set Destroyer',
    category: 'INTENSITY',
    tier: 'SILVER',
    icon: 'layers',
    description: 'Pushed past mechanical fatigue with a Drop Set or Failure Set.',
    targetLabel: 'Log a Dropset or Failure set',
  },
  {
    id: 'RELENTLESS_DRIVE',
    name: 'Relentless Drive',
    category: 'INTENSITY',
    tier: 'GOLD',
    icon: 'activity',
    description: 'Completed 15+ working sets in a single workout.',
    targetLabel: '15 working sets in 1 session',
  },
  {
    id: 'SET_CENTURION',
    name: 'Set Warlord',
    category: 'INTENSITY',
    tier: 'CRIMSON',
    icon: 'shield',
    description: 'Completed 25+ working sets in one grueling session.',
    targetLabel: '25 working sets in 1 session',
  },
  {
    id: 'IRON_MARATHON',
    name: 'Crucible Marathoner',
    category: 'INTENSITY',
    tier: 'SILVER',
    icon: 'clock',
    description: 'Sustained intense training for 60+ minutes.',
    targetLabel: '60+ min workout duration',
  },
  {
    id: 'SPRINT_BERSERKER',
    name: 'Blitz Berserker',
    category: 'INTENSITY',
    tier: 'CRIMSON',
    icon: 'wind',
    description: 'Moved 3,000+ kg in under 35 minutes — pure work density.',
    targetLabel: '3,000 kg in ≤ 35 mins',
  },
  {
    id: 'PAIN_FORGE',
    name: 'Pain Forge Sovereign',
    category: 'INTENSITY',
    tier: 'MYTHIC',
    icon: 'crown',
    description: 'Completed 3+ sessions at 2.0x Max Effort.',
    targetLabel: '3 Max-Effort workouts',
  },

  // ── TONNAGE & VOLUME (10) ──
  {
    id: 'TON_BREAKER',
    name: '1-Ton Breaker',
    category: 'VOLUME',
    tier: 'BRONZE',
    icon: 'dumbbell',
    description: 'Moved at least 1,000 kg total volume in a single session.',
    targetLabel: '1,000 kg in 1 session',
  },
  {
    id: 'IRON_TOLL_2500',
    name: 'Iron Toll Collector',
    category: 'VOLUME',
    tier: 'BRONZE',
    icon: 'dumbbell',
    description: 'Paid the 2,500 kg iron toll in a single session.',
    targetLabel: '2,500 kg in 1 session',
  },
  {
    id: 'FIVE_TON_TITAN',
    name: '5-Ton Titan',
    category: 'VOLUME',
    tier: 'SILVER',
    icon: 'dumbbell',
    description: 'Moved 5,000+ kg total volume in one workout.',
    targetLabel: '5,000 kg in 1 session',
  },
  {
    id: 'TEN_TON_JUGGERNAUT',
    name: '10-Ton Juggernaut',
    category: 'VOLUME',
    tier: 'GOLD',
    icon: 'trophy',
    description: 'Moved 10,000+ kg total volume in one workout.',
    targetLabel: '10,000 kg in 1 session',
  },
  {
    id: 'TWENTY_TON_COLOSSUS',
    name: '20-Ton Colossus',
    category: 'VOLUME',
    tier: 'CRIMSON',
    icon: 'crown',
    description: 'Moved a staggering 20,000+ kg in a single session.',
    targetLabel: '20,000 kg in 1 session',
  },
  {
    id: 'CUMULATIVE_25T',
    name: 'Steel Harvester',
    category: 'VOLUME',
    tier: 'SILVER',
    icon: 'trending-up',
    description: 'Lifted 25,000+ kg cumulative lifetime tonnage.',
    targetLabel: '25,000 kg lifetime volume',
  },
  {
    id: 'CUMULATIVE_100T',
    name: '100-Ton Warlord',
    category: 'VOLUME',
    tier: 'GOLD',
    icon: 'award',
    description: 'Lifted 100,000+ kg cumulative lifetime tonnage.',
    targetLabel: '100,000 kg lifetime volume',
  },
  {
    id: 'CUMULATIVE_500T',
    name: '500-Ton Overlord',
    category: 'VOLUME',
    tier: 'CRIMSON',
    icon: 'shield',
    description: 'Lifted 500,000+ kg cumulative lifetime tonnage.',
    targetLabel: '500,000 kg lifetime volume',
  },
  {
    id: 'MILLION_KG_MYTH',
    name: 'Million-Kilo Myth',
    category: 'VOLUME',
    tier: 'MYTHIC',
    icon: 'crown',
    description: 'Crossed 1,000,000 kg of lifetime iron moved.',
    targetLabel: '1,000,000 kg lifetime volume',
  },
  {
    id: 'HEAVY_IRON_100',
    name: 'Triple-Digit Club',
    category: 'VOLUME',
    tier: 'GOLD',
    icon: 'dumbbell',
    description: 'Completed a working set at 100 kg or heavier.',
    targetLabel: '100+ kg working set',
  },

  // ── PERSONAL RECORDS & STRENGTH (8) ──
  {
    id: 'RECORD_BREAKER',
    name: 'Record Breaker',
    category: 'STRENGTH',
    tier: 'BRONZE',
    icon: 'trophy',
    description: 'Shattered your first all-time exercise Personal Record.',
    targetLabel: 'Set 1 Personal Record',
  },
  {
    id: 'DOUBLE_PR_STRIKE',
    name: 'Double Strike',
    category: 'STRENGTH',
    tier: 'SILVER',
    icon: 'zap',
    description: 'Set 2+ Personal Records in a single workout.',
    targetLabel: '2+ PRs in 1 session',
  },
  {
    id: 'TRIPLE_CROWN_PR',
    name: 'Triple Crown',
    category: 'STRENGTH',
    tier: 'GOLD',
    icon: 'crown',
    description: 'Broke 3+ Personal Records in the same training session.',
    targetLabel: '3+ PRs in 1 session',
  },
  {
    id: 'FIVE_PR_LEGEND',
    name: 'Vault Conqueror',
    category: 'STRENGTH',
    tier: 'SILVER',
    icon: 'medal',
    description: 'Hold Personal Records across 5+ distinct exercises.',
    targetLabel: '5+ exercise PRs',
  },
  {
    id: 'TEN_PR_MASTER',
    name: 'Hall of Strength',
    category: 'STRENGTH',
    tier: 'GOLD',
    icon: 'trophy',
    description: 'Hold Personal Records across 10+ distinct exercises.',
    targetLabel: '10+ exercise PRs',
  },
  {
    id: 'PLATE_140',
    name: '140kg Iron Guard',
    category: 'STRENGTH',
    tier: 'CRIMSON',
    icon: 'shield',
    description: 'Completed a working set at 140 kg (3 plates) or heavier.',
    targetLabel: '140+ kg working set',
  },
  {
    id: 'PLATE_180',
    name: '180kg Apex Lifter',
    category: 'STRENGTH',
    tier: 'MYTHIC',
    icon: 'crown',
    description: 'Completed a working set at 180 kg (4 plates) or heavier.',
    targetLabel: '180+ kg working set',
  },
  {
    id: 'OVERLOAD_ARCHITECT',
    name: 'Overload Architect',
    category: 'STRENGTH',
    tier: 'SILVER',
    icon: 'trending-up',
    description: 'Logged progressive overload PRs with high RPE precision.',
    targetLabel: 'PR + RPE ≥ 8 in 1 session',
  },

  // ── DISCIPLINE, CONSISTENCY & MASTERY (14) ──
  {
    id: 'WARRIOR_AWAKENED',
    name: 'Warrior Awakened',
    category: 'DISCIPLINE',
    tier: 'BRONZE',
    icon: 'sword',
    description: 'Completed your very first workout in the RepReaper Crucible.',
    targetLabel: '1 completed workout',
  },
  {
    id: 'FIVE_BATTLES',
    name: 'Battle Tested',
    category: 'DISCIPLINE',
    tier: 'BRONZE',
    icon: 'shield',
    description: 'Completed 5 full workout sessions.',
    targetLabel: '5 completed workouts',
  },
  {
    id: 'TEN_BATTLES',
    name: 'Iron Legionnaire',
    category: 'DISCIPLINE',
    tier: 'SILVER',
    icon: 'shield',
    description: 'Completed 10 workout sessions with logged work.',
    targetLabel: '10 completed workouts',
  },
  {
    id: 'TWENTY_FIVE_BATTLES',
    name: 'Crucible Veteran',
    category: 'DISCIPLINE',
    tier: 'GOLD',
    icon: 'award',
    description: 'Completed 25 workout sessions.',
    targetLabel: '25 completed workouts',
  },
  {
    id: 'FIFTY_BATTLES',
    name: 'Centurion of Iron',
    category: 'DISCIPLINE',
    tier: 'CRIMSON',
    icon: 'crown',
    description: 'Completed 50 workout sessions — unshakeable consistency.',
    targetLabel: '50 completed workouts',
  },
  {
    id: 'HUNDRED_BATTLES',
    name: 'Immortal Spartan',
    category: 'DISCIPLINE',
    tier: 'MYTHIC',
    icon: 'crown',
    description: 'Completed 100 workout sessions in the crucible.',
    targetLabel: '100 completed workouts',
  },
  {
    id: 'DAWN_WARRIOR',
    name: 'Dawn Raider',
    category: 'DISCIPLINE',
    tier: 'SILVER',
    icon: 'sunrise',
    description: 'Completed a workout early in the morning (before 8:30 AM).',
    targetLabel: 'Finish session 04:00–08:30',
  },
  {
    id: 'MIDNIGHT_REAPER',
    name: 'Midnight Reaper',
    category: 'DISCIPLINE',
    tier: 'SILVER',
    icon: 'moon',
    description: 'Finished an iron session late at night (after 9:00 PM).',
    targetLabel: 'Finish session after 21:00',
  },
  {
    id: 'WEEKEND_WARRIOR',
    name: 'Weekend Berserker',
    category: 'DISCIPLINE',
    tier: 'BRONZE',
    icon: 'calendar',
    description: 'Showed up on Saturday or Sunday when others rested.',
    targetLabel: 'Train on Saturday or Sunday',
  },
  {
    id: 'VARIETY_MASTER',
    name: 'Arsenal Master',
    category: 'DISCIPLINE',
    tier: 'SILVER',
    icon: 'layers',
    description: 'Trained 5+ distinct exercises in a single workout.',
    targetLabel: '5+ exercises in 1 session',
  },
  {
    id: 'MINIMALIST_SNIPER',
    name: 'Precision Sniper',
    category: 'DISCIPLINE',
    tier: 'SILVER',
    icon: 'target',
    description: 'Completed 8+ working sets focused on 1–2 compound lifts.',
    targetLabel: '8+ sets on 1–2 exercises',
  },
  {
    id: 'COMPOUND_KING',
    name: 'Compound Sovereign',
    category: 'DISCIPLINE',
    tier: 'SILVER',
    icon: 'dumbbell',
    description: 'Executed Squats, Deadlifts, Bench Press, or Overhead Press.',
    targetLabel: 'Log a core barbell/compound lift',
  },
  {
    id: 'BLOOD_ASCENDANT',
    name: 'Blood Ascendant',
    category: 'DISCIPLINE',
    tier: 'MYTHIC',
    icon: 'droplets',
    description: 'Reached 7,440 Max XP and entered the Blood Ascendance Realm.',
    targetLabel: 'Reach 7,440 XP',
  },
  {
    id: 'PARAGON_ETERNAL',
    name: 'Eternal Paragon',
    category: 'DISCIPLINE',
    tier: 'MYTHIC',
    icon: 'sparkles',
    description: 'Maxed all 7 Blood Tiers (7,000 Blood) and entered Eternal Paragon.',
    targetLabel: 'Reach 7,000 Blood',
  },
]);

function getHourInTimezone(date = new Date(), timezone = 'UTC') {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || 'UTC',
      hour: 'numeric',
      hour12: false,
    }).formatToParts(date);
    const hourPart = parts.find((p) => p.type === 'hour');
    return Number(hourPart?.value ?? date.getUTCHours()) % 24;
  } catch {
    return date.getUTCHours();
  }
}

function getWeekdayInTimezone(date = new Date(), timezone = 'UTC') {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || 'UTC',
      weekday: 'short',
    }).format(date);
  } catch {
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getUTCDay()];
  }
}

/**
 * Evaluates all 42 Warrior Badges against the completed workout and lifetime stats.
 * Returns newly unlocked badges, badges highlighted for this session, and next closest locked targets.
 */
function evaluateWorkoutBadges({
  profile = {},
  workout = {},
  newPrsCount = 0,
  totalCompletedWorkouts = 1,
  cumulativeVolumeKg = 0,
  totalPrRecordsCount = 0,
  maxEffortWorkoutsCount = 0,
  timezone = 'UTC',
} = {}) {
  const existingIds = new Set(
    (Array.isArray(profile.badges) ? profile.badges : []).map((b) => b.badgeId || b.id)
  );

  const sets = Array.isArray(workout.sets) ? workout.sets : [];
  const completedSets = sets.filter((s) => s && s.isCompleted !== false);
  const workingSets = completedSets.filter((s) => s.setType !== 'WARMUP');
  const workingCount = workingSets.length;
  const sessionVolume = Number(workout.totalVolumeKg) || 0;
  const durationMinutes = Math.round((Number(workout.durationSeconds) || 0) / 60);
  const effortMultiplier = Number(workout.effortMultiplier) || Number(workout.intensityNumber) || 1.0;

  const rpeValues = workingSets.map((s) => Number(s.rpe)).filter((v) => Number.isFinite(v) && v > 0);
  const avgRpe = rpeValues.length
    ? rpeValues.reduce((sum, v) => sum + v, 0) / rpeValues.length
    : Number(workout.perceivedRpe) || 0;
  const highRpeSetsCount = workingSets.filter((s) => Number(s.rpe) >= 8.5).length;
  const hasDropOrFailure = completedSets.some(
    (s) => s.setType === 'DROPSET' || s.setType === 'FAILURE'
  );
  const maxWeightInSession = workingSets.reduce(
    (max, s) => Math.max(max, Number(s.weightKg) || 0),
    0
  );

  const distinctExercises = new Set(
    completedSets.map((s) => String(s.exerciseId || s.exerciseName || '').toLowerCase()).filter(Boolean)
  );
  const hasCompoundLift = completedSets.some((s) =>
    /\b(squat|deadlift|bench press|overhead press|barbell row|pull-up|chin-up|hip thrust)\b/i.test(
      s.exerciseName || ''
    )
  );

  const finishedAt = workout.endedAt ? new Date(workout.endedAt) : new Date();
  const hour = getHourInTimezone(finishedAt, timezone);
  const weekday = getWeekdayInTimezone(finishedAt, timezone);

  const totalXp = Number(profile.totalXp) || 0;
  const blood = Number(profile.blood) || 0;
  const isXpMaxed = Boolean(profile.isXpMaxed || totalXp >= 7440);

  const checks = {
    FIRST_BLOOD_EFFORT: { met: workingCount >= 3, current: workingCount, target: 3, unit: 'sets' },
    IRON_PUSH: { met: effortMultiplier >= 1.5 || avgRpe >= 8.5, current: Math.max(effortMultiplier, avgRpe >= 8.5 ? 1.5 : 1), target: 1.5, unit: 'x effort' },
    ABYSS_BREAKER: { met: effortMultiplier >= 2.0 || avgRpe >= 10 || Number(workout.perceivedRpe) >= 10, current: effortMultiplier, target: 2.0, unit: 'x effort' },
    RPE_EXECUTIONER: { met: highRpeSetsCount >= 5, current: highRpeSetsCount, target: 5, unit: 'high-RPE sets' },
    DROPSET_DESTROYER: { met: hasDropOrFailure, current: hasDropOrFailure ? 1 : 0, target: 1, unit: 'drop/failure set' },
    RELENTLESS_DRIVE: { met: workingCount >= 15, current: workingCount, target: 15, unit: 'sets' },
    SET_CENTURION: { met: workingCount >= 25, current: workingCount, target: 25, unit: 'sets' },
    IRON_MARATHON: { met: durationMinutes >= 60, current: durationMinutes, target: 60, unit: 'min' },
    SPRINT_BERSERKER: { met: sessionVolume >= 3000 && durationMinutes > 0 && durationMinutes <= 35, current: sessionVolume, target: 3000, unit: 'kg' },
    PAIN_FORGE: { met: maxEffortWorkoutsCount >= 3, current: maxEffortWorkoutsCount, target: 3, unit: 'max sessions' },

    TON_BREAKER: { met: sessionVolume >= 1000, current: sessionVolume, target: 1000, unit: 'kg' },
    IRON_TOLL_2500: { met: sessionVolume >= 2500, current: sessionVolume, target: 2500, unit: 'kg' },
    FIVE_TON_TITAN: { met: sessionVolume >= 5000, current: sessionVolume, target: 5000, unit: 'kg' },
    TEN_TON_JUGGERNAUT: { met: sessionVolume >= 10000, current: sessionVolume, target: 10000, unit: 'kg' },
    TWENTY_TON_COLOSSUS: { met: sessionVolume >= 20000, current: sessionVolume, target: 20000, unit: 'kg' },
    CUMULATIVE_25T: { met: cumulativeVolumeKg >= 25000, current: cumulativeVolumeKg, target: 25000, unit: 'kg lifetime' },
    CUMULATIVE_100T: { met: cumulativeVolumeKg >= 100000, current: cumulativeVolumeKg, target: 100000, unit: 'kg lifetime' },
    CUMULATIVE_500T: { met: cumulativeVolumeKg >= 500000, current: cumulativeVolumeKg, target: 500000, unit: 'kg lifetime' },
    MILLION_KG_MYTH: { met: cumulativeVolumeKg >= 1000000, current: cumulativeVolumeKg, target: 1000000, unit: 'kg lifetime' },
    HEAVY_IRON_100: { met: maxWeightInSession >= 100, current: maxWeightInSession, target: 100, unit: 'kg' },

    RECORD_BREAKER: { met: newPrsCount >= 1 || totalPrRecordsCount >= 1, current: Math.max(newPrsCount, totalPrRecordsCount), target: 1, unit: 'PR' },
    DOUBLE_PR_STRIKE: { met: newPrsCount >= 2, current: newPrsCount, target: 2, unit: 'PRs' },
    TRIPLE_CROWN_PR: { met: newPrsCount >= 3, current: newPrsCount, target: 3, unit: 'PRs' },
    FIVE_PR_LEGEND: { met: totalPrRecordsCount >= 5, current: totalPrRecordsCount, target: 5, unit: 'PRs' },
    TEN_PR_MASTER: { met: totalPrRecordsCount >= 10, current: totalPrRecordsCount, target: 10, unit: 'PRs' },
    PLATE_140: { met: maxWeightInSession >= 140, current: maxWeightInSession, target: 140, unit: 'kg' },
    PLATE_180: { met: maxWeightInSession >= 180, current: maxWeightInSession, target: 180, unit: 'kg' },
    OVERLOAD_ARCHITECT: { met: newPrsCount >= 1 && avgRpe >= 8, current: newPrsCount, target: 1, unit: 'PR @ RPE 8+' },

    WARRIOR_AWAKENED: { met: totalCompletedWorkouts >= 1, current: totalCompletedWorkouts, target: 1, unit: 'workouts' },
    FIVE_BATTLES: { met: totalCompletedWorkouts >= 5, current: totalCompletedWorkouts, target: 5, unit: 'workouts' },
    TEN_BATTLES: { met: totalCompletedWorkouts >= 10, current: totalCompletedWorkouts, target: 10, unit: 'workouts' },
    TWENTY_FIVE_BATTLES: { met: totalCompletedWorkouts >= 25, current: totalCompletedWorkouts, target: 25, unit: 'workouts' },
    FIFTY_BATTLES: { met: totalCompletedWorkouts >= 50, current: totalCompletedWorkouts, target: 50, unit: 'workouts' },
    HUNDRED_BATTLES: { met: totalCompletedWorkouts >= 100, current: totalCompletedWorkouts, target: 100, unit: 'workouts' },
    DAWN_WARRIOR: { met: hour >= 4 && hour < 9, current: hour >= 4 && hour < 9 ? 1 : 0, target: 1, unit: 'dawn session' },
    MIDNIGHT_REAPER: { met: hour >= 21 || hour < 3, current: hour >= 21 || hour < 3 ? 1 : 0, target: 1, unit: 'night session' },
    WEEKEND_WARRIOR: { met: weekday === 'Sat' || weekday === 'Sun', current: weekday === 'Sat' || weekday === 'Sun' ? 1 : 0, target: 1, unit: 'weekend' },
    VARIETY_MASTER: { met: distinctExercises.size >= 5, current: distinctExercises.size, target: 5, unit: 'exercises' },
    MINIMALIST_SNIPER: { met: distinctExercises.size >= 1 && distinctExercises.size <= 2 && workingCount >= 8, current: workingCount, target: 8, unit: 'focused sets' },
    COMPOUND_KING: { met: hasCompoundLift, current: hasCompoundLift ? 1 : 0, target: 1, unit: 'compound' },
    BLOOD_ASCENDANT: { met: isXpMaxed, current: totalXp, target: 7440, unit: 'XP' },
    PARAGON_ETERNAL: { met: isXpMaxed && blood >= 7000, current: blood, target: 7000, unit: 'Blood' },
  };

  const newlyUnlocked = [];
  const sessionRelevant = [];
  const nextCandidates = [];

  for (const badge of WARRIOR_BADGES) {
    const check = checks[badge.id];
    if (!check) continue;

    if (check.met) {
      sessionRelevant.push({
        badgeId: badge.id,
        name: badge.name,
        category: badge.category,
        tier: badge.tier,
        icon: badge.icon,
        description: badge.description,
        isNew: !existingIds.has(badge.id),
      });
      if (!existingIds.has(badge.id)) {
        newlyUnlocked.push({
          badgeId: badge.id,
          name: badge.name,
          category: badge.category,
          tier: badge.tier,
          icon: badge.icon,
          description: badge.description,
        });
      }
    } else if (!existingIds.has(badge.id) && check.target > 0) {
      const pct = Math.min(99, Math.round((Math.max(0, check.current) / check.target) * 100));
      nextCandidates.push({
        badgeId: badge.id,
        name: badge.name,
        category: badge.category,
        tier: badge.tier,
        icon: badge.icon,
        description: badge.description,
        targetLabel: badge.targetLabel,
        current: Math.round(check.current),
        target: check.target,
        unit: check.unit,
        progressPercent: pct,
      });
    }
  }

  nextCandidates.sort((a, b) => b.progressPercent - a.progressPercent);

  return {
    newlyUnlocked,
    sessionBadges: sessionRelevant.slice(0, 8),
    nextClosestBadges: nextCandidates.slice(0, 4),
    totalBadgeCount: WARRIOR_BADGES.length,
  };
}

module.exports = {
  WARRIOR_BADGES,
  evaluateWorkoutBadges,
};
