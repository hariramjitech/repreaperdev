const mongoose = require('mongoose');
const { UserQuestProgressModel } = require('../models/userQuestProgress.model');
const { ProfileModel } = require('../models/profile.model');
const { awardProgressionXp, getLocalDateKey } = require('./progression.service');
const ApiError = require('../utils/ApiError');

// ── Arise Daily System Quest Archetype Templates ──
// Rewards are calibrated to linear 500 XP/level progression (~45-75 XP per quest).
const QUEST_TEMPLATES = [
  {
    id: 'chest_scythe',
    title: 'Iron Volume I',
    description: 'Complete at least 4 working sets in a workout session.',
    archetype: 'MOVEMENT_FOCUS',
    targetMetric: 'SETS_COUNT',
    targetValue: 4,
    xpReward: 45,
  },
  {
    id: 'edge_of_abyss',
    title: 'Edge of the Abyss',
    description: 'Record at least 1 working set at high effort (RPE ≥ 8 or RIR ≤ 2).',
    archetype: 'INTENSITY_EXECUTION',
    targetMetric: 'RIR_THRESHOLD',
    targetValue: 2,
    xpReward: 50,
  },
  {
    id: 'iron_toll',
    title: 'The Iron Toll',
    description: 'Accumulate at least 2,500 kg total volume in a single session.',
    archetype: 'VOLUME_TARGET',
    targetMetric: 'VOLUME_KG',
    targetValue: 2500,
    xpReward: 60,
  },
  {
    id: 'forge_session',
    title: 'Daily System Tribute',
    description: 'Complete and record any workout session today.',
    archetype: 'CONSISTENCY',
    targetMetric: 'SESSION_COMPLETED',
    targetValue: 1,
    xpReward: 50,
  },
  {
    id: 'volume_surge',
    title: 'Tithe of Steel',
    description: 'Accumulate at least 10 completed working sets in a workout.',
    archetype: 'VOLUME_TARGET',
    targetMetric: 'SETS_COUNT',
    targetValue: 10,
    xpReward: 75,
  },
];

/**
 * Returns current UTC date string: YYYY-MM-DD
 */
function getCurrentUtcDateKey() {
  return new Date().toISOString().split('T')[0];
}

async function resolveAthleteTimezone(userId, explicitTimezone) {
  if (explicitTimezone) return explicitTimezone;
  if (!userId || !ProfileModel || typeof ProfileModel.findOne !== 'function') return 'UTC';
  const query = ProfileModel.findOne({ userId });
  const selected = typeof query?.select === 'function' ? query.select('timezone') : query;
  const profile = typeof selected?.lean === 'function' ? await selected.lean() : await selected;
  return profile?.timezone || 'UTC';
}

/**
 * Deterministically generates or retrieves today's 3 quests for an athlete.
 */
async function getDailyQuests(userId, timezone, session = null) {
  const athleteTimezone = await resolveAthleteTimezone(userId, timezone);
  const dateKey = getLocalDateKey(new Date(), athleteTimezone);

  let findQuery = UserQuestProgressModel.find({ userId, dateKey });
  if (session && typeof findQuery.session === 'function') findQuery = findQuery.session(session);
  let quests = typeof findQuery.lean === 'function' ? await findQuery.lean() : await findQuery;

  if (!quests || quests.length === 0) {
    // Generate 3 quests deterministically based on dateKey and userId hash
    const seed = `${userId.toString()}_${dateKey}`;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }

    const shuffled = [...QUEST_TEMPLATES].sort((a, b) => {
      const hA = Math.abs(hash ^ a.id.charCodeAt(0));
      const hB = Math.abs(hash ^ b.id.charCodeAt(0));
      return hA - hB;
    });

    const selected = shuffled.slice(0, 3);

    const docsToInsert = selected.map((tpl) => ({
      userId,
      dateKey,
      questId: tpl.id,
      title: tpl.title,
      description: tpl.description,
      archetype: tpl.archetype,
      targetMetric: tpl.targetMetric,
      targetValue: tpl.targetValue,
      currentValue: 0,
      xpReward: tpl.xpReward,
      isCompleted: false,
      isClaimed: false,
    }));

    try {
      await UserQuestProgressModel.insertMany(docsToInsert, session ? { session } : undefined);
    } catch (err) {
      // Guard against race conditions
      if (err.code !== 11000) throw err;
    }

    let refetchQuery = UserQuestProgressModel.find({ userId, dateKey });
    if (session && typeof refetchQuery.session === 'function') refetchQuery = refetchQuery.session(session);
    quests = typeof refetchQuery.lean === 'function' ? await refetchQuery.lean() : await refetchQuery;
  }

  return quests;
}

