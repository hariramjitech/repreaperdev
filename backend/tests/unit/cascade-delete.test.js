const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { cascadeDeleteUser } = require('../../src/services/userDeletion.service');
const {
  reconcileProfileFromLedger,
  getDailyProgressionBudget,
} = require('../../src/services/progression.service');
const { buildEnrichedProfilePayload, MAX_XP } = require('../../src/constants/ranks.constants');
const { deleteUserSchema } = require('../../src/validators/admin.validator');

const { UserModel } = require('../../src/models/user.model');
const { ProfileModel } = require('../../src/models/profile.model');
const { WorkoutSessionModel } = require('../../src/models/workoutSession.model');
const { ProgressionLedgerModel } = require('../../src/models/progressionLedger.model');
const { PersonalRecordModel } = require('../../src/models/personalRecord.model');
const { WorkoutRoutineModel } = require('../../src/models/workoutRoutine.model');
const { UserQuestProgressModel } = require('../../src/models/userQuestProgress.model');
const { NutritionLogModel } = require('../../src/models/nutritionLog.model');
const { NutritionSettingsModel } = require('../../src/models/nutritionSettings.model');
const { NotificationModel } = require('../../src/models/notification.model');
const { SocialPostModel } = require('../../src/models/socialPost.model');
const { TeamModel, TeamMemberModel } = require('../../src/models/team.model');
const { CompetitionModel } = require('../../src/models/competition.model');
const { CompetitionParticipantModel } = require('../../src/models/competitionParticipant.model');
const { CompetitionSubmissionModel } = require('../../src/models/competitionSubmission.model');
const { GuardianConsentModel } = require('../../src/models/guardianConsent.model');
const { SafetyReportModel, UserBlockModel } = require('../../src/models/safetyReport.model');
const { AuditLogModel } = require('../../src/models/auditLog.model');
const { clerkClient } = require('../../src/middleware/auth.middleware');

