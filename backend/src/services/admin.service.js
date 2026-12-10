const mongoose = require('mongoose');
const {
  getPlatformStats,
  getAuditLogs,
  resolveReport,
  exportUserDataDpdp,
  listReports,
  getSystemStatus,
} = require('./admin/adminGovernance.service');
const { UserModel, UserRoles, UserStatuses } = require('../models/user.model');
const { ProfileModel } = require('../models/profile.model');
const { clerkClient, adminClerkClient } = require('../middleware/auth.middleware');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { AuditLogModel } = require('../models/auditLog.model');
const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const { PersonalRecordModel } = require('../models/personalRecord.model');
const {
  MAX_XP,
  calculateLevelFromXp,
  calculateBloodLevelFromBlood,
  getRankForXp,
} = require('../constants/ranks.constants');
const ApiError = require('../utils/ApiError');
const { parsePagination } = require('../utils/pagination');
const { escapeRegex } = require('./exercise/exerciseSearch.helper');
const { cascadeDeleteUser, isConfiguredSuperAdminUser, isProtectedSuperAdminUser } = require('./userDeletion.service');
const config = require('../config/env');

/**
 * Searches and lists users with pagination and role/status filters.
 */
async function listUsers(query = {}) {
  const { search, role, status } = query;
  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 20,
    maxLimit: 50,
  });

  const filter = {};
  if (typeof role === 'string' && role) filter.role = role;
  if (typeof status === 'string' && status) filter.status = status;
  if (typeof search === 'string' && search.trim()) {
    const escapedSearch = escapeRegex(search.trim());
    filter.$or = [
      { email: { $regex: escapedSearch, $options: 'i' } },
      { firstName: { $regex: escapedSearch, $options: 'i' } },
      { lastName: { $regex: escapedSearch, $options: 'i' } },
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
      page: normalizedPage,
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + users.length < total,
    },
  };
}

async function assertNotLastActiveSuperAdmin(user, message) {
  if (user.role !== UserRoles.SUPER_ADMIN || typeof UserModel.countDocuments !== 'function') {
    return;
  }
  const otherActiveSuperAdmins = await UserModel.countDocuments({
    _id: { $ne: user._id },
    role: UserRoles.SUPER_ADMIN,
    status: UserStatuses.ACTIVE,
  });
  if (otherActiveSuperAdmins < 1) {
    throw ApiError.badRequest(message);
  }
}

/**
 * Admin: updates a user's role with audit log.
 */
async function updateUserRole(adminUserId, targetUserId, newRole, reason, ipAddress) {
  const user = await UserModel.findById(targetUserId);
  if (!user) throw ApiError.notFound('User not found');

  if (isConfiguredSuperAdminUser(user) && newRole !== UserRoles.SUPER_ADMIN) {
    throw ApiError.forbidden('A configured Super Admin cannot be demoted.');
  }

  if (newRole !== UserRoles.SUPER_ADMIN) {
    await assertNotLastActiveSuperAdmin(
      user,
      'Cannot demote the last active Super Admin. Promote another Super Admin first.'
    );
  }

  const beforeRole = user.role;
  user.role = newRole;
  await user.save();

  if (typeof ProfileModel.updateOne === 'function') {
    await ProfileModel.updateOne(
      { userId: targetUserId },
      { $set: { isCoach: newRole === UserRoles.COACH } }
    ).catch(() => {});
  }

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
async function updateUserStatus(adminUserId, targetUserId, newStatus, reason, ipAddress, options = {}) {
  if (String(adminUserId) === String(targetUserId)) {
    throw ApiError.badRequest('Administrators cannot update their own account status.');
  }

  const user = await UserModel.findById(targetUserId);
  if (!user) throw ApiError.notFound('User not found');

  let actorRole = options.actorRole;
  if (!actorRole && adminUserId) {
    const actor = await UserModel.findById(adminUserId);
    actorRole = actor?.role;
  }

  if (isProtectedSuperAdminUser(user) && actorRole !== UserRoles.SUPER_ADMIN) {
    throw ApiError.forbidden('Only Super Admins can update a Super Admin account status.');
  }

  if (isConfiguredSuperAdminUser(user) && newStatus !== UserStatuses.ACTIVE) {
    throw ApiError.forbidden('A configured Super Admin cannot be suspended or deactivated.');
  }

  if (newStatus !== UserStatuses.ACTIVE) {
    await assertNotLastActiveSuperAdmin(
      user,
      'Cannot suspend or deactivate the last active Super Admin.'
    );
  }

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
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      const profile = await ProfileModel.findOne({ userId: targetUserId }).session(session);
      if (!profile) throw ApiError.notFound('Athlete profile not found');

      const prevXp = profile.totalXp || 0;
      const newXp = Math.min(MAX_XP, Math.max(0, prevXp + xpDelta));
      const appliedDelta = newXp - prevXp;
      const newLevelData = calculateLevelFromXp(newXp);
      const newRank = getRankForXp(newXp);
      const isXpMaxed = newXp >= MAX_XP;
      const bloodData = calculateBloodLevelFromBlood(profile.blood || 0);

      const eventKey = `evt_ADMIN_ADJUST_${Date.now()}_${targetUserId}`;

      await ProgressionLedgerModel.create(
        [
          {
            userId: targetUserId,
            eventKey,
            sourceType: 'ADMIN_ADJUST',
            sourceId: adminUserId,
            xpDelta: appliedDelta,
            balanceSnapshot: newXp,
            bloodDelta: 0,
            bloodSnapshot: profile.blood || 0,
            metadata: { reason, requestedDelta: xpDelta, adjustedBy: adminUserId },
          },
        ],
        { session }
      );

      profile.totalXp = newXp;
      profile.currentLevel = newLevelData.level;
      profile.reaperRank = newRank.id;
      profile.isXpMaxed = isXpMaxed;
      profile.bloodLevel = isXpMaxed ? bloodData.bloodLevel : 0;
      profile.bloodRank = isXpMaxed ? bloodData.bloodRankId : 'NONE';
      await profile.save({ session });

      await AuditLogModel.create(
        [
          {
            actorId: adminUserId,
            action: 'XP_MANUAL_ADJUSTMENT',
            targetType: 'USER',
            targetId: targetUserId,
            reason,
            beforeState: { totalXp: prevXp },
            afterState: { totalXp: newXp, xpDelta: appliedDelta },
            ipAddress,
          },
        ],
        { session }
      );

      result = {
        userId: targetUserId,
        previousXp: prevXp,
        newTotalXp: newXp,
        appliedDelta,
        isXpMaxed,
        currentLevel: newLevelData.level,
        reaperRank: newRank.id,
      };
    });
  } finally {
    await session.endSession();
  }

  return result;
}

