const { TeamModel, TeamMemberModel } = require('../models/team.model');
const { SocialPostModel } = require('../models/socialPost.model');
const { SafetyReportModel, UserBlockModel } = require('../models/safetyReport.model');
const { ProfileModel } = require('../models/profile.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const ApiError = require('../utils/ApiError');

// ───────────────────── Social Feed ─────────────────────

/**
 * Lists community workout posts, excluding content from blocked users.
 */
async function getSocialFeed(userId, query = {}) {
  const { page = 1, limit = 20 } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(50, Math.max(1, Number(limit)));

  // Query users blocked by caller
  const blocks = await UserBlockModel.find({ userId }).select('targetUserId').lean();
  const blockedIds = blocks.map((b) => b.targetUserId);

  const filter = {
    isModerated: false,
    userId: { $nin: blockedIds },
  };

  const [posts, total] = await Promise.all([
    SocialPostModel.find(filter)
      .populate('userId', 'firstName lastName email imageUrl isMinor')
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
        userId: author?._id,
        displayName: profile?.displayName || `${author?.firstName || ''} ${author?.lastName || ''}`.trim() || 'Athlete',
        avatarUrl: profile?.avatarUrl || author?.imageUrl || null,
        reaperRank: profile?.reaperRank || 'TRAINEE',
        currentLevel: profile?.currentLevel || 1,
      },
    };
  });

  return {
    posts: enrichedPosts,
    pagination: {
      total,
      page: Number(page),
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
  const post = await SocialPostModel.findById(postId);
  if (!post || post.isModerated) {
    throw ApiError.notFound('Post not found');
  }

  const userIdx = post.kudosUsers.findIndex((id) => id.toString() === userId.toString());
  let hasKudos = false;

  if (userIdx > -1) {
    // Remove kudos
    post.kudosUsers.splice(userIdx, 1);
    post.kudosCount = Math.max(0, post.kudosCount - 1);
    hasKudos = false;
  } else {
    // Add kudos
    post.kudosUsers.push(userId);
    post.kudosCount += 1;
    hasKudos = true;
  }

  await post.save();
  return { hasKudos, kudosCount: post.kudosCount };
}

// ───────────────────── Teams / Guilds ─────────────────────

/**
 * Creates a new team (up to 30 members).
 */
const { hashPasscode, verifyPasscode } = require('../utils/passcode');

async function createTeam(userId, data) {
  const existing = await TeamModel.findOne({
    name: { $regex: new RegExp(`^${data.name.trim()}$`, 'i') },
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
    passcode: data.passcode ? hashPasscode(data.passcode) : null,
  });

  await TeamMemberModel.create({
    teamId: team._id,
    userId,
    role: 'LEADER',
  });

  return team;
}

/**
 * Lists public teams with member counts and rankings.
 */
async function listTeams(query = {}) {
  const { search, page = 1, limit = 20 } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(50, Math.max(1, Number(limit)));

  const filter = { isPrivate: false };
  if (search) {
    filter.name = { $regex: search.trim(), $options: 'i' };
  }

  const [teams, total] = await Promise.all([
    TeamModel.find(filter)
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
      page: Number(page),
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

  if (team.memberCount >= 30) {
    throw ApiError.badRequest('Team is at maximum capacity (30 members)');
  }

  if (team.isPrivate) {
    if (!verifyPasscode(passcode, team.passcode)) {
      throw ApiError.forbidden('Invalid team passcode');
    }
  }

  const existingMember = await TeamMemberModel.findOne({ teamId, userId });
  if (existingMember) {
    throw ApiError.badRequest('You are already a member of this team');
  }

  const member = await TeamMemberModel.create({
    teamId,
    userId,
    role: 'MEMBER',
  });

  await TeamModel.updateOne({ _id: teamId }, { $inc: { memberCount: 1 } });
  return member;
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

  await TeamMemberModel.deleteOne({ _id: member._id });
  await TeamModel.updateOne({ _id: teamId }, { $inc: { memberCount: -1 } });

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
    { upsert: true, new: true, setDefaultsOnInsert: true }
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
