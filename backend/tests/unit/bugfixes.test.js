const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { AuditLogModel } = require('../../src/models/auditLog.model');
const { createRedisRateLimitStore } = require('../../src/middleware/rateLimit.middleware');
const { optionalAuthenticateUser, authenticateAndSyncUser, findUserByClerkIdentity, clerkClient } = require('../../src/middleware/auth.middleware');
const authController = require('../../src/controllers/auth.controller');
const exerciseController = require('../../src/controllers/exercise.controller');
const exerciseService = require('../../src/services/exercise.service');
const workoutService = require('../../src/services/workout.service');
const { buildMuscleFilterCondition } = require('../../src/services/exercise/exerciseSearch.helper');
const {
  workoutSetInputSchema,
  completeWorkoutSchema,
  syncSetsSchema,
} = require('../../src/validators/workout.validator');
const { joinCompetitionSchema } = require('../../src/validators/competition.validator');
const { clearDailySchema } = require('../../src/validators/nutrition.validator');
const { inviteMemberSchema } = require('../../src/validators/admin.validator');
const { updateRoutine } = require('../../src/services/routine.service');
const { WorkoutRoutineModel } = require('../../src/models/workoutRoutine.model');
const { CompetitionModel } = require('../../src/models/competition.model');
const { CompetitionParticipantModel } = require('../../src/models/competitionParticipant.model');
const { CompetitionSubmissionModel } = require('../../src/models/competitionSubmission.model');
const { WorkoutSessionModel } = require('../../src/models/workoutSession.model');
const { ProfileModel } = require('../../src/models/profile.model');
const { UserModel } = require('../../src/models/user.model');
const { TeamModel, TeamMemberModel } = require('../../src/models/team.model');
const { ProgressionLedgerModel } = require('../../src/models/progressionLedger.model');
const { UserQuestProgressModel } = require('../../src/models/userQuestProgress.model');
const competitionService = require('../../src/services/competition.service');
const leaderboardService = require('../../src/services/leaderboard.service');
const socialService = require('../../src/services/social.service');
const adminService = require('../../src/services/admin.service');
const questService = require('../../src/services/quest.service');
const { MAX_XP } = require('../../src/constants/ranks.constants');

