const { UserModel } = require('../models/user.model');
const { ProfileModel } = require('../models/profile.model');
const { clerkClient } = require('../middleware/auth.middleware');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { CompetitionModel } = require('../models/competition.model');
const { SafetyReportModel } = require('../models/safetyReport.model');
const { SocialPostModel } = require('../models/socialPost.model');
const { AuditLogModel } = require('../models/auditLog.model');
const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const { PersonalRecordModel } = require('../models/personalRecord.model');
const { calculateLevelFromXp, getRankForXp } = require('../constants/ranks.constants');
const ApiError = require('../utils/ApiError');
const config = require('../config/env');

/**
 * Retrieves high-level platform analytics for Admin Dashboard.
 */
async function getPlatformStats() {
  const [
    totalUsers,
    totalWorkouts,
    totalCompetitions,
    pendingReports,
    volumeAgg,
  ] = await Promise.all([
    UserModel.countDocuments(),
    WorkoutSessionModel.countDocuments({ status: 'COMPLETED' }),
    CompetitionModel.countDocuments(),
    SafetyReportModel.countDocuments({ status: 'PENDING' }),
    WorkoutSessionModel.aggregate([
      { $match: { status: 'COMPLETED' } },
      { $group: { _id: null, totalTonnage: { $sum: '$totalVolumeKg' } } },
    ]),
  ]);

  return {
    totalUsers,
    completedWorkouts: totalWorkouts,
    totalCompetitions,
    pendingModerationReports: pendingReports,
    totalTonnageLiftedKg: volumeAgg[0]?.totalTonnage || 0,
  };
}

/**
 * Searches and lists users with pagination and role/status filters.
 */
async function listUsers(query = {}) {
  const { search, role, status, page = 1, limit = 20 } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(50, Math.max(1, Number(limit)));

  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { email: { $regex: search.trim(), $options: 'i' } },
      { firstName: { $regex: search.trim(), $options: 'i' } },
      { lastName: { $regex: search.trim(), $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    UserModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(take).lean(),
    UserModel.countDocuments(filter),
  ]);

  // Enrich with profile reaper ranks
  const userIds = users.map((u) => u._id);
  const profiles = await ProfileModel.find({ userId: { $in: userIds } }).lean();
  const profileMap = {};
  profiles.forEach((p) => {
    profileMap[p.userId.toString()] = p;
  });

  const enrichedUsers = users.map((u) => {
    const p = profileMap[u._id.toString()];
    return {
      ...u,
      profile: p
        ? {
            displayName: p.displayName,
            totalXp: p.totalXp,
            currentLevel: p.currentLevel,
            reaperRank: p.reaperRank,
          }
        : null,
    };
  });

  return {
    users: enrichedUsers,
    pagination: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + users.length < total,
    },
  };
}

/**
 * Admin: updates a user's role with audit log.
 */
async function updateUserRole(adminUserId, targetUserId, newRole, reason, ipAddress) {
  const user = await UserModel.findById(targetUserId);
  if (!user) throw ApiError.notFound('User not found');

  const isConfiguredSuperAdmin =
    config.ADMIN_CLERK_USER_IDS.includes(user.clerkId) ||
    config.SUPER_ADMIN_EMAILS.includes((user.email || '').trim().toLowerCase());
  if (isConfiguredSuperAdmin && newRole !== 'SUPER_ADMIN') {
    throw ApiError.forbidden('A configured Super Admin cannot be demoted.');
  }

  const beforeRole = user.role;
  user.role = newRole;
  await user.save();

  await AuditLogModel.create({
    actorId: adminUserId,
    action: 'USER_ROLE_UPDATED',
    targetType: 'USER',
    targetId: targetUserId,
    reason,
    beforeState: { role: beforeRole },
    afterState: { role: newRole },
    ipAddress,
  });

  return user;
}

/**
 * Admin: suspends or activates user account with audit log.
 */
async function updateUserStatus(adminUserId, targetUserId, newStatus, reason, ipAddress) {
  const user = await UserModel.findById(targetUserId);
  if (!user) throw ApiError.notFound('User not found');

  const beforeStatus = user.status;
  user.status = newStatus;
  await user.save();

  await AuditLogModel.create({
    actorId: adminUserId,
    action: 'USER_STATUS_UPDATED',
    targetType: 'USER',
    targetId: targetUserId,
    reason,
    beforeState: { status: beforeStatus },
    afterState: { status: newStatus },
    ipAddress,
  });

  return user;
}

/**
 * Admin: manual XP adjustment with immutable ledger + audit trail.
 */
