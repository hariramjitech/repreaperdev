const mongoose = require('mongoose');
const { UserModel, UserRoles } = require('../models/user.model');
const { ProfileModel } = require('../models/profile.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { ProgressionLedgerModel } = require('../models/progressionLedger.model');
const { PersonalRecordModel } = require('../models/personalRecord.model');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const { UserQuestProgressModel } = require('../models/userQuestProgress.model');
const { NutritionLogModel } = require('../models/nutritionLog.model');
const { NutritionSettingsModel } = require('../models/nutritionSettings.model');
const { NotificationModel } = require('../models/notification.model');
const { SocialPostModel } = require('../models/socialPost.model');
const { TeamModel, TeamMemberModel } = require('../models/team.model');
const { CompetitionModel } = require('../models/competition.model');
const { CompetitionParticipantModel } = require('../models/competitionParticipant.model');
const { CompetitionSubmissionModel } = require('../models/competitionSubmission.model');
const { GuardianConsentModel } = require('../models/guardianConsent.model');
const { SafetyReportModel, UserBlockModel } = require('../models/safetyReport.model');
const { AuditLogModel } = require('../models/auditLog.model');
const {
  clerkClient,
  adminClerkClient,
  isConfiguredSuperAdmin,
} = require('../middleware/auth.middleware');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');

function isConfiguredSuperAdminUser(user) {
  if (!user) return false;
  if (isConfiguredSuperAdmin(user.clerkId, user.email)) return true;
  const identities = Array.isArray(user.clerkIdentities) ? user.clerkIdentities : [];
  return identities.some((id) => isConfiguredSuperAdmin(id.clerkId, user.email));
}

function isProtectedSuperAdminUser(user) {
  if (!user) return false;
  if (user.role === UserRoles.SUPER_ADMIN) return true;
  return isConfiguredSuperAdminUser(user);
}

function collectClerkUserIds(user) {
  const ids = new Set();
  if (user.clerkId && !String(user.clerkId).startsWith('inv_')) {
    ids.add(user.clerkId);
  }
  const identities = Array.isArray(user.clerkIdentities) ? user.clerkIdentities : [];
  for (const ident of identities) {
    if (ident?.clerkId && !String(ident.clerkId).startsWith('inv_')) {
      ids.add(ident.clerkId);
    }
  }
  return [...ids];
}

async function deleteUserDocumentsInTransaction(userId, session) {
  const txOpts = session ? { session } : undefined;
  const bind = (q) => (session && q && typeof q.session === 'function' ? q.session(session) : q);

  const ledTeamsQuery = bind(TeamModel.find({ leaderId: userId }));
  const ledTeams = ledTeamsQuery && typeof ledTeamsQuery.lean === 'function'
    ? await ledTeamsQuery.lean()
    : (Array.isArray(ledTeamsQuery) ? ledTeamsQuery : []);
  const ledTeamIds = ledTeams.map((t) => t._id).filter(Boolean);

  if (ledTeamIds.length > 0) {
    await TeamMemberModel.deleteMany({ teamId: { $in: ledTeamIds } }, txOpts);
    await TeamModel.deleteMany({ _id: { $in: ledTeamIds } }, txOpts);
  }

  const memberLinksQuery = bind(TeamMemberModel.find({ userId }));
  const memberLinks = memberLinksQuery && typeof memberLinksQuery.lean === 'function'
    ? await memberLinksQuery.lean()
    : (Array.isArray(memberLinksQuery) ? memberLinksQuery : []);
  const otherTeamIds = memberLinks
    .map((m) => m.teamId)
    .filter((tid) => tid && !ledTeamIds.some((lt) => String(lt) === String(tid)));

  if (otherTeamIds.length > 0) {
    await TeamModel.updateMany(
      { _id: { $in: otherTeamIds }, memberCount: { $gt: 0 } },
      { $inc: { memberCount: -1 } },
      txOpts
    );
  }
  await TeamMemberModel.deleteMany({ userId }, txOpts);

  const participantQuery = bind(CompetitionParticipantModel.find({ userId }));
  const participations = participantQuery && typeof participantQuery.lean === 'function'
    ? await participantQuery.lean()
    : (Array.isArray(participantQuery) ? participantQuery : []);
  const competitionIds = participations.map((p) => p.competitionId).filter(Boolean);
  if (competitionIds.length > 0) {
    await CompetitionModel.updateMany(
      { _id: { $in: competitionIds }, participantsCount: { $gt: 0 } },
      { $inc: { participantsCount: -1 } },
      txOpts
    );
  }
  await CompetitionParticipantModel.deleteMany({ userId }, txOpts);
  await CompetitionSubmissionModel.deleteMany({ userId }, txOpts);

  if (mongoose.isValidObjectId(userId) && mongoose.connection.readyState === 1 && typeof CompetitionModel.find === 'function') {
    const orgQuery = bind(CompetitionModel.find({ organizerId: userId }));
    const orgComps = orgQuery && typeof orgQuery.lean === 'function'
      ? await orgQuery.lean()
      : (Array.isArray(orgQuery) ? orgQuery : []);
    const orgCompIds = orgComps.map((c) => c._id).filter(Boolean);
    if (orgCompIds.length > 0) {
      await Promise.all([
        CompetitionParticipantModel.deleteMany({ competitionId: { $in: orgCompIds } }, txOpts),
        CompetitionSubmissionModel.deleteMany({ competitionId: { $in: orgCompIds } }, txOpts),
        CompetitionModel.deleteMany({ _id: { $in: orgCompIds } }, txOpts),
      ]);
    }
  }

  await Promise.all([
    ProfileModel.deleteMany({ userId }, txOpts),
    WorkoutSessionModel.deleteMany({ userId }, txOpts),
    ProgressionLedgerModel.deleteMany({ userId }, txOpts),
    PersonalRecordModel.deleteMany({ userId }, txOpts),
    WorkoutRoutineModel.deleteMany({ userId, isTemplate: { $ne: true } }, txOpts),
    UserQuestProgressModel.deleteMany({ userId }, txOpts),
    NutritionLogModel.deleteMany({ userId }, txOpts),
    NutritionSettingsModel.deleteMany({ userId }, txOpts),
    NotificationModel.deleteMany({ userId }, txOpts),
    SocialPostModel.deleteMany({ userId }, txOpts),
    SocialPostModel.updateMany(
      { kudosUsers: userId },
      { $pull: { kudosUsers: userId }, $inc: { kudosCount: -1 } },
      txOpts
    ),
    GuardianConsentModel.deleteMany({ minorUserId: userId }, txOpts),
    SafetyReportModel.deleteMany({ reporterUserId: userId }, txOpts),
    UserBlockModel.deleteMany({ $or: [{ userId }, { targetUserId: userId }] }, txOpts),
  ]);

  await UserModel.deleteOne({ _id: userId }, txOpts);
}

async function deleteClerkIdentitiesForUser(user) {
  const results = { deletedClerkIds: [], revokedInvitations: [], warnings: [] };
  const clients = [clerkClient];
  if (adminClerkClient && adminClerkClient !== clerkClient) {
    clients.push(adminClerkClient);
  }

  if (user.clerkInvitationId) {
    const inviteClient = user.clerkProvider === 'admin' && adminClerkClient ? adminClerkClient : clerkClient;
    if (inviteClient?.invitations?.revokeInvitation) {
      try {
        await inviteClient.invitations.revokeInvitation(user.clerkInvitationId);
        results.revokedInvitations.push(user.clerkInvitationId);
      } catch (err) {
        results.warnings.push(`Invitation revoke ${user.clerkInvitationId}: ${err.message}`);
      }
    }
  }

  for (const clerkUserId of collectClerkUserIds(user)) {
    for (const client of clients) {
      if (!client?.users?.deleteUser) continue;
      try {
        await client.users.deleteUser(clerkUserId);
        results.deletedClerkIds.push(clerkUserId);
      } catch (err) {
        if (err?.status !== 404 && err?.clerkError?.status !== 404) {
          results.warnings.push(`Clerk delete ${clerkUserId}: ${err.message}`);
        }
      }
    }
  }

  return results;
}

/**
 * Permanently deletes a user and cascades across all user-owned collections.
 */
async function cascadeDeleteUser(
  targetUserId,
  {
    actorId = null,
    ipAddress = null,
    reason = 'Account permanent deletion',
    deleteClerk = true,
    allowDeleteSuperAdmin = false,
    writeAuditLog = true,
  } = {}
) {
  const userQuery = UserModel.findById(targetUserId);
  const user = userQuery && typeof userQuery.lean === 'function' ? await userQuery.lean() : await userQuery;
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  if (!allowDeleteSuperAdmin && isProtectedSuperAdminUser(user)) {
    throw ApiError.forbidden('Super Admin accounts cannot be deleted through standard deletion.');
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await deleteUserDocumentsInTransaction(user._id, session);
      if (writeAuditLog && actorId && String(actorId) !== String(user._id)) {
        await AuditLogModel.create(
          [
            {
              actorId,
              action: 'USER_DELETED',
              targetType: 'USER',
              targetId: user._id,
              reason,
              beforeState: {
                email: user.email || null,
                role: user.role,
                clerkId: user.clerkId,
              },
              afterState: { deleted: true },
              ipAddress,
            },
          ],
          { session }
        );
      }
    });
  } finally {
    await session.endSession();
  }

  const clerkSummary = deleteClerk ? await deleteClerkIdentitiesForUser(user) : { deletedClerkIds: [], revokedInvitations: [], warnings: [] };

  return {
    deletedUserId: user._id,
    email: user.email || null,
    role: user.role,
    clerk: clerkSummary,
  };
}

