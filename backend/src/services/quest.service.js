const { UserQuestProgressModel } = require('../models/userQuestProgress.model');
const { awardProgressionXp } = require('./progression.service');
const ApiError = require('../utils/ApiError');

// ── Daily Quest Archetype Templates ──
const QUEST_TEMPLATES = [
  {
    id: 'chest_scythe',
    title: 'Scythe of the Chest',
    description: 'Complete at least 4 working sets of horizontal pressing.',
    archetype: 'MOVEMENT_FOCUS',
    targetMetric: 'SETS_COUNT',
    targetValue: 4,
    xpReward: 75,
  },
  {
    id: 'edge_of_abyss',
    title: 'Edge of the Abyss',
    description: 'Record at least 1 working set with a verified RIR ≤ 2.',
    archetype: 'INTENSITY_EXECUTION',
    targetMetric: 'RIR_THRESHOLD',
    targetValue: 2,
    xpReward: 50,
  },
  {
    id: 'iron_toll',
    title: 'The Iron Toll',
    description: 'Accumulate over 2,500 kg total volume in a single session.',
    archetype: 'VOLUME_TARGET',
    targetMetric: 'VOLUME_KG',
    targetValue: 2500,
    xpReward: 75,
  },
  {
    id: 'forge_session',
    title: 'Daily Tribute',
    description: 'Complete and record any scheduled workout session today.',
    archetype: 'CONSISTENCY',
    targetMetric: 'SESSION_COMPLETED',
    targetValue: 1,
    xpReward: 50,
  },
  {
    id: 'volume_surge',
    title: 'Tithe of Steel',
    description: 'Accumulate at least 10 completed working sets today.',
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

/**
 * Deterministically generates or retrieves today's 3 quests for an athlete.
 */
async function getDailyQuests(userId) {
  const dateKey = getCurrentUtcDateKey();

  let quests = await UserQuestProgressModel.find({ userId, dateKey }).lean();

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
      await UserQuestProgressModel.insertMany(docsToInsert);
    } catch (err) {
      // Guard against race conditions
      if (err.code !== 11000) throw err;
    }

    quests = await UserQuestProgressModel.find({ userId, dateKey }).lean();
  }

  return quests;
}

/**
 * Automatically updates quest progress following a completed workout.
 */
async function evaluateQuestsFromWorkout(userId, workout, session) {
  const dateKey = getCurrentUtcDateKey();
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
      quest.currentValue = workout.totalVolumeKg || 0;
      if (quest.currentValue >= quest.targetValue) {
        quest.isCompleted = true;
      }
      await quest.save({ session });
    } else if (quest.targetMetric === 'SETS_COUNT') {
      quest.currentValue = workout.totalSetsCount || 0;
      if (quest.currentValue >= quest.targetValue) {
        quest.isCompleted = true;
      }
      await quest.save({ session });
    } else if (quest.targetMetric === 'RIR_THRESHOLD') {
      const hasRirThreshold = workout.sets.some(
        (s) => s.isCompleted && s.rir !== null && s.rir <= quest.targetValue
      );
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
  const quest = await UserQuestProgressModel.findOne({
    _id: questDocId,
    userId,
  });

  if (!quest) {
    throw ApiError.notFound('Quest not found');
  }

  if (!quest.isCompleted) {
    throw ApiError.badRequest('Quest has not been completed yet');
  }

  if (quest.isClaimed) {
    throw ApiError.badRequest('Quest reward has already been claimed');
  }

  const progressionResult = await awardProgressionXp({
    userId,
    sourceType: 'QUEST_COMPLETE',
    sourceId: quest._id,
    xpDelta: quest.xpReward,
    metadata: {
      questId: quest.questId,
      questTitle: quest.title,
      archetype: quest.archetype,
    },
  });

  quest.isClaimed = true;
  quest.claimedAt = new Date();
  await quest.save();

  return {
    quest,
    progression: progressionResult,
    message: `Quest claimed! +${progressionResult.xpGranted} XP added to your progression ledger.`,
  };
}

module.exports = {
  getDailyQuests,
  evaluateQuestsFromWorkout,
  claimQuestReward,
  getCurrentUtcDateKey,
};
