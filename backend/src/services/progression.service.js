const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const { ProfileModel } = require('../models/profile.model');
const {
  REAPER_RANKS,
  XP_CONSTANTS,
  calculateLevelFromXp,
  getRankForXp,
  calculateSessionXp,
} = require('../constants/ranks.constants');
const ApiError = require('../utils/ApiError');

/**
 * Grants XP to an athlete, writes an immutable ledger entry,
 * checks daily caps, updates profile balances, and detects level/rank ups.
 */
async function awardProgressionXp({
  userId,
  sourceType,
  sourceId,
  xpDelta,
  metadata = {},
}) {
  const eventKey = `evt_${sourceType}_${sourceId}`;

  // 1. Idempotency check: prevent duplicate XP awards for the same event
  const existingTx = await ProgressionLedgerModel.findOne({ eventKey });
  if (existingTx) {
    const profile = await ProfileModel.findOne({ userId }).lean();
    return {
      xpGranted: 0,
      isDuplicate: true,
      balanceSnapshot: existingTx.balanceSnapshot,
      currentLevel: profile ? profile.currentLevel : 1,
      reaperRank: profile ? profile.reaperRank : 'TRAINEE',
    };
  }

  // 2. Daily cap check
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const todayTxs = await ProgressionLedgerModel.find({
    userId,
    createdAt: { $gte: startOfDay },
  }).lean();

  let todayWorkoutXp = 0;
  let todayQuestXp = 0;
  let todayTotalXp = 0;

  for (const tx of todayTxs) {
    todayTotalXp += tx.xpDelta;
    if (tx.sourceType === 'WORKOUT_COMPLETE' || tx.sourceType === 'PR_ACHIEVED') {
      todayWorkoutXp += tx.xpDelta;
    } else if (tx.sourceType === 'QUEST_COMPLETE') {
      todayQuestXp += tx.xpDelta;
    }
  }

  let finalXpDelta = xpDelta;

  if (sourceType === 'WORKOUT_COMPLETE' || sourceType === 'PR_ACHIEVED') {
    const remainingWorkoutCap = Math.max(0, XP_CONSTANTS.DAILY_WORKOUT_XP_CAP - todayWorkoutXp);
    finalXpDelta = Math.min(finalXpDelta, remainingWorkoutCap);
  } else if (sourceType === 'QUEST_COMPLETE') {
    const remainingQuestCap = Math.max(0, XP_CONSTANTS.DAILY_QUEST_XP_CAP - todayQuestXp);
    finalXpDelta = Math.min(finalXpDelta, remainingQuestCap);
  }

  // Check global 700 XP daily cap
  const remainingTotalCap = Math.max(0, XP_CONSTANTS.DAILY_TOTAL_XP_CAP - todayTotalXp);
  finalXpDelta = Math.min(finalXpDelta, remainingTotalCap);

  // If daily cap reached, record 0 XP transaction for audit
  const profile = await ProfileModel.findOne({ userId });
  if (!profile) {
    throw ApiError.notFound('Profile record not found for user');
  }

  const prevXp = profile.totalXp || 0;
  const prevRank = profile.reaperRank || 'TRAINEE';
  const prevLevel = profile.currentLevel || 1;

  const newTotalXp = prevXp + finalXpDelta;
  const newLevelData = calculateLevelFromXp(newTotalXp);
  const newRank = getRankForXp(newTotalXp);

  // Append transaction to ledger
  await ProgressionLedgerModel.create({
    userId,
    eventKey,
    sourceType,
    sourceId,
    xpDelta: finalXpDelta,
    balanceSnapshot: newTotalXp,
    metadata: {
      ...metadata,
      uncappedRequestedXp: xpDelta,
      dailyCapReached: finalXpDelta < xpDelta,
    },
  });

  // Update profile
  profile.totalXp = newTotalXp;
  profile.currentLevel = newLevelData.level;
  profile.reaperRank = newRank.id;
  await profile.save();

  const isLevelUp = newLevelData.level > prevLevel;
  const isRankUp = newRank.id !== prevRank;

  return {
    xpGranted: finalXpDelta,
    isDuplicate: false,
    newTotalXp,
    newLevel: newLevelData.level,
    newRank: newRank.id,
    rankInfo: newRank,
    isLevelUp,
    isRankUp,
    celebration: {
      isLevelUp,
      isRankUp,
      previousRank: isRankUp ? prevRank : null,
      promotedRank: isRankUp ? newRank.name : null,
      cosmeticsUnlocked: isRankUp ? newRank.cosmetics : [],
    },
  };
}

/**
 * Claims the daily Sanctuary of Rest (+75 XP) on a scheduled recovery day.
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
    throw ApiError.badRequest('Sanctuary of Rest recovery XP has already been claimed today.');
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
    newTotalXp: result.newTotalXp,
    message: 'Sanctuary of Rest claimed! +75 Recovery XP added to your ledger.',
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
