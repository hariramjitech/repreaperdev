const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const { ProfileModel } = require('../models/profile.model');
const {
  REAPER_RANKS,
  BLOOD_BANDS,
  MAX_XP,
  MAX_BLOOD,
  XP_CONSTANTS,
  calculateLevelFromXp,
  calculateBloodLevelFromBlood,
  getRankForXp,
  calculateSessionXp,
} = require('../constants/ranks.constants');
const ApiError = require('../utils/ApiError');

/**
 * Grants XP or Blood to an athlete, writes an immutable ledger entry,
 * checks daily caps, updates profile balances, and detects level/rank/blood ups.
 */
async function awardProgressionXp({
  userId,
  sourceType,
  sourceId,
  xpDelta,
  metadata = {},
}) {
  const eventKey = `evt_${sourceType}_${sourceId}`;

  // 1. Idempotency check: prevent duplicate awards for the same event
  const existingTx = await ProgressionLedgerModel.findOne({ eventKey });
  if (existingTx) {
    const profile = await ProfileModel.findOne({ userId }).lean();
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

  const profile = await ProfileModel.findOne({ userId });
  if (!profile) {
    throw ApiError.notFound('Profile record not found for user');
  }

  const prevXp = profile.totalXp || 0;
  const isAlreadyMaxed = prevXp >= MAX_XP || profile.isXpMaxed;

  // 2. Daily cap check
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const todayTxs = await ProgressionLedgerModel.find({
    userId,
    createdAt: { $gte: startOfDay },
  }).lean();

  let todayWorkout = 0;
  let todayQuest = 0;
  let todayTotal = 0;

  for (const tx of todayTxs) {
    const amount = isAlreadyMaxed ? (tx.bloodDelta || 0) : (tx.xpDelta || 0);
    todayTotal += amount;
    if (tx.sourceType === 'WORKOUT_COMPLETE' || tx.sourceType === 'PR_ACHIEVED' || tx.sourceType === 'BLOOD_GAIN') {
      todayWorkout += amount;
    } else if (tx.sourceType === 'QUEST_COMPLETE') {
      todayQuest += amount;
    }
  }

  let finalDelta = xpDelta;

  if (sourceType === 'WORKOUT_COMPLETE' || sourceType === 'PR_ACHIEVED') {
    const remainingWorkoutCap = Math.max(0, XP_CONSTANTS.DAILY_WORKOUT_XP_CAP - todayWorkout);
    finalDelta = Math.min(finalDelta, remainingWorkoutCap);
  } else if (sourceType === 'QUEST_COMPLETE') {
    const remainingQuestCap = Math.max(0, XP_CONSTANTS.DAILY_QUEST_XP_CAP - todayQuest);
    finalDelta = Math.min(finalDelta, remainingQuestCap);
  }

  // Check global 10 XP / Blood daily cap
  const remainingTotalCap = Math.max(0, XP_CONSTANTS.DAILY_TOTAL_XP_CAP - todayTotal);
  finalDelta = Math.min(finalDelta, remainingTotalCap);

  // If already at Max XP (7,440 XP), athlete earns BLOOD instead!
  if (isAlreadyMaxed) {
    const prevBlood = profile.blood || 0;
    const prevBloodLevel = profile.bloodLevel || 1;
    const prevBloodRank = profile.bloodRank || 'SANGUINE_INITIATE';

    const bloodGained = Math.min(finalDelta, Math.max(0, MAX_BLOOD - prevBlood));
    const newBlood = prevBlood + bloodGained;
    const bloodData = calculateBloodLevelFromBlood(newBlood);

    await ProgressionLedgerModel.create({
      userId,
      eventKey,
      sourceType: 'BLOOD_GAIN',
      sourceId,
      xpDelta: 0,
      balanceSnapshot: prevXp,
      bloodDelta: bloodGained,
      bloodSnapshot: newBlood,
      metadata: {
        ...metadata,
        originalSourceType: sourceType,
        uncappedRequestedXp: xpDelta,
        dailyCapReached: finalDelta < xpDelta,
      },
    });

    profile.blood = newBlood;
    profile.bloodLevel = bloodData.bloodLevel;
    profile.bloodRank = bloodData.bloodRankId;
    profile.isXpMaxed = true;
    await profile.save();

    const isBloodLevelUp = bloodData.bloodLevel > prevBloodLevel;
    const isBloodRankUp = bloodData.bloodRankId !== prevBloodRank;

    return {
      xpGranted: 0,
      bloodGranted: bloodGained,
      isDuplicate: false,
      newTotalXp: prevXp,
      newTotalBlood: newBlood,
      isXpMaxed: true,
      currentLevel: 7,
      reaperRank: 'GRIM_REAPER',
      bloodLevel: bloodData.bloodLevel,
      bloodRank: bloodData.bloodRankId,
      bloodInfo: bloodData,
      isLevelUp: false,
      isRankUp: false,
      isBloodLevelUp,
      isBloodRankUp,
      celebration: {
        isLevelUp: false,
        isRankUp: false,
        isBloodLevelUp,
        isBloodRankUp,
        promotedBloodRank: isBloodRankUp ? bloodData.bloodRank : null,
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

  const newLevelData = calculateLevelFromXp(newTotalXp);
  const newRank = getRankForXp(newTotalXp);

  // If spilled into Blood on reaching max
  let finalBlood = profile.blood || 0;
  if (spilledBlood > 0) {
    finalBlood = Math.min(MAX_BLOOD, finalBlood + spilledBlood);
  }
  const bloodData = calculateBloodLevelFromBlood(finalBlood);

  // Append transaction to ledger
  await ProgressionLedgerModel.create({
    userId,
    eventKey,
    sourceType,
    sourceId,
    xpDelta: finalDelta,
    balanceSnapshot: newTotalXp,
    bloodDelta: spilledBlood,
    bloodSnapshot: finalBlood,
    metadata: {
      ...metadata,
      uncappedRequestedXp: xpDelta,
      dailyCapReached: finalDelta < xpDelta,
      spilledBlood,
    },
  });

  // Update profile
  profile.totalXp = newTotalXp;
  profile.currentLevel = newLevelData.level;
  profile.reaperRank = newRank.id;
  if (profile.isXpMaxed) {
    profile.blood = finalBlood;
    profile.bloodLevel = bloodData.bloodLevel;
    profile.bloodRank = bloodData.bloodRankId;
  }
  await profile.save();

  const isLevelUp = newLevelData.level > prevLevel;
  const isRankUp = newRank.id !== prevRank;
  const justUnlockedBlood = !isAlreadyMaxed && profile.isXpMaxed;

  return {
    xpGranted: finalDelta,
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
async function claimSanctuaryOfRest(userId) {
  const profile = await ProfileModel.findOne({ userId });
  if (!profile) {
    throw ApiError.notFound('Profile not found');
  }

  const now = new Date();
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  if (profile.recoveryXpClaimedAt && profile.recoveryXpClaimedAt >= startOfToday) {
    throw ApiError.badRequest('Sanctuary of Rest recovery progression has already been claimed today.');
  }

  const fakeId = new (require('mongoose').Types.ObjectId)();
  const result = await awardProgressionXp({
    userId,
    sourceType: 'REST_DAY_ADHERENCE',
    sourceId: fakeId,
    xpDelta: XP_CONSTANTS.REST_DAY_XP,
    metadata: {
      claimDate: now.toISOString(),
      action: 'SANCTUARY_OF_REST_CLAIM',
    },
  });

  profile.recoveryXpClaimedAt = now;
  await profile.save();

  return {
    xpGranted: result.xpGranted,
    bloodGranted: result.bloodGranted,
    newTotalXp: result.newTotalXp,
    newTotalBlood: result.newTotalBlood,
    isXpMaxed: result.isXpMaxed,
    message: result.isXpMaxed
      ? `Sanctuary of Rest claimed! +${result.bloodGranted || 5} Blood Essence added to your blood ledger.`
      : `Sanctuary of Rest claimed! +${result.xpGranted || 5} Recovery XP added to your ledger.`,
    celebration: result.celebration,
  };
}

/**
 * Retrieves the progression history (ledger statement) for an athlete.
 */
async function getProgressionHistory(userId, query = {}) {
  const { page = 1, limit = 20 } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(50, Math.max(1, Number(limit)));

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
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + ledgerEntries.length < total,
    },
  };
}

module.exports = {
  awardProgressionXp,
  claimSanctuaryOfRest,
  getProgressionHistory,
};
