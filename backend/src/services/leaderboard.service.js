const { ProfileModel } = require('../models/profile.model');
const { CompetitionParticipantModel } = require('../models/competitionParticipant.model');
const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const {
  getRankForXp,
  calculateBloodLevelFromBlood,
  MAX_XP,
} = require('../constants/ranks.constants');
const config = require('../config/env');
const cache = require('../utils/cache');
const { parsePagination } = require('../utils/pagination');

/**
 * Global all-time XP Leaderboard.
 * Excludes private profiles and shields minor accounts per India DPDP Act.
 */
async function getGlobalLeaderboard(query = {}) {
  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 50,
    maxLimit: 100,
  });
  const cacheKey = `leaderboard:global:${normalizedPage}:${take}`;
  const cached = await cache.getJson(cacheKey);
  if (cached) return cached;

  const filter = {
    privacyVisibility: 'PUBLIC',
    isOnboardingCompleted: true,
  };

  const [profiles, total] = await Promise.all([
    ProfileModel.find(filter)
      .populate('userId', 'isMinor firstName lastName imageUrl')
      .sort({ totalXp: -1, updatedAt: 1 })
      .skip(skip)
      .limit(take)
      .lean(),
    ProfileModel.countDocuments(filter),
  ]);

  const rankings = profiles.map((p, index) => {
    const isMinor = p.userId?.isMinor || false;
    const rankInfo = getRankForXp(p.totalXp || 0);

    return {
      rankPosition: skip + index + 1,
      userId: isMinor ? null : p.userId?._id,
      isMinor,
      displayName: isMinor ? 'Reaper Athlete (Minor)' : p.displayName,
      avatarUrl: isMinor ? null : p.avatarUrl || p.userId?.imageUrl,
      totalXp: p.totalXp || 0,
      totalWorkouts: p.totalWorkouts || 0,
      totalReps: p.totalReps || 0,
      totalVolumeKg: p.totalVolumeKg || 0,
      currentLevel: p.currentLevel || 1,
      reaperRank: rankInfo.id,
      isXpMaxed: p.isXpMaxed || false,
      blood: p.blood || 0,
      bloodLevel: p.bloodLevel || 0,
      bloodRank: p.bloodRank || 'NONE',
      rankInfo: {
        name: rankInfo.name,
        badgeColor: rankInfo.badgeColor,
        borderStyle: rankInfo.borderStyle,
        title: rankInfo.title,
      },
    };
  });

  const payload = {
    rankings,
    pagination: {
      total,
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + profiles.length < total,
    },
  };
  await cache.setJson(cacheKey, payload, config.CACHE_TTL_LEADERBOARD_SECONDS);
  return payload;
}

/**
 * Weekly XP Leaderboard (Rolling 7 days).
 * Aggregates verified ledger transactions from the last 7 days.
 */
async function getWeeklyLeaderboard(query = {}) {
  const { limit: take } = parsePagination(query, {
    defaultLimit: 50,
    maxLimit: 100,
  });
  const cacheKey = `leaderboard:weekly:${take}`;
  const cached = await cache.getJson(cacheKey);
  if (cached) return cached;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 7);

  const weeklyAgg = await ProgressionLedgerModel.aggregate([
    {
      $match: {
        createdAt: { $gte: sevenDaysAgo },
      },
    },
    {
      $group: {
        _id: '$userId',
        weeklyXp: {
          $sum: {
            $add: [
              { $ifNull: ['$xpDelta', 0] },
              { $ifNull: ['$bloodDelta', 0] },
              { $ifNull: ['$paragonDelta', 0] },
            ],
          },
        },
      },
    },
    {
      $lookup: {
        from: 'profiles',
        localField: '_id',
        foreignField: 'userId',
        as: 'profile',
      },
    },
    { $unwind: '$profile' },
    {
      $match: {
        'profile.privacyVisibility': 'PUBLIC',
        'profile.isOnboardingCompleted': true,
      },
    },
    { $match: { weeklyXp: { $gt: 0 } } },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    { $sort: { weeklyXp: -1, _id: 1 } },
    { $limit: take },
  ]);

  const rankings = weeklyAgg.map((item, index) => {
    const isMinor = item.user?.isMinor || false;
    const rankInfo = getRankForXp(item.profile.totalXp || 0);

    return {
      rankPosition: index + 1,
      userId: isMinor ? null : item._id,
      isMinor,
      displayName: isMinor ? 'Reaper Athlete (Minor)' : item.profile.displayName,
      avatarUrl: isMinor ? null : item.profile.avatarUrl || item.user?.imageUrl,
      weeklyXp: item.weeklyXp,
      totalXp: item.profile.totalXp,
      currentLevel: item.profile.currentLevel,
      reaperRank: rankInfo.id,
      rankInfo: {
        name: rankInfo.name,
        badgeColor: rankInfo.badgeColor,
        borderStyle: rankInfo.borderStyle,
      },
    };
  });

  const payload = {
    rankings,
    window: '7_DAYS_ROLLING',
  };
  await cache.setJson(cacheKey, payload, config.CACHE_TTL_LEADERBOARD_SECONDS);
  return payload;
}

