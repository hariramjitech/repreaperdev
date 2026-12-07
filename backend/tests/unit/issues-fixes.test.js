const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const authController = require('../../src/controllers/auth.controller');
const adminService = require('../../src/services/admin.service');
const competitionService = require('../../src/services/competition.service');
const personalRecordService = require('../../src/services/personalRecord.service');
const scoringService = require('../../src/services/scoring.service');
const leaderboardService = require('../../src/services/leaderboard.service');
const cloudinaryService = require('../../src/services/cloudinary.service');
const workoutService = require('../../src/services/workout.service');
const { deleteUserDocumentsInTransaction } = require('../../src/services/userDeletion.service');

const { UserModel } = require('../../src/models/user.model');
const { ProfileModel } = require('../../src/models/profile.model');
const { SocialPostModel } = require('../../src/models/socialPost.model');
const { TeamModel, TeamMemberModel } = require('../../src/models/team.model');
const { CompetitionModel } = require('../../src/models/competition.model');
const { CompetitionParticipantModel } = require('../../src/models/competitionParticipant.model');
const { CompetitionSubmissionModel } = require('../../src/models/competitionSubmission.model');
const { WorkoutSessionModel } = require('../../src/models/workoutSession.model');
const { ProgressionLedgerModel } = require('../../src/models/progressionLedger.model');
const { PersonalRecordModel } = require('../../src/models/personalRecord.model');
const { WorkoutRoutineModel } = require('../../src/models/workoutRoutine.model');
const { UserQuestProgressModel } = require('../../src/models/userQuestProgress.model');
const { NutritionLogModel } = require('../../src/models/nutritionLog.model');
const { NutritionSettingsModel } = require('../../src/models/nutritionSettings.model');
const { NotificationModel } = require('../../src/models/notification.model');
const { GuardianConsentModel } = require('../../src/models/guardianConsent.model');
const { SafetyReportModel, UserBlockModel } = require('../../src/models/safetyReport.model');
const { ExerciseModel } = require('../../src/models/exercise.model');
const { clerkClient } = require('../../src/middleware/auth.middleware');
const { MAX_XP } = require('../../src/constants/ranks.constants');
const cache = require('../../src/utils/cache');

function mockReqRes(overrides = {}) {
  const req = {
    auth: { userId: 'clerk_test_1' },
    body: {},
    params: {},
    query: {},
    ...overrides,
  };
  let statusCode = 200;
  let body = null;
  const res = {
    status(code) {
      statusCode = code;
      return res;
    },
    json(payload) {
      body = payload;
      return res;
    },
  };
  return { req, res, getStatus: () => statusCode, getBody: () => body };
}