describe('Backend Bugfix Regression Suite', () => {
  test('AuditLogModel accepts MEMBER_INVITATION_SENT action', async () => {
    const doc = new AuditLogModel({
      actorId: new mongoose.Types.ObjectId(),
      action: 'MEMBER_INVITATION_SENT',
      targetType: 'USER',
      targetId: new mongoose.Types.ObjectId(),
      reason: 'Invitation sent by Admin',
    });
    await assert.doesNotReject(() => doc.validate());
  });

  test('rateLimit Redis store falls back to bounded in-memory bucket counting when Redis is offline', async () => {
    const store = createRedisRateLimitStore('test-fallback', 60_000);
    const hit1 = await store.increment('198.51.100.1');
    const hit2 = await store.increment('198.51.100.1');
    const hit3 = await store.increment('198.51.100.1');

    assert.equal(hit1.totalHits, 1);
    assert.equal(hit2.totalHits, 2);
    assert.equal(hit3.totalHits, 3);

    await store.decrement('198.51.100.1');
    const hitAfterDecr = await store.increment('198.51.100.1');
    assert.equal(hitAfterDecr.totalHits, 3);

    await store.resetKey('198.51.100.1');
    const hitAfterReset = await store.increment('198.51.100.1');
    assert.equal(hitAfterReset.totalHits, 1);
  });

  test('authenticateAndSyncUser blocks suspended and deleted users with 403', async () => {
    const originalFindOne = UserModel.findOne;
    const originalGetUser = clerkClient.users.getUser;
    clerkClient.users.getUser = async () => {
      throw new Error('offline clerk mock');
    };

    try {
      UserModel.findOne = async () => ({
        _id: 'u-susp',
        clerkId: 'clerk_susp',
        email: 'susp@test.com',
        status: 'SUSPENDED',
        role: 'ATHLETE',
      });

      await assert.rejects(
        () =>
          new Promise((resolve, reject) => {
            authenticateAndSyncUser(
              { headers: {}, auth: { userId: 'clerk_susp' } },
              {},
              (err) => (err ? reject(err) : resolve())
            );
          }),
        (err) => err.statusCode === 403 && err.code === 'ACCOUNT_SUSPENDED'
      );

      UserModel.findOne = async () => ({
        _id: 'u-del',
        clerkId: 'clerk_del',
        email: 'del@test.com',
        status: 'DELETED',
        role: 'ATHLETE',
      });

      await assert.rejects(
        () =>
          new Promise((resolve, reject) => {
            authenticateAndSyncUser(
              { headers: {}, auth: { userId: 'clerk_del' } },
              {},
              (err) => (err ? reject(err) : resolve())
            );
          }),
        (err) => err.statusCode === 403 && err.code === 'ACCOUNT_DELETED'
      );
    } finally {
      UserModel.findOne = originalFindOne;
      clerkClient.users.getUser = originalGetUser;
    }
  });

  test('optionalAuthenticateUser passes anonymous requests without throwing', async () => {
    const req = { headers: {} };
    let called = false;
    await new Promise((resolve) => {
      optionalAuthenticateUser(req, {}, () => {
        called = true;
        resolve();
      });
    });
    assert.equal(called, true);
    assert.equal(req.user, undefined);
  });

  test('enrichProfile omits SANGUINE_INITIATE Blood rank until MAX_XP is reached', () => {
    const trainee = authController.enrichProfile({ totalXp: 0, blood: 0 });
    assert.equal(trainee.isXpMaxed, false);
    assert.equal(trainee.bloodLevel, 0);
    assert.equal(trainee.bloodRank, 'NONE');
    assert.equal(trainee.bloodInfo, null);

    const maxed = authController.enrichProfile({ totalXp: MAX_XP, blood: 1200, isXpMaxed: true });
    assert.equal(maxed.isXpMaxed, true);
    assert.equal(maxed.bloodLevel, 2);
    assert.equal(maxed.bloodRank, 'CRIMSON_STALKER');
    assert.ok(maxed.bloodInfo);
  });

  test('exercise.controller uses req.validated.query and Mongo req.user._id for getLastPerformance', async () => {
    const originalListExercises = exerciseService.listExercises;
    const originalLastPerf = workoutService.getExerciseLastPerformance;
    let capturedQuery;
    let capturedPerfUserId;

    exerciseService.listExercises = async (q) => {
      capturedQuery = q;
      return { exercises: [], pagination: {} };
    };
    workoutService.getExerciseLastPerformance = async (_id, uid) => {
      capturedPerfUserId = uid;
      return { sets: [] };
    };

    try {
      const mockRes = { req: {}, status() { return this; }, json(b) { return b; } };
      await exerciseController.listExercises(
        {
          query: { q: 'bench', muscle: 'CHEST' },
          validated: { query: { search: 'bench', primaryMuscle: 'CHEST', limit: 50, page: 1 } },
        },
        mockRes,
        (err) => { if (err) throw err; }
      );
      assert.equal(capturedQuery.search, 'bench');
      assert.equal(capturedQuery.primaryMuscle, 'CHEST');

      await exerciseController.getLastPerformance(
        {
          params: { id: '507f1f77bcf86cd799439011' },
          userId: 'clerk_user_abc',
          user: { _id: 'mongo-obj-123' },
        },
        mockRes,
        (err) => { if (err) throw err; }
      );
      assert.equal(capturedPerfUserId, 'mongo-obj-123');
    } finally {
      exerciseService.listExercises = originalListExercises;
      workoutService.getExerciseLastPerformance = originalLastPerf;
    }
  });

  test('buildMuscleFilterCondition expands broad region filters across muscles and patterns', () => {
    const legs = buildMuscleFilterCondition('LEGS');
    assert.ok(Array.isArray(legs.$or));
    assert.match(legs.$or[0].primaryMuscle.$regex, /quadriceps/i);
    assert.deepEqual(legs.$or[2].movementPattern.$in, ['SQUAT', 'HINGE']);

    const custom = buildMuscleFilterCondition('Biceps Brachii');
    assert.ok(custom.primaryMuscle);
    assert.match(custom.primaryMuscle.$regex, /Biceps Brachii/);
  });

  test('workout validators accept nullable completedAt, DROP/DROPSET, and timezone-offset ISO timestamps', () => {
    const incompleteSet = workoutSetInputSchema.safeParse({
      exerciseId: '507f1f77bcf86cd799439011',
      exerciseName: 'Squat',
      setNumber: 1,
      setType: 'DROP',
      weightKg: 100,
      repsCompleted: 8,
      isCompleted: false,
      completedAt: null,
    });
    assert.equal(incompleteSet.success, true);
    assert.equal(incompleteSet.data.setType, 'DROPSET');
    assert.equal(incompleteSet.data.completedAt, null);

    const syncRes = syncSetsSchema.safeParse({
      body: {
        expectedRevision: 1,
        title: 'Push Session',
        sets: [incompleteSet.data],
      },
    });
    assert.equal(syncRes.success, true);

    const completeRes = completeWorkoutSchema.safeParse({
      body: {
        endedAt: '2026-11-28T20:15:00+05:30',
        sets: [incompleteSet.data],
      },
    });
    assert.equal(completeRes.success, true);
  });

  test('new validators validate joinCompetition, admin inviteMember, and nutrition clearDaily', () => {
    assert.equal(
      joinCompetitionSchema.safeParse({ params: { id: '507f1f77bcf86cd799439011' }, body: {} }).success,
      true
    );
    assert.equal(
      inviteMemberSchema.safeParse({ body: { email: 'not-an-email' } }).success,
      false
    );
    assert.equal(
      clearDailySchema.safeParse({ query: { date: '2026-11-28' } }).success,
      true
    );
    assert.equal(
      clearDailySchema.safeParse({ query: { date: 'invalid-date' } }).success,
      false
    );
  });

  test('updateRoutine rejects system templates with 403 instead of crashing on null userId', async () => {
    const originalFindById = WorkoutRoutineModel.findById;
    WorkoutRoutineModel.findById = async () => ({
      _id: 'tpl-1',
      isTemplate: true,
      isArchived: false,
      userId: null,
    });

    try {
      await assert.rejects(
        updateRoutine('tpl-1', 'user-1', { name: 'Hack' }),
        (err) => err.statusCode === 403
      );
    } finally {
      WorkoutRoutineModel.findById = originalFindById;
    }
  });

  test('competition and social services strip passcodes, emails, and shield minors on leaderboards', async () => {
    const originalCompFindById = CompetitionModel.findById;
    const originalParticipantFind = CompetitionParticipantModel.find;
    const originalParticipantCount = CompetitionParticipantModel.countDocuments;
    const originalProfileFind = ProfileModel.find;
    const originalTeamFindOne = TeamModel.findOne;
    const originalTeamCreate = TeamModel.create;
    const originalTeamMemberCreate = TeamMemberModel.create;

    let compSelectArg = '';
    CompetitionModel.findById = () => ({
      select(arg) { compSelectArg = arg; return this; },
      populate() { return this; },
      lean: async () => ({ _id: 'comp-1', title: 'Meet', isPrivate: false }),
    });
    CompetitionParticipantModel.find = () => ({
      populate() { return this; },
      sort() { return this; },
      skip() { return this; },
      limit() { return this; },
      lean: async () => [
        {
          currentScore: 400,
          approvedSubmissionsCount: 1,
          userId: { _id: 'minor-1', firstName: 'Kid', lastName: 'Secret', isMinor: true },
        },
      ],
    });
    CompetitionParticipantModel.countDocuments = async () => 1;
    ProfileModel.find = () => ({
      select() { return this; },
      lean: async () => [{ userId: 'minor-1', displayName: 'MinorName', totalXp: 500 }],
    });

    TeamModel.findOne = async () => null;
    TeamModel.create = async (payload) => ({
      toObject: () => ({ _id: 'team-1', ...payload }),
    });
    TeamMemberModel.create = async () => ({});

    try {
      await competitionService.getCompetitionById('comp-1', null);
      assert.equal(compSelectArg, '-passcode');

      const compBoard = await competitionService.getCompetitionLeaderboard('comp-1');
      assert.equal(compBoard.leaderboard[0].userId._id, null);
      assert.equal(compBoard.leaderboard[0].userId.email, undefined);

      const publicBoard = await leaderboardService.getCompetitionLeaderboard('comp-1');
      assert.equal(publicBoard.rankings[0].userId, null);
      assert.equal(publicBoard.rankings[0].displayName, 'Reaper Athlete (Minor)');

      const createdTeam = await socialService.createTeam('user-1', {
        name: 'Iron [Guild]',
        isPrivate: true,
        passcode: '1234',
      });
      assert.equal(createdTeam.passcode, undefined);
    } finally {
      CompetitionModel.findById = originalCompFindById;
      CompetitionParticipantModel.find = originalParticipantFind;
      CompetitionParticipantModel.countDocuments = originalParticipantCount;
      ProfileModel.find = originalProfileFind;
      TeamModel.findOne = originalTeamFindOne;
      TeamModel.create = originalTeamCreate;
      TeamMemberModel.create = originalTeamMemberCreate;
    }
  });

  test('joinCompetition blocks disqualified athletes and submitEntry passes athlete weight/gender', async () => {
    const originalCompFindById = CompetitionModel.findById;
    const originalParticipantFindOne = CompetitionParticipantModel.findOne;
    const originalWorkoutFindOne = WorkoutSessionModel.findOne;
    const originalProfileFindOne = ProfileModel.findOne;
    const originalSubFindOne = CompetitionSubmissionModel.findOne;
    const originalSubCreate = CompetitionSubmissionModel.create;

    CompetitionModel.findById = async () => ({
      _id: 'comp-dots',
      scoringMode: 'RELATIVE_STRENGTH',
      status: 'ACTIVE',
      participantsCount: 1,
      participantLimit: 100,
      registrationDeadline: new Date(Date.now() + 86400000),
      isPrivate: false,
      targetExerciseIds: [],
    });

    CompetitionParticipantModel.findOne = async () => ({ status: 'DISQUALIFIED' });
    await assert.rejects(
      competitionService.joinCompetition('comp-dots', 'u-1'),
      (err) => err.statusCode === 403
    );

    CompetitionParticipantModel.findOne = async () => ({ _id: 'part-1', status: 'REGISTERED' });
    WorkoutSessionModel.findOne = async () => ({
      _id: 'wk-1',
      sets: [{ exerciseId: 'ex-1', weightKg: 100, repsCompleted: 1, isCompleted: true, setType: 'WORKING' }],
    });
    ProfileModel.findOne = () => ({
      select: () => ({ lean: async () => ({ weight: 60, gender: 'FEMALE' }) }),
    });
    CompetitionSubmissionModel.findOne = async () => null;
    let createdScore;
    CompetitionSubmissionModel.create = async (doc) => {
      createdScore = doc.scoreCalculated;
      return doc;
    };

    try {
      await competitionService.submitEntry('comp-dots', 'u-1', { workoutSessionId: 'wk-1' });
      // Female 60kg DOTS coefficient * 100kg is ~112.9 (higher than male 75kg default ~71.4)
      assert.ok(createdScore > 100, `Expected female 60kg DOTS score > 100, got ${createdScore}`);
    } finally {
      CompetitionModel.findById = originalCompFindById;
      CompetitionParticipantModel.findOne = originalParticipantFindOne;
      WorkoutSessionModel.findOne = originalWorkoutFindOne;
      ProfileModel.findOne = originalProfileFindOne;
      CompetitionSubmissionModel.findOne = originalSubFindOne;
      CompetitionSubmissionModel.create = originalSubCreate;
    }
  });

  test('adminService.adjustUserXp clamps XP at MAX_XP within transaction', async () => {
    const originalStartSession = mongoose.startSession;
    const originalProfileFindOne = ProfileModel.findOne;
    const originalLedgerCreate = ProgressionLedgerModel.create;
    const originalAuditCreate = AuditLogModel.create;

    mongoose.startSession = async () => ({
      withTransaction: async (fn) => fn(),
      endSession: async () => {},
    });

    const profileDoc = {
      userId: 'u-1',
      totalXp: MAX_XP - 10,
      blood: 0,
      save: async () => {},
    };
    ProfileModel.findOne = () => ({ session: async () => profileDoc });
    ProgressionLedgerModel.create = async (docs) => docs;
    AuditLogModel.create = async (docs) => docs;

    try {
      const res = await adminService.adjustUserXp('admin-1', 'u-1', 500, 'Event prize adjustment', '127.0.0.1');
      assert.equal(res.newTotalXp, MAX_XP);
      assert.equal(res.appliedDelta, 10);
      assert.equal(res.isXpMaxed, true);
      assert.equal(profileDoc.bloodLevel, 1);
      assert.equal(profileDoc.bloodRank, 'SANGUINE_INITIATE');
    } finally {
      mongoose.startSession = originalStartSession;
      ProfileModel.findOne = originalProfileFindOne;
      ProgressionLedgerModel.create = originalLedgerCreate;
      AuditLogModel.create = originalAuditCreate;
    }
  });

  test('questService.claimQuestReward reports Blood Essence when maxed', async () => {
    const originalQuestFindOne = UserQuestProgressModel.findOne;
    const originalProfileFindOne = ProfileModel.findOne;
    const originalStartSession = mongoose.startSession;
    const originalLedgerFindOne = ProgressionLedgerModel.findOne;
    const originalLedgerFind = ProgressionLedgerModel.find;
    const originalLedgerCreate = ProgressionLedgerModel.create;

    UserQuestProgressModel.findOne = async () => ({
      _id: new mongoose.Types.ObjectId(),
      questId: 'iron_toll',
      title: 'The Iron Toll',
      archetype: 'VOLUME_TARGET',
      xpReward: 75,
      isCompleted: true,
      isClaimed: false,
      save: async () => {},
    });
    mongoose.startSession = async () => ({
      withTransaction: async (fn) => fn(),
      endSession: async () => {},
    });
    ProgressionLedgerModel.findOne = () => ({ session: () => null });
    ProgressionLedgerModel.find = () => ({ session: () => ({ lean: async () => [] }) });
    ProgressionLedgerModel.create = async (doc) => doc;
    const maxedProfile = {
      userId: 'u-max',
      totalXp: MAX_XP,
      isXpMaxed: true,
      blood: 0,
      bloodLevel: 1,
      bloodRank: 'SANGUINE_INITIATE',
      timezone: 'Asia/Kolkata',
      save: async () => {},
    };
    ProfileModel.findOne = () => ({
      select: () => ({ lean: async () => ({ timezone: 'Asia/Kolkata' }) }),
      session: () => maxedProfile,
    });

    try {
      const questId = new mongoose.Types.ObjectId();
      const claimRes = await questService.claimQuestReward('u-max', questId);
      assert.match(claimRes.message, /\+(45|50|55|60|65|70|75) Blood added/);
    } finally {
      UserQuestProgressModel.findOne = originalQuestFindOne;
      ProfileModel.findOne = originalProfileFindOne;
      mongoose.startSession = originalStartSession;
      ProgressionLedgerModel.findOne = originalLedgerFindOne;
      ProgressionLedgerModel.find = originalLedgerFind;
      ProgressionLedgerModel.create = originalLedgerCreate;
    }
  });

  test('questService evaluates RPE >= 8 sets as RIR <= 2 and separates Blood quest/workout caps', async () => {
    const originalQuestFind = UserQuestProgressModel.find;
    let savedQuest;
    UserQuestProgressModel.find = () => ({
      session: async () => [
        {
          targetMetric: 'RIR_THRESHOLD',
          targetValue: 2,
          currentValue: 0,
          isCompleted: false,
          async save() {
            savedQuest = this;
          },
        },
      ],
    });

    try {
      await questService.evaluateQuestsFromWorkout(
        'u-1',
        { sets: [{ isCompleted: true, setType: 'WORKING', rpe: 9, rir: null }] },
        {},
        'UTC'
      );
      assert.equal(savedQuest?.isCompleted, true);
      assert.equal(savedQuest?.currentValue, 1);
    } finally {
      UserQuestProgressModel.find = originalQuestFind;
    }

    // Also ensure Blood mode classifies QUEST_COMPLETE separately from WORKOUT_COMPLETE
    const originalStartSession = mongoose.startSession;
    const originalLedgerFindOne = ProgressionLedgerModel.findOne;
    const originalLedgerFind = ProgressionLedgerModel.find;
    const originalLedgerCreate = ProgressionLedgerModel.create;
    const originalProfileFindOne = ProfileModel.findOne;
    const { awardProgressionXp } = require('../../src/services/progression.service');

    mongoose.startSession = async () => ({
      withTransaction: async (fn) => fn(),
      endSession: async () => {},
    });
    ProgressionLedgerModel.findOne = () => ({ session: () => null });
    ProgressionLedgerModel.find = () => ({
      session: () => ({
        lean: async () => [
          {
            createdAt: new Date(),
            sourceType: 'BLOOD_GAIN',
            bloodDelta: 300,
            metadata: { originalSourceType: 'REST_DAY_ADHERENCE' },
          },
        ],
      }),
    });
    ProgressionLedgerModel.create = async (doc) => doc;
    ProfileModel.findOne = () => ({
      session: () => ({
        totalXp: MAX_XP,
        isXpMaxed: true,
        blood: 100,
        bloodLevel: 1,
        bloodRank: 'SANGUINE_INITIATE',
        save: async () => {},
      }),
    });

    try {
      const bloodRes = await awardProgressionXp({
        userId: 'u-max',
        sourceType: 'WORKOUT_COMPLETE',
        sourceId: new mongoose.Types.ObjectId(),
        xpDelta: 600,
        timezone: 'UTC',
      });
      // Remaining total cap = 850 - 300 (rest day) = 550, NOT falsely reduced to 300 by rest day being misclassified as workout
      assert.equal(bloodRes.bloodGranted, 550);
    } finally {
      mongoose.startSession = originalStartSession;
      ProgressionLedgerModel.findOne = originalLedgerFindOne;
      ProgressionLedgerModel.find = originalLedgerFind;
      ProgressionLedgerModel.create = originalLedgerCreate;
      ProfileModel.findOne = originalProfileFindOne;
    }
  });
});