async function adjustUserXp(adminUserId, targetUserId, xpDelta, reason, ipAddress) {
  const profile = await ProfileModel.findOne({ userId: targetUserId });
  if (!profile) throw ApiError.notFound('Athlete profile not found');

  const prevXp = profile.totalXp || 0;
  const newXp = Math.max(0, prevXp + xpDelta);
  const newLevelData = calculateLevelFromXp(newXp);
  const newRank = getRankForXp(newXp);

  const eventKey = `evt_ADMIN_ADJUST_${Date.now()}_${targetUserId}`;

  // 1. Write to progression ledger
  await ProgressionLedgerModel.create({
    userId: targetUserId,
    eventKey,
    sourceType: 'ADMIN_ADJUST',
    sourceId: adminUserId,
    xpDelta,
    balanceSnapshot: newXp,
    metadata: { reason, adjustedBy: adminUserId },
  });

  // 2. Update profile
  profile.totalXp = newXp;
  profile.currentLevel = newLevelData.level;
  profile.reaperRank = newRank.id;
  await profile.save();

  // 3. Record in audit trail
  await AuditLogModel.create({
    actorId: adminUserId,
    action: 'XP_MANUAL_ADJUSTMENT',
    targetType: 'USER',
    targetId: targetUserId,
    reason,
    beforeState: { totalXp: prevXp },
    afterState: { totalXp: newXp, xpDelta },
    ipAddress,
  });

  return {
    userId: targetUserId,
    previousXp: prevXp,
    newTotalXp: newXp,
    currentLevel: newLevelData.level,
    reaperRank: newRank.id,
  };
}

/**
 * Lists immutable audit logs for compliance review.
 */
async function getAuditLogs(query = {}) {
  const { action, page = 1, limit = 50 } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(100, Math.max(1, Number(limit)));

  const filter = {};
  if (action) filter.action = action;

  const [logs, total] = await Promise.all([
    AuditLogModel.find(filter)
      .populate('actorId', 'firstName lastName email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(take)
      .lean(),
    AuditLogModel.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + logs.length < total,
    },
  };
}

/**
 * Reviews a safety report and applies sanctions if appropriate.
 */
async function resolveReport(adminUserId, reportId, data, ipAddress) {
  const report = await SafetyReportModel.findById(reportId);
  if (!report) throw ApiError.notFound('Report not found');

  report.status = data.action;
  report.reviewedBy = adminUserId;
  report.actionNotes = data.actionNotes;
  await report.save();

  // If action is take down post
  if (data.action === 'ACTION_TAKEN' && data.takeDownPost && report.targetType === 'POST') {
    await SocialPostModel.updateOne({ _id: report.targetId }, { isModerated: true });
  }

  await AuditLogModel.create({
    actorId: adminUserId,
    action: data.action === 'ACTION_TAKEN' ? 'REPORT_ACTION_TAKEN' : 'REPORT_DISMISSED',
    targetType: report.targetType,
    targetId: report.targetId,
    reason: data.actionNotes,
    ipAddress,
  });

  return report;
}

/**
 * India DPDP: Export all data belonging to an athlete.
 */
async function exportUserDataDpdp(targetUserId) {
  const [user, profile, workouts, prs, ledger] = await Promise.all([
    UserModel.findById(targetUserId).lean(),
    ProfileModel.findOne({ userId: targetUserId }).lean(),
    WorkoutSessionModel.find({ userId: targetUserId }).lean(),
    PersonalRecordModel.find({ userId: targetUserId }).lean(),
    ProgressionLedgerModel.find({ userId: targetUserId }).lean(),
  ]);

  return {
    complianceNotice: 'India DPDP Act Statutory Data Export',
    exportedAt: new Date().toISOString(),
    account: user,
    profile,
    workouts,
    personalRecords: prs,
    progressionLedger: ledger,
  };
}

/**
 * Lists safety/moderation reports with pagination and filter by status.
 */
async function listReports(query = {}) {
  const { status, page = 1, limit = 20 } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(50, Math.max(1, Number(limit)));

  const filter = {};
  if (status) filter.status = status;

  const [reports, total] = await Promise.all([
    SafetyReportModel.find(filter)
      .populate('reporterUserId', 'firstName lastName email')
      .populate('reviewedBy', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(take)
      .lean(),
    SafetyReportModel.countDocuments(filter),
  ]);

  return {
    reports,
    pagination: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + reports.length < total,
    },
  };
}

/**
 * Retrieves comprehensive system runtime and database diagnostic information.
 */
async function getSystemStatus() {
  const mongoose = require('mongoose');
  let collectionStats = {};
  if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
    try {
      const collections = await mongoose.connection.db.listCollections().toArray();
      for (const c of collections) {
        collectionStats[c.name] = await mongoose.connection.collection(c.name).countDocuments();
      }
    } catch (err) {
      console.warn('System status collection check warning:', err.message);
    }
  }

  const memory = process.memoryUsage();

  return {
    uptime: Math.floor(process.uptime()),
    nodeVersion: process.version,
    memoryUsage: {
      rssMb: Math.round(memory.rss / 1024 / 1024),
      heapTotalMb: Math.round(memory.heapTotal / 1024 / 1024),
      heapUsedMb: Math.round(memory.heapUsed / 1024 / 1024),
    },
    database: {
      status: mongoose.connection.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED',
      host: mongoose.connection.host || 'Atlas Cluster',
      name: mongoose.connection.name || 'repreaper',
    },
    collections: collectionStats,
  };
}