/**
 * Automatically updates quest progress following a completed workout.
 */
async function evaluateQuestsFromWorkout(userId, workout, session, timezone) {
  const athleteTimezone = await resolveAthleteTimezone(userId, timezone);
  const dateKey = getLocalDateKey(new Date(), athleteTimezone);
  await getDailyQuests(userId, athleteTimezone, session);
  let query = UserQuestProgressModel.find({
    userId,
    dateKey,
    isCompleted: false,
  });
  if (session && typeof query.session === 'function') query = query.session(session);
  const quests = await query;

  for (const quest of quests) {
    if (quest.targetMetric === 'SESSION_COMPLETED') {
      quest.currentValue = 1;
      quest.isCompleted = true;
      await quest.save({ session });
    } else if (quest.targetMetric === 'VOLUME_KG') {
      quest.currentValue = Math.max(quest.currentValue || 0, workout.totalVolumeKg || 0);
      if (quest.currentValue >= quest.targetValue) {
        quest.isCompleted = true;
      }
      await quest.save({ session });
    } else if (quest.targetMetric === 'SETS_COUNT') {
      quest.currentValue = Math.max(quest.currentValue || 0, workout.totalSetsCount || 0);
      if (quest.currentValue >= quest.targetValue) {
        quest.isCompleted = true;
      }
      await quest.save({ session });
    } else if (quest.targetMetric === 'RIR_THRESHOLD') {
      const hasRirThreshold = (workout.sets || []).some((s) => {
        if (!s?.isCompleted || s.setType === 'WARMUP') return false;
        if (s.rir !== null && s.rir !== undefined && Number(s.rir) <= quest.targetValue) {
          return true;
        }
        if (s.rpe !== null && s.rpe !== undefined && Number.isFinite(Number(s.rpe))) {
          return 10 - Number(s.rpe) <= quest.targetValue;
        }
        return false;
      }) || (Number(workout.perceivedRpe) >= 8 && (workout.totalSetsCount || 0) > 0);
      if (hasRirThreshold) {
        quest.currentValue = 1;
        quest.isCompleted = true;
        await quest.save({ session });
      }
    }
  }
}

/**
 * Claims the XP reward for a completed quest.
 */
async function claimQuestReward(userId, questDocId) {
  const session = await mongoose.startSession();
  let quest;
  let progressionResult;

  try {
    await session.withTransaction(async () => {
      const questQuery = UserQuestProgressModel.findOne({
        _id: questDocId,
        userId,
      });
      quest = typeof questQuery?.session === 'function'
        ? await questQuery.session(session)
        : await questQuery;

      if (!quest) {
        throw ApiError.notFound('Quest not found');
      }

      if (!quest.isCompleted) {
        throw ApiError.badRequest('Quest has not been completed yet');
      }

      if (quest.isClaimed) {
        throw ApiError.badRequest('Quest reward has already been claimed');
      }

      const athleteTimezone = await resolveAthleteTimezone(userId);
      progressionResult = await awardProgressionXp({
        userId,
        sourceType: 'QUEST_COMPLETE',
        sourceId: quest._id,
        xpDelta: quest.xpReward,
        timezone: athleteTimezone,
        metadata: {
          questId: quest.questId,
          questTitle: quest.title,
          archetype: quest.archetype,
        },
        session,
      });

      quest.isClaimed = true;
      quest.claimedAt = new Date();
      await quest.save({ session });
    });
  } finally {
    await session.endSession();
  }

  const isParagon = (progressionResult.paragonGranted || 0) > 0;
  const isBlood = !isParagon && (progressionResult.isXpMaxed || progressionResult.bloodGranted > 0);
  const rewardAmount = isParagon
    ? (progressionResult.paragonGranted || 0)
    : isBlood
      ? (progressionResult.bloodGranted || 0)
      : (progressionResult.xpGranted || 0);
  const rewardUnit = isParagon ? 'Paragon Essence' : isBlood ? 'Blood' : 'XP';

  const rewardMessage = rewardAmount > 0
    ? `${quest.title} claimed! +${rewardAmount} ${rewardUnit} added to your ledger.`
    : `${quest.title} marked claimed. Daily ${rewardUnit} goal cap reached for today.`;

  return {
    quest,
    progression: progressionResult,
    message: rewardMessage,
  };
}

module.exports = {
  getDailyQuests,
  evaluateQuestsFromWorkout,
  claimQuestReward,
  getCurrentUtcDateKey,
};