/**
 * Deletes athlete/non-admin users (or all users when includeAdmins=true) and sweeps
 * stale user-owned records while preserving seeded exercises, foods, and template routines.
 */
async function purgeAllUsers({
  includeAdmins = false,
  deleteClerk = true,
  dryRun = false,
} = {}) {
  const users = await UserModel.find({}).lean();
  const keptUsers = [];
  const targetUsers = [];

  for (const user of users) {
    if (!includeAdmins && isProtectedSuperAdminUser(user)) {
      keptUsers.push(user);
    } else {
      targetUsers.push(user);
    }
  }

  const summary = {
    dryRun,
    includeAdmins,
    mongoUsersTargeted: targetUsers.length,
    mongoUsersKept: keptUsers.length,
    mongoUsersDeleted: 0,
    orphanCleanupCounts: {},
    clerkUsersDeleted: 0,
    clerkUsersKept: 0,
    clerkInvitationsRevoked: 0,
    warnings: [],
  };

  if (!dryRun) {
    for (const user of targetUsers) {
      await cascadeDeleteUser(user._id, {
        deleteClerk: false,
        allowDeleteSuperAdmin: includeAdmins,
        writeAuditLog: false,
      });
      summary.mongoUsersDeleted += 1;
    }

    const keptIds = keptUsers.map((u) => u._id);
    const keepFilter = keptIds.length > 0 ? { userId: { $nin: keptIds } } : {};

    const orphanDeletes = [
      ['profiles', ProfileModel.deleteMany(keepFilter)],
      ['workouts', WorkoutSessionModel.deleteMany(keepFilter)],
      ['progressionLedgers', ProgressionLedgerModel.deleteMany(keepFilter)],
      ['personalRecords', PersonalRecordModel.deleteMany(keepFilter)],
      ['customRoutines', WorkoutRoutineModel.deleteMany({ isTemplate: { $ne: true }, ...keepFilter })],
      ['questProgress', UserQuestProgressModel.deleteMany(keepFilter)],
      ['nutritionLogs', NutritionLogModel.deleteMany(keepFilter)],
      ['nutritionSettings', NutritionSettingsModel.deleteMany(keepFilter)],
      ['notifications', NotificationModel.deleteMany(keepFilter)],
      ['socialPosts', SocialPostModel.deleteMany(keepFilter)],
      ['teamMembers', TeamMemberModel.deleteMany(keepFilter)],
      ['teams', TeamModel.deleteMany(keptIds.length > 0 ? { leaderId: { $nin: keptIds } } : {})],
      ['competitionParticipants', CompetitionParticipantModel.deleteMany(keepFilter)],
      ['competitionSubmissions', CompetitionSubmissionModel.deleteMany(keepFilter)],
      ['competitions', CompetitionModel.deleteMany(keptIds.length > 0 ? { organizerId: { $nin: keptIds } } : {})],
      ['guardianConsents', GuardianConsentModel.deleteMany(keptIds.length > 0 ? { minorUserId: { $nin: keptIds } } : {})],
      ['safetyReports', SafetyReportModel.deleteMany(keptIds.length > 0 ? { reporterUserId: { $nin: keptIds } } : {})],
      ['userBlocks', UserBlockModel.deleteMany(keptIds.length > 0 ? { userId: { $nin: keptIds }, targetUserId: { $nin: keptIds } } : {})],
    ];

    const results = await Promise.all(orphanDeletes.map(async ([key, promise]) => [key, await promise]));
    for (const [key, res] of results) {
      summary.orphanCleanupCounts[key] = res?.deletedCount || 0;
    }
  }

  if (deleteClerk && clerkClient?.users?.getUserList) {
    const protectedEmails = new Set([
      ...(config.SUPER_ADMIN_EMAILS || []),
      ...keptUsers.map((u) => (u.email || '').trim().toLowerCase()).filter(Boolean),
    ]);
    const protectedClerkIds = new Set([
      ...(config.ADMIN_CLERK_USER_IDS || []),
      ...keptUsers.flatMap((u) => collectClerkUserIds(u)),
    ]);

    let offset = 0;
    const limit = 100;
    while (true) {
      const page = await clerkClient.users.getUserList({ limit, offset });
      const batch = Array.isArray(page) ? page : page?.data || [];
      if (batch.length === 0) break;

      for (const clerkUser of batch) {
        const emails = (clerkUser.emailAddresses || [])
          .map((e) => (e.emailAddress || '').trim().toLowerCase())
          .filter(Boolean);
        const isProtected =
          !includeAdmins &&
          (protectedClerkIds.has(clerkUser.id) ||
            clerkUser.publicMetadata?.role === 'SUPER_ADMIN' ||
            emails.some((email) => protectedEmails.has(email)));

        if (isProtected) {
          summary.clerkUsersKept += 1;
          continue;
        }

        if (!dryRun) {
          try {
            await clerkClient.users.deleteUser(clerkUser.id);
            summary.clerkUsersDeleted += 1;
          } catch (err) {
            summary.warnings.push(`Clerk user ${clerkUser.id}: ${err.message}`);
          }
        } else {
          summary.clerkUsersDeleted += 1;
        }
      }

      if (batch.length < limit) break;
      offset += limit;
    }

    if (clerkClient.invitations?.getInvitationList && !dryRun) {
      try {
        const invPage = await clerkClient.invitations.getInvitationList({ status: 'pending' });
        const invs = Array.isArray(invPage) ? invPage : invPage?.data || [];
        for (const inv of invs) {
          const email = (inv.emailAddress || '').trim().toLowerCase();
          if (!includeAdmins && protectedEmails.has(email)) continue;
          try {
            await clerkClient.invitations.revokeInvitation(inv.id);
            summary.clerkInvitationsRevoked += 1;
          } catch (err) {
            summary.warnings.push(`Clerk invitation ${inv.id}: ${err.message}`);
          }
        }
      } catch (err) {
        summary.warnings.push(`Clerk invitations scan: ${err.message}`);
      }
    }
  }

  return summary;
}

