const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const { ProfileModel } = require('../models/profile.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const mongoose = require('mongoose');
const {
  MAX_XP,
  MAX_BLOOD,
  XP_CONSTANTS,
  calculateLevelFromXp,
  calculateBloodLevelFromBlood,
  calculateParagonFromOverflow,
  getRankForXp,
} = require('../constants/ranks.constants');
const ApiError = require('../utils/ApiError');
const { parsePagination } = require('../utils/pagination');

function parseDateKeyUtcMs(dateKey) {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function addDaysToDateKey(dateKey, deltaDays) {
  const baseMs = parseDateKeyUtcMs(dateKey);
  if (baseMs === null) return null;
  const dt = new Date(baseMs + deltaDays * 86400000);
  return dt.toISOString().slice(0, 10);
}

/**
 * Maintains an athlete's training/recovery streak in their local timezone.
 * Automatically consumes Streak Shields (if available) to bridge 1–2 missed days,
 * and grants +1 Streak Shield every 7 consecutive days (up to 5 max).
 */
async function updateAthleteStreak(userId, timezone = 'UTC', session = null) {
  if (!userId || typeof ProfileModel?.findOne !== 'function') {
    return null;
  }
  const profile = await bindSession(ProfileModel.findOne({ userId }), session);
  if (!profile) return null;

  const effectiveTz = timezone || profile.timezone || 'UTC';
  const todayKey = getLocalDateKey(new Date(), effectiveTz);
  const lastKey = profile.lastActivityDateKey || null;

  const history = Array.isArray(profile.streakWeekHistory) ? [...profile.streakWeekHistory] : [];
  if (!history.includes(todayKey)) {
    history.push(todayKey);
  }
  const trimmedHistory = [...new Set(history)].sort().slice(-30);

  let currentStreak = Math.max(0, Number(profile.currentStreak) || 0);
  let longestStreak = Math.max(currentStreak, Number(profile.longestStreak) || 0);
  let streakFreezes = Math.max(0, Number(profile.streakFreezes ?? 1));
  const freezeDates = Array.isArray(profile.streakFreezeUsedDates) ? [...profile.streakFreezeUsedDates] : [];
  let streakSavedByFreeze = false;
  let freezesConsumed = 0;
  let earnedStreakShield = false;

  if (lastKey === todayKey) {
    if (currentStreak === 0) currentStreak = 1;
    longestStreak = Math.max(longestStreak, currentStreak);
    profile.currentStreak = currentStreak;
    profile.longestStreak = longestStreak;
    profile.streakWeekHistory = trimmedHistory;
    if (typeof profile.save === 'function') await profile.save(session ? { session } : undefined);
    return {
      currentStreak,
      longestStreak,
      streakFreezes,
      lastActivityDateKey: todayKey,
      streakSavedByFreeze: false,
      freezesConsumed: 0,
      earnedStreakShield: false,
      maintainedToday: true,
    };
  }

  const todayMs = parseDateKeyUtcMs(todayKey);
  const lastMs = parseDateKeyUtcMs(lastKey);
  const diffDays = todayMs !== null && lastMs !== null
    ? Math.round((todayMs - lastMs) / 86400000)
    : null;

  if (diffDays !== null && diffDays <= 0) {
    if (currentStreak === 0) currentStreak = 1;
    longestStreak = Math.max(longestStreak, currentStreak);
    profile.currentStreak = currentStreak;
    profile.longestStreak = longestStreak;
    profile.streakWeekHistory = trimmedHistory;
    if (typeof profile.save === 'function') await profile.save(session ? { session } : undefined);
    return {
      currentStreak,
      longestStreak,
      streakFreezes,
      lastActivityDateKey: lastKey || todayKey,
      streakSavedByFreeze: false,
      freezesConsumed: 0,
      earnedStreakShield: false,
      maintainedToday: true,
    };
  }

  if (diffDays === 1) {
    currentStreak += 1;
  } else if (diffDays !== null && diffDays > 1 && diffDays - 1 <= streakFreezes) {
    const missedDays = diffDays - 1;
    streakFreezes -= missedDays;
    freezesConsumed = missedDays;
    streakSavedByFreeze = true;
    for (let i = 1; i <= missedDays; i++) {
      const missedKey = addDaysToDateKey(lastKey, i);
      if (missedKey && !freezeDates.includes(missedKey)) {
        freezeDates.push(missedKey);
      }
    }
    currentStreak += 1;
  } else {
    currentStreak = 1;
  }

  if (currentStreak > 0 && currentStreak % 7 === 0 && streakFreezes < 5) {
    streakFreezes += 1;
    earnedStreakShield = true;
  }

  longestStreak = Math.max(longestStreak, currentStreak);

  profile.currentStreak = currentStreak;
  profile.longestStreak = longestStreak;
  profile.lastActivityDateKey = todayKey;
  profile.streakFreezes = streakFreezes;
  profile.streakFreezeUsedDates = freezeDates.slice(-30);
  profile.streakWeekHistory = trimmedHistory;

  if (typeof profile.save === 'function') {
    await profile.save(session ? { session } : undefined);
  }

  return {
    currentStreak,
    longestStreak,
    streakFreezes,
    lastActivityDateKey: todayKey,
    streakSavedByFreeze,
    freezesConsumed,
    earnedStreakShield,
    maintainedToday: true,
  };
}

function getLocalDateKey(date = new Date(), timezone) {
  const safeTimezone = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: safeTimezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(date).reduce((acc, part) => {
      if (part.type !== 'literal') acc[part.type] = part.value;
      return acc;
    }, {});
    const year = Number(parts.year);
    const month = Number(parts.month);
    const day = Number(parts.day);
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  } catch {
    const localDate = new Date(date);
    const year = localDate.getFullYear();
    const month = localDate.getMonth() + 1;
    const day = localDate.getDate();
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
}

/**
 * Grants XP or Blood to an athlete, writes an immutable ledger entry,
 * checks daily caps, updates profile balances, and detects level/rank/blood ups.
 */
function bindSession(query, session) {
  return session && query && typeof query.session === 'function'
    ? query.session(session)
    : query;
}

async function awardProgressionXp(input) {
  const ownsSession = !input.session;
  const session = input.session || await mongoose.startSession();
  let result;

  try {
    if (ownsSession) {
      await session.withTransaction(async () => {
        result = await awardProgressionXpInTransaction({ ...input, session });
      });
    } else {
      result = await awardProgressionXpInTransaction({ ...input, session });
    }
    return result;
  } finally {
    if (ownsSession) await session.endSession();
  }
}

async function awardProgressionXpInTransaction({
  userId,
  sourceType,
  sourceId,
  xpDelta,
  metadata = {},
  session,
  timezone,
}) {
  const eventKey = `evt_${sourceType}_${sourceId}`;

  // 1. Idempotency check: prevent duplicate awards for the same event
  const existingTx = await bindSession(ProgressionLedgerModel.findOne({ eventKey }), session);
  if (existingTx) {
    const profileQuery = bindSession(ProfileModel.findOne({ userId }), session);
    const profile = await (profileQuery.lean ? profileQuery.lean() : profileQuery);
    return {
      xpGranted: existingTx.xpDelta || 0,
      bloodGranted: existingTx.bloodDelta || 0,
      isDuplicate: true,
      balanceSnapshot: existingTx.balanceSnapshot,
      currentLevel: profile ? profile.currentLevel : 1,
      reaperRank: profile ? profile.reaperRank : 'TRAINEE',
      blood: profile ? (profile.blood || 0) : 0,
      bloodLevel: profile ? (profile.bloodLevel || 0) : 0,
      bloodRank: profile ? profile.bloodRank : 'SANGUINE_INITIATE',
      newTotalXp: profile ? (profile.totalXp || 0) : existingTx.balanceSnapshot,
      newTotalBlood: profile ? (profile.blood || 0) : (existingTx.bloodSnapshot || 0),
      newLevel: profile ? profile.currentLevel : 1,
      newRank: profile ? profile.reaperRank : 'TRAINEE',
      isXpMaxed: profile ? !!profile.isXpMaxed : false,
    };
  }

  const profile = await bindSession(ProfileModel.findOne({ userId }), session);
  if (!profile) {
    throw ApiError.notFound('Profile record not found for user');
  }

  const prevXp = profile.totalXp || 0;
  const isAlreadyMaxed = prevXp >= MAX_XP || profile.isXpMaxed;

  // 2. Daily cap check (only scan last 48h to cover any athlete timezone)
  const activeDate = new Date();
  const todayKey = getLocalDateKey(activeDate, timezone);
  const windowStart = new Date(activeDate.getTime() - 48 * 60 * 60 * 1000);

  const todayTxBase = bindSession(
    ProgressionLedgerModel.find({ userId, createdAt: { $gte: windowStart } }),
    session
  );
  const todayTxQuery = typeof todayTxBase?.select === 'function'
    ? todayTxBase.select('createdAt xpDelta bloodDelta paragonDelta sourceType metadata.originalSourceType metadata.intensityNumber metadata.effortMultiplier')
    : todayTxBase;
  const todayTxs = await (todayTxQuery.lean ? todayTxQuery.lean() : todayTxQuery);

  let todayWorkout = 0;
  let todayQuest = 0;
  let todayTotal = 0;
  let todayMaxWorkoutIntensity = 1.0;

  for (const tx of todayTxs) {
    if (!tx.createdAt || getLocalDateKey(tx.createdAt, timezone) !== todayKey) continue;
    const amount = (tx.xpDelta || 0) + (tx.bloodDelta || 0) + (tx.paragonDelta || 0);
    const effectiveSource = tx.metadata?.originalSourceType || tx.sourceType;
    todayTotal += amount;
    if (
      effectiveSource === 'WORKOUT_COMPLETE' ||
      effectiveSource === 'PR_ACHIEVED' ||
      effectiveSource === 'WORKOUT_EDIT_CORRECTION'
    ) {
      todayWorkout += amount;
      const txIntensity = Number(tx.metadata?.intensityNumber || tx.metadata?.effortMultiplier || 1.0);
      if (Number.isFinite(txIntensity) && txIntensity > todayMaxWorkoutIntensity) {
        todayMaxWorkoutIntensity = txIntensity;
      }
    } else if (effectiveSource === 'QUEST_COMPLETE') {
      todayQuest += amount;
    }
  }

  let finalDelta = xpDelta;

  const sessionIntensity = Math.max(
    1.0,
    Number(metadata?.intensityNumber || metadata?.effortMultiplier || 1.0)
  );
  const effectiveIntensity = Math.max(sessionIntensity, todayMaxWorkoutIntensity);

  const effectiveWorkoutCap = sessionIntensity > 1.0
    ? Math.min(XP_CONSTANTS.MAX_DAILY_WORKOUT_XP_CAP || 900, Math.round(XP_CONSTANTS.DAILY_WORKOUT_XP_CAP * sessionIntensity))
    : XP_CONSTANTS.DAILY_WORKOUT_XP_CAP;

  const effectiveTotalCap = effectiveIntensity > 1.0
    ? Math.min(XP_CONSTANTS.MAX_DAILY_TOTAL_XP_CAP || 1200, Math.round(XP_CONSTANTS.DAILY_TOTAL_XP_CAP * effectiveIntensity))
    : XP_CONSTANTS.DAILY_TOTAL_XP_CAP;

  if (
    sourceType === 'WORKOUT_COMPLETE' ||
    sourceType === 'PR_ACHIEVED' ||
    sourceType === 'WORKOUT_EDIT_CORRECTION'
  ) {
    const remainingWorkoutCap = Math.max(0, effectiveWorkoutCap - todayWorkout);
    finalDelta = Math.min(finalDelta, remainingWorkoutCap);
  } else if (sourceType === 'QUEST_COMPLETE') {
    const remainingQuestCap = Math.max(0, XP_CONSTANTS.DAILY_QUEST_XP_CAP - todayQuest);
    finalDelta = Math.min(finalDelta, remainingQuestCap);
  }

  // Check global daily cap (scaled when intense training is active)
  const remainingTotalCap = Math.max(0, effectiveTotalCap - todayTotal);
  finalDelta = Math.min(finalDelta, remainingTotalCap);

  // If already at Max XP (7,440 XP), athlete earns BLOOD (up to 7,000), then PARAGON ESSENCE!
  if (isAlreadyMaxed) {
    const prevBlood = profile.blood || 0;
    const prevBloodLevel = profile.bloodLevel || 1;
    const prevBloodRank = profile.bloodRank || 'SANGUINE_INITIATE';
    const prevParagon = profile.paragonXp || 0;
    const prevParagonLevel = profile.paragonLevel || 0;

    const bloodGained = Math.min(finalDelta, Math.max(0, MAX_BLOOD - prevBlood));
    const paragonGained = Math.max(0, finalDelta - bloodGained);
    const newBlood = prevBlood + bloodGained;
    const newParagon = prevParagon + paragonGained;
    const bloodData = calculateBloodLevelFromBlood(newBlood);
    const paragonData = calculateParagonFromOverflow(newParagon);

    await ProgressionLedgerModel.create(
      [{
        userId,
        eventKey,
        sourceType: paragonGained > 0 && bloodGained === 0 ? 'PARAGON_GAIN' : 'BLOOD_GAIN',
        sourceId,
        xpDelta: 0,
        balanceSnapshot: prevXp,
        bloodDelta: bloodGained,
        bloodSnapshot: newBlood,
        paragonDelta: paragonGained,
        paragonSnapshot: newParagon,
        metadata: {
          ...metadata,
          originalSourceType: sourceType,
          uncappedRequestedXp: xpDelta,
          dailyCapReached: finalDelta < xpDelta,
        },
      }],
      { session }
    );

    profile.blood = newBlood;
    profile.bloodLevel = bloodData.bloodLevel;
    profile.bloodRank = bloodData.bloodRankId;
    profile.paragonXp = newParagon;
    profile.paragonLevel = paragonData.paragonLevel;
    profile.isXpMaxed = true;
    await profile.save({ session });

    const isBloodLevelUp = bloodData.bloodLevel > prevBloodLevel;
    const isBloodRankUp = bloodData.bloodRankId !== prevBloodRank;
    const isParagonLevelUp = paragonData.paragonLevel > prevParagonLevel;

    return {
      xpGranted: 0,
      bloodGranted: bloodGained,
      paragonGranted: paragonGained,
      isDuplicate: false,
      newTotalXp: prevXp,
      newTotalBlood: newBlood,
      newTotalParagon: newParagon,
      isXpMaxed: true,
      isBloodMaxed: bloodData.isMaxBlood,
      currentLevel: 7,
      reaperRank: 'GRIM_REAPER',
      bloodLevel: bloodData.bloodLevel,
      bloodRank: bloodData.bloodRankId,
      bloodInfo: bloodData,
      paragonLevel: paragonData.paragonLevel,
      paragonInfo: paragonData,
      isLevelUp: false,
      isRankUp: false,
      isBloodLevelUp,
      isBloodRankUp,
      isParagonLevelUp,
      celebration: {
        isLevelUp: false,
        isRankUp: false,
        isBloodLevelUp,
        isBloodRankUp,
        isParagonLevelUp,
        promotedBloodRank: isBloodRankUp ? bloodData.bloodRank : null,
        promotedParagonTitle: isParagonLevelUp ? paragonData.paragonTitle : null,
        cosmeticsUnlocked: isBloodRankUp ? bloodData.cosmetics : [],
      },
    };
  }

  // Regular XP Progression (Levels 1-7)
  const prevRank = profile.reaperRank || 'TRAINEE';
  const prevLevel = profile.currentLevel || 1;

  let newTotalXp = prevXp + finalDelta;
  let spilledBlood = 0;

  if (newTotalXp >= MAX_XP) {
    spilledBlood = newTotalXp - MAX_XP;
    newTotalXp = MAX_XP;
    profile.isXpMaxed = true;
  }

  const actualXpGranted = Math.max(0, newTotalXp - prevXp);
  const newLevelData = calculateLevelFromXp(newTotalXp);
  const newRank = getRankForXp(newTotalXp);

  // If spilled into Blood on reaching max
  let finalBlood = profile.blood || 0;
  if (spilledBlood > 0) {
    finalBlood = Math.min(MAX_BLOOD, finalBlood + spilledBlood);
  }
  const bloodData = calculateBloodLevelFromBlood(finalBlood);

  // Append transaction to ledger
  await ProgressionLedgerModel.create(
    [{
      userId,
      eventKey,
      sourceType,
      sourceId,
      xpDelta: actualXpGranted,
      balanceSnapshot: newTotalXp,
      bloodDelta: spilledBlood,
      bloodSnapshot: finalBlood,
      metadata: {
        ...metadata,
        uncappedRequestedXp: xpDelta,
        dailyCapReached: finalDelta < xpDelta,
        spilledBlood,
      },
    }],
    { session }
  );

  // Update profile
  profile.totalXp = newTotalXp;
  profile.currentLevel = newLevelData.level;
  profile.reaperRank = newRank.id;
  if (profile.isXpMaxed) {
    profile.blood = finalBlood;
    profile.bloodLevel = bloodData.bloodLevel;
    profile.bloodRank = bloodData.bloodRankId;
  }
  await profile.save({ session });

  const isLevelUp = newLevelData.level > prevLevel;
  const isRankUp = newRank.id !== prevRank;
  const justUnlockedBlood = !isAlreadyMaxed && profile.isXpMaxed;

  return {
    xpGranted: actualXpGranted,
    bloodGranted: spilledBlood,
    isDuplicate: false,
    newTotalXp,
    newTotalBlood: finalBlood,
    newLevel: newLevelData.level,
    newRank: newRank.id,
    rankInfo: newRank,
    bloodLevel: bloodData.bloodLevel,
    bloodRank: bloodData.bloodRankId,
    isXpMaxed: profile.isXpMaxed,
    isLevelUp,
    isRankUp,
    celebration: {
      isLevelUp,
      isRankUp,
      justUnlockedBlood,
      previousRank: isRankUp ? prevRank : null,
      promotedRank: isRankUp ? newRank.name : null,
      cosmeticsUnlocked: isRankUp ? newRank.cosmetics : [],
    },
  };
}

/**
 * Claims the daily Sanctuary of Rest (+5 XP or Blood) on a scheduled recovery day.
 * Protected against multiple claims within the same calendar day.
 */
async function claimSanctuaryOfRest(userId, timezone) {
  const session = await mongoose.startSession();
  let result;
  let now;

  try {
    await session.withTransaction(async () => {
      const profile = await bindSession(ProfileModel.findOne({ userId }), session);
      if (!profile) {
        throw ApiError.notFound('Profile not found');
      }

      const effectiveTimezone = timezone || profile.timezone || 'UTC';
      now = new Date();
      const todayKey = getLocalDateKey(now, effectiveTimezone);

      if (
        profile.recoveryXpClaimedAt &&
        getLocalDateKey(profile.recoveryXpClaimedAt, effectiveTimezone) === todayKey
      ) {
        result = {
          xpGranted: 0,
          bloodGranted: 0,
          newTotalXp: profile.totalXp || 0,
          newTotalBlood: profile.blood || 0,
          newTotalParagon: profile.paragonEssence || 0,
          paragonGranted: 0,
          isXpMaxed: Boolean(profile.isXpMaxed),
          alreadyClaimed: true,
          celebration: null,
        };
        return;
      }

      const claimSourceId = new mongoose.Types.ObjectId();
      result = await awardProgressionXp({
        userId,
        sourceType: 'REST_DAY_ADHERENCE',
        sourceId: claimSourceId,
        xpDelta: XP_CONSTANTS.REST_DAY_XP,
        timezone: effectiveTimezone,
        metadata: {
          claimDate: now.toISOString(),
          action: 'SANCTUARY_OF_REST_CLAIM',
        },
        session,
      });

      await ProfileModel.updateOne(
        { _id: profile._id },
        { $set: { recoveryXpClaimedAt: now } },
        { session }
      );
      await updateAthleteStreak(userId, effectiveTimezone, session).catch(() => null);
    });
  } finally {
    await session.endSession();
  }

  return {
    alreadyClaimed: Boolean(result.alreadyClaimed),
    xpGranted: result.xpGranted,
    bloodGranted: result.bloodGranted,
    newTotalXp: result.newTotalXp,
    newTotalBlood: result.newTotalBlood,
    newTotalParagon: result.newTotalParagon || 0,
    paragonGranted: result.paragonGranted || 0,
    isXpMaxed: result.isXpMaxed,
    message: result.alreadyClaimed
      ? 'Sanctuary of Rest has already been claimed today.'
      : (result.paragonGranted || 0) > 0
      ? `Sanctuary of Rest claimed! +${result.paragonGranted} Paragon Essence added to your eternal ledger.`
      : result.isXpMaxed
        ? (result.bloodGranted > 0
            ? `Sanctuary of Rest claimed! +${result.bloodGranted} Blood Essence added to your blood ledger.`
            : 'Sanctuary of Rest checked in for today. Daily Blood cap already reached.')
        : (result.xpGranted > 0
            ? `Sanctuary of Rest claimed! +${result.xpGranted} Recovery XP added to your ledger.`
            : 'Sanctuary of Rest checked in for today. Daily XP cap already reached.'),
    celebration: result.celebration,
  };
}

async function syncMissingWorkoutHistoryToLedger(userId, session = null) {
  if (
    !userId ||
    mongoose.connection?.readyState !== 1 ||
    typeof WorkoutSessionModel?.countDocuments !== 'function' ||
    typeof ProgressionLedgerModel?.countDocuments !== 'function'
  ) {
    return false;
  }

  const [completedWithXpCount, ledgerWorkoutCount] = await Promise.all([
    bindSession(
      WorkoutSessionModel.countDocuments({
        userId,
        status: 'COMPLETED',
        $or: [{ xpAwarded: { $gt: 0 } }, { bloodAwarded: { $gt: 0 } }],
      }),
      session
    ),
    bindSession(
      ProgressionLedgerModel.countDocuments({
        userId,
        sourceType: 'WORKOUT_COMPLETE',
      }),
      session
    ),
  ]);

  if (completedWithXpCount <= ledgerWorkoutCount) {
    return false;
  }

  const [completedWorkouts, existingWorkoutEntries] = await Promise.all([
    bindSession(
      WorkoutSessionModel.find({
        userId,
        status: 'COMPLETED',
        $or: [{ xpAwarded: { $gt: 0 } }, { bloodAwarded: { $gt: 0 } }],
      })
        .select('_id xpAwarded bloodAwarded endedAt completedAt updatedAt createdAt')
        .lean(),
      session
    ),
    bindSession(
      ProgressionLedgerModel.find({
        userId,
        sourceType: { $in: ['WORKOUT_COMPLETE', 'WORKOUT_EDIT_CORRECTION'] },
      })
        .select('sourceId')
        .lean(),
      session
    ),
  ]);

  const recordedIds = new Set(
    (existingWorkoutEntries || []).map((entry) => String(entry.sourceId || ''))
  );
  const missingEntries = (completedWorkouts || [])
    .filter((w) => w?._id && !recordedIds.has(String(w._id)))
    .map((w) => ({
      userId,
      eventKey: `evt_WORKOUT_COMPLETE_${w._id}`,
      sourceType: 'WORKOUT_COMPLETE',
      sourceId: w._id,
      xpDelta: Math.max(0, Number(w.xpAwarded) || 0),
      bloodDelta: Math.max(0, Number(w.bloodAwarded) || 0),
      paragonDelta: 0,
      balanceSnapshot: 0,
      bloodSnapshot: 0,
      paragonSnapshot: 0,
      metadata: { backfilledFromWorkoutHistory: true },
      createdAt: w.endedAt || w.completedAt || w.updatedAt || w.createdAt || new Date(),
    }));

  if (missingEntries.length === 0) {
    return false;
  }

  await ProgressionLedgerModel.insertMany(
    missingEntries,
    session ? { session, ordered: false } : { ordered: false }
  ).catch((err) => {
    if (err?.code !== 11000) throw err;
  });

  return true;
}

async function reconcileWorkoutStatsForProfile(userId, profile, session = null) {
  if (
    !userId ||
    !profile ||
    mongoose.connection?.readyState !== 1 ||
    typeof WorkoutSessionModel?.aggregate !== 'function'
  ) {
    return profile;
  }
  try {
    let aggQ = WorkoutSessionModel.aggregate([
      { $match: { userId: profile.userId || userId, status: 'COMPLETED' } },
      {
        $group: {
          _id: null,
          totalWorkouts: { $sum: 1 },
          totalReps: { $sum: { $ifNull: ['$totalReps', 0] } },
          totalVolumeKg: { $sum: { $ifNull: ['$totalVolumeKg', 0] } },
        },
      },
    ]);
    if (session && typeof aggQ?.session === 'function') aggQ = aggQ.session(session);
    const aggRes = await aggQ;
    const stats = Array.isArray(aggRes) ? aggRes[0] : null;
    const expectedWorkouts = Math.max(0, Number(stats?.totalWorkouts) || 0);
    const expectedReps = Math.max(0, Number(stats?.totalReps) || 0);
    const expectedVolume = Math.max(0, Math.round(Number(stats?.totalVolumeKg) || 0));

    const statsDrifted =
      (Number(profile.totalWorkouts) || 0) !== expectedWorkouts ||
      (Number(profile.totalReps) || 0) !== expectedReps ||
      (Number(profile.totalVolumeKg) || 0) !== expectedVolume;

    if (statsDrifted) {
      profile.totalWorkouts = expectedWorkouts;
      profile.totalReps = expectedReps;
      profile.totalVolumeKg = expectedVolume;
      if (typeof profile.save === 'function') {
        await profile.save(session ? { session } : undefined);
      } else if (typeof ProfileModel?.updateOne === 'function') {
        await ProfileModel.updateOne(
          { userId },
          {
            $set: {
              totalWorkouts: expectedWorkouts,
              totalReps: expectedReps,
              totalVolumeKg: expectedVolume,
            },
          },
          session ? { session } : undefined
        );
      }
    }
  } catch {
    // Non-fatal in mocked or disconnected environments
  }
  return profile;
}

/**
 * Reconciles a user's ProfileModel totals/rank against ProgressionLedgerModel
 * whenever ledger entries exist and have drifted from the stored profile summary.
 */
async function reconcileProfileFromLedger(userId, { profile = null, session = null } = {}) {
  if (!userId) return profile;

  await syncMissingWorkoutHistoryToLedger(userId, session).catch(() => false);
  await reconcileWorkoutStatsForProfile(userId, profile, session);

  // Fast path: check aggregate sums before loading all ledger entries
  if (
    profile &&
    !session &&
    mongoose.connection?.readyState === 1 &&
    typeof ProgressionLedgerModel.aggregate === 'function'
  ) {
    const aggResult = await ProgressionLedgerModel.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          xp: { $sum: '$xpDelta' },
          blood: { $sum: '$bloodDelta' },
          paragon: { $sum: '$paragonDelta' },
        },
      },
    ]);
    const summary = Array.isArray(aggResult) ? aggResult[0] : null;
    if (!summary || summary.count === 0) {
      return profile;
    }
    const aggXp = Math.min(MAX_XP, Math.max(0, Number(summary.xp) || 0));
    const aggBlood = Math.min(MAX_BLOOD, Math.max(0, Number(summary.blood) || 0));
    const aggParagon = Math.max(0, Number(summary.paragon) || 0);
    const aggIsXpMaxed = aggXp >= MAX_XP;
    const aggLevel = calculateLevelFromXp(aggXp).level;
    const aggRank = getRankForXp(aggXp).id;
    const aggBloodData = calculateBloodLevelFromBlood(aggBlood);
    const aggParagonLevel = calculateParagonFromOverflow(aggParagon).paragonLevel;

    const noDrift =
      (Number(profile.totalXp) || 0) === aggXp &&
      (Number(profile.blood) || 0) === aggBlood &&
      (Number(profile.paragonXp) || 0) === aggParagon &&
      (Number(profile.currentLevel) || 1) === aggLevel &&
      (profile.reaperRank || 'TRAINEE') === aggRank &&
      Boolean(profile.isXpMaxed) === aggIsXpMaxed &&
      (Number(profile.bloodLevel) || 0) === (aggIsXpMaxed ? aggBloodData.bloodLevel : 0) &&
      (profile.bloodRank || 'NONE') === (aggIsXpMaxed ? aggBloodData.bloodRankId : 'NONE') &&
      (Number(profile.paragonLevel) || 0) === aggParagonLevel;

    if (noDrift) {
      return profile;
    }
  }

  let query = ProgressionLedgerModel.find({ userId });
  if (!query) return profile;
  if (typeof query.sort === 'function') query = query.sort({ createdAt: 1 });
  if (session && typeof query.session === 'function') query = query.session(session);
  const rawEntries = typeof query.lean === 'function' ? await query.lean() : await query;
  if (!Array.isArray(rawEntries) || rawEntries.length === 0) {
    return profile;
  }

  const entries = [...rawEntries].sort(
    (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
  );

  let runningXp = 0;
  let runningBlood = 0;
  let runningParagon = 0;
  const staleSnapshotUpdates = [];

  for (const entry of entries) {
    runningXp = Math.min(MAX_XP, Math.max(0, runningXp + (Number(entry.xpDelta) || 0)));
    runningBlood = Math.min(MAX_BLOOD, Math.max(0, runningBlood + (Number(entry.bloodDelta) || 0)));
    runningParagon = Math.max(0, runningParagon + (Number(entry.paragonDelta) || 0));
    if (
      entry._id &&
      (entry.balanceSnapshot !== runningXp ||
        (entry.bloodSnapshot || 0) !== runningBlood ||
        (entry.paragonSnapshot || 0) !== runningParagon) &&
      typeof ProgressionLedgerModel.updateOne === 'function'
    ) {
      staleSnapshotUpdates.push(
        ProgressionLedgerModel.updateOne(
          { _id: entry._id },
          {
            $set: {
              balanceSnapshot: runningXp,
              bloodSnapshot: runningBlood,
              paragonSnapshot: runningParagon,
            },
          },
          session ? { session } : undefined
        )
      );
    }
  }

  if (staleSnapshotUpdates.length > 0) {
    await Promise.all(staleSnapshotUpdates);
  }

  let targetProfile = profile;
  if (!targetProfile) {
    const profileQuery = bindSession(ProfileModel.findOne({ userId }), session);
    targetProfile = await profileQuery;
  }
  if (!targetProfile) return null;

  const isXpMaxed = runningXp >= MAX_XP;
  const levelData = calculateLevelFromXp(runningXp);
  const rankData = getRankForXp(runningXp);
  const bloodData = calculateBloodLevelFromBlood(runningBlood);
  const paragonData = calculateParagonFromOverflow(runningParagon);
  const expectedBloodLevel = isXpMaxed ? bloodData.bloodLevel : 0;
  const expectedBloodRank = isXpMaxed ? bloodData.bloodRankId : 'NONE';

  const hasDrift =
    (Number(targetProfile.totalXp) || 0) !== runningXp ||
    (Number(targetProfile.blood) || 0) !== runningBlood ||
    (Number(targetProfile.paragonXp) || 0) !== runningParagon ||
    (Number(targetProfile.currentLevel) || 1) !== levelData.level ||
    (targetProfile.reaperRank || 'TRAINEE') !== rankData.id ||
    Boolean(targetProfile.isXpMaxed) !== isXpMaxed ||
    (Number(targetProfile.bloodLevel) || 0) !== expectedBloodLevel ||
    (targetProfile.bloodRank || 'NONE') !== expectedBloodRank ||
    (Number(targetProfile.paragonLevel) || 0) !== paragonData.paragonLevel;

  if (hasDrift) {
    targetProfile.totalXp = runningXp;
    targetProfile.blood = runningBlood;
    targetProfile.paragonXp = runningParagon;
    targetProfile.paragonLevel = paragonData.paragonLevel;
    targetProfile.currentLevel = levelData.level;
    targetProfile.reaperRank = rankData.id;
    targetProfile.isXpMaxed = isXpMaxed;
    targetProfile.bloodLevel = expectedBloodLevel;
    targetProfile.bloodRank = expectedBloodRank;

    if (typeof targetProfile.save === 'function') {
      await targetProfile.save(session ? { session } : undefined);
    } else if (typeof ProfileModel.updateOne === 'function') {
      await ProfileModel.updateOne(
        { userId },
        {
          $set: {
            totalXp: runningXp,
            blood: runningBlood,
            paragonXp: runningParagon,
            paragonLevel: paragonData.paragonLevel,
            currentLevel: levelData.level,
            reaperRank: rankData.id,
            isXpMaxed,
            bloodLevel: expectedBloodLevel,
            bloodRank: expectedBloodRank,
          },
        },
        session ? { session } : undefined
      );
    }
  }

  return targetProfile;
}

