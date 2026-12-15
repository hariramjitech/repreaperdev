const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const authRoutes = require('../../src/routes/auth.routes');
const authController = require('../../src/controllers/auth.controller');
const { authenticateAndSyncUser } = require('../../src/middleware/auth.middleware');
const adminService = require('../../src/services/admin.service');
const competitionService = require('../../src/services/competition.service');
const personalRecordService = require('../../src/services/personalRecord.service');
const scoringService = require('../../src/services/scoring.service');
const leaderboardService = require('../../src/services/leaderboard.service');
const cloudinaryService = require('../../src/services/cloudinary.service');
const workoutService = require('../../src/services/workout.service');
const progressionService = require('../../src/services/progression.service');
const socialService = require('../../src/services/social.service');
const questService = require('../../src/services/quest.service');
const nutritionService = require('../../src/services/nutrition.service');
const exerciseService = require('../../src/services/exercise.service');
const geminiService = require('../../src/services/gemini.service');
const { buildRedisConnectionOptions } = require('../../src/queues/workoutQueue');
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
const { NutritionFoodModel } = require('../../src/models/nutritionFood.model');
const { NutritionLogModel } = require('../../src/models/nutritionLog.model');
const { NutritionSettingsModel } = require('../../src/models/nutritionSettings.model');
const { NotificationModel } = require('../../src/models/notification.model');
const { GuardianConsentModel } = require('../../src/models/guardianConsent.model');
const { SafetyReportModel, UserBlockModel } = require('../../src/models/safetyReport.model');
const { ExerciseModel } = require('../../src/models/exercise.model');
const { AuditLogModel } = require('../../src/models/auditLog.model');
const { clerkClient, adminClerkClient } = require('../../src/middleware/auth.middleware');
const { MAX_XP, MAX_BLOOD } = require('../../src/constants/ranks.constants');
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

function invokeSyncUser(req, res) {
  return new Promise((resolve, reject) => {
    const origJson = res.json.bind(res);
    res.json = (payload) => {
      const out = origJson(payload);
      resolve(out);
      return out;
    };
    authController.syncUser(req, res, (err) => {
      if (err) reject(err);
    });
  });
}

