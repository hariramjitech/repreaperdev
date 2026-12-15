const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const {
  updateWorkoutSchema,
  syncSetsSchema,
  completeWorkoutSchema,
  workoutIdParamSchema,
} = require('../../src/validators/workout.validator');
const {
  startWorkout,
  updateWorkout,
  deleteWorkout,
  validateSetCountLimits,
  validateExerciseReferences,
  completeWorkout,
  discardWorkout,
  getCompletionTiming,
  pauseWorkout,
  resumeWorkout,
  syncWorkoutSets,
  getExerciseLastPerformance,
  getProgressiveOverloadAnalytics,
} = require('../../src/services/workout.service');
const { WorkoutSessionModel } = require('../../src/models/workoutSession.model');
const { ExerciseModel } = require('../../src/models/exercise.model');
const {
  calculateLevelFromXp,
  getRankForXp,
  calculateSessionXp,
} = require('../../src/constants/ranks.constants');
const {
  calculateEstimated1RM,
  evaluateSessionPersonalRecords,
  recomputeAffectedPersonalRecords,
} = require('../../src/services/personalRecord.service');
const { PersonalRecordModel } = require('../../src/models/personalRecord.model');

describe('Workout Edit and Delete Suite', () => {
  test('updateWorkoutSchema validates correct payloads and rejects out-of-range values', () => {
    // Valid update payload
    const validResult = updateWorkoutSchema.safeParse({
      body: {
        title: 'Heavy Deadlift Session (Edited)',
        notes: 'Felt strong, added 5kg on last set',
        perceivedRpe: 9,
        durationSeconds: 3600,
        sets: [
          {
            exerciseId: '507f1f77bcf86cd799439011',
            exerciseName: 'Deadlift',
            setNumber: 1,
            setType: 'WORKING',
            weightKg: 180,
            repsCompleted: 5,
            rpe: 8,
            isCompleted: true,
          },
        ],
      },
    });
    assert.equal(validResult.success, true);
    assert.equal(validResult.data.body.title, 'Heavy Deadlift Session (Edited)');

    // Rejects RPE > 10
    const invalidRpe = updateWorkoutSchema.safeParse({
      body: {
        perceivedRpe: 15,
      },
    });
    assert.equal(invalidRpe.success, false);

    // Rejects empty title string
    const emptyTitle = updateWorkoutSchema.safeParse({
      body: {
        title: '   ',
      },
    });
    assert.equal(emptyTitle.success, false);

    const statusChange = updateWorkoutSchema.safeParse({
      body: {
        status: 'COMPLETED',
      },
    });
    assert.equal(statusChange.success, false);
  });

  test('workout set limits apply to all write paths', async () => {
    const sets = Array.from({ length: 12 }, (_, index) => ({
      exerciseId: '507f1f77bcf86cd799439011',
      setNumber: index + 1,
    }));

    assert.doesNotThrow(() => validateSetCountLimits(sets));
    assert.doesNotThrow(() => validateSetCountLimits(undefined));
    await assert.doesNotReject(() => validateExerciseReferences(undefined));
    assert.throws(
      () => validateSetCountLimits([...sets, { ...sets[0], setNumber: 13 }]),
      /maximum 12 sets allowed per exercise/
    );
  });

  test('completion timing is derived from the session and rejects invalid end times', () => {
    const startedAt = new Date('2026-11-17T10:00:00.000Z');
    const now = new Date('2026-11-17T10:10:00.000Z');
    const workout = { startedAt };

    assert.deepEqual(getCompletionTiming(workout, '2026-11-17T10:05:00.000Z', now), {
      endedAt: new Date('2026-11-17T10:05:00.000Z'),
      durationSeconds: 300,
    });
    assert.throws(
      () => getCompletionTiming(workout, '2026-11-17T09:59:59.000Z', now),
      /between its start time and the current time/
    );
    assert.throws(
      () => getCompletionTiming(workout, '2026-11-17T10:10:01.000Z', now),
      /between its start time and the current time/
    );
  });

  test('completion timing excludes completed and currently active pause intervals', () => {
    const workout = {
      startedAt: new Date('2026-11-17T10:00:00.000Z'),
      pausedAt: new Date('2026-11-17T10:04:00.000Z'),
      totalPausedSeconds: 60,
    };
    const now = new Date('2026-11-17T10:10:00.000Z');

    assert.deepEqual(getCompletionTiming(workout, '2026-11-17T10:05:00.000Z', now), {
      endedAt: new Date('2026-11-17T10:05:00.000Z'),
      durationSeconds: 180,
    });
  });

  test('workout pause and resume persist time outside the active duration', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    const session = {
      status: 'IN_PROGRESS',
      pausedAt: null,
      totalPausedSeconds: 0,
      save: async () => {},
    };

    try {
      WorkoutSessionModel.findOne = async () => session;
      const paused = await pauseWorkout('workout-1', 'athlete-1');
      assert.ok(paused.pausedAt);

      session.pausedAt = new Date(Date.now() - 3000);
      const resumed = await resumeWorkout('workout-1', 'athlete-1');
      assert.equal(resumed.pausedAt, null);
      assert.ok(resumed.totalPausedSeconds >= 3);
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
    }
  });

  test('completion cannot use client duration to bypass the velocity guardrail', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    const originalStartSession = mongoose.startSession;
    const originalExerciseFind = ExerciseModel.find;
    mongoose.startSession = async () => ({
      withTransaction: async (callback) => callback(),
      endSession: async () => {},
    });
    ExerciseModel.find = () => ({
      select: () => ({
        lean: async () => [{ _id: '507f1f77bcf86cd799439011', canonicalName: 'Squat' }],
      }),
    });
    WorkoutSessionModel.findOne = async () => ({
      status: 'IN_PROGRESS',
      startedAt: new Date(Date.now() - 1000),
      sets: Array.from({ length: 4 }, (_, index) => ({
        exerciseId: '507f1f77bcf86cd799439011',
        exerciseName: 'Squat',
        setType: 'WORKING',
        weightKg: 20,
        repsCompleted: 8,
        isCompleted: true,
        setNumber: index + 1,
      })),
    });

    try {
      await assert.rejects(
        completeWorkout('workout-id', 'user-id', {
          durationSeconds: 600,
        }),
        (error) => error.statusCode === 400 && error.code === 'SUSPICIOUS_VELOCITY'
      );
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
      mongoose.startSession = originalStartSession;
      ExerciseModel.find = originalExerciseFind;
    }
  });

  test('completed workout retries return the saved progression result', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    const originalStartSession = mongoose.startSession;
    mongoose.startSession = async () => ({
      withTransaction: async (callback) => callback(),
      endSession: async () => {},
    });
    const savedResult = {
      newPersonalRecords: [{ type: 'MAX_WEIGHT', value: 100 }],
      progression: { xpGranted: 5 },
      xpAwarded: 5,
      bloodAwarded: 0,
      newXp: 500,
      newBlood: 0,
      prCount: 1,
      message: 'Workout completed, PRs checked, and XP awarded successfully.',
    };
    WorkoutSessionModel.findOne = async () => ({
      status: 'COMPLETED',
      completionResult: savedResult,
      sets: [],
    });

    try {
      const result = await completeWorkout('workout-id', 'user-id', {});
      assert.deepEqual(result.newPersonalRecords, savedResult.newPersonalRecords);
      assert.deepEqual(result.progression, savedResult.progression);
      assert.equal(result.xpAwarded, savedResult.xpAwarded);
      assert.equal(result.newXp, savedResult.newXp);
      assert.equal(result.isAlreadyCompleted, true);
      assert.equal(result.message, savedResult.message);
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
      mongoose.startSession = originalStartSession;
    }
  });

  test('discarded and completed workouts cannot take invalid state transitions', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    const originalStartSession = mongoose.startSession;
    mongoose.startSession = async () => ({
      withTransaction: async (callback) => callback(),
      endSession: async () => {},
    });
    const workout = { status: 'DISCARDED' };
    WorkoutSessionModel.findOne = async () => workout;

    try {
      await assert.rejects(
        completeWorkout('workout-id', 'user-id', {}),
        (error) => error.statusCode === 400
      );

      workout.status = 'COMPLETED';
      await assert.rejects(
        discardWorkout('workout-id', 'user-id'),
        (error) => error.statusCode === 400
      );
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
      mongoose.startSession = originalStartSession;
    }
  });

  test('set sync requires a revision and rejects a stale write atomically', async () => {
    const validPayload = syncSetsSchema.safeParse({
      body: { expectedRevision: 3, sets: [] },
    });
    assert.equal(validPayload.success, true);
    assert.equal(syncSetsSchema.safeParse({ body: { sets: [] } }).success, false);

    const originalFindOne = WorkoutSessionModel.findOne;
    const originalFindOneAndUpdate = WorkoutSessionModel.findOneAndUpdate;
    WorkoutSessionModel.findOne = async () => ({ status: 'IN_PROGRESS', revision: 3 });
    let updateFilter;
    WorkoutSessionModel.findOneAndUpdate = async (filter) => {
      updateFilter = filter;
      return null;
    };

    try {
      await assert.rejects(
        syncWorkoutSets('workout-id', 'user-id', [], 3),
        (error) => error.statusCode === 409 && error.code === 'WORKOUT_REVISION_CONFLICT'
      );
      assert.equal(updateFilter.revision, 3);
      assert.equal(updateFilter.status, 'IN_PROGRESS');
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
      WorkoutSessionModel.findOneAndUpdate = originalFindOneAndUpdate;
    }
  });

  test('syncWorkoutSets gracefully merges sets when client expectedRevision is behind server revision', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    const originalFindOneAndUpdate = WorkoutSessionModel.findOneAndUpdate;
    const originalExerciseFind = ExerciseModel.find;
    const exerciseId = '507f1f77bcf86cd799439011';

    ExerciseModel.find = () => ({
      select: () => ({
        lean: async () => [{ _id: exerciseId, canonicalName: 'Barbell Squat' }],
      }),
    });

    WorkoutSessionModel.findOne = async () => ({
      status: 'IN_PROGRESS',
      revision: 3,
      sets: [
        { setId: 'set-1', exerciseId, exerciseName: 'Barbell Squat', setNumber: 1, weightKg: 100, repsCompleted: 8, isCompleted: true },
      ],
    });

    let savedRevision;
    let savedSets;
    WorkoutSessionModel.findOneAndUpdate = async (filter, update) => {
      savedRevision = update.$set.revision;
      savedSets = update.$set.sets;
      return { revision: savedRevision, sets: savedSets };
    };

    try {
      const result = await syncWorkoutSets('workout-id', 'user-id', [
        { setId: 'set-1', exerciseId, exerciseName: 'Barbell Squat', setNumber: 1, weightKg: 100, repsCompleted: 8, isCompleted: true },
        { setId: 'set-2', exerciseId, exerciseName: 'Barbell Squat', setNumber: 2, weightKg: 105, repsCompleted: 6, isCompleted: true },
      ], 2);

      assert.ok(result);
      assert.equal(savedRevision, 4);
      assert.equal(savedSets.length, 2);
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
      WorkoutSessionModel.findOneAndUpdate = originalFindOneAndUpdate;
      ExerciseModel.find = originalExerciseFind;
    }
  });

  test('workout set writes validate exercise IDs and replace client names with catalogue names', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    const originalFindOneAndUpdate = WorkoutSessionModel.findOneAndUpdate;
    const originalExerciseFind = ExerciseModel.find;
    const exerciseId = '507f1f77bcf86cd799439011';
    let update;
    WorkoutSessionModel.findOne = async () => ({ status: 'IN_PROGRESS', revision: 2 });
    WorkoutSessionModel.findOneAndUpdate = async (_filter, nextUpdate) => {
      update = nextUpdate;
      return { revision: 3, sets: nextUpdate.$set.sets };
    };
    ExerciseModel.find = () => ({
      select: () => ({
        lean: async () => [{ _id: exerciseId, canonicalName: 'Barbell Squat' }],
      }),
    });

    try {
      await syncWorkoutSets('workout-id', 'user-id', [{
        exerciseId,
        exerciseName: 'Fake exercise',
        setNumber: 1,
        weightKg: 50,
        repsCompleted: 8,
      }], 2);
      assert.equal(update.$set.revision, 3);
      assert.equal(update.$set.sets[0].exerciseName, 'Barbell Squat');
      await assert.rejects(
        syncWorkoutSets('workout-id', 'user-id', [{
          exerciseId: 'not-an-object-id',
          exerciseName: 'Unknown',
          setNumber: 1,
          weightKg: 50,
          repsCompleted: 8,
        }], 2),
        (error) => error.statusCode === 400
      );
      await assert.rejects(
        syncWorkoutSets('workout-id', 'user-id', [{
          exerciseId: '507f1f77bcf86cd799439012',
          exerciseName: 'Unpublished or missing',
          setNumber: 1,
          weightKg: 50,
          repsCompleted: 8,
        }], 2),
        (error) => error.statusCode === 400
      );
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
      WorkoutSessionModel.findOneAndUpdate = originalFindOneAndUpdate;
      ExerciseModel.find = originalExerciseFind;
    }
  });

  test('workout deletion runs inside a MongoDB transaction', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    const originalStartSession = mongoose.startSession;
    let transactionStarted = false;
    let sessionEnded = false;
    WorkoutSessionModel.findOne = async () => null;
    mongoose.startSession = async () => ({
      withTransaction: async (callback) => {
        transactionStarted = true;
        await callback();
      },
      endSession: async () => {
        sessionEnded = true;
      },
    });

    try {
      await assert.rejects(
        deleteWorkout('workout-id', 'user-id'),
        (error) => error.statusCode === 404
      );
      assert.equal(transactionStarted, true);
      assert.equal(sessionEnded, true);
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
      mongoose.startSession = originalStartSession;
    }
  });

  test('workoutIdParamSchema enforces valid 24-character hex ObjectId', () => {
    const validParam = workoutIdParamSchema.safeParse({
      params: { id: '507f1f77bcf86cd799439011' },
    });
    assert.equal(validParam.success, true);

    const invalidParam = workoutIdParamSchema.safeParse({
      params: { id: 'invalid-id' },
    });
    assert.equal(invalidParam.success, false);
  });

  test('XP Reversion calculations correctly downgrade level and rank when workout is deleted', () => {
    // Starting athlete with 2,000 XP (Level 5 D-Rank Striker)
    const originalXp = 2000;
    const originalLevel = calculateLevelFromXp(originalXp);
    const originalRank = getRankForXp(originalXp);
    assert.equal(originalLevel.level, 5);
    assert.equal(originalRank.id, 'D_RANK');

    // Workout awarded +100 XP
    const workoutAwardedXp = 100;
    const revertedXp = Math.max(0, originalXp - workoutAwardedXp);
    assert.equal(revertedXp, 1900);

    // Reverted level and rank should drop back to Level 4 E-Rank Trainee
    const revertedLevel = calculateLevelFromXp(revertedXp);
    const revertedRank = getRankForXp(revertedXp);
    assert.equal(revertedLevel.level, 4);
    assert.equal(revertedRank.id, 'E_RANK');
  });

  test('Epley 1RM accurately computes benchmark values', () => {
    // 100kg for 1 rep = 100kg
    assert.equal(calculateEstimated1RM(100, 1), 100);
    // 100kg for 10 reps: 100 * (1 + 10/30) = 133.3kg
    assert.equal(calculateEstimated1RM(100, 10), 133.3);
  });

  test('session personal-record evaluation includes total per-exercise volume', async () => {
    const originalFindOne = PersonalRecordModel.findOne;
    const originalFindOneAndUpdate = PersonalRecordModel.findOneAndUpdate;
    const createdRecords = [];
    PersonalRecordModel.findOne = async () => null;
    PersonalRecordModel.findOneAndUpdate = async (filter, update) => {
      createdRecords.push({ type: filter.recordType, value: update.value });
      return {};
    };

    try {
      const newRecords = await evaluateSessionPersonalRecords(
        'user-id',
        'workout-id',
        [
          { exerciseId: 'exercise-id', exerciseName: 'Squat', isCompleted: true, setType: 'WORKING', weightKg: 100, repsCompleted: 3 },
          { exerciseId: 'exercise-id', exerciseName: 'Squat', isCompleted: true, setType: 'WORKING', weightKg: 50, repsCompleted: 2 },
        ]
      );

      assert.equal(createdRecords.find((record) => record.type === 'MAX_VOLUME').value, 400);
      assert.ok(newRecords.some((record) => record.type === 'MAX_VOLUME' && record.value === 400));
    } finally {
      PersonalRecordModel.findOne = originalFindOne;
      PersonalRecordModel.findOneAndUpdate = originalFindOneAndUpdate;
    }
  });

  test('recomputeAffectedPersonalRecords downgrades PR to earlier session when set weight is reduced', async () => {
    const originalFind = PersonalRecordModel.find;
    const originalFindOneAndUpdate = PersonalRecordModel.findOneAndUpdate;
    const upsertedRecords = [];

    const exerciseId = '507f1f77bcf86cd799439011';
    const session1Id = '507f1f77bcf86cd799439021';
    const session2Id = '507f1f77bcf86cd799439022';

    // Existing PR is currently attributed to session 2 (100kg)
    const existingPrs = [
      {
        _id: 'pr-1',
        userId: 'user-1',
        exerciseId,
        exerciseName: 'Bench Press',
        recordType: 'MAX_WEIGHT',
        value: 100,
        reps: 5,
        achievedInSessionId: session2Id,
      },
    ];

    // Session 1: completed earlier with 80kg
    const session1 = {
      _id: session1Id,
      userId: 'user-1',
      status: 'COMPLETED',
      completedAt: new Date('2026-11-10T10:00:00Z'),
      sets: [
        { exerciseId, exerciseName: 'Bench Press', isCompleted: true, setType: 'WORKING', weightKg: 80, repsCompleted: 5 },
      ],
    };

    // Session 2: being edited down to 70kg
    const session2Edited = {
      _id: session2Id,
      userId: 'user-1',
      status: 'COMPLETED',
      completedAt: new Date('2026-11-15T10:00:00Z'),
      sets: [
        { exerciseId, exerciseName: 'Bench Press', isCompleted: true, setType: 'WORKING', weightKg: 70, repsCompleted: 5 },
      ],
    };

    PersonalRecordModel.find = (filter) => {
      if (filter.achievedInSessionId === session2Id) {
        const currentHeld = upsertedRecords.find((r) => r.filter.recordType === 'MAX_WEIGHT' && r.update.achievedInSessionId === session2Id);
        return Promise.resolve(currentHeld ? [currentHeld.update] : []);
      }
      return Promise.resolve(existingPrs);
    };

    PersonalRecordModel.findOneAndUpdate = async (filter, update) => {
      upsertedRecords.push({ filter, update });
      return { ...filter, ...update };
    };

    try {
      const remainingSessionPrs = await recomputeAffectedPersonalRecords('user-1', session2Edited, {
        currentWorkout: session2Edited,
        completedSessions: [session1, session2Edited],
      });

      // MAX_WEIGHT should now be downgraded to session 1 with 80kg
      const maxWeightPr = upsertedRecords.find((r) => r.filter.recordType === 'MAX_WEIGHT');
      assert.ok(maxWeightPr, 'Expected MAX_WEIGHT PR to be updated');
      assert.equal(maxWeightPr.update.value, 80, 'PR value should be downgraded to 80kg');
      assert.equal(maxWeightPr.update.achievedInSessionId, session1Id, 'PR should now point to session 1');
      assert.equal(remainingSessionPrs.length, 0, 'Session 2 should hold 0 PRs after downgrade');
    } finally {
      PersonalRecordModel.find = originalFind;
      PersonalRecordModel.findOneAndUpdate = originalFindOneAndUpdate;
    }
  });

  test('recomputeAffectedPersonalRecords removes PR when exercise is removed and no other session has it', async () => {
    const originalFind = PersonalRecordModel.find;
    const originalFindOneAndDelete = PersonalRecordModel.findOneAndDelete;
    const deletedRecords = [];

    const exerciseId = '507f1f77bcf86cd799439012';
    const sessionId = '507f1f77bcf86cd799439023';

    PersonalRecordModel.find = () => Promise.resolve([
      {
        _id: 'pr-2',
        userId: 'user-1',
        exerciseId,
        exerciseName: 'Overhead Press',
        recordType: 'MAX_WEIGHT',
        value: 60,
        achievedInSessionId: sessionId,
      },
    ]);

    PersonalRecordModel.findOneAndDelete = async (filter) => {
      deletedRecords.push(filter);
      return {};
    };

    const sessionEdited = {
      _id: sessionId,
      userId: 'user-1',
      status: 'COMPLETED',
      sets: [], // Exercise removed entirely
    };

    try {
      await recomputeAffectedPersonalRecords('user-1', sessionEdited, {
        currentWorkout: sessionEdited,
        completedSessions: [sessionEdited],
      });

      assert.ok(
        deletedRecords.some((r) => r.recordType === 'MAX_WEIGHT' && r.exerciseId === exerciseId),
        'Expected MAX_WEIGHT PR to be deleted'
      );
      assert.ok(
        deletedRecords.some((r) => r.recordType === 'ESTIMATED_1RM' && r.exerciseId === exerciseId),
        'Expected ESTIMATED_1RM PR to be deleted'
      );
      assert.ok(
        deletedRecords.some((r) => r.recordType === 'MAX_VOLUME' && r.exerciseId === exerciseId),
        'Expected MAX_VOLUME PR to be deleted'
      );
    } finally {
      PersonalRecordModel.find = originalFind;
      PersonalRecordModel.findOneAndDelete = originalFindOneAndDelete;
    }
  });

  test('recomputeAffectedPersonalRecords upgrades PR when workout edit increases weight', async () => {
    const originalFind = PersonalRecordModel.find;
    const originalFindOneAndUpdate = PersonalRecordModel.findOneAndUpdate;
    const upsertedRecords = [];

    const exerciseId = '507f1f77bcf86cd799439013';
    const sessionId = '507f1f77bcf86cd799439024';

    const sessionEdited = {
      _id: sessionId,
      userId: 'user-1',
      status: 'COMPLETED',
      completedAt: new Date('2026-11-18T10:00:00Z'),
      sets: [
        { exerciseId, exerciseName: 'Deadlift', isCompleted: true, setType: 'WORKING', weightKg: 200, repsCompleted: 5 },
      ],
    };

    PersonalRecordModel.find = (filter) => {
      if (filter.achievedInSessionId === sessionId) {
        return Promise.resolve([
          {
            _id: 'pr-3',
            userId: 'user-1',
            exerciseId,
            exerciseName: 'Deadlift',
            recordType: 'MAX_WEIGHT',
            value: 200,
            reps: 5,
            achievedInSessionId: sessionId,
          },
        ]);
      }
      return Promise.resolve([]);
    };

    PersonalRecordModel.findOneAndUpdate = async (filter, update) => {
      upsertedRecords.push({ filter, update });
      return { ...filter, ...update };
    };

    try {
      const sessionPrs = await recomputeAffectedPersonalRecords('user-1', sessionEdited, {
        currentWorkout: sessionEdited,
        completedSessions: [sessionEdited],
      });

      const maxWeightPr = upsertedRecords.find((r) => r.filter.recordType === 'MAX_WEIGHT');
      assert.ok(maxWeightPr);
      assert.equal(maxWeightPr.update.value, 200);
      assert.equal(maxWeightPr.update.achievedInSessionId, sessionId);
      assert.equal(sessionPrs.length, 1);
    } finally {
      PersonalRecordModel.find = originalFind;
      PersonalRecordModel.findOneAndUpdate = originalFindOneAndUpdate;
    }
  });

  test('Workout service exposes updateWorkout and deleteWorkout functions', () => {
    assert.equal(typeof updateWorkout, 'function');
    assert.equal(typeof deleteWorkout, 'function');
  });

  test('startWorkout creates an in-progress workout session without routineId without throwing ReferenceError', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    const originalCreate = WorkoutSessionModel.create;

    WorkoutSessionModel.findOne = () => Promise.resolve(null);
    WorkoutSessionModel.create = async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
      toObject: () => doc,
    });

    try {
      const result = await startWorkout('user-1', {
        title: 'Crucible Session',
      });
      assert.ok(result);
      assert.equal(result.title, 'Crucible Session');
      assert.equal(result.intensityNumber, 1.0);
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
      WorkoutSessionModel.create = originalCreate;
    }
  });

  test('getExerciseLastPerformance returns previous completed sets and estimated 1RM', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    const exerciseId = '65f1a2b3c4d5e6f7a8b9c0d1';

    WorkoutSessionModel.findOne = () => ({
      sort: () => ({
        lean: async () => ({
          _id: new mongoose.Types.ObjectId(),
          title: 'Lower Body Strength',
          endedAt: new Date('2026-11-20T10:00:00.000Z'),
          sets: [
            {
              setId: 's-1',
              exerciseId,
              exerciseName: 'Barbell Back Squat',
              setNumber: 1,
              setType: 'WARMUP',
              weightKg: 60,
              repsCompleted: 10,
              isCompleted: true,
            },
            {
              setId: 's-2',
              exerciseId,
              exerciseName: 'Barbell Back Squat',
              setNumber: 2,
              setType: 'WORKING',
              weightKg: 140,
              repsCompleted: 8,
              isCompleted: true,
            },
            {
              setId: 's-other',
              exerciseId: 'other-exercise',
              exerciseName: 'Leg Press',
              setNumber: 1,
              setType: 'WORKING',
              weightKg: 200,
              repsCompleted: 10,
              isCompleted: true,
            },
          ],
        }),
      }),
    });

    try {
      const res = await getExerciseLastPerformance(exerciseId, 'user-1');
      assert.ok(res);
      assert.equal(res.exerciseName, 'Barbell Back Squat');
      assert.equal(res.sets.length, 2);
      assert.equal(res.sets[1].weightKg, 140);
      assert.equal(res.sets[1].repsCompleted, 8);
      // Epley: 140 * (1 + 8/30) = 177.3
      assert.equal(res.estimated1RMKg, 177.3);
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
    }
  });

  test('getExerciseLastPerformance returns empty sets when no completed session exists', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    WorkoutSessionModel.findOne = () => ({
      sort: () => ({
        lean: async () => null,
      }),
    });

    try {
      const res = await getExerciseLastPerformance('new-exercise-id', 'user-1');
      assert.ok(res);
      assert.equal(res.sets.length, 0);
      assert.equal(res.estimated1RMKg, 0);
    } finally {
      WorkoutSessionModel.findOne = originalFindOne;
    }
  });

  test('getProgressiveOverloadAnalytics aggregates volume, 1RM and micro-loading targets', async () => {
    const originalFind = WorkoutSessionModel.find;
    WorkoutSessionModel.find = () => ({
      sort: () => ({
        lean: async () => [
          {
            _id: new mongoose.Types.ObjectId(),
            title: 'Push Day 1',
            status: 'COMPLETED',
            startedAt: new Date('2026-11-10T10:00:00.000Z'),
            endedAt: new Date('2026-11-10T11:00:00.000Z'),
            totalVolumeKg: 3000,
            sets: [
              {
                exerciseId: 'bench-1',
                exerciseName: 'Barbell Bench Press',
                setNumber: 1,
                weightKg: 100,
                repsCompleted: 5,
                isCompleted: true,
              },
            ],
          },
          {
            _id: new mongoose.Types.ObjectId(),
            title: 'Push Day 2',
            status: 'COMPLETED',
            startedAt: new Date('2026-11-17T10:00:00.000Z'),
            endedAt: new Date('2026-11-17T11:00:00.000Z'),
            totalVolumeKg: 3200,
            sets: [
              {
                exerciseId: 'bench-1',
                exerciseName: 'Barbell Bench Press',
                setNumber: 1,
                weightKg: 102.5,
                repsCompleted: 5,
                isCompleted: true,
              },
            ],
          },
        ],
      }),
    });

    try {
      const res = await getProgressiveOverloadAnalytics('user-1', { exerciseId: 'bench-1' });
      assert.ok(res);
      assert.equal(res.totalWorkoutsCompleted, 2);
      assert.equal(res.trackedExercisesCount, 1);
      assert.equal(res.selectedExercise.exerciseName, 'Barbell Bench Press');
      assert.equal(res.selectedExercise.history.length, 2);
      assert.equal(res.selectedExercise.history[1].overloadStatus, 'OVERLOADED');
      assert.ok(res.nextSessionTarget);
      assert.equal(res.nextSessionTarget.loadProgression.targetWeightKg, 105);
    } finally {
      WorkoutSessionModel.find = originalFind;
    }
  });

  test('completeWorkoutSchema validates totalRestSeconds and WorkoutSessionModel persists it', () => {
    const valid = completeWorkoutSchema.safeParse({
      body: {
        durationSeconds: 3600,
        totalRestSeconds: 420,
      },
    });
    assert.equal(valid.success, true);

    const invalid = completeWorkoutSchema.safeParse({
      body: {
        totalRestSeconds: -10,
      },
    });
    assert.equal(invalid.success, false);
    assert.ok(WorkoutSessionModel.schema.path('totalRestSeconds'));
  });
});
