const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const {
  updateWorkoutSchema,
  workoutIdParamSchema,
} = require('../../src/validators/workout.validator');
const {
  updateWorkout,
  deleteWorkout,
  validateSetCountLimits,
  completeWorkout,
  discardWorkout,
  getCompletionTiming,
} = require('../../src/services/workout.service');
const { WorkoutSessionModel } = require('../../src/models/workoutSession.model');
const {
  calculateLevelFromXp,
  getRankForXp,
  calculateSessionXp,
} = require('../../src/constants/ranks.constants');
const { calculateEstimated1RM } = require('../../src/services/personalRecord.service');
const { evaluateSessionPersonalRecords } = require('../../src/services/personalRecord.service');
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

  test('workout set limits apply to all write paths', () => {
    const sets = Array.from({ length: 12 }, (_, index) => ({
      exerciseId: '507f1f77bcf86cd799439011',
      setNumber: index + 1,
    }));

    assert.doesNotThrow(() => validateSetCountLimits(sets));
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

  test('completion cannot use client duration to bypass the velocity guardrail', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
    WorkoutSessionModel.findOne = async () => ({
      status: 'IN_PROGRESS',
      startedAt: new Date(Date.now() - 1000),
      sets: Array.from({ length: 4 }, (_, index) => ({
        exerciseId: 'exercise-id',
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
    }
  });

  test('completed workout retries return the saved progression result', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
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
    }
  });

  test('discarded and completed workouts cannot take invalid state transitions', async () => {
    const originalFindOne = WorkoutSessionModel.findOne;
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
    // Starting athlete with 1,000 XP (Level 2 Iron Initiate)
    const originalXp = 1000;
    const originalLevel = calculateLevelFromXp(originalXp);
    const originalRank = getRankForXp(originalXp);
    assert.equal(originalLevel.level, 2);
    assert.equal(originalRank.id, 'IRON_INITIATE');

    // Workout awarded +20 XP (e.g. 8 XP session + bonuses)
    const workoutAwardedXp = 20;
    const revertedXp = Math.max(0, originalXp - workoutAwardedXp);
    assert.equal(revertedXp, 980);

    // Reverted level and rank should drop back to Level 1 Trainee
    const revertedLevel = calculateLevelFromXp(revertedXp);
    const revertedRank = getRankForXp(revertedXp);
    assert.equal(revertedLevel.level, 1);
    assert.equal(revertedRank.id, 'TRAINEE');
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

  test('Workout service exposes updateWorkout and deleteWorkout functions', () => {
    assert.equal(typeof updateWorkout, 'function');
    assert.equal(typeof deleteWorkout, 'function');
  });
});