test('Deep Functional & Edge-Case Verification Suite', async (t) => {
  await t.test('auth.routes /sync includes authenticateAndSyncUser and syncUser validates status and timezone', async () => {
    const syncLayer = authRoutes.stack.find(
      (layer) => layer.route?.path === '/sync' && layer.route?.methods?.post
    );
    assert.ok(syncLayer, 'POST /sync route should exist');
    const handles = syncLayer.route.stack.map((s) => s.handle);
    assert.ok(
      handles.includes(authenticateAndSyncUser),
      'POST /sync must use authenticateAndSyncUser middleware'
    );

    const origFindOne = UserModel.findOne;
    const origProfileFind = ProfileModel.findOne;
    const origProfileCreate = ProfileModel.create;

    try {
      // 1. Suspended user blocked
      UserModel.findOne = async () => ({
        _id: 'u-susp',
        clerkId: 'clerk_test_1',
        status: 'SUSPENDED',
        clerkIdentities: [],
      });
      const { req: req1, res: res1 } = mockReqRes();
      await assert.rejects(invokeSyncUser(req1, res1), (err) => err.statusCode === 403 && /suspended/i.test(err.message));

      // 2. Deleted user blocked
      UserModel.findOne = async () => ({
        _id: 'u-del',
        clerkId: 'clerk_test_1',
        status: 'DELETED',
        clerkIdentities: [],
      });
      const { req: req2, res: res2 } = mockReqRes();
      await assert.rejects(invokeSyncUser(req2, res2), (err) => err.statusCode === 403 && /no longer active/i.test(err.message));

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
      const { req: req3, res: res3 } = mockReqRes({ body: { timezone: 'Mars/Olympus_Mons' } });
      await invokeSyncUser(req3, res3);
      assert.equal(createdTimezone, 'UTC');

      // 4. Valid IANA timezone on new profile is persisted
      const { req: req4, res: res4 } = mockReqRes({ body: { timezone: 'Asia/Kolkata' } });
      await invokeSyncUser(req4, res4);
      assert.equal(createdTimezone, 'Asia/Kolkata');
    } finally {
      UserModel.findOne = origFindOne;
      ProfileModel.findOne = origProfileFind;
      ProfileModel.create = origProfileCreate;
    }
  });

  await t.test('adminService enforces role hierarchy on status updates & invitations and revokes Clerk invite on DB error', async () => {
    const origUserFindById = UserModel.findById;
    const origUserFindOne = UserModel.findOne;
    const origUserCreate = UserModel.create;
    const origAuditCreate = AuditLogModel.create;
    const origCreateInvite = clerkClient.invitations.createInvitation;
    const origRevokeInvite = clerkClient.invitations.revokeInvitation;
    const origAdminCreateInvite = adminClerkClient?.invitations?.createInvitation;
    const origAdminRevokeInvite = adminClerkClient?.invitations?.revokeInvitation;

    try {
      // Self-suspension blocked
      await assert.rejects(
        adminService.updateUserStatus('u-1', 'u-1', 'SUSPENDED', 'test', '127.0.0.1', { actorRole: 'SUPER_ADMIN' }),
        (err) => err.statusCode === 400
      );

      // ADMIN cannot suspend SUPER_ADMIN
      UserModel.findById = async () => ({ _id: 'u-super', role: 'SUPER_ADMIN', clerkId: 'c-super', email: 's@test.com' });
      await assert.rejects(
        adminService.updateUserStatus('u-admin', 'u-super', 'SUSPENDED', 'test', '127.0.0.1', { actorRole: 'ADMIN' }),
        (err) => err.statusCode === 403
      );

      // SUPER_ADMIN can suspend ADMIN
      const adminTarget = { _id: 'u-adm', role: 'ADMIN', status: 'ACTIVE', clerkId: 'c-adm', email: 'a@test.com', save: async () => {} };
      UserModel.findById = async () => adminTarget;
      AuditLogModel.create = async () => ({});
      const updated = await adminService.updateUserStatus('u-super', 'u-adm', 'SUSPENDED', 'policy', '127.0.0.1', { actorRole: 'SUPER_ADMIN' });
      assert.equal(updated.status, 'SUSPENDED');

      // ADMIN cannot invite ADMIN or SUPER_ADMIN
      for (const forbiddenRole of ['ADMIN', 'SUPER_ADMIN']) {
        await assert.rejects(
          adminService.inviteMember('u-admin', { email: 'new@test.com', role: forbiddenRole }, '127.0.0.1', { actorRole: 'ADMIN' }),
          (err) => err.statusCode === 403
        );
      }

      // Clerk invitation is revoked if UserModel.create fails
      let revokedId = null;
      UserModel.findOne = async () => null;
      const mockCreateInvite = async () => ({ id: 'inv_rollback_1' });
      const mockRevokeInvite = async (id) => {
        revokedId = id;
      };
      clerkClient.invitations.createInvitation = mockCreateInvite;
      clerkClient.invitations.revokeInvitation = mockRevokeInvite;
      if (adminClerkClient?.invitations) {
        adminClerkClient.invitations.createInvitation = mockCreateInvite;
        adminClerkClient.invitations.revokeInvitation = mockRevokeInvite;
      }
      UserModel.create = async () => {
        throw new Error('Mongo duplicate/validation error');
      };

      await assert.rejects(
        adminService.inviteMember('u-super', { email: 'new@test.com', role: 'ADMIN' }, '127.0.0.1', { actorRole: 'SUPER_ADMIN' }),
        /Mongo duplicate/
      );
      assert.equal(revokedId, 'inv_rollback_1');
    } finally {
      UserModel.findById = origUserFindById;
      UserModel.findOne = origUserFindOne;
      UserModel.create = origUserCreate;
      AuditLogModel.create = origAuditCreate;
      clerkClient.invitations.createInvitation = origCreateInvite;
      clerkClient.invitations.revokeInvitation = origRevokeInvite;
      if (adminClerkClient?.invitations) {
        adminClerkClient.invitations.createInvitation = origAdminCreateInvite;
        adminClerkClient.invitations.revokeInvitation = origAdminRevokeInvite;
      }
    }
  });

  await t.test('userDeletion pulls kudosUsers and decrements kudosCount on SocialPostModel', async () => {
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

  await t.test('competitionService enforces ownership, self-review block, APPROVED->REJECTED->APPROVED score accuracy, submitEntry windows/resubmission, and atomic join cap', async () => {
    const origCompFindById = CompetitionModel.findById;
    const origCompFindOneAndUpdate = CompetitionModel.findOneAndUpdate;
    const origCompUpdateOne = CompetitionModel.updateOne;
    const origPartFindOne = CompetitionParticipantModel.findOne;
    const origPartCreate = CompetitionParticipantModel.create;
    const origPartUpdateOne = CompetitionParticipantModel.updateOne;
    const origSubFindOne = CompetitionSubmissionModel.findOne;
    const origSubCreate = CompetitionSubmissionModel.create;
    const origWorkoutFindOne = WorkoutSessionModel.findOne;
    const origProfileFindOne = ProfileModel.findOne;
    const origStartSession = mongoose.startSession;

    try {
      // 1. Ownership checks on getReviewQueue & reviewSubmission
      CompetitionModel.findById = () => ({ lean: async () => ({ _id: 'c-1', organizerId: 'org-1' }) });
      await assert.rejects(
        competitionService.getReviewQueue('c-1', {}, { reviewerId: 'coach-2', reviewerRole: 'COACH' }),
        (err) => err.statusCode === 403
      );

      CompetitionModel.findById = async () => ({ _id: 'c-1', organizerId: 'org-1' });
      await assert.rejects(
        competitionService.reviewSubmission('c-1', 'sub-1', 'org-2', { status: 'APPROVED' }, { reviewerRole: 'ORGANIZER' }),
        (err) => err.statusCode === 403
      );

      // 2. Self-review blocked even for organizer
      mongoose.startSession = async () => ({
        withTransaction: async (fn) => fn(),
        endSession: async () => {},
      });
      CompetitionSubmissionModel.findOne = async () => ({
        _id: 'sub-self',
        competitionId: 'c-1',
        userId: 'org-1',
        status: 'PENDING_VERIFICATION',
        scoreCalculated: 100,
      });
      await assert.rejects(
        competitionService.reviewSubmission('c-1', 'sub-self', 'org-1', { status: 'APPROVED' }, { reviewerRole: 'ORGANIZER' }),
        (err) => err.statusCode === 403
      );

      // 3. Flipping PENDING -> APPROVED -> REJECTED -> APPROVED results in net +250, +1 count (no double counting)
      let netScore = 0;
      let netCount = 0;
      const subDoc = {
        _id: 'sub-1',
        competitionId: 'c-1',
        userId: 'athlete-1',
        status: 'PENDING_VERIFICATION',
        scoreCalculated: 250,
        save: async () => {},
      };
      CompetitionSubmissionModel.findOne = async () => subDoc;
      CompetitionParticipantModel.updateOne = async (_filter, update) => {
        netScore += update.$inc.currentScore || 0;
        netCount += update.$inc.approvedSubmissionsCount || 0;
      };

      await competitionService.reviewSubmission('c-1', 'sub-1', 'org-1', { status: 'APPROVED' }, { reviewerRole: 'ORGANIZER' });
      assert.equal(netScore, 250);
      assert.equal(netCount, 1);

      await competitionService.reviewSubmission('c-1', 'sub-1', 'org-1', { status: 'REJECTED' }, { reviewerRole: 'ORGANIZER' });
      assert.equal(netScore, 0);
      assert.equal(netCount, 0);

      await competitionService.reviewSubmission('c-1', 'sub-1', 'org-1', { status: 'APPROVED' }, { reviewerRole: 'ORGANIZER' });
      assert.equal(netScore, 250);
      assert.equal(netCount, 1);

      // 4. submitEntry: rejects UPCOMING competition, out-of-window workout, allows REJECTED resubmission
      const startAt = new Date('2026-01-01T00:00:00Z');
      const endAt = new Date('2026-01-15T00:00:00Z');
      CompetitionParticipantModel.findOne = async () => ({ _id: 'p-1', status: 'REGISTERED' });
      ProfileModel.findOne = () => ({ select: () => ({ lean: async () => ({ weight: 75, gender: 'MALE' }) }) });

      CompetitionModel.findById = async () => ({ _id: 'c-1', status: 'UPCOMING', startAt, endAt });
      WorkoutSessionModel.findOne = async () => ({ _id: 'wk-1', completedAt: new Date('2026-01-05T00:00:00Z'), sets: [] });
      await assert.rejects(
        competitionService.submitEntry('c-1', 'athlete-1', { workoutSessionId: 'wk-1' }),
        (err) => err.statusCode === 400
      );

      CompetitionModel.findById = async () => ({ _id: 'c-1', status: 'ACTIVE', startAt, endAt, scoringMode: 'TOTAL_REPS' });
      WorkoutSessionModel.findOne = async () => ({ _id: 'wk-1', completedAt: new Date('2025-12-20T00:00:00Z'), sets: [] });
      await assert.rejects(
        competitionService.submitEntry('c-1', 'athlete-1', { workoutSessionId: 'wk-1' }),
        (err) => err.statusCode === 400
      );

      // Resubmission of REJECTED entry updates in-place
      WorkoutSessionModel.findOne = async () => ({
        _id: 'wk-1',
        completedAt: new Date('2026-01-05T00:00:00Z'),
        sets: [{ exerciseId: 'ex-1', isCompleted: true, setType: 'WORKING', repsCompleted: 10, weightKg: 60 }],
      });
      const rejectedSub = {
        _id: 'sub-rej',
        status: 'REJECTED',
        reviewedBy: 'org-1',
        reviewNotes: 'bad angle',
        reviewedAt: new Date(),
        save: async () => {},
      };
      CompetitionSubmissionModel.findOne = async () => rejectedSub;
      const resubmitted = await competitionService.submitEntry('c-1', 'athlete-1', {
        workoutSessionId: 'wk-1',
        proofVideoUrl: 'https://video.example/new.mp4',
      });
      assert.equal(resubmitted.status, 'PENDING_VERIFICATION');
      assert.equal(resubmitted.scoreCalculated, 10);
      assert.equal(resubmitted.reviewedBy, null);
      assert.equal(resubmitted.reviewNotes, '');

      // 5. joinCompetition atomic slot limit & rollback on create error
      CompetitionModel.findById = async () => ({
        _id: 'c-1',
        status: 'ACTIVE',
        participantLimit: 10,
        participantsCount: 9,
        registrationDeadline: new Date(Date.now() + 86400000),
        isPrivate: false,
      });
      CompetitionParticipantModel.findOne = async () => null;
      CompetitionModel.findOneAndUpdate = async () => null; // lost race at limit
      await assert.rejects(
        competitionService.joinCompetition('c-1', 'athlete-2'),
        (err) => err.statusCode === 400 && /maximum participant limit/i.test(err.message)
      );

      let rolledBack = false;
      CompetitionModel.findOneAndUpdate = async () => ({ _id: 'c-1', participantsCount: 10 });
      CompetitionParticipantModel.create = async () => {
        throw new Error('Write failure');
      };
      CompetitionModel.updateOne = async (_f, u) => {
        if (u.$inc?.participantsCount === -1) rolledBack = true;
      };
      await assert.rejects(competitionService.joinCompetition('c-1', 'athlete-2'), /Write failure/);
      assert.equal(rolledBack, true);
    } finally {
      CompetitionModel.findById = origCompFindById;
      CompetitionModel.findOneAndUpdate = origCompFindOneAndUpdate;
      CompetitionModel.updateOne = origCompUpdateOne;
      CompetitionParticipantModel.findOne = origPartFindOne;
      CompetitionParticipantModel.create = origPartCreate;
      CompetitionParticipantModel.updateOne = origPartUpdateOne;
      CompetitionSubmissionModel.findOne = origSubFindOne;
      CompetitionSubmissionModel.create = origSubCreate;
      WorkoutSessionModel.findOne = origWorkoutFindOne;
      ProfileModel.findOne = origProfileFindOne;
      mongoose.startSession = origStartSession;
    }
  });

  await t.test('personalRecordService and scoringService ignore 0-rep sets and guard missing exerciseId', async () => {
    const origFindOne = PersonalRecordModel.findOne;
    try {
      PersonalRecordModel.findOne = async () => null;
      const prs = await personalRecordService.evaluateSessionPersonalRecords('u-1', 'wk-1', [
        { exerciseId: 'ex-1', exerciseName: 'Deadlift', weightKg: 250, repsCompleted: 0, isCompleted: true, setType: 'WORKING' },
        { exerciseName: 'MissingEx', weightKg: 100, repsCompleted: 5, isCompleted: true, setType: 'WORKING' },
      ]);
      assert.equal(prs.length, 0);

      const score = scoringService.calculateSubmissionScore({
        scoringMode: 'RELATIVE_STRENGTH',
        targetExerciseIds: ['ex-1'],
        workoutSets: [
          { isCompleted: true, setType: 'WORKING', weightKg: 100, repsCompleted: 5 }, // missing exerciseId
          { exerciseId: 'ex-1', isCompleted: true, setType: 'WORKING', weightKg: 220, repsCompleted: 0 }, // 0 reps
        ],
      });
      assert.equal(score, 0);
    } finally {
      PersonalRecordModel.findOne = origFindOne;
    }
  });

  await t.test('workoutService edit/delete preserves MAX_XP, reverts WORKOUT_EDIT_CORRECTION & Paragon, and resets bloodRank below MAX_XP', async () => {
    const origFindOne = WorkoutSessionModel.findOne;
    const origDeleteOne = WorkoutSessionModel.deleteOne;
    const origPrFind = PersonalRecordModel.find;
    const origPrFindOneAndUpdate = PersonalRecordModel.findOneAndUpdate;
    const origPrDeleteMany = PersonalRecordModel.deleteMany;
    const origWkFind = WorkoutSessionModel.find;
    const origProfFindOne = ProfileModel.findOne;
    const origLedgerFind = ProgressionLedgerModel.find;
    const origLedgerCreate = ProgressionLedgerModel.create;
    const origLedgerDeleteMany = ProgressionLedgerModel.deleteMany;
    const origLedgerUpdateOne = ProgressionLedgerModel.updateOne;
    const origSocialDel = SocialPostModel.deleteMany;
    const origSubFind = CompetitionSubmissionModel.find;
    const origSubDel = CompetitionSubmissionModel.deleteMany;
    const origExFind = ExerciseModel.find;
    const origStartSession = mongoose.startSession;

    try {
      mongoose.startSession = async () => ({
        withTransaction: async (fn) => fn(),
        endSession: async () => {},
      });
      const exId = new mongoose.Types.ObjectId().toString();
      ExerciseModel.find = () => ({ select: () => ({ lean: async () => [{ _id: exId, canonicalName: 'Bench Press' }] }) });
      PersonalRecordModel.find = () => ({ lean: async () => [] });
      PersonalRecordModel.findOneAndUpdate = async () => ({});
      PersonalRecordModel.deleteMany = async () => ({});
      WorkoutSessionModel.find = () => ({ lean: async () => [] });

      // Case 1: isXpMaxed athlete edits workout with bloodAwarded === 0 and reduced reps -> totalXp MUST stay MAX_XP, bloodLevel intact
      const maxedUserId = new mongoose.Types.ObjectId().toString();
      const maxedProfile = {
        userId: maxedUserId,
        totalXp: MAX_XP,
        currentLevel: 7,
        reaperRank: 'OBSIDIAN_REAPER',
        isXpMaxed: true,
        blood: 2500,
        bloodLevel: 3,
        bloodRank: 'ABYSSAL_KNIGHT',
        paragonXp: 0,
        paragonLevel: 0,
        save: async () => {},
      };
      ProfileModel.findOne = async () => maxedProfile;

      const maxedWorkout = {
        _id: new mongoose.Types.ObjectId(),
        userId: maxedUserId,
        status: 'COMPLETED',
        title: 'Push',
        totalSetsCount: 2, // reduced from 8 sets -> lower calculated XP
        totalVolumeKg: 500,
        durationSeconds: 1800,
        perceivedRpe: 7,
        effortMultiplier: 1.0,
        intensityNumber: 1.0,
        xpAwarded: 0,
        bloodAwarded: 0,
        completionResult: { xpAwarded: 0, bloodAwarded: 0, paragonAwarded: 0, xpBreakdown: { finalXp: 50 } },
        sets: [],
        save: async () => {},
      };
      WorkoutSessionModel.findOne = async () => maxedWorkout;

      let ledgerCreated = false;
      ProgressionLedgerModel.create = async () => {
        ledgerCreated = true;
      };

      await workoutService.updateWorkout(maxedWorkout._id.toString(), maxedUserId, {
        sets: [
          { exerciseId: exId, exerciseName: 'Bench', setNumber: 1, weightKg: 60, repsCompleted: 5, isCompleted: true, setType: 'WORKING' },
        ],
      });

      assert.equal(maxedProfile.totalXp, MAX_XP, 'isXpMaxed totalXp must not be demoted');
      assert.equal(maxedProfile.bloodLevel, 3, 'bloodLevel must remain intact');
      assert.equal(ledgerCreated, false, 'no phantom correction ledger entry when nothing was awarded');

      // Case 2: deleteWorkoutInTransaction reverts WORKOUT_EDIT_CORRECTION (matched via metadata.workoutId) & paragonDelta, and resets bloodLevel/bloodRank when < MAX_XP
      const wkId = new mongoose.Types.ObjectId();
      const deleteProfile = {
        userId: 'u-del',
        totalXp: MAX_XP,
        currentLevel: 7,
        reaperRank: 'OBSIDIAN_REAPER',
        isXpMaxed: true,
        blood: 1000,
        bloodLevel: 2,
        bloodRank: 'CRIMSON_STALKER',
        paragonXp: 50,
        paragonLevel: 1,
        save: async () => {},
      };
      ProfileModel.findOne = async () => deleteProfile;
      WorkoutSessionModel.findOne = async () => ({
        _id: wkId,
        userId: 'u-del',
        status: 'COMPLETED',
        xpAwarded: 10,
        sets: [],
      });

      let capturedLedgerFilter = null;
      ProgressionLedgerModel.find = (filter) => {
        if (filter.$or) {
          capturedLedgerFilter = filter;
          return [
            { _id: 'l-1', xpDelta: 10, bloodDelta: 5, paragonDelta: 0 },
            { _id: 'l-2', sourceType: 'WORKOUT_EDIT_CORRECTION', sourceId: new mongoose.Types.ObjectId(), xpDelta: 0, bloodDelta: 0, paragonDelta: 50, metadata: { workoutId: wkId.toString() } },
          ];
        }
        return {
          sort: () => ({
            session: async () => [],
          }),
        };
      };
      ProgressionLedgerModel.deleteMany = async () => ({});
      ProgressionLedgerModel.updateOne = async () => ({});
      SocialPostModel.deleteMany = async () => ({});
      CompetitionSubmissionModel.find = () => [];
      CompetitionSubmissionModel.deleteMany = async () => ({});
      WorkoutSessionModel.deleteOne = async () => ({});

      await workoutService.deleteWorkout(wkId.toString(), 'u-del');

      assert.ok(
        capturedLedgerFilter.$or.some((c) => c['metadata.workoutId'] === wkId.toString()),
        'deleteWorkoutInTransaction must query metadata.workoutId for WORKOUT_EDIT_CORRECTION'
      );
      assert.equal(deleteProfile.totalXp, MAX_XP - 10);
      assert.equal(deleteProfile.isXpMaxed, false);
      assert.equal(deleteProfile.bloodLevel, 0);
      assert.equal(deleteProfile.bloodRank, 'NONE');
      assert.equal(deleteProfile.paragonXp, 0);
      assert.equal(deleteProfile.paragonLevel, 0);
    } finally {
      WorkoutSessionModel.findOne = origFindOne;
      WorkoutSessionModel.deleteOne = origDeleteOne;
      PersonalRecordModel.find = origPrFind;
      PersonalRecordModel.findOneAndUpdate = origPrFindOneAndUpdate;
      PersonalRecordModel.deleteMany = origPrDeleteMany;
      WorkoutSessionModel.find = origWkFind;
      ProfileModel.findOne = origProfFindOne;
      ProgressionLedgerModel.find = origLedgerFind;
      ProgressionLedgerModel.create = origLedgerCreate;
      ProgressionLedgerModel.deleteMany = origLedgerDeleteMany;
      ProgressionLedgerModel.updateOne = origLedgerUpdateOne;
      SocialPostModel.deleteMany = origSocialDel;
      CompetitionSubmissionModel.find = origSubFind;
      CompetitionSubmissionModel.deleteMany = origSubDel;
      ExerciseModel.find = origExFind;
      mongoose.startSession = origStartSession;
    }
  });

  await t.test('progressionService.claimSanctuaryOfRest runs in transaction and blocks same-day double claim', async () => {
    const origStartSession = mongoose.startSession;
    const origProfileFindOne = ProfileModel.findOne;
    try {
      let txCount = 0;
      mongoose.startSession = async () => ({
        withTransaction: async (fn) => {
          txCount += 1;
          return fn();
        },
        endSession: async () => {},
      });
      ProfileModel.findOne = async () => ({
        _id: 'prof-1',
        userId: 'u-1',
        timezone: 'UTC',
        recoveryXpClaimedAt: new Date(),
      });

      const duplicate = await progressionService.claimSanctuaryOfRest('u-1', 'UTC');
      assert.equal(duplicate.alreadyClaimed, true);
      assert.match(duplicate.message, /already been claimed/i);
      assert.equal(txCount, 1);
    } finally {
      mongoose.startSession = origStartSession;
      ProfileModel.findOne = origProfileFindOne;
    }
  });

  await t.test('socialService toggleKudos and joinTeam use atomic updates and rollback on failure', async () => {
    const origPostUpdate = SocialPostModel.findOneAndUpdate;
    const origPostFindById = SocialPostModel.findById;
    const origTeamFindById = TeamModel.findById;
    const origTeamUpdate = TeamModel.findOneAndUpdate;
    const origTeamUpdateOne = TeamModel.updateOne;
    const origMemberFindOne = TeamMemberModel.findOne;
    const origMemberCreate = TeamMemberModel.create;

    try {
      // toggleKudos: remove when present, add when absent
      SocialPostModel.findOneAndUpdate = async (filter) => {
        if (filter.kudosUsers === 'u-1') return { kudosCount: 4 };
        return null;
      };
      const removed = await socialService.toggleKudos('post-1', 'u-1');
      assert.deepEqual(removed, { hasKudos: false, kudosCount: 4 });

      SocialPostModel.findOneAndUpdate = async (filter) => {
        if (filter.kudosUsers?.$ne === 'u-1') return { kudosCount: 5 };
        return null;
      };
      const added = await socialService.toggleKudos('post-1', 'u-1');
      assert.deepEqual(added, { hasKudos: true, kudosCount: 5 });

      // toggleKudos: missing/moderated post -> 404
      SocialPostModel.findOneAndUpdate = async () => null;
      SocialPostModel.findById = () => ({ select: () => ({ lean: async () => null }) });
      await assert.rejects(socialService.toggleKudos('post-missing', 'u-1'), (err) => err.statusCode === 404);

      // joinTeam: cap enforced atomically + rollback on create failure
      TeamModel.findById = async () => ({ _id: 'team-1', isPrivate: false, memberCount: 29 });
      TeamMemberModel.findOne = async () => null;
      TeamModel.findOneAndUpdate = async () => null;
      await assert.rejects(socialService.joinTeam('team-1', 'u-1'), (err) => err.statusCode === 400);

      let rolledBack = false;
      TeamModel.findOneAndUpdate = async () => ({ _id: 'team-1', memberCount: 30 });
      TeamMemberModel.create = async () => {
        throw new Error('Member create failed');
      };
      TeamModel.updateOne = async (_f, u) => {
        if (u.$inc?.memberCount === -1) rolledBack = true;
      };
      await assert.rejects(socialService.joinTeam('team-1', 'u-1'), /Member create failed/);
      assert.equal(rolledBack, true);
    } finally {
      SocialPostModel.findOneAndUpdate = origPostUpdate;
      SocialPostModel.findById = origPostFindById;
      TeamModel.findById = origTeamFindById;
      TeamModel.findOneAndUpdate = origTeamUpdate;
      TeamModel.updateOne = origTeamUpdateOne;
      TeamMemberModel.findOne = origMemberFindOne;
      TeamMemberModel.create = origMemberCreate;
    }
  });

  await t.test('questService initializes quests on workout completion, workoutQueue parses REDIS_URL, cloudinary validates exerciseId before fetch', async () => {
    const origProfFind = ProfileModel.findOne;
    const origQuestFind = UserQuestProgressModel.find;
    const origQuestInsert = UserQuestProgressModel.insertMany;
    const origExFindById = ExerciseModel.findById;
    const origFetch = global.fetch;

    try {
      // 1. evaluateQuestsFromWorkout initializes quests when none exist yet
      ProfileModel.findOne = () => ({ select: () => ({ lean: async () => ({ timezone: 'UTC' }) }) });
      let insertedCount = 0;
      const questDoc = { targetMetric: 'SESSION_COMPLETED', currentValue: 0, isCompleted: false, save: async () => {} };
      let findCalls = 0;
      UserQuestProgressModel.find = () => {
        findCalls += 1;
        if (findCalls === 1) return { lean: async () => [] };
        if (findCalls === 2) return { lean: async () => [questDoc] };
        return [questDoc];
      };
      UserQuestProgressModel.insertMany = async (docs) => {
        insertedCount = docs.length;
      };

      await questService.evaluateQuestsFromWorkout('u-1', { totalVolumeKg: 1000, totalSetsCount: 10, sets: [] }, null, 'UTC');
      assert.equal(insertedCount, 3);
      assert.equal(questDoc.isCompleted, true);

      // 2. buildRedisConnectionOptions parses redis:// and rediss://
      const std = buildRedisConnectionOptions('redis://user1:secret@redis.example.com:6380/2');
      assert.equal(std.host, 'redis.example.com');
      assert.equal(std.port, 6380);
      assert.equal(std.username, 'user1');
      assert.equal(std.password, 'secret');
      assert.equal(std.db, 2);
      assert.equal(std.tls, undefined);

      const tlsConn = buildRedisConnectionOptions('rediss://default:pass@upstash.io:6379');
      assert.deepEqual(tlsConn.tls, {});

      // 3. uploadMedia checks exerciseId BEFORE calling fetch
      let fetchCalled = false;
      global.fetch = async () => {
        fetchCalled = true;
        return { ok: true, json: async () => ({}) };
      };
      ExerciseModel.findById = () => ({ select: () => ({ lean: async () => null }) });
      if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
        await assert.rejects(
          cloudinaryService.uploadMedia({ file: 'data:image/png;base64,abc', exerciseId: 'missing-id' }),
          (err) => err.statusCode === 404
        );
        assert.equal(fetchCalled, false);
      }
    } finally {
      ProfileModel.findOne = origProfFind;
      UserQuestProgressModel.find = origQuestFind;
      UserQuestProgressModel.insertMany = origQuestInsert;
      ExerciseModel.findById = origExFindById;
      global.fetch = origFetch;
    }
  });

  await t.test('nutritionService applies profile overrides in getNutritionHistory & invalidates food:smart: cache; exerciseService passes full objects & blocks unpublished', async () => {
    const origUserFindById = UserModel.findById;
    const origProfFindOne = ProfileModel.findOne;
    const origSettingsFindOne = NutritionSettingsModel.findOne;
    const origLogFind = NutritionLogModel.find;
    const origFoodCreate = NutritionFoodModel.create;
    const origDelByPrefix = cache.delByPrefix;
    const origExFind = ExerciseModel.find;
    const origExFindOne = ExerciseModel.findOne;
    const origGeminiSmart = geminiService.smartSearchExercises;
    const origGeminiFallback = geminiService.fallbackHeuristicSearch;
    const origGeminiGen = geminiService.generateExerciseDefinition;
    const origConnState = mongoose.connection.readyState;

    try {
      // 1. getNutritionHistory respects ProfileModel dailyCalorieTarget & dailyWaterTargetLiters
      UserModel.findById = () => ({ select: () => ({ lean: async () => ({ isMinor: false }) }) });
      ProfileModel.findOne = () => ({
        select: () => ({
          lean: async () => ({
            timezone: 'UTC',
            weight: 75,
            dailyCalorieTarget: 2800,
            dailyWaterTargetLiters: 4.0,
          }),
        }),
      });
      NutritionSettingsModel.findOne = () => ({ lean: async () => null });
      NutritionLogModel.find = () => ({ sort: () => ({ lean: async () => [] }) });

      const hist = await nutritionService.getNutritionHistory('u-1', 3, 'UTC');
      assert.equal(hist.history[0].targetCalories, 2800);
      assert.equal(hist.history[0].targetWaterMl, 4000);

      // 2. food mutations invalidate food:smart:
      Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
      let invalidatedPrefix = null;
      cache.delByPrefix = async (prefix) => {
        invalidatedPrefix = prefix;
      };
      NutritionFoodModel.create = async (doc) => doc;
      await nutritionService.createFood({ name: 'Test Oats', calories: 150, protein: 5, carbs: 27, fat: 3, portion: '40g' });
      assert.equal(invalidatedPrefix, 'food:smart:');

      // 3. smartSearchExercises passes full objects (not plain strings) to fallbackHeuristicSearch
      const sampleEx = {
        _id: 'ex-1',
        canonicalName: 'Barbell Squat',
        primaryMuscle: 'QUADS',
        equipmentRequired: ['BARBELL'],
      };
      ExerciseModel.find = () => ({ select: () => ({ lean: async () => [sampleEx] }) });
      geminiService.smartSearchExercises = async () => ({ matches: [], interpretedBy: 'FALLBACK' });
      let receivedItems = null;
      geminiService.fallbackHeuristicSearch = (_q, items) => {
        receivedItems = items;
        return [{ canonicalName: 'Barbell Squat', reason: 'match' }];
      };
      const searchRes = await exerciseService.smartSearchExercises('quad barbell', 5);
      assert.equal(typeof receivedItems[0], 'object');
      assert.equal(receivedItems[0].primaryMuscle, 'QUADS');
      assert.equal(searchRes.exercises.length, 1);

      // 4. discoverAndSaveExercise rejects unpublished canonical match
      ExerciseModel.findOne = () => ({ lean: async () => null });
      let findOneCalls = 0;
      ExerciseModel.findOne = () => ({
        lean: async () => {
          findOneCalls += 1;
          if (findOneCalls === 1) return null;
          return { _id: 'ex-unpub', canonicalName: 'Hidden Lift', isPublished: false };
        },
      });
      geminiService.generateExerciseDefinition = async () => ({ canonicalName: 'Hidden Lift' });
      await assert.rejects(
        exerciseService.discoverAndSaveExercise('Hidden Lift'),
        (err) => err.statusCode === 404
      );
    } finally {
      UserModel.findById = origUserFindById;
      ProfileModel.findOne = origProfFindOne;
      NutritionSettingsModel.findOne = origSettingsFindOne;
      NutritionLogModel.find = origLogFind;
      NutritionFoodModel.create = origFoodCreate;
      cache.delByPrefix = origDelByPrefix;
      ExerciseModel.find = origExFind;
      ExerciseModel.findOne = origExFindOne;
      geminiService.smartSearchExercises = origGeminiSmart;
      geminiService.fallbackHeuristicSearch = origGeminiFallback;
      geminiService.generateExerciseDefinition = origGeminiGen;
      Object.defineProperty(mongoose.connection, 'readyState', { value: origConnState, configurable: true });
    }
  });

  await t.test('getBloodLeaderboard returns bloodRankId and getWorkoutHistory clamps skip', async () => {
    const origCacheGet = cache.getJson;
    const origCacheSet = cache.setJson;
    const origProfFind = ProfileModel.find;
    const origProfCount = ProfileModel.countDocuments;
    const origWkFind = WorkoutSessionModel.find;
    const origWkCount = WorkoutSessionModel.countDocuments;

    try {
      cache.getJson = async () => null;
      cache.setJson = async () => {};
      ProfileModel.find = () => ({
        populate: () => ({
          sort: () => ({
            skip: () => ({
              limit: () => ({
                lean: async () => [
                  { userId: { _id: 'u-1', isMinor: false }, displayName: 'Crimson', blood: 1500, totalXp: MAX_XP },
                ],
              }),
            }),
          }),
        }),
      });
      ProfileModel.countDocuments = async () => 1;

      const lb = await leaderboardService.getBloodLeaderboard({});
      assert.equal(lb.rankings[0].bloodRank, 'CRIMSON_STALKER');

      let capturedSkip = null;
      let capturedLimit = null;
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

      await workoutService.getWorkoutHistory('u-1', { page: 3, limit: 200 });
      assert.equal(capturedLimit, 50);
      assert.equal(capturedSkip, 100);
    } finally {
      cache.getJson = origCacheGet;
      cache.setJson = origCacheSet;
      ProfileModel.find = origProfFind;
      ProfileModel.countDocuments = origProfCount;
      WorkoutSessionModel.find = origWkFind;
      WorkoutSessionModel.countDocuments = origWkCount;
    }
  });

  await t.test('security hardening: safeHttpUrl blocks javascript:/data: URLs and non-string query params do not crash or inject operators', async () => {
    const { isSafeHttpUrl } = require('../../src/utils/urlValidator');
    const { submitEntrySchema } = require('../../src/validators/competition.validator');

    assert.equal(isSafeHttpUrl('https://youtube.com/watch?v=123'), true);
    assert.equal(isSafeHttpUrl('http://localhost:3000/video.mp4'), true);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);

    const badSubmit = submitEntrySchema.safeParse({
      body: {
        workoutSessionId: '507f1f77bcf86cd799439011',
        proofVideoUrl: 'javascript:alert(document.cookie)',
      },
    });
    assert.equal(badSubmit.success, false);

    // Non-string query parameters must not crash or inject $ne operators
    const origCompFind = CompetitionModel.find;
    const origCompCount = CompetitionModel.countDocuments;
    let capturedCompFilter = null;
    try {
      CompetitionModel.find = (filter) => {
        capturedCompFilter = filter;
        return {
          select: () => ({
            populate: () => ({
              populate: () => ({
                sort: () => ({
                  skip: () => ({
                    limit: () => ({ lean: async () => [] }),
                  }),
                }),
              }),
            }),
          }),
        };
      };
      CompetitionModel.countDocuments = async () => 0;

      await competitionService.listCompetitions({ status: { $ne: 'ARCHIVED' }, scoringMode: ['VOLUME_LOAD'] });
      assert.deepEqual(capturedCompFilter, { isPrivate: false });
    } finally {
      CompetitionModel.find = origCompFind;
      CompetitionModel.countDocuments = origCompCount;
    }
  });
});