/**
 * Admin: Get detailed dossier for an athlete including performance stats.
 */
async function getUserDetails(targetUserId) {
  const mongoose = require('mongoose');
  const [user, profile, workoutStats, prCount, recentWorkouts] = await Promise.all([
    UserModel.findById(targetUserId).lean(),
    ProfileModel.findOne({ userId: targetUserId }).lean(),
    WorkoutSessionModel.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(targetUserId), status: 'COMPLETED' } },
      { $group: { _id: null, count: { $sum: 1 }, totalTonnage: { $sum: '$totalVolumeKg' }, lastSession: { $max: '$completedAt' } } },
    ]),
    PersonalRecordModel.countDocuments({ userId: targetUserId }),
    WorkoutSessionModel.find({ userId: targetUserId, status: 'COMPLETED' })
      .sort({ endedAt: -1 })
      .limit(5)
      .select('title totalVolumeKg durationSeconds xpAwarded bloodAwarded effortMultiplier intensityNumber endedAt')
      .lean(),
  ]);

  if (!user) throw ApiError.notFound('User not found');

  return {
    user,
    profile,
    performance: {
      completedWorkouts: workoutStats[0]?.count || 0,
      totalTonnageKg: workoutStats[0]?.totalTonnage || 0,
      lastSessionAt: workoutStats[0]?.lastSession || null,
      personalRecordsCount: prCount,
    },
    recentWorkouts: recentWorkouts || [],
  };
}

/**
 * Admin: Send a Clerk invitation email and create a pending invitation record.
 */
async function inviteMember(adminUserId, data, ipAddress) {
  const { email, firstName, lastName, role = 'ATHLETE' } = data;
  if (!email) throw ApiError.badRequest('Email is required');

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await UserModel.findOne({ email: normalizedEmail });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  // Send a real Clerk invitation so the user can authenticate
  let invitation;
  try {
    invitation = await clerkClient.invitations.createInvitation({
      emailAddress: normalizedEmail,
      redirectUrl: config.CLERK_INVITATION_REDIRECT_URL || undefined,
      publicMetadata: { role, invitedBy: adminUserId?.toString() },
    });
  } catch (clerkErr) {
    throw ApiError.badRequest(
      `Failed to send Clerk invitation: ${clerkErr.message || clerkErr}`
    );
  }

  const invitationId = invitation.id;
  const syntheticClerkId = `inv_${invitationId}`;

  const user = await UserModel.create({
    clerkId: syntheticClerkId,
    clerkInvitationId: invitationId,
    email: normalizedEmail,
    firstName: firstName?.trim() || '',
    lastName: lastName?.trim() || '',
    role,
    status: 'PENDING_INVITATION',
  });

  await AuditLogModel.create({
    actorId: adminUserId,
    action: 'MEMBER_INVITATION_SENT',
    targetType: 'USER',
    targetId: user._id,
    reason: 'Invitation sent by Admin',
    afterState: { email: user.email, role: user.role, clerkInvitationId: invitationId },
    ipAddress,
  });

  return { user, invitationId };
}

/**
 * Lists all users with PENDING_INVITATION status (not yet signed in).
 */
async function listPendingInvitations() {
  const invitations = await UserModel.find({ status: 'PENDING_INVITATION' })
    .sort({ createdAt: -1 })
    .lean();
  return { invitations, total: invitations.length };
}

module.exports = {
  getPlatformStats,
  listUsers,
  getUserDetails,
  inviteMember,
  listPendingInvitations,
  updateUserRole,
  updateUserStatus,
  adjustUserXp,
  getAuditLogs,
  resolveReport,
  listReports,
  getSystemStatus,
  exportUserDataDpdp,
};