/**
 * Admin: Get detailed dossier for an athlete including performance stats.
 */
async function getUserDetails(targetUserId) {
  const [user, profile, workoutStats, prCount, recentWorkouts] = await Promise.all([
    UserModel.findById(targetUserId).lean(),
    ProfileModel.findOne({ userId: targetUserId }).lean(),
    WorkoutSessionModel.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(targetUserId), status: 'COMPLETED' } },
      { $group: { _id: null, count: { $sum: 1 }, totalTonnage: { $sum: '$totalVolumeKg' }, lastSession: { $max: '$endedAt' } } },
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
async function inviteMember(adminUserId, data, ipAddress, options = {}) {
  const { email, firstName, lastName, role = 'ATHLETE' } = data;
  if (!email) throw ApiError.badRequest('Email is required');

  if (role === UserRoles.ADMIN || role === UserRoles.SUPER_ADMIN) {
    let actorRole = options.actorRole;
    if (!actorRole && adminUserId) {
      const actor = await UserModel.findById(adminUserId);
      actorRole = actor?.role;
    }
    if (actorRole !== UserRoles.SUPER_ADMIN) {
      throw ApiError.forbidden('Only Super Admins can invite Admin or Super Admin users.');
    }
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await UserModel.findOne({ email: normalizedEmail });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const targetIsPortalAdmin = role === UserRoles.ADMIN || role === UserRoles.SUPER_ADMIN;
  const inviteClient = targetIsPortalAdmin && adminClerkClient ? adminClerkClient : clerkClient;

  // Send a real Clerk invitation so the user can authenticate
  let invitation;
  try {
    invitation = await inviteClient.invitations.createInvitation({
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

  let user;
  try {
    user = await UserModel.create({
      clerkId: syntheticClerkId,
      clerkProvider: targetIsPortalAdmin ? 'admin' : 'athlete',
      clerkInvitationId: invitationId,
      email: normalizedEmail,
      firstName: firstName?.trim() || '',
      lastName: lastName?.trim() || '',
      role,
      status: 'PENDING_INVITATION',
    });
  } catch (createErr) {
    if (inviteClient?.invitations?.revokeInvitation) {
      await inviteClient.invitations.revokeInvitation(invitationId).catch(() => {});
    }
    throw createErr;
  }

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

/**
 * Admin: Permanently deletes an account and cascades across user collections & Clerk.
 */
async function deleteUser(adminUserId, targetUserId, reason, ipAddress, options = {}) {
  if (String(adminUserId) === String(targetUserId)) {
    throw ApiError.badRequest('Administrators cannot delete their own account from the admin console.');
  }
  const targetUser = await UserModel.findById(targetUserId).select('role').lean();
  if (!targetUser) {
    throw ApiError.notFound('User not found');
  }
  if (targetUser.role === UserRoles.ADMIN || targetUser.role === UserRoles.SUPER_ADMIN) {
    let actorRole = options.actorRole;
    if (!actorRole && adminUserId) {
      const actor = await UserModel.findById(adminUserId).select('role').lean();
      actorRole = actor?.role;
    }
    if (actorRole !== UserRoles.SUPER_ADMIN) {
      throw ApiError.forbidden('Only Super Admins can delete an Admin account.');
    }
  }
  return cascadeDeleteUser(targetUserId, {
    actorId: adminUserId,
    ipAddress,
    reason: reason || 'Deleted by Admin',
    deleteClerk: true,
    allowDeleteSuperAdmin: false,
    writeAuditLog: true,
  });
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
  deleteUser,
  getAuditLogs,
  resolveReport,
  listReports,
  getSystemStatus,
  exportUserDataDpdp,
};