/**
 * Competition-specific live leaderboard.
 * Ranks registered participants by approved cumulative score.
 */
async function getCompetitionLeaderboard(competitionId, query = {}) {
  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 50,
    maxLimit: 100,
  });

  const filter = {
    competitionId,
    status: 'REGISTERED',
  };

  const [participants, total] = await Promise.all([
    CompetitionParticipantModel.find(filter)
      .populate('userId', 'firstName lastName imageUrl isMinor')
      .sort({ currentScore: -1, registeredAt: 1 })
      .skip(skip)
      .limit(take)
      .lean(),
    CompetitionParticipantModel.countDocuments(filter),
  ]);

  // Enrich with user profile details
  const userIds = participants.map((p) => p.userId?._id).filter(Boolean);
  const profiles = await ProfileModel.find({ userId: { $in: userIds } }).lean();
  const profileMap = {};
  profiles.forEach((p) => {
    profileMap[p.userId.toString()] = p;
  });

  const rankings = participants.map((p, index) => {
    const user = p.userId;
    const isMinor = Boolean(user?.isMinor);
    const profile = user ? profileMap[user._id.toString()] : null;
    const rankInfo = getRankForXp(profile?.totalXp || 0);

    return {
      rankPosition: skip + index + 1,
      isMinor,
      userId: isMinor ? null : user?._id || null,
      displayName: isMinor
        ? 'Reaper Athlete (Minor)'
        : profile?.displayName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Athlete',
      avatarUrl: isMinor ? null : profile?.avatarUrl || user?.imageUrl || null,
      score: p.currentScore,
      approvedSubmissionsCount: p.approvedSubmissionsCount,
      reaperRank: rankInfo.id,
      rankInfo: {
        name: rankInfo.name,
        badgeColor: rankInfo.badgeColor,
      },
    };
  });

  return {
    rankings,
    pagination: {
      total,
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + participants.length < total,
    },
  };
}

/**
 * Blood Ascendance Leaderboard.
 * Ranks public athletes who reached Max XP by their accumulated Blood.
 */
async function getBloodLeaderboard(query = {}) {
  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 50,
    maxLimit: 100,
  });
  const cacheKey = `leaderboard:blood:${normalizedPage}:${take}`;
  const cached = await cache.getJson(cacheKey);
  if (cached) return cached;

  const filter = {
    privacyVisibility: 'PUBLIC',
    isOnboardingCompleted: true,
    totalXp: { $gte: MAX_XP },
    blood: { $gt: 0 },
  };

  const [profiles, total] = await Promise.all([
    ProfileModel.find(filter)
      .populate('userId', 'isMinor firstName lastName imageUrl')
      .sort({ blood: -1, updatedAt: 1 })
      .skip(skip)
      .limit(take)
      .lean(),
    ProfileModel.countDocuments(filter),
  ]);

  const rankings = profiles.map((p, index) => {
    const isMinor = p.userId?.isMinor || false;
    const bloodInfo = calculateBloodLevelFromBlood(p.blood || 0);

    return {
      rankPosition: skip + index + 1,
      userId: isMinor ? null : p.userId?._id,
      isMinor,
      displayName: isMinor ? 'Ascended Athlete (Minor)' : p.displayName,
      avatarUrl: isMinor ? null : p.avatarUrl || p.userId?.imageUrl,
      blood: p.blood || 0,
      bloodLevel: bloodInfo.bloodLevel,
      bloodRank: bloodInfo.bloodRankId,
      bloodInfo,
      totalXp: p.totalXp ?? 0,
    };
  });

  const payload = {
    rankings,
    pagination: {
      total,
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + profiles.length < total,
    },
  };
  await cache.setJson(cacheKey, payload, config.CACHE_TTL_LEADERBOARD_SECONDS);
  return payload;
}

module.exports = {
  getGlobalLeaderboard,
  getWeeklyLeaderboard,
  getCompetitionLeaderboard,
  getBloodLeaderboard,
};
