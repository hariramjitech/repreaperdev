const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { ProfileModel } = require('../../src/models/profile.model');
const {
  UserModel,
  UserRoles,
  calculateAge,
} = require('../../src/models/user.model');
const {
  GuardianConsentModel,
} = require('../../src/models/guardianConsent.model');
const {
  createInitialWorkoutSets,
  getRoutineExercisesForToday,
  formatSession,
} = require('../../src/services/workout.service');
const {
  completeWorkoutSchema,
  startWorkoutSchema,
} = require('../../src/validators/workout.validator');

describe('Database model consistency', () => {
  test('profiles default to private visibility', () => {
    const profile = new ProfileModel({
      userId: new mongoose.Types.ObjectId(),
      clerkId: 'clerk_test_user',
    });

    assert.equal(profile.privacyVisibility, 'PRIVATE');
    assert.deepEqual(profile.equipmentAccess, ['BODYWEIGHT', 'BARBELL', 'DUMBBELLS']);
  });

  test('legacy singular dumbbell value is normalized to the schema enum', async () => {
    const profile = new ProfileModel({
      userId: new mongoose.Types.ObjectId(),
      clerkId: 'clerk_legacy_equipment',
      equipmentAccess: ['DUMBBELL'],
    });

    await profile.validate();
    assert.deepEqual(profile.equipmentAccess, ['DUMBBELLS']);
  });

  test('guardian consent references the correct model', () => {
    assert.equal(UserModel.schema.path('guardianConsentId').options.ref, 'GuardianConsent');
  });

  test('minor age calculation handles the birthday boundary', () => {
    const today = new Date('2026-11-17T00:00:00.000Z');

    assert.equal(calculateAge('2008-11-17T00:00:00.000Z', today), 18);
    assert.equal(calculateAge('2008-11-18T00:00:00.000Z', today), 17);
  });

  test('pending consent does not require approval evidence', async () => {
    const consent = new GuardianConsentModel({
      minorUserId: new mongoose.Types.ObjectId(),
      guardianEmail: 'Guardian@Example.com',
      consentTokenHash: 'token-hash',
    });

    await consent.validate();
    assert.equal(consent.guardianEmail, 'guardian@example.com');
  });

  test('approved consent requires guardian verification evidence', async () => {
    const consent = new GuardianConsentModel({
      minorUserId: new mongoose.Types.ObjectId(),
      guardianEmail: 'guardian@example.com',
      consentTokenHash: 'token-hash',
      status: 'APPROVED',
    });
    await assert.rejects(consent.validate(), (validationError) => {
      assert.ok(validationError.errors.ipAddress);
      assert.ok(validationError.errors.userAgent);
      return true;
    });
  });

  test('approved consent accepts recorded verification evidence', async () => {
    const consent = new GuardianConsentModel({
      minorUserId: new mongoose.Types.ObjectId(),
      guardianEmail: 'guardian@example.com',
      consentTokenHash: 'token-hash',
      status: 'APPROVED',
      verifiedAt: new Date(),
      ipAddress: '192.0.2.1',
      userAgent: 'test-agent',
    });

    await consent.validate();
  });

  test('minor role is part of the user role enum', () => {
    assert.equal(UserRoles.MINOR_ATHLETE, 'MINOR_ATHLETE');
    assert.ok(UserModel.schema.path('role').enumValues.includes(UserRoles.MINOR_ATHLETE));
  });

  test('routine starts with one correctly scheduled day of persisted working sets', () => {
    const routine = {
      schedule: [
        {
          dayNumber: 1,
          isRestDay: false,
          exercises: [{
            _id: 'routine-exercise',
            exerciseId: '507f1f77bcf86cd799439011',
            exerciseName: 'Barbell Squat',
            targetSets: 2,
            targetRepsMin: 6,
            targetRpe: 8,
          }],
        },
        {
          dayNumber: 2,
          isRestDay: false,
          exercises: [{
            exerciseId: '507f1f77bcf86cd799439012',
            exerciseName: 'Bench Press',
            targetSets: 1,
            targetRepsMin: 8,
          }],
        },
      ],
    };

    const monday = new Date('2026-11-16T12:00:00.000Z');
    const sets = createInitialWorkoutSets(routine, monday);

    assert.equal(getRoutineExercisesForToday(routine, monday).length, 1);
    assert.equal(sets.length, 2);
    assert.equal(sets[0].exerciseId, '507f1f77bcf86cd799439011');
    assert.equal(sets[0].repsCompleted, 6);
    assert.equal(sets[0].isCompleted, false);
  });

  test('session formatter exposes backend repsCompleted as frontend reps', () => {
    const session = formatSession({
      sets: [{
        exerciseId: '507f1f77bcf86cd799439011',
        exerciseName: 'Barbell Squat',
        setNumber: 1,
        repsCompleted: 8,
        weightKg: 50,
        isCompleted: true,
      }],
    });

    assert.equal(session.exercises[0].sets[0].reps, 8);
  });

  test('workout API schemas accept the routine-start and final-set payloads', () => {
    const exerciseId = '507f1f77bcf86cd799439011';
    const start = startWorkoutSchema.safeParse({
      body: {
        title: 'Push Day',
        routineId: '507f191e810c19729de860ea',
        routineDayNumber: 2,
      },
    });
    const completion = completeWorkoutSchema.safeParse({
      body: {
        title: 'Push Day',
        perceivedRpe: 9,
        durationSeconds: 240,
        sets: [{
          setId: 'routine-set-1',
          exerciseId,
          exerciseName: 'Bench Press',
          setNumber: 1,
          setType: 'WORKING',
          weightKg: 50,
          repsCompleted: 8,
          rpe: 8,
          isCompleted: true,
        }],
      },
    });

    assert.equal(start.success, true);
    assert.equal(completion.success, true);
  });
});
