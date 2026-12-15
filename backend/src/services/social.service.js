const { TeamModel, TeamMemberModel } = require('../models/team.model');
const { SocialPostModel } = require('../models/socialPost.model');
const { SafetyReportModel, UserBlockModel } = require('../models/safetyReport.model');
const { ProfileModel } = require('../models/profile.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const ApiError = require('../utils/ApiError');
const { parsePagination } = require('../utils/pagination');
const { escapeRegex } = require('./exercise/exerciseSearch.helper');

// ───────────────────── Social Feed ─────────────────────

/**
 * Lists community workout posts, excluding content from blocked users.
 */
async function getSocialFeed(userId, query = {}) {
  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 20,
    maxLimit: 50,
  });

  // Query users blocked by caller
  const blocks = await UserBlockModel.find({ userId }).select('targetUserId').lean();
  const blockedIds = blocks.map((b) => b.targetUserId);

  const filter = {
    isModerated: false,
    userId: { $nin: blockedIds },
  };

  const [posts, total] = await Promise.all([
    SocialPostModel.find(filter)
      .populate('userId', 'firstName lastName imageUrl isMinor')
      .populate('workoutSessionId', 'title totalVolumeKg totalSetsCount durationSeconds')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(take)
      .lean(),
    SocialPostModel.countDocuments(filter),
  ]);

  // Enrich with author profiles
  const authorUserIds = posts.map((p) => p.userId?._id).filter(Boolean);
  const profiles = await ProfileModel.find({ userId: { $in: authorUserIds } }).lean();
  const profileMap = {};
  profiles.forEach((pr) => {
    profileMap[pr.userId.toString()] = pr;
  });

  const enrichedPosts = posts.map((post) => {
    const author = post.userId;
    const isMinor = Boolean(author?.isMinor);
    const profile = author ? profileMap[author._id.toString()] : null;
    const isLikedByMe = userId
      ? post.kudosUsers?.some((kId) => kId.toString() === userId.toString())
      : false;

    return {
      _id: post._id,
      caption: post.caption,
      kudosCount: post.kudosCount,
      hasKudosByMe: isLikedByMe,
      createdAt: post.createdAt,
      workout: post.workoutSessionId,
      author: {
        userId: isMinor ? null : author?._id,
        isMinor,
        displayName: isMinor
          ? 'Reaper Athlete (Minor)'
          : profile?.displayName || `${author?.firstName || ''} ${author?.lastName || ''}`.trim() || 'Athlete',
        avatarUrl: isMinor ? null : profile?.avatarUrl || author?.imageUrl || null,
        reaperRank: profile?.reaperRank || 'TRAINEE',
        currentLevel: profile?.currentLevel || 1,
      },
    };
  });

  return {
    posts: enrichedPosts,
    pagination: {
      total,
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + posts.length < total,
    },
  };
}

/**
 * Shares a completed workout to the public community feed.
 */
async function createPost(userId, data) {
  let workout = null;
  if (data.workoutSessionId) {
    workout = await WorkoutSessionModel.findOne({
      _id: data.workoutSessionId,
      userId,
      status: 'COMPLETED',
    });
    if (!workout) {
      throw ApiError.notFound('Completed workout session not found or not owned by you');
    }
  }

  const post = await SocialPostModel.create({
    userId,
    workoutSessionId: data.workoutSessionId || null,
    caption: data.caption || '',
  });

  return post;
}

/**
 * Toggles a Kudos / Fire reaction on a post.
 */
async function toggleKudos(postId, userId) {
  const removed = await SocialPostModel.findOneAndUpdate(
    { _id: postId, isModerated: { $ne: true }, kudosUsers: userId },
    { $pull: { kudosUsers: userId }, $inc: { kudosCount: -1 } },
    { returnDocument: 'after' }
  );
  if (removed) {
    if (removed.kudosCount < 0) {
      await SocialPostModel.updateOne(
        { _id: postId, kudosCount: { $lt: 0 } },
        { $set: { kudosCount: 0 } }
      );
      removed.kudosCount = 0;
    }
    return { hasKudos: false, kudosCount: removed.kudosCount };
  }

  const added = await SocialPostModel.findOneAndUpdate(
    { _id: postId, isModerated: { $ne: true }, kudosUsers: { $ne: userId } },
    { $addToSet: { kudosUsers: userId }, $inc: { kudosCount: 1 } },
    { returnDocument: 'after' }
  );
  if (added) {
    return { hasKudos: true, kudosCount: added.kudosCount };
  }

  const post = await SocialPostModel.findById(postId).select('isModerated kudosUsers kudosCount').lean();
  if (!post || post.isModerated) {
    throw ApiError.notFound('Post not found');
  }
  const hasKudos = Array.isArray(post.kudosUsers)
    ? post.kudosUsers.some((id) => id.toString() === userId.toString())
    : false;
  return { hasKudos, kudosCount: Math.max(0, post.kudosCount || 0) };
}

// ───────────────────── Teams / Guilds ─────────────────────

/**
 * Creates a new team (up to 30 members).
 */