/**
 * Checks whether all Clerk identities for a MongoDB user have been deleted from Clerk.
 * Returns true only when Clerk explicitly responds 404 for every non-invitation Clerk ID.
 */
async function isClerkUserDeleted(user) {
  const clerkIds = collectClerkUserIds(user);
  if (clerkIds.length === 0) return false;

  const clients = [clerkClient];
  if (adminClerkClient && adminClerkClient !== clerkClient) {
    clients.push(adminClerkClient);
  }
  const activeClients = clients.filter((c) => Boolean(c?.users?.getUser));
  if (activeClients.length === 0) return false;

  for (const clerkUserId of clerkIds) {
    let foundInAnyApp = false;
    let sawNon404Error = false;

    for (const client of activeClients) {
      try {
        await client.users.getUser(clerkUserId);
        foundInAnyApp = true;
        break;
      } catch (err) {
        if (err?.status !== 404 && err?.clerkError?.status !== 404) {
          sawNon404Error = true;
        }
      }
    }

    if (foundInAnyApp || sawNon404Error) {
      return false;
    }
  }

  return true;
}

/**
 * Deletes a user and all related documents when notified of a Clerk deletion.
 */
async function cascadeDeleteByClerkId(clerkUserId, options = {}) {
  if (!clerkUserId) {
    return { deleted: false, reason: 'Missing Clerk user ID' };
  }

  const user = await UserModel.findOne({
    $or: [
      { clerkId: clerkUserId },
      { 'clerkIdentities.clerkId': clerkUserId },
    ],
  }).lean();

  if (!user) {
    return { deleted: false, clerkUserId, reason: 'User not found in database' };
  }

  const result = await cascadeDeleteUser(user._id, {
    deleteClerk: false,
    allowDeleteSuperAdmin: true,
    writeAuditLog: false,
    reason: 'Clerk user.deleted webhook',
    ...options,
  });

  return { deleted: true, clerkUserId, ...result };
}

module.exports = {
  isConfiguredSuperAdminUser,
  isProtectedSuperAdminUser,
  collectClerkUserIds,
  deleteUserDocumentsInTransaction,
  cascadeDeleteUser,
  cascadeDeleteByClerkId,
  isClerkUserDeleted,
  purgeAllUsers,
};