describe('Cascade User Deletion & Progression Reconciliation', () => {
  test('reconcileProfileFromLedger repairs drifted profile XP and stale snapshots from ledger entries', async () => {
    const origFind = ProgressionLedgerModel.find;
    const origUpdateOne = ProgressionLedgerModel.updateOne;
    const ledgerUpdates = [];
    let profileSaved = false;

    const mockProfile = {
      userId: 'u-drift',
      totalXp: 0,
      blood: 0,
      currentLevel: 1,
      reaperRank: 'TRAINEE',
      isXpMaxed: false,
      bloodLevel: 0,
      bloodRank: 'NONE',
      save: async () => {
        profileSaved = true;
      },
    };

    ProgressionLedgerModel.find = () => ({
      sort: () => ({
        lean: async () => [
          {
            _id: 'l-1',
            sourceType: 'WORKOUT_COMPLETE',
            xpDelta: 8,
            bloodDelta: 0,
            balanceSnapshot: 8,
            bloodSnapshot: 0,
            createdAt: new Date('2026-11-19T10:00:00Z'),
          },
          {
            _id: 'l-2',
            sourceType: 'REST_DAY_ADHERENCE',
            xpDelta: 5,
            bloodDelta: 0,
            balanceSnapshot: 999,
            bloodSnapshot: 0,
            createdAt: new Date('2026-11-26T10:00:00Z'),
          },
        ],
      }),
    });
    ProgressionLedgerModel.updateOne = async (filter, update) => {
      ledgerUpdates.push({ filter, update });
    };

    try {
      const reconciled = await reconcileProfileFromLedger('u-drift', { profile: mockProfile });
      assert.equal(profileSaved, true);
      assert.equal(reconciled.totalXp, 13);
      assert.equal(reconciled.currentLevel, 1);
      assert.equal(reconciled.reaperRank, 'E_RANK');
      assert.equal(ledgerUpdates.length, 1);
      assert.equal(ledgerUpdates[0].update.$set.balanceSnapshot, 13);
    } finally {
      ProgressionLedgerModel.find = origFind;
      ProgressionLedgerModel.updateOne = origUpdateOne;
    }
  });

  test('getDailyProgressionBudget scales daily caps cleanly when an intense workout was logged today', async () => {
    const origProfileFindOne = ProfileModel.findOne;
    const origLedgerFind = ProgressionLedgerModel.find;

    ProfileModel.findOne = () => ({
      select: () => ({
        lean: async () => ({ totalXp: 160, isXpMaxed: false, timezone: 'UTC' }),
      }),
    });
    ProgressionLedgerModel.find = () => ({
      sort: () => ({
        limit: () => ({
          lean: async () => [
            {
              sourceType: 'WORKOUT_COMPLETE',
              xpDelta: 160,
              bloodDelta: 0,
              createdAt: new Date(),
              metadata: { effortMultiplier: 2.0, intensityNumber: 2.0 },
            },
          ],
        }),
      }),
    });

    try {
      const budget = await getDailyProgressionBudget('u-intense', 'UTC');
      assert.equal(budget.workoutEarned, 160);
      assert.equal(budget.workoutCap, 900);
      assert.equal(budget.totalEarned, 160);
      assert.equal(budget.totalCap, 1200);
      assert.equal(budget.baseTotalCap, 850);
      assert.equal(budget.activeIntensityMultiplier, 2.0);
    } finally {
      ProfileModel.findOne = origProfileFindOne;
      ProgressionLedgerModel.find = origLedgerFind;
    }
  });

  test('buildEnrichedProfilePayload gates Blood Ascendance until MAX_XP', () => {
    const trainee = buildEnrichedProfilePayload({ totalXp: 13, blood: 500, isXpMaxed: false });
    assert.equal(trainee.totalXp, 13);
    assert.equal(trainee.reaperRank, 'E_RANK');
    assert.equal(trainee.bloodLevel, 0);
    assert.equal(trainee.bloodRank, 'NONE');
    assert.equal(trainee.bloodInfo, null);

    const reaper = buildEnrichedProfilePayload({ totalXp: MAX_XP, blood: 1200 });
    assert.equal(reaper.isXpMaxed, true);
    assert.equal(reaper.bloodLevel, 2);
    assert.equal(reaper.bloodRank, 'CRIMSON_STALKER');
  });

  test('cascadeDeleteUser blocks deleting SUPER_ADMIN and cascades all collections + Clerk for athletes', async () => {
    const origStartSession = mongoose.startSession;
    const origUserFindById = UserModel.findById;
    const origUserDeleteOne = UserModel.deleteOne;
    const origProfileDel = ProfileModel.deleteMany;
    const origWorkoutDel = WorkoutSessionModel.deleteMany;
    const origLedgerDel = ProgressionLedgerModel.deleteMany;
    const origPrDel = PersonalRecordModel.deleteMany;
    const origRoutineDel = WorkoutRoutineModel.deleteMany;
    const origQuestDel = UserQuestProgressModel.deleteMany;
    const origNutritionLogDel = NutritionLogModel.deleteMany;
    const origNutritionSettingsDel = NutritionSettingsModel.deleteMany;
    const origNotifDel = NotificationModel.deleteMany;
    const origSocialDel = SocialPostModel.deleteMany;
    const origSocialUpdate = SocialPostModel.updateMany;
    const origTeamFind = TeamModel.find;
    const origTeamDel = TeamModel.deleteMany;
    const origTeamUpdate = TeamModel.updateMany;
    const origTeamMemFind = TeamMemberModel.find;
    const origTeamMemDel = TeamMemberModel.deleteMany;
    const origCompPartFind = CompetitionParticipantModel.find;
    const origCompPartDel = CompetitionParticipantModel.deleteMany;
    const origCompUpdate = CompetitionModel.updateMany;
    const origCompSubDel = CompetitionSubmissionModel.deleteMany;
    const origGuardianDel = GuardianConsentModel.deleteMany;
    const origSafetyDel = SafetyReportModel.deleteMany;
    const origBlockDel = UserBlockModel.deleteMany;
    const origAuditCreate = AuditLogModel.create;
    const origClerkDel = clerkClient.users.deleteUser;

    const deletedTargets = [];
    const deletedClerkIds = [];

    mongoose.startSession = async () => ({
      withTransaction: async (cb) => cb(),
      endSession: async () => {},
    });

    const track = (label) => async () => {
      deletedTargets.push(label);
      return { deletedCount: 1 };
    };

    ProfileModel.deleteMany = track('profiles');
    WorkoutSessionModel.deleteMany = track('workouts');
    ProgressionLedgerModel.deleteMany = track('ledger');
    PersonalRecordModel.deleteMany = track('prs');
    WorkoutRoutineModel.deleteMany = track('routines');
    UserQuestProgressModel.deleteMany = track('quests');
    NutritionLogModel.deleteMany = track('nutritionLogs');
    NutritionSettingsModel.deleteMany = track('nutritionSettings');
    NotificationModel.deleteMany = track('notifications');
    SocialPostModel.deleteMany = track('socialPosts');
    SocialPostModel.updateMany = track('socialLikesPull');
    TeamModel.find = () => ({ lean: async () => [] });
    TeamModel.deleteMany = track('teams');
    TeamModel.updateMany = track('teamMemberCountDecr');
    TeamMemberModel.find = () => ({ lean: async () => [] });
    TeamMemberModel.deleteMany = track('teamMembers');
    CompetitionParticipantModel.find = () => ({ lean: async () => [{ competitionId: 'c-1' }] });
    CompetitionParticipantModel.deleteMany = track('compParticipants');
    CompetitionModel.updateMany = track('compCountDecr');
    CompetitionSubmissionModel.deleteMany = track('compSubmissions');
    GuardianConsentModel.deleteMany = track('guardianConsents');
    SafetyReportModel.deleteMany = track('safetyReports');
    UserBlockModel.deleteMany = track('userBlocks');
    AuditLogModel.create = async () => ({ _id: 'audit-1' });
    UserModel.deleteOne = track('user');
    clerkClient.users.deleteUser = async (id) => {
      deletedClerkIds.push(id);
    };

    try {
      UserModel.findById = () => ({
        lean: async () => ({
          _id: 'admin-1',
          clerkId: 'clerk_super',
          email: 'super@test.com',
          role: 'SUPER_ADMIN',
        }),
      });
      await assert.rejects(
        () => cascadeDeleteUser('admin-1', { actorId: 'admin-2' }),
        (err) => err.statusCode === 403
      );

      UserModel.findById = () => ({
        lean: async () => ({
          _id: 'athlete-1',
          clerkId: 'clerk_athlete_1',
          email: 'athlete@test.com',
          role: 'ATHLETE',
        }),
      });
      const res = await cascadeDeleteUser('athlete-1', { actorId: 'admin-2', reason: 'Cleanup' });
      assert.equal(res.deletedUserId, 'athlete-1');
      assert.deepEqual(deletedClerkIds, ['clerk_athlete_1']);
      assert.ok(deletedTargets.includes('profiles'));
      assert.ok(deletedTargets.includes('ledger'));
      assert.ok(deletedTargets.includes('workouts'));
      assert.ok(deletedTargets.includes('user'));
      assert.ok(deletedTargets.includes('compCountDecr'));
    } finally {
      mongoose.startSession = origStartSession;
      UserModel.findById = origUserFindById;
      UserModel.deleteOne = origUserDeleteOne;
      ProfileModel.deleteMany = origProfileDel;
      WorkoutSessionModel.deleteMany = origWorkoutDel;
      ProgressionLedgerModel.deleteMany = origLedgerDel;
      PersonalRecordModel.deleteMany = origPrDel;
      WorkoutRoutineModel.deleteMany = origRoutineDel;
      UserQuestProgressModel.deleteMany = origQuestDel;
      NutritionLogModel.deleteMany = origNutritionLogDel;
      NutritionSettingsModel.deleteMany = origNutritionSettingsDel;
      NotificationModel.deleteMany = origNotifDel;
      SocialPostModel.deleteMany = origSocialDel;
      SocialPostModel.updateMany = origSocialUpdate;
      TeamModel.find = origTeamFind;
      TeamModel.deleteMany = origTeamDel;
      TeamModel.updateMany = origTeamUpdate;
      TeamMemberModel.find = origTeamMemFind;
      TeamMemberModel.deleteMany = origTeamMemDel;
      CompetitionParticipantModel.find = origCompPartFind;
      CompetitionParticipantModel.deleteMany = origCompPartDel;
      CompetitionModel.updateMany = origCompUpdate;
      CompetitionSubmissionModel.deleteMany = origCompSubDel;
      GuardianConsentModel.deleteMany = origGuardianDel;
      SafetyReportModel.deleteMany = origSafetyDel;
      UserBlockModel.deleteMany = origBlockDel;
      AuditLogModel.create = origAuditCreate;
      clerkClient.users.deleteUser = origClerkDel;
    }
  });

  test('deleteUserSchema validates Mongo ObjectId param and optional reason', () => {
    const valid = deleteUserSchema.safeParse({
      params: { userId: '507f1f77bcf86cd799439011' },
      body: { reason: 'User requested purge' },
    });
    assert.equal(valid.success, true);

    const noBody = deleteUserSchema.safeParse({
      params: { userId: '507f1f77bcf86cd799439011' },
    });
    assert.equal(noBody.success, true);

    const invalidId = deleteUserSchema.safeParse({
      params: { userId: 'bad-id' },
    });
    assert.equal(invalidId.success, false);
  });
});