const { hashPasscode, verifyPasscode } = require('../utils/passcode');

async function createTeam(userId, data) {
  const existing = await TeamModel.findOne({
    name: { $regex: new RegExp(`^${escapeRegex(data.name.trim())}$`, 'i') },
  });
  if (existing) {
    throw ApiError.conflict('A team with this name already exists');
  }

  const team = await TeamModel.create({
    name: data.name.trim(),
    description: data.description || '',
    leaderId: userId,
    memberCount: 1,
    isPrivate: data.isPrivate || false,
    passcode: data.passcode ? await hashPasscode(data.passcode) : null,
  });

  try {
    await TeamMemberModel.create({
      teamId: team._id,
      userId,
      role: 'LEADER',
    });
  } catch (err) {
    await TeamModel.deleteOne({ _id: team._id }).catch(() => {});
    throw err;
  }

  const safeTeam = team.toObject ? team.toObject() : { ...team };
  delete safeTeam.passcode;
  return safeTeam;
}

/**
 * Lists public teams with member counts and rankings.
 */
async function listTeams(query = {}) {
  const { search } = query;
  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 20,
    maxLimit: 50,
  });

  const filter = { isPrivate: false };
  if (typeof search === 'string' && search.trim()) {
    filter.name = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  const [teams, total] = await Promise.all([
    TeamModel.find(filter)
      .select('-passcode')
      .populate('leaderId', 'firstName lastName')
      .sort({ memberCount: -1, totalVolumeKg: -1 })
      .skip(skip)
      .limit(take)
      .lean(),
    TeamModel.countDocuments(filter),
  ]);

  return {
    teams,
    pagination: {
      total,
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + teams.length < total,
    },
  };
}

/**
 * Enrolls an athlete into a team.
 */
async function joinTeam(teamId, userId, passcode) {
  const team = await TeamModel.findById(teamId);
  if (!team) throw ApiError.notFound('Team not found');

  if (team.isPrivate) {
    if (!(await verifyPasscode(passcode, team.passcode))) {
      throw ApiError.forbidden('Invalid team passcode');
    }
  }

  const existingMember = await TeamMemberModel.findOne({ teamId, userId });
  if (existingMember) {
    throw ApiError.badRequest('You are already a member of this team');
  }

  const slotReserved = await TeamModel.findOneAndUpdate(
    { _id: teamId, memberCount: { $lt: 30 } },
    { $inc: { memberCount: 1 } },
    { returnDocument: 'after' }
  );
  if (!slotReserved) {
    throw ApiError.badRequest('Team is at maximum capacity (30 members)');
  }

  try {
    const member = await TeamMemberModel.create({
      teamId,
      userId,
      role: 'MEMBER',
    });
    return member;
  } catch (err) {
    await TeamModel.updateOne(
      { _id: teamId, memberCount: { $gt: 0 } },
      { $inc: { memberCount: -1 } }
    ).catch(() => {});
    if (err?.code === 11000) {
      throw ApiError.badRequest('You are already a member of this team');
    }
    throw err;
  }
}

/**
 * Leaves a team.
 */
async function leaveTeam(teamId, userId) {
  const member = await TeamMemberModel.findOne({ teamId, userId });
  if (!member) {
    throw ApiError.badRequest('You are not a member of this team');
  }

  if (member.role === 'LEADER') {
    throw ApiError.badRequest('Team leader cannot leave. Assign a new leader or disband team.');
  }

  const deleted = await TeamMemberModel.findOneAndDelete({
    _id: member._id,
    teamId,
    userId,
    role: { $ne: 'LEADER' },
  });
  if (!deleted) {
    throw ApiError.badRequest('You are not a member of this team');
  }
  await TeamModel.updateOne(
    { _id: teamId, memberCount: { $gt: 0 } },
    { $inc: { memberCount: -1 } }
  );

  return { success: true, message: 'Successfully left team' };
}

// ───────────────────── Safety Controls ─────────────────────

/**
 * Submits a safety moderation report (user, post, comment, submission).
 */
async function fileReport(reporterUserId, data) {
  const report = await SafetyReportModel.create({
    reporterUserId,
    targetType: data.targetType,
    targetId: data.targetId,
    reason: data.reason,
    details: data.details || '',
    status: 'PENDING',
  });

  return report;
}

/**
 * Blocks or mutes another user.
 */
async function blockUser(userId, targetUserId, isMuted = false) {
  if (userId.toString() === targetUserId.toString()) {
    throw ApiError.badRequest('You cannot block or mute yourself');
  }

  const block = await UserBlockModel.findOneAndUpdate(
    { userId, targetUserId },
    { isMuted },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  return block;
}

/**
 * Unblocks a user.
 */
async function unblockUser(userId, targetUserId) {
  await UserBlockModel.deleteOne({ userId, targetUserId });
  return { success: true, message: 'User unblocked' };
}

module.exports = {
  getSocialFeed,
  createPost,
  toggleKudos,
  createTeam,
  listTeams,
  joinTeam,
  leaveTeam,
  fileReport,
  blockUser,
  unblockUser,
};
