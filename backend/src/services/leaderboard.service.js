const { ProfileModel } = require('../models/profile.model');
const { UserModel } = require('../models/user.model');
const { CompetitionParticipantModel } = require('../models/competitionParticipant.model');
const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const {
  getRankForXp,
  calculateBloodLevelFromBlood,
  MAX_XP,
} = require('../constants/ranks.constants');
const ApiError = require('../utils/ApiError');

/**
 * Global all-time XP Leaderboard.
 * Excludes private profiles and shields minor accounts per India DPDP Act.
 */
async function getGlobalLeaderboard(query = {}) {
  const { page = 1, limit = 50 } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(100, Math.max(1, Number(limit)));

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

  return {
    rankings,
    pagination: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + profiles.length < total,
    },
  };
}

/**
 * Weekly XP Leaderboard (Rolling 7 days).
 * Aggregates verified ledger transactions from the last 7 days.
 */
async function getWeeklyLeaderboard(query = {}) {
  const { limit = 50 } = query;
  const take = Math.min(100, Math.max(1, Number(limit)));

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
        weeklyXp: { $sum: '$xpDelta' },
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

  return {
    rankings,
    window: '7_DAYS_ROLLING',
  };
}

/**
 * Competition-specific live leaderboard.
 * Ranks registered participants by approved cumulative score.
 */
async function getCompetitionLeaderboard(competitionId, query = {}) {
  const { page = 1, limit = 50 } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(100, Math.max(1, Number(limit)));

  const filter = {
    competitionId,
    status: 'REGISTERED',
  };

  const [participants, total] = await Promise.all([
    CompetitionParticipantModel.find(filter)
      .populate('userId', 'firstName lastName email imageUrl isMinor')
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
    const profile = user ? profileMap[user._id.toString()] : null;
    const rankInfo = getRankForXp(profile?.totalXp || 0);

    return {
      rankPosition: skip + index + 1,
      userId: user?._id,
      displayName: profile?.displayName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Athlete',
      avatarUrl: profile?.avatarUrl || user?.imageUrl || null,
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
      page: Number(page),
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
  const { page = 1, limit = 50 } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(100, Math.max(1, Number(limit)));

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
      bloodRank: bloodInfo.bloodRank,
      bloodInfo,
      totalXp: p.totalXp ?? 0,
    };
  });

  return {
    rankings,
    pagination: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + profiles.length < total,
    },
  };
}

module.exports = {
  getGlobalLeaderboard,
  getWeeklyLeaderboard,
  getCompetitionLeaderboard,
  getBloodLeaderboard,
};