/**
 * Returns today's XP / Blood daily allocation breakdown and remaining capacity.
 */
async function getDailyProgressionBudget(userId, timezone = null) {
  const profileQuery = ProfileModel.findOne({ userId });
  const selectedQuery =
    profileQuery && typeof profileQuery.select === 'function'
      ? profileQuery.select('totalXp blood isXpMaxed paragonXp paragonLevel recoveryXpClaimedAt timezone')
      : profileQuery;
  const profile = selectedQuery && typeof selectedQuery.lean === 'function'
    ? await selectedQuery.lean()
    : await selectedQuery;
  const safeTimezone = timezone || profile?.timezone || 'UTC';
  const isXpMaxed = Boolean(profile?.isXpMaxed || (profile?.totalXp || 0) >= MAX_XP);
  const isBloodMaxed = isXpMaxed && (profile?.blood || 0) >= MAX_BLOOD;
  const todayKey = getLocalDateKey(new Date(), safeTimezone);

  let ledgerQuery = ProgressionLedgerModel.find({ userId });
  if (ledgerQuery && typeof ledgerQuery.sort === 'function') ledgerQuery = ledgerQuery.sort({ createdAt: -1 });
  if (ledgerQuery && typeof ledgerQuery.limit === 'function') ledgerQuery = ledgerQuery.limit(100);
  const recentLedger = ledgerQuery && typeof ledgerQuery.lean === 'function'
    ? await ledgerQuery.lean()
    : (Array.isArray(ledgerQuery) ? ledgerQuery : []);

  let workoutEarned = 0;
  let questEarned = 0;
  let restEarned = 0;
  let totalEarned = 0;
  let todayMaxIntensity = 1.0;

  for (const tx of recentLedger) {
    if (!tx.createdAt || getLocalDateKey(tx.createdAt, safeTimezone) !== todayKey) continue;
    const amount =
      (tx.xpDelta || 0) + (tx.bloodDelta || 0) + (tx.paragonDelta || 0);
    const effectiveSource = tx.metadata?.originalSourceType || tx.sourceType;
    totalEarned += amount;
    if (
      effectiveSource === 'WORKOUT_COMPLETE' ||
      effectiveSource === 'PR_ACHIEVED' ||
      effectiveSource === 'WORKOUT_EDIT_CORRECTION'
    ) {
      workoutEarned += amount;
      const txIntensity = Number(tx.metadata?.intensityNumber || tx.metadata?.effortMultiplier || 1.0);
      if (Number.isFinite(txIntensity) && txIntensity > todayMaxIntensity) {
        todayMaxIntensity = txIntensity;
      }
    } else if (effectiveSource === 'QUEST_COMPLETE') {
      questEarned += amount;
    } else if (effectiveSource === 'REST_DAY_ADHERENCE') {
      restEarned += amount;
    }
  }

  const restDayClaimedToday = Boolean(
    profile?.recoveryXpClaimedAt &&
      getLocalDateKey(profile.recoveryXpClaimedAt, safeTimezone) === todayKey
  );

  const scaledWorkoutCap = todayMaxIntensity > 1.0
    ? Math.min(XP_CONSTANTS.MAX_DAILY_WORKOUT_XP_CAP || 900, Math.round(XP_CONSTANTS.DAILY_WORKOUT_XP_CAP * todayMaxIntensity))
    : XP_CONSTANTS.DAILY_WORKOUT_XP_CAP;
  const scaledTotalCap = todayMaxIntensity > 1.0
    ? Math.min(XP_CONSTANTS.MAX_DAILY_TOTAL_XP_CAP || 1200, Math.round(XP_CONSTANTS.DAILY_TOTAL_XP_CAP * todayMaxIntensity))
    : XP_CONSTANTS.DAILY_TOTAL_XP_CAP;

  const workoutCap = Math.max(XP_CONSTANTS.DAILY_WORKOUT_XP_CAP, scaledWorkoutCap, workoutEarned);
  const totalCap = Math.max(XP_CONSTANTS.DAILY_TOTAL_XP_CAP, scaledTotalCap, totalEarned);

  return {
    dateKey: todayKey,
    timezone: safeTimezone,
    isXpMaxed,
    isBloodMaxed,
    stage: isBloodMaxed ? 'ETERNAL_PARAGON' : isXpMaxed ? 'BLOOD_ASCENDANCE' : 'MORTAL_XP',
    currency: isBloodMaxed ? 'PARAGON' : isXpMaxed ? 'BLOOD' : 'XP',
    workoutEarned,
    workoutCap,
    baseWorkoutCap: XP_CONSTANTS.DAILY_WORKOUT_XP_CAP,
    maxWorkoutCap: XP_CONSTANTS.MAX_DAILY_WORKOUT_XP_CAP || 900,
    questEarned,
    questCap: XP_CONSTANTS.DAILY_QUEST_XP_CAP,
    restEarned,
    restDayXp: XP_CONSTANTS.REST_DAY_XP,
    restDayClaimedToday,
    totalEarned,
    totalCap,
    baseTotalCap: XP_CONSTANTS.DAILY_TOTAL_XP_CAP,
    maxTotalCap: XP_CONSTANTS.MAX_DAILY_TOTAL_XP_CAP || 1200,
    activeIntensityMultiplier: todayMaxIntensity,
    remainingDailyTotal: Math.max(0, totalCap - totalEarned),
    remainingWorkoutCap: Math.max(0, workoutCap - workoutEarned),
    remainingQuestCap: Math.max(0, XP_CONSTANTS.DAILY_QUEST_XP_CAP - questEarned),
  };
}

/**
 * Retrieves the progression history (ledger statement) for an athlete.
 */
async function getProgressionHistory(userId, query = {}) {
  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 20,
    maxLimit: 50,
  });

  const [ledgerEntries, total] = await Promise.all([
    ProgressionLedgerModel.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(take)
      .lean(),
    ProgressionLedgerModel.countDocuments({ userId }),
  ]);

  return {
    entries: ledgerEntries,
    pagination: {
      total,
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + ledgerEntries.length < total,
    },
  };
}

module.exports = {
  awardProgressionXp,
  claimSanctuaryOfRest,
  updateAthleteStreak,
  reconcileProfileFromLedger,
  reconcileWorkoutStatsForProfile,
  getProgressionHistory,
  getDailyProgressionBudget,
  getLocalDateKey,
};