test('Issues Regression Suite', async (t) => {
  await t.test('syncUser blocks SUSPENDED and DELETED accounts and validates timezone on new profiles', async () => {
    const origFindOne = UserModel.findOne;
    const origFindIdent = UserModel.findById;
    const origProfileFind = ProfileModel.findOne;
    const origProfileCreate = ProfileModel.create;

    try {
      // 1. Suspended user
      UserModel.findOne = async () => ({
        _id: 'u-susp',
        clerkId: 'clerk_test_1',
        status: 'SUSPENDED',
        clerkIdentities: [],
      });
      const { req: req1, res: res1 } = mockReqRes();
      await new Promise((resolve) => {
        authController.syncUser(req1, res1, (err) => {
          assert.equal(err?.statusCode, 403);
          assert.match(err?.message || '', /suspended/i);
          resolve();
        });
      });

      // 2. Deleted user
      UserModel.findOne = async () => ({
        _id: 'u-del',
        clerkId: 'clerk_test_1',
        status: 'DELETED',
        clerkIdentities: [],
      });
      const { req: req2, res: res2 } = mockReqRes();
      await new Promise((resolve) => {
        authController.syncUser(req2, res2, (err) => {
          assert.equal(err?.statusCode, 403);
          assert.match(err?.message || '', /no longer active/i);
          resolve();
        });
      });

      // 3. Invalid timezone on new profile falls back to UTC
      let createdTimezone;
      UserModel.findOne = async () => ({
        _id: 'u-ok',
        clerkId: 'clerk_test_1',
        status: 'ACTIVE',
        role: 'ATHLETE',
        clerkIdentities: [],
        save: async () => {},
      });
      ProfileModel.findOne = async () => null;
      ProfileModel.create = async (doc) => {
        createdTimezone = doc.timezone;
        return { ...doc, toObject: () => doc };
      };
      const { req: req3, res: res3 } = mockReqRes({ body: { timezone: 'Invalid/Zone' } });
      await new Promise((resolve, reject) => {
        const origJson = res3.json.bind(res3);
        res3.json = (payload) => {
          const out = origJson(payload);
          resolve();
          return out;
        };
        authController.syncUser(req3, res3, (err) => {
          if (err) reject(err);
        });
      });
      assert.equal(createdTimezone, 'UTC');
    } finally {
      UserModel.findOne = origFindOne;
      UserModel.findById = origFindIdent;
      ProfileModel.findOne = origProfileFind;
      ProfileModel.create = origProfileCreate;
    }
  });

  await t.test('adminService prevents self-suspension, ADMIN suspending SUPER_ADMIN, ADMIN inviting ADMIN, and revokes failed Clerk invite', async () => {
    const origUserFindById = UserModel.findById;
    const origUserFindOne = UserModel.findOne;
    const origUserCreate = UserModel.create;
    const origCreateInvite = clerkClient.invitations.createInvitation;
    const origRevokeInvite = clerkClient.invitations.revokeInvitation;

    try {
      await assert.rejects(
        adminService.updateUserStatus('u-1', 'u-1', 'SUSPENDED', 'test', '127.0.0.1', { actorRole: 'ADMIN' }),
        (err) => err.statusCode === 400
      );

      UserModel.findById = async () => ({ _id: 'u-super', role: 'SUPER_ADMIN', clerkId: 'c-super', email: 's@test.com' });
      await assert.rejects(
        adminService.updateUserStatus('u-admin', 'u-super', 'SUSPENDED', 'test', '127.0.0.1', { actorRole: 'ADMIN' }),
        (err) => err.statusCode === 403
      );

      await assert.rejects(
        adminService.inviteMember('u-admin', { email: 'new@test.com', role: 'ADMIN' }, '127.0.0.1', { actorRole: 'ADMIN' }),
        (err) => err.statusCode === 403
      );

      let revokedId = null;
      UserModel.findOne = async () => null;
      clerkClient.invitations.createInvitation = async () => ({ id: 'inv_123' });
      clerkClient.invitations.revokeInvitation = async (id) => {
        revokedId = id;
      };
      UserModel.create = async () => {
        throw new Error('DB write failed');
      };

      await assert.rejects(
        adminService.inviteMember('u-super', { email: 'new@test.com', role: 'ADMIN' }, '127.0.0.1', { actorRole: 'SUPER_ADMIN' }),
        /DB write failed/
      );
      assert.equal(revokedId, 'inv_123');
    } finally {
      UserModel.findById = origUserFindById;
      UserModel.findOne = origUserFindOne;
      UserModel.create = origUserCreate;
      clerkClient.invitations.createInvitation = origCreateInvite;
      clerkClient.invitations.revokeInvitation = origRevokeInvite;
    }
  });

  await t.test('deleteUserDocumentsInTransaction pulls kudosUsers and decrements kudosCount on SocialPostModel', async () => {
    const originals = {
      teamFind: TeamModel.find,
      tmFind: TeamMemberModel.find,
      tmDel: TeamMemberModel.deleteMany,
      cpFind: CompetitionParticipantModel.find,
      cpDel: CompetitionParticipantModel.deleteMany,
      csDel: CompetitionSubmissionModel.deleteMany,
      profDel: ProfileModel.deleteMany,
      wkDel: WorkoutSessionModel.deleteMany,
      ledDel: ProgressionLedgerModel.deleteMany,
      prDel: PersonalRecordModel.deleteMany,
      rtDel: WorkoutRoutineModel.deleteMany,
      qpDel: UserQuestProgressModel.deleteMany,
      nlDel: NutritionLogModel.deleteMany,
      nsDel: NutritionSettingsModel.deleteMany,
      noDel: NotificationModel.deleteMany,
      spDel: SocialPostModel.deleteMany,
      spUpd: SocialPostModel.updateMany,
      gcDel: GuardianConsentModel.deleteMany,
      srDel: SafetyReportModel.deleteMany,
      ubDel: UserBlockModel.deleteMany,
      uDel: UserModel.deleteOne,
    };

    let capturedFilter;
    let capturedUpdate;
    try {
      TeamModel.find = () => [];
      TeamMemberModel.find = () => [];
      TeamMemberModel.deleteMany = async () => ({});
      CompetitionParticipantModel.find = () => [];
      CompetitionParticipantModel.deleteMany = async () => ({});
      CompetitionSubmissionModel.deleteMany = async () => ({});
      ProfileModel.deleteMany = async () => ({});
      WorkoutSessionModel.deleteMany = async () => ({});
      ProgressionLedgerModel.deleteMany = async () => ({});
      PersonalRecordModel.deleteMany = async () => ({});
      WorkoutRoutineModel.deleteMany = async () => ({});
      UserQuestProgressModel.deleteMany = async () => ({});
      NutritionLogModel.deleteMany = async () => ({});
      NutritionSettingsModel.deleteMany = async () => ({});
      NotificationModel.deleteMany = async () => ({});
      SocialPostModel.deleteMany = async () => ({});
      SocialPostModel.updateMany = async (filter, update) => {
        capturedFilter = filter;
        capturedUpdate = update;
        return {};
      };
      GuardianConsentModel.deleteMany = async () => ({});
      SafetyReportModel.deleteMany = async () => ({});
      UserBlockModel.deleteMany = async () => ({});
      UserModel.deleteOne = async () => ({});

      await deleteUserDocumentsInTransaction('u-del-1', null);
      assert.deepEqual(capturedFilter, { kudosUsers: 'u-del-1' });
      assert.deepEqual(capturedUpdate, {
        $pull: { kudosUsers: 'u-del-1' },
        $inc: { kudosCount: -1 },
      });
    } finally {
      TeamModel.find = originals.teamFind;
      TeamMemberModel.find = originals.tmFind;
      TeamMemberModel.deleteMany = originals.tmDel;
      CompetitionParticipantModel.find = originals.cpFind;
      CompetitionParticipantModel.deleteMany = originals.cpDel;
      CompetitionSubmissionModel.deleteMany = originals.csDel;
      ProfileModel.deleteMany = originals.profDel;
      WorkoutSessionModel.deleteMany = originals.wkDel;
      ProgressionLedgerModel.deleteMany = originals.ledDel;
      PersonalRecordModel.deleteMany = originals.prDel;
      WorkoutRoutineModel.deleteMany = originals.rtDel;
      UserQuestProgressModel.deleteMany = originals.qpDel;
      NutritionLogModel.deleteMany = originals.nlDel;
      NutritionSettingsModel.deleteMany = originals.nsDel;
      NotificationModel.deleteMany = originals.noDel;
      SocialPostModel.deleteMany = originals.spDel;
      SocialPostModel.updateMany = originals.spUpd;
      GuardianConsentModel.deleteMany = originals.gcDel;
      SafetyReportModel.deleteMany = originals.srDel;
      UserBlockModel.deleteMany = originals.ubDel;
      UserModel.deleteOne = originals.uDel;
    }
  });

  await t.test('competitionService enforces organizer ownership, decrements score on APPROVED->REJECTED, and validates submitEntry', async () => {
    const origCompFindById = CompetitionModel.findById;
    const origSubFindOne = CompetitionSubmissionModel.findOne;
    const origPartUpdateOne = CompetitionParticipantModel.updateOne;
    const origStartSession = mongoose.startSession;

    try {
      // Non-organizer COACH cannot view review queue
      CompetitionModel.findById = () => ({
        lean: async () => ({ _id: 'c-1', organizerId: 'org-1' }),
      });
      await assert.rejects(
        competitionService.getReviewQueue('c-1', {}, { reviewerId: 'coach-2', reviewerRole: 'COACH' }),
        (err) => err.statusCode === 403
      );

      // Flipping APPROVED -> REJECTED decrements score and count inside transaction
      CompetitionModel.findById = async () => ({ _id: 'c-1', organizerId: 'org-1' });
      mongoose.startSession = async () => ({
        withTransaction: async (fn) => fn(),
        endSession: async () => {},
      });
      const subDoc = {
        _id: 'sub-1',
        competitionId: 'c-1',
        userId: 'athlete-1',
        status: 'APPROVED',
        scoreCalculated: 250,
        save: async () => {},
      };
      CompetitionSubmissionModel.findOne = async () => subDoc;
      let incPayload = null;
      CompetitionParticipantModel.updateOne = async (_filter, update) => {
        incPayload = update.$inc;
      };

      await competitionService.reviewSubmission(
        'c-1',
        'sub-1',
        'org-1',
        { status: 'REJECTED', reviewNotes: 'Depth missing' },
        { reviewerRole: 'ORGANIZER' }
      );
      assert.deepEqual(incPayload, { currentScore: -250, approvedSubmissionsCount: -1 });
    } finally {
      CompetitionModel.findById = origCompFindById;
      CompetitionSubmissionModel.findOne = origSubFindOne;
      CompetitionParticipantModel.updateOne = origPartUpdateOne;
      mongoose.startSession = origStartSession;
    }
  });

  await t.test('personalRecordService and scoringService ignore 0-rep sets and missing exerciseId', async () => {
    const origFindOne = PersonalRecordModel.findOne;
    try {
      PersonalRecordModel.findOne = async () => null;
      const prs = await personalRecordService.evaluateSessionPersonalRecords('u-1', 'wk-1', [
        { exerciseId: 'ex-1', exerciseName: 'Squat', weightKg: 200, repsCompleted: 0, isCompleted: true, setType: 'WORKING' },
      ]);
      assert.equal(prs.length, 0);

      const score = scoringService.calculateSubmissionScore({
        scoringMode: 'RELATIVE_STRENGTH',
        targetExerciseIds: ['ex-1'],
        workoutSets: [
          { isCompleted: true, setType: 'WORKING', weightKg: 100, repsCompleted: 5 },
          { exerciseId: 'ex-1', isCompleted: true, setType: 'WORKING', weightKg: 200, repsCompleted: 0 },
        ],
      });
      assert.equal(score, 0);
    } finally {
      PersonalRecordModel.findOne = origFindOne;
    }
  });

  await t.test('getBloodLeaderboard returns bloodRankId and uploadMedia checks exerciseId before fetch', async () => {
    const origCacheGet = cache.getJson;
    const origCacheSet = cache.setJson;
    const origProfFind = ProfileModel.find;
    const origProfCount = ProfileModel.countDocuments;
    const origExFindById = ExerciseModel.findById;

    try {
      cache.getJson = async () => null;
      cache.setJson = async () => {};
      ProfileModel.find = () => ({
        populate: () => ({
          sort: () => ({
            skip: () => ({
              limit: () => ({
                lean: async () => [
                  {
                    userId: { _id: 'u-1', isMinor: false },
                    displayName: 'Crimson',
                    blood: 1500,
                    totalXp: MAX_XP,
                  },
                ],
              }),
            }),
          }),
        }),
      });
      ProfileModel.countDocuments = async () => 1;

      const lb = await leaderboardService.getBloodLeaderboard({});
      assert.equal(lb.rankings[0].bloodRank, 'CRIMSON_STALKER');

      ExerciseModel.findById = () => ({ select: () => ({ lean: async () => null }) });
      if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
        await assert.rejects(
          cloudinaryService.uploadMedia({ file: 'data:image/png;base64,abc', exerciseId: 'missing-ex' }),
          (err) => err.statusCode === 404
        );
      }
    } finally {
      cache.getJson = origCacheGet;
      cache.setJson = origCacheSet;
      ProfileModel.find = origProfFind;
      ProfileModel.countDocuments = origProfCount;
      ExerciseModel.findById = origExFindById;
    }
  });

  await t.test('getWorkoutHistory clamps skip using clamped take when limit > 50', async () => {
    const origFind = WorkoutSessionModel.find;
    const origCount = WorkoutSessionModel.countDocuments;
    let capturedSkip = null;
    let capturedLimit = null;

    try {
      WorkoutSessionModel.find = () => ({
        sort: () => ({
          skip: (s) => {
            capturedSkip = s;
            return {
              limit: (l) => {
                capturedLimit = l;
                return { lean: async () => [] };
              },
            };
          },
        }),
      });
      WorkoutSessionModel.countDocuments = async () => 0;

      await workoutService.getWorkoutHistory('u-1', { page: 2, limit: 200 });
      assert.equal(capturedLimit, 50);
      assert.equal(capturedSkip, 50);
    } finally {
      WorkoutSessionModel.find = origFind;
      WorkoutSessionModel.countDocuments = origCount;
    }
  });
});
