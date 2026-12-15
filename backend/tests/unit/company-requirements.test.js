const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const {
  computeElapsedSeconds,
  getCompletionTiming,
  computeDetailedSessionMetrics,
  computeCompletedMetrics,
  validateExerciseReferences,
  formatSession,
  resolveSidesMultiplier,
} = require('../../src/services/workout/workoutSession.helper');
const {
  completeWorkoutSchema,
  startWorkoutSchema,
} = require('../../src/validators/workout.validator');
const {
  completeWorkout,
  discardWorkout,
  deleteWorkout,
  syncWorkoutSets,
  startWorkout,
  getWorkoutHistory,
} = require('../../src/services/workout.service');
const { WorkoutSessionModel } = require('../../src/models/workoutSession.model');
const { WorkoutRoutineModel } = require('../../src/models/workoutRoutine.model');
const { ExerciseModel } = require('../../src/models/exercise.model');
const { ExerciseRequestModel } = require('../../src/models/exerciseRequest.model');
const { ProfileModel } = require('../../src/models/profile.model');
const { ProgressionLedgerModel } = require('../../src/models/progressionLedger.model');
const { PersonalRecordModel } = require('../../src/models/personalRecord.model');
const { AuditLogModel } = require('../../src/models/auditLog.model');
const { UserQuestProgressModel } = require('../../src/models/userQuestProgress.model');

const {
  updateRoutineSchema,
  saveRoutineFromWorkoutSchema,
  updateRoutineFromWorkoutSchema,
  toggleActiveRoutineSchema,
  addRoutineExerciseSchema,
  reorderRoutineExercisesSchema,
} = require('../../src/validators/routine.validator');
const routineService = require('../../src/services/routine.service');
const routineController = require('../../src/controllers/routine.controller');

const {
  calculateSessionXpBreakdown,
  buildEnrichedProfilePayload,
} = require('../../src/constants/ranks.constants');
const progressionService = require('../../src/services/progression.service');
const leaderboardService = require('../../src/services/leaderboard.service');
const { calculateSubmissionScore } = require('../../src/services/scoring.service');
const { evaluateSessionPersonalRecords } = require('../../src/services/personalRecord.service');
const { backfillWorkouts } = require('../../src/scripts/backfillMetadata');

const {
  createExerciseSchema,
  updateExerciseSchema,
  submitExerciseRequestSchema,
} = require('../../src/validators/exercise.validator');
const { approveExerciseRequestSchema } = require('../../src/validators/admin.validator');
const exerciseService = require('../../src/services/exercise.service');
const exerciseRequestService = require('../../src/services/exerciseRequest.service');
const cloudinaryService = require('../../src/services/cloudinary.service');
const geminiService = require('../../src/services/gemini.service');

describe('Company Requirement 1: Workout Timing', () => {
  test('computeElapsedSeconds handles IN_PROGRESS, paused, COMPLETED, and DISCARDED sessions', () => {
    const start = new Date('2026-12-01T10:00:00.000Z');
    const now = new Date('2026-12-01T10:30:00.000Z'); // 1800s

    assert.equal(
      computeElapsedSeconds({ status: 'IN_PROGRESS', startedAt: start, totalPausedSeconds: 120 }, now),
      1680
    );
    assert.equal(
      computeElapsedSeconds(
        {
          status: 'IN_PROGRESS',
          startedAt: start,
          pausedAt: new Date('2026-12-01T10:20:00.000Z'),
          totalPausedSeconds: 60,
        },
        now
      ),
      1140
    );
    assert.equal(
      computeElapsedSeconds({ status: 'COMPLETED', startedAt: start, durationSeconds: 945 }, now),
      945
    );
    assert.equal(
      computeElapsedSeconds({ status: 'DISCARDED', startedAt: start, durationSeconds: 300 }, now),
      300
    );
  });

  test('getCompletionTiming clamps pausedAt < startedAt and excludes active pause', () => {
    const startedAt = new Date('2026-12-01T10:00:00.000Z');
    const now = new Date('2026-12-01T10:40:00.000Z');
    const res = getCompletionTiming(
      {
        startedAt,
        pausedAt: new Date('2026-12-01T09:50:00.000Z'), // before startedAt edge case
        totalPausedSeconds: 60,
      },
      '2026-12-01T10:20:00.000Z',
      now
    );
    // pause clamped to startedAt -> 20m active pause + 60s totalPaused => 0s
    assert.equal(res.durationSeconds, 0);
  });

  test('completeWorkoutSchema accepts ISO timestamp and nullable optional fields', () => {
    const parsed = completeWorkoutSchema.safeParse({
      body: {
        title: 'Push Day',
        endedAt: '2026-12-01T10:30:00.000Z',
        perceivedRpe: null,
        notes: null,
        durationSeconds: 1800,
      },
    });
    assert.equal(parsed.success, true);

    const startParsed = startWorkoutSchema.safeParse({
      body: { title: 'Upper', routineId: null, routineDayNumber: 2 },
    });
    assert.equal(startParsed.success, true);
    assert.equal(startParsed.data.body.routineDayNumber, 2);
  });

  test('discardWorkout records endedAt, durationSeconds, and clears pausedAt', async () => {
    const origFindOne = WorkoutSessionModel.findOne;
    let saved = false;
    const doc = {
      status: 'IN_PROGRESS',
      startedAt: new Date(Date.now() - 125000),
      pausedAt: new Date(Date.now() - 5000),
      totalPausedSeconds: 10,
      save: async () => {
        saved = true;
      },
    };
    WorkoutSessionModel.findOne = async () => doc;
    try {
      const res = await discardWorkout('w1', 'u1');
      assert.equal(res.success, true);
      assert.equal(saved, true);
      assert.equal(doc.status, 'DISCARDED');
      assert.equal(doc.pausedAt, null);
      assert.ok(doc.endedAt instanceof Date);
      assert.ok(doc.durationSeconds >= 100);
    } finally {
      WorkoutSessionModel.findOne = origFindOne;
    }
  });

  test('syncWorkoutSets populates exerciseMetaMap without passing Map as session', async () => {
    const origFindOne = WorkoutSessionModel.findOne;
    const origFindOneAndUpdate = WorkoutSessionModel.findOneAndUpdate;
    const origExFind = ExerciseModel.find;
    const exId = '507f1f77bcf86cd799439011';
    let sessionArgPassed = null;
    let savedPatch = null;

    WorkoutSessionModel.findOne = async () => ({ _id: 'w1', status: 'IN_PROGRESS', revision: 1, sets: [] });
    ExerciseModel.find = () => {
      const q = {
        select: () => q,
        session: (s) => {
          sessionArgPassed = s;
          return q;
        },
        lean: async () => [
          {
            _id: exId,
            exerciseCode: 'CH-001',
            canonicalName: 'Barbell Bench Press',
            primaryMuscle: 'Chest',
            secondaryMuscles: ['Triceps'],
            equipmentRequired: 'BARBELL',
            laterality: 'BILATERAL',
          },
        ],
      };
      return q;
    };
    WorkoutSessionModel.findOneAndUpdate = async (_filter, update) => {
      savedPatch = update.$set;
      return { _id: 'w1', status: 'IN_PROGRESS', ...savedPatch };
    };

    try {
      const res = await syncWorkoutSets(
        'w1',
        'u1',
        [{ setId: 's1', exerciseId: exId, exerciseName: 'Bench', setNumber: 1, weightKg: 80, repsCompleted: 8, isCompleted: true }],
        1
      );
      assert.equal(sessionArgPassed, null);
      assert.deepEqual(savedPatch.musclesWorked.sort(), ['Chest', 'Triceps']);
      assert.deepEqual(savedPatch.equipmentUsed, ['BARBELL']);
      assert.equal(res.exercises[0].exerciseCode, 'CH-001');
    } finally {
      WorkoutSessionModel.findOne = origFindOne;
      WorkoutSessionModel.findOneAndUpdate = origFindOneAndUpdate;
      ExerciseModel.find = origExFind;
    }
  });

  test('deleteWorkout cleanly deletes IN_PROGRESS and DISCARDED sessions without ReferenceError', async () => {
    const origFindOne = WorkoutSessionModel.findOne;
    const origDeleteOne = WorkoutSessionModel.deleteOne;
    const origStartSession = mongoose.startSession;
    let deletedFilter = null;

    mongoose.startSession = async () => ({
      withTransaction: async (cb) => cb(),
      endSession: async () => {},
    });
    WorkoutSessionModel.findOne = async () => ({ _id: 'w-draft', userId: 'u1', status: 'IN_PROGRESS' });
    WorkoutSessionModel.deleteOne = async (filter) => {
      deletedFilter = filter;
      return { deletedCount: 1 };
    };

    try {
      const res = await deleteWorkout('w-draft', 'u1');
      assert.equal(res.success, true);
      assert.equal(res.revertedXp, 0);
      assert.equal(deletedFilter._id, 'w-draft');
    } finally {
      WorkoutSessionModel.findOne = origFindOne;
      WorkoutSessionModel.deleteOne = origDeleteOne;
      mongoose.startSession = origStartSession;
    }
  });

  test('completeWorkout guards nullable title and notes payloads from overwriting required title with null', async () => {
    const origFindOne = WorkoutSessionModel.findOne;
    const origStartSession = mongoose.startSession;
    const origExFind = ExerciseModel.find;
    const origProfFindOne = ProfileModel.findOne;
    const origLedgerFindOne = ProgressionLedgerModel.findOne;
    const origLedgerFind = ProgressionLedgerModel.find;
    const origLedgerCreate = ProgressionLedgerModel.create;
    const origWkAgg = WorkoutSessionModel.aggregate;
    const origPrFindOne = PersonalRecordModel.findOne;
    const origPrFindOneAndUpdate = PersonalRecordModel.findOneAndUpdate;
    const origPrCreate = PersonalRecordModel.create;
    const origPrCount = PersonalRecordModel.countDocuments;
    const origQuestFind = UserQuestProgressModel.find;
    const origQuestInsert = UserQuestProgressModel.insertMany;

    const exId = '507f1f77bcf86cd799439011';
    const uid = '507f1f77bcf86cd799439099';
    const workoutDoc = {
      _id: '507f1f77bcf86cd799439055',
      userId: uid,
      title: 'Original Push Day',
      notes: 'Old note',
      status: 'IN_PROGRESS',
      startedAt: new Date(Date.now() - 600000),
      totalPausedSeconds: 0,
      sets: [{ exerciseId: exId, exerciseName: 'Bench Press', setNumber: 1, setType: 'WORKING', weightKg: 60, repsCompleted: 10, isCompleted: true }],
      save: async () => {},
      toObject: function () { return { ...this }; },
    };
    const mockProfile = {
      userId: uid,
      timezone: 'UTC',
      totalXp: 0,
      currentLevel: 1,
      reaperRank: 'TRAINEE',
      blood: 0,
      badges: [],
      save: async () => {},
    };

    mongoose.startSession = async () => ({
      withTransaction: async (cb) => cb(),
      endSession: async () => {},
    });
    WorkoutSessionModel.findOne = async () => workoutDoc;
    ExerciseModel.find = () => ({
      select: () => ({
        lean: async () => [{ _id: exId, exerciseCode: 'CH-001', canonicalName: 'Bench Press', primaryMuscle: 'Chest', equipmentRequired: 'BARBELL', laterality: 'BILATERAL' }],
      }),
    });
    ProfileModel.findOne = async () => mockProfile;
    ProgressionLedgerModel.findOne = async () => null;
    ProgressionLedgerModel.find = () => ({ select: () => ({ lean: async () => [] }) });
    ProgressionLedgerModel.create = async () => [{}];
    WorkoutSessionModel.aggregate = async () => [];
    PersonalRecordModel.findOne = async () => null;
    PersonalRecordModel.findOneAndUpdate = async (_f, doc) => doc;
    PersonalRecordModel.create = async (docs) => docs;
    PersonalRecordModel.countDocuments = async () => 0;
    let questFindCalls = 0;
    UserQuestProgressModel.find = () => {
      questFindCalls += 1;
      if (questFindCalls === 1) return { lean: async () => [{ _id: 'q1' }] };
      return [];
    };
    UserQuestProgressModel.insertMany = async () => [];

    try {
      await completeWorkout(workoutDoc._id, uid, { title: null, notes: null });
      assert.equal(workoutDoc.title, 'Original Push Day');
      assert.equal(workoutDoc.notes, '');
    } finally {
      WorkoutSessionModel.findOne = origFindOne;
      mongoose.startSession = origStartSession;
      ExerciseModel.find = origExFind;
      ProfileModel.findOne = origProfFindOne;
      ProgressionLedgerModel.findOne = origLedgerFindOne;
      ProgressionLedgerModel.find = origLedgerFind;
      ProgressionLedgerModel.create = origLedgerCreate;
      WorkoutSessionModel.aggregate = origWkAgg;
      PersonalRecordModel.findOne = origPrFindOne;
      PersonalRecordModel.findOneAndUpdate = origPrFindOneAndUpdate;
      PersonalRecordModel.create = origPrCreate;
      PersonalRecordModel.countDocuments = origPrCount;
      UserQuestProgressModel.find = origQuestFind;
      UserQuestProgressModel.insertMany = origQuestInsert;
    }
  });
});

describe('Company Requirement 2 & 3: Routines Persistence, Population & Workout-to-Routine', () => {
  test('updateRoutineSchema and new routine action schemas validate payloads cleanly', () => {
    const exId = '507f1f77bcf86cd799439011';
    const rId = '507f1f77bcf86cd799439012';
    const wId = '507f1f77bcf86cd799439013';

    const upd = updateRoutineSchema.safeParse({
      body: {
        name: 'Updated Push',
        isActive: false,
        exercises: [
          {
            exerciseId: { _id: exId },
            exerciseName: 'Bench Press',
            targetSets: 4,
            targetRepsMin: 6,
            targetRepsMax: 8,
            targetRpe: null,
            notes: null,
          },
        ],
      },
    });
    assert.equal(upd.success, true);
    assert.equal(upd.data.body.exercises[0].exerciseId, exId);
    assert.equal(upd.data.body.exercises[0].targetRpe, 8);
    assert.equal(upd.data.body.exercises[0].notes, '');

    assert.equal(toggleActiveRoutineSchema.safeParse({ params: { id: rId }, body: { isActive: true } }).success, true);
    assert.equal(
      addRoutineExerciseSchema.safeParse({ params: { id: rId }, body: { dayNumber: 1, exerciseId: exId } }).success,
      true
    );
    assert.equal(
      reorderRoutineExercisesSchema.safeParse({ params: { id: rId }, body: { dayNumber: 1, exerciseIds: [exId] } }).success,
      true
    );
    assert.equal(
      saveRoutineFromWorkoutSchema.safeParse({ params: { workoutId: wId }, body: { name: 'From Session' } }).success,
      true
    );
    assert.equal(
      updateRoutineFromWorkoutSchema.safeParse({ params: { id: rId, workoutId: wId }, body: { dayNumber: 2 } }).success,
      true
    );
  });

  test('routine GET controller sets Cache-Control: no-store and returns populated exercise metadata', async () => {
    const origReady = mongoose.connection.readyState;
    const origRoutineFind = WorkoutRoutineModel.find;
    const origExFind = ExerciseModel.find;
    const exId = '507f1f77bcf86cd799439011';

    mongoose.connection.readyState = 1;
    WorkoutRoutineModel.find = () => ({
      sort: () => ({
        lean: async () => [
          {
            _id: '507f1f77bcf86cd799439099',
            userId: 'u1',
            name: 'Upper',
            isTemplate: false,
            isArchived: false,
            schedule: [
              {
                dayNumber: 1,
                dayName: 'Day 1',
                exercises: [{ exerciseId: exId, exerciseName: 'Bench Press', targetSets: 3 }],
              },
            ],
          },
        ],
      }),
    });
    ExerciseModel.find = () => ({
      select: () => ({
        lean: async () => [
          {
            _id: exId,
            exerciseCode: 'CH-001',
            canonicalName: 'Barbell Bench Press',
            primaryMuscle: 'Chest',
            secondaryMuscles: ['Triceps'],
            equipmentRequired: 'BARBELL',
            movementPattern: 'PUSH_HORIZONTAL',
            laterality: 'BILATERAL',
            mechanics: 'COMPOUND',
            force: 'PUSH',
            exerciseType: 'STRENGTH',
          },
        ],
      }),
    });

    const headers = {};
    let jsonPayload = null;
    try {
      await new Promise((resolve, reject) => {
        const res = {
          set: (k, v) => {
            headers[k] = v;
          },
          status: () => res,
          json: (body) => {
            jsonPayload = body;
            resolve(res);
            return res;
          },
        };
        routineController.getUserRoutines({ user: { _id: 'u1' }, query: {} }, res, reject);
      });
      assert.equal(headers['Cache-Control'], 'no-store');
      const routine = jsonPayload.data.routines[0];
      assert.equal(routine.isActive, true);
      assert.equal(routine.schedule[0].exercises[0].exerciseId, exId);
      assert.equal(routine.schedule[0].exercises[0].exerciseCode, 'CH-001');
      assert.equal(routine.schedule[0].exercises[0].mechanics, 'COMPOUND');
      assert.equal(routine.exercises[0].exerciseType, 'STRENGTH');
    } finally {
      mongoose.connection.readyState = origReady;
      WorkoutRoutineModel.find = origRoutineFind;
      ExerciseModel.find = origExFind;
    }
  });

  test('toggleRoutineActive, addExerciseToRoutine, removeExerciseFromRoutine, reorderRoutineExercises persist cleanly', async () => {
    const origReady = mongoose.connection.readyState;
    const origFindById = WorkoutRoutineModel.findById;
    const origExFind = ExerciseModel.find;
    const ex1 = '507f1f77bcf86cd799439011';
    const ex2 = '507f1f77bcf86cd799439012';
    mongoose.connection.readyState = 1;

    const routineDoc = {
      _id: 'r1',
      userId: { toString: () => 'u1' },
      isTemplate: false,
      isArchived: false,
      isActive: true,
      name: 'My Split',
      schedule: [
        {
          dayNumber: 1,
          dayName: 'Day 1',
          isRestDay: false,
          exercises: [{ exerciseId: ex1, exerciseName: 'Squat', orderIndex: 0 }],
        },
      ],
      save: async () => {},
      toObject: function () {
        return { ...this };
      },
    };

    WorkoutRoutineModel.findById = async () => routineDoc;
    ExerciseModel.find = () => ({
      select: () => ({
        lean: async () => [
          { _id: ex1, canonicalName: 'Squat', exerciseCode: 'QD-001' },
          { _id: ex2, canonicalName: 'Bench Press', exerciseCode: 'CH-001' },
        ],
      }),
    });

    try {
      const toggled = await routineService.toggleRoutineActive('r1', 'u1');
      assert.equal(toggled.isActive, false);

      const added = await routineService.addExerciseToRoutine('r1', 'u1', {
        dayNumber: 1,
        exerciseId: ex2,
        targetSets: 4,
      });
      assert.equal(added.schedule[0].exercises.length, 2);
      assert.equal(added.schedule[0].exercises[1].exerciseName, 'Bench Press');

      const reordered = await routineService.reorderRoutineExercises('r1', 'u1', {
        dayNumber: 1,
        exerciseIds: [ex2, ex1],
      });
      assert.equal(String(reordered.schedule[0].exercises[0].exerciseId), ex2);
      assert.equal(reordered.schedule[0].exercises[0].orderIndex, 0);
      assert.equal(String(reordered.schedule[0].exercises[1].exerciseId), ex1);
      assert.equal(reordered.schedule[0].exercises[1].orderIndex, 1);

      const removed = await routineService.removeExerciseFromRoutine('r1', 'u1', ex1, 1);
      assert.equal(removed.schedule[0].exercises.length, 1);
      assert.equal(String(removed.schedule[0].exercises[0].exerciseId), ex2);
    } finally {
      mongoose.connection.readyState = origReady;
      WorkoutRoutineModel.findById = origFindById;
      ExerciseModel.find = origExFind;
    }
  });

  test('createRoutineFromWorkout and updateRoutineFromWorkout create and update routines from session', async () => {
    const origReady = mongoose.connection.readyState;
    const origWorkoutFindOne = WorkoutSessionModel.findOne;
    const origRoutineCreate = WorkoutRoutineModel.create;
    const origRoutineFindById = WorkoutRoutineModel.findById;
    const origExFind = ExerciseModel.find;

    const ex1 = '507f1f77bcf86cd799439011';
    const ex2 = '507f1f77bcf86cd799439012';
    mongoose.connection.readyState = 1;

    WorkoutSessionModel.findOne = () => ({
      lean: async () => ({
        _id: 'w1',
        userId: 'u1',
        title: 'Leg Day',
        routineDayNumber: 2,
        musclesWorked: ['Quadriceps', 'Hamstrings'],
        sets: [
          { exerciseId: ex1, exerciseName: 'Squat', setType: 'WARMUP', weightKg: 40, repsCompleted: 10 },
          { exerciseId: ex1, exerciseName: 'Squat', setType: 'WORKING', weightKg: 100, repsCompleted: 5, rpe: 8 },
          { exerciseId: ex1, exerciseName: 'Squat', setType: 'WORKING', weightKg: 100, repsCompleted: 8, rpe: 9 },
          { exerciseId: ex2, exerciseName: 'RDL', setType: 'WORKING', weightKg: 90, repsCompleted: 10, rpe: 8 },
        ],
      }),
    });
    ExerciseModel.find = () => ({
      select: () => ({
        lean: async () => [
          { _id: ex1, canonicalName: 'Barbell Squat', exerciseCode: 'QD-001', primaryMuscle: 'Quads' },
          { _id: ex2, canonicalName: 'Romanian Deadlift', exerciseCode: 'HM-001', primaryMuscle: 'Hamstrings' },
        ],
      }),
    });
    WorkoutRoutineModel.create = async (payload) => ({ ...payload, _id: 'r-new' });

    const existingRoutine = {
      _id: 'r-existing',
      userId: { toString: () => 'u1' },
      isTemplate: false,
      isArchived: false,
      name: 'PPL',
      schedule: [
        { dayNumber: 1, dayName: 'Push', isRestDay: false, exercises: [] },
        { dayNumber: 2, dayName: 'Legs', isRestDay: false, exercises: [] },
      ],
      save: async () => {},
      toObject: function () {
        return { ...this };
      },
    };
    WorkoutRoutineModel.findById = async () => existingRoutine;

    try {
      const created = await routineService.createRoutineFromWorkout('u1', 'w1', { name: 'Leg Blitz' });
      assert.equal(created.name, 'Leg Blitz');
      assert.equal(created.schedule[0].exercises.length, 2);
      assert.equal(created.schedule[0].exercises[0].targetSets, 2); // excludes warmup
      assert.equal(created.schedule[0].exercises[0].targetRepsMin, 5);
      assert.equal(created.schedule[0].exercises[0].targetRepsMax, 8);
      assert.equal(created.schedule[0].exercises[0].exerciseCode, 'QD-001');

      const updated = await routineService.updateRoutineFromWorkout('r-existing', 'u1', 'w1');
      assert.equal(updated.schedule[1].dayNumber, 2);
      assert.equal(updated.schedule[1].exercises.length, 2);
      assert.equal(updated.schedule[1].exercises[1].exerciseName, 'Romanian Deadlift');
    } finally {
      mongoose.connection.readyState = origReady;
      WorkoutSessionModel.findOne = origWorkoutFindOne;
      WorkoutRoutineModel.create = origRoutineCreate;
      WorkoutRoutineModel.findById = origRoutineFindById;
      ExerciseModel.find = origExFind;
    }
  });
});

describe('Company Requirement 4 & 5: Volume Math, Warmup Exclusion, Unilateral & Workout Metadata', () => {
  test('computeDetailedSessionMetrics handles unilateral 2x/1x override, excludes WARMUP, and guards bodyweight/NaN', () => {
    const metaMap = new Map([
      [
        'ex-uni',
        {
          _id: 'ex-uni',
          exerciseCode: 'BK-002',
          canonicalName: 'Single-Arm Row',
          primaryMuscle: 'Lats',
          secondaryMuscles: ['Biceps'],
          equipmentRequired: 'DUMBBELLS',
          laterality: 'UNILATERAL',
          mechanics: 'COMPOUND',
          force: 'PULL',
          exerciseType: 'STRENGTH',
        },
      ],
      [
        'ex-bw',
        {
          _id: 'ex-bw',
          exerciseCode: 'CH-005',
          canonicalName: 'Push-Up',
          primaryMuscle: 'Chest',
          secondaryMuscles: ['Triceps'],
          equipmentRequired: 'BODYWEIGHT',
          laterality: 'BILATERAL',
          mechanics: 'COMPOUND',
          force: 'PUSH',
          exerciseType: 'BODYWEIGHT',
        },
      ],
    ]);

    const metrics = computeDetailedSessionMetrics(
      [
        // Warmup excluded from working totalVolumeKg and working totalReps
        { exerciseId: 'ex-uni', setType: 'WARMUP', weightKg: 15, repsCompleted: 10, isCompleted: true, laterality: 'UNILATERAL', sidesMultiplier: 2 },
        // Unilateral 20kg * 10 * 2 = 400kg, 20 reps
        { exerciseId: 'ex-uni', setType: 'WORKING', weightKg: 20, repsCompleted: 10, isCompleted: true, laterality: 'UNILATERAL', sidesMultiplier: 2 },
        // Unilateral overridden to 1 side: 20kg * 10 * 1 = 200kg, 10 reps
        { exerciseId: 'ex-uni', setType: 'WORKING', weightKg: 20, repsCompleted: 10, isCompleted: true, laterality: 'UNILATERAL', sidesMultiplier: 1 },
        // Bodyweight (0 kg) working set: 0 volume, 15 reps
        { exerciseId: 'ex-bw', setType: 'WORKING', weightKg: 0, repsCompleted: 15, isCompleted: true },
        // Corrupted negative/NaN values safely ignored
        { exerciseId: 'ex-bw', setType: 'WORKING', weightKg: -50, repsCompleted: Number.NaN, isCompleted: true },
        // Incomplete set ignored
        { exerciseId: 'ex-uni', setType: 'WORKING', weightKg: 100, repsCompleted: 10, isCompleted: false },
      ],
      metaMap
    );

    assert.equal(metrics.totalVolumeKg, 600);
    assert.equal(metrics.warmupVolumeKg, 300);
    assert.equal(metrics.workingSetsCount, 4);
    assert.equal(metrics.warmupSetsCount, 1);
    assert.equal(metrics.totalReps, 45);
    assert.equal(metrics.warmupReps, 20);
    assert.equal(metrics.totalExercises, 2);
    assert.deepEqual(metrics.musclesWorked.sort(), ['Biceps', 'Chest', 'Lats', 'Triceps']);
    assert.deepEqual(metrics.equipmentUsed.sort(), ['BODYWEIGHT', 'DUMBBELLS']);
    assert.deepEqual(
      computeCompletedMetrics([
        { isCompleted: true, setType: 'WARMUP', weightKg: 50, repsCompleted: 10 },
        { isCompleted: true, setType: 'WORKING', weightKg: 20, repsCompleted: 8, laterality: 'UNILATERAL', sidesMultiplier: 2 },
      ]),
      { totalVolumeKg: 320, workingSetsCount: 1 }
    );
  });

  test('resolveSidesMultiplier propagates to scoring and formatSession attaches exercise metadata', () => {
    assert.equal(resolveSidesMultiplier({ laterality: 'UNILATERAL' }), 2);
    assert.equal(resolveSidesMultiplier({ laterality: 'UNILATERAL', sidesMultiplier: 1 }), 1);

    const volScore = calculateSubmissionScore({
      scoringMode: 'VOLUME_LOAD',
      workoutSets: [
        { exerciseId: 'e1', weightKg: 20, repsCompleted: 10, isCompleted: true, setType: 'WORKING', laterality: 'UNILATERAL', sidesMultiplier: 2 },
        { exerciseId: 'e1', weightKg: 50, repsCompleted: 10, isCompleted: true, setType: 'WARMUP' },
      ],
    });
    assert.equal(volScore, 400);

    const metaMap = new Map([
      [
        '507f1f77bcf86cd799439011',
        {
          exerciseCode: 'SH-001',
          primaryMuscle: 'Deltoids',
          secondaryMuscles: ['Triceps'],
          equipmentRequired: 'DUMBBELLS',
          movementPattern: 'PUSH_VERTICAL',
          laterality: 'UNILATERAL',
          mechanics: 'ISOLATION',
          force: 'PUSH',
          exerciseType: 'STRENGTH',
        },
      ],
    ]);
    const formatted = formatSession(
      {
        sets: [
          {
            exerciseId: '507f1f77bcf86cd799439011',
            exerciseName: 'Single-Arm Lateral Raise',
            weightKg: 10,
            repsCompleted: 12,
            isCompleted: true,
          },
        ],
      },
      metaMap
    );
    assert.equal(formatted.exercises[0].exerciseCode, 'SH-001');
    assert.equal(formatted.exercises[0].mechanics, 'ISOLATION');
    assert.equal(formatted.exercises[0].force, 'PUSH');
    assert.equal(formatted.exercises[0].exerciseType, 'STRENGTH');
    assert.equal(formatted.exercises[0].sets[0].sidesMultiplier, 2);
  });

  test('backfillWorkouts persists exerciseCode, sidesMultiplier, and metrics without WARMUP inflation', async () => {
    const origExFind = ExerciseModel.find;
    const origWkFind = WorkoutSessionModel.find;
    const origWkBulk = WorkoutSessionModel.bulkWrite;
    let ops = [];

    ExerciseModel.find = () => ({
      select: () => ({
        lean: async () => [
          {
            _id: 'e1',
            exerciseCode: 'BK-010',
            canonicalName: 'Single-Arm Cable Row',
            primaryMuscle: 'Lats',
            secondaryMuscles: ['Biceps'],
            equipmentRequired: 'CABLES',
            laterality: 'UNILATERAL',
          },
        ],
      }),
    });
    WorkoutSessionModel.find = () => ({
      cursor: async function* () {
        yield {
          _id: 'w1',
          totalReps: 0,
          totalExercises: 0,
          totalVolumeKg: 0,
          totalSetsCount: 0,
          musclesWorked: [],
          equipmentUsed: [],
          sets: [
            { exerciseId: 'e1', exerciseName: 'Single-Arm Cable Row', setType: 'WARMUP', weightKg: 10, repsCompleted: 10, isCompleted: true },
            { exerciseId: 'e1', exerciseName: 'Single-Arm Cable Row', setType: 'WORKING', weightKg: 25, repsCompleted: 10, isCompleted: true },
          ],
        };
      },
    });
    WorkoutSessionModel.bulkWrite = async (b) => {
      ops = b;
    };

    try {
      const summary = await backfillWorkouts({ dryRun: false });
      assert.equal(summary.updated, 1);
      const $set = ops[0].updateOne.update.$set;
      assert.equal($set.totalVolumeKg, 500);
      assert.equal($set.totalSetsCount, 1);
      assert.equal($set.totalReps, 20);
      assert.equal($set.sets[1].exerciseCode, 'BK-010');
      assert.equal($set.sets[1].sidesMultiplier, 2);
    } finally {
      ExerciseModel.find = origExFind;
      WorkoutSessionModel.find = origWkFind;
      WorkoutSessionModel.bulkWrite = origWkBulk;
    }
  });
});

describe('Company Requirement 6: 0 XP Bug Fix, Bodyweight/Timed XP & Workout Count Reconciliation', () => {
  test('calculateSessionXpBreakdown awards XP for bodyweight (0kg) and timed (>=60s) completed sessions', () => {
    // Bodyweight workout: 0 weightKg, 45 reps, 3 working sets -> 92 XP (not 0!)
    const bw = calculateSessionXpBreakdown({
      completedWorkingSets: 3,
      totalReps: 45,
      avgRpe: 8,
    });
    assert.ok(bw.totalXp > 0);
    assert.equal(bw.totalXp, 92);

    // Timed isometric/cardio session: 3 working sets, 0 reps, 120s duration -> awards XP (not 0!)
    const timed = calculateSessionXpBreakdown({
      completedWorkingSets: 3,
      totalReps: 0,
      durationSeconds: 120,
      avgRpe: 8,
    });
    assert.ok(timed.totalXp > 0);

    // Empty session with 0 sets -> still 0 XP
    assert.equal(calculateSessionXpBreakdown({ completedWorkingSets: 0, totalReps: 0, durationSeconds: 120 }).totalXp, 0);
  });

  test('syncMissingWorkoutHistoryToLedger uses WORKOUT_COMPLETE (not WORKOUT_COMPLETED) to prevent duplicate XP', async () => {
    const origReady = mongoose.connection.readyState;
    const origWkCount = WorkoutSessionModel.countDocuments;
    const origLedgerCount = ProgressionLedgerModel.countDocuments;
    const origWkAgg = WorkoutSessionModel.aggregate;
    const origLedgerAgg = ProgressionLedgerModel.aggregate;

    let queriedSourceType = null;
    mongoose.connection.readyState = 1;
    WorkoutSessionModel.countDocuments = async () => 2;
    ProgressionLedgerModel.countDocuments = async (filter) => {
      queriedSourceType = filter.sourceType;
      return 2; // matches -> no duplicate backfill!
    };
    WorkoutSessionModel.aggregate = () => [
      { totalWorkouts: 2, totalReps: 120, totalVolumeKg: 4500 },
    ];
    ProgressionLedgerModel.aggregate = async () => [];

    const mockProfile = {
      userId: 'u1',
      totalXp: 16,
      totalWorkouts: 0,
      totalReps: 0,
      totalVolumeKg: 0,
      save: async () => {},
    };

    try {
      await progressionService.reconcileProfileFromLedger('u1', { profile: mockProfile });
      assert.equal(queriedSourceType, 'WORKOUT_COMPLETE');
      assert.equal(mockProfile.totalWorkouts, 2);
      assert.equal(mockProfile.totalReps, 120);
      assert.equal(mockProfile.totalVolumeKg, 4500);

      const enriched = buildEnrichedProfilePayload(mockProfile);
      assert.equal(enriched.totalWorkouts, 2);
      assert.equal(enriched.totalReps, 120);
      assert.equal(enriched.totalVolumeKg, 4500);
    } finally {
      mongoose.connection.readyState = origReady;
      WorkoutSessionModel.countDocuments = origWkCount;
      ProgressionLedgerModel.countDocuments = origLedgerCount;
      WorkoutSessionModel.aggregate = origWkAgg;
      ProgressionLedgerModel.aggregate = origLedgerAgg;
    }
  });
});

describe('Company Requirement 7 & 8: Exercise Addition, Discovery, Missing Exercise Request & AI Vision Approval', () => {
  test('createExercise infers missing metadata and accepts imageDemoUrl', async () => {
    const schemaCheck = createExerciseSchema.safeParse({
      body: {
        exerciseCode: 'CH-123',
        canonicalName: 'Single-Arm Cable Fly',
        movementPattern: 'PUSH_HORIZONTAL',
        primaryMuscle: 'Chest',
        equipmentRequired: 'CABLES',
        imageDemoUrl: 'https://cdn.example.com/fly.jpg',
      },
    });
    assert.equal(schemaCheck.success, true);

    const origFindOne = ExerciseModel.findOne;
    const origCreate = ExerciseModel.create;
    let createdDoc = null;
    ExerciseModel.findOne = async () => null;
    ExerciseModel.create = async (data) => {
      createdDoc = data;
      return data;
    };

    try {
      await exerciseService.createExercise({ ...schemaCheck.data.body });
      assert.equal(createdDoc.laterality, 'UNILATERAL');
      assert.equal(createdDoc.force, 'PUSH');
      assert.equal(createdDoc.exerciseType, 'STRENGTH');
      assert.equal(createdDoc.imageDemoUrl, 'https://cdn.example.com/fly.jpg');
    } finally {
      ExerciseModel.findOne = origFindOne;
      ExerciseModel.create = origCreate;
    }
  });

  test('discoverAndSaveExercise persists full inferred metadata from Gemini', async () => {
    const origReady = mongoose.connection.readyState;
    const origFindOne = ExerciseModel.findOne;
    const origCreate = ExerciseModel.create;
    const origGen = geminiService.generateExerciseDefinition;
    let savedPayload = null;

    mongoose.connection.readyState = 1;
    ExerciseModel.findOne = () => ({ lean: async () => null });
    geminiService.generateExerciseDefinition = async () => ({
      canonicalName: 'Pendulum Squat Machine',
      aliases: ['Pendulum Squat'],
      primaryMuscle: 'Quadriceps',
      secondaryMuscles: ['Glutes'],
      movementPattern: 'SQUAT',
      equipmentRequired: 'MACHINES',
      skillLevel: 'INTERMEDIATE',
      laterality: 'BILATERAL',
      exerciseType: 'STRENGTH',
      mechanics: 'COMPOUND',
      force: 'PUSH',
      coachingCues: ['Control the descent'],
      instructions: ['Brace and squat deep'],
      contraindications: ['Acute knee pain'],
      source: 'GEMINI_AI',
    });
    ExerciseModel.create = async (payload) => {
      savedPayload = payload;
      return payload;
    };

    try {
      const res = await exerciseService.discoverAndSaveExercise('pendulum squat');
      assert.equal(res.created, true);
      assert.equal(savedPayload.mechanics, 'COMPOUND');
      assert.equal(savedPayload.force, 'PUSH');
      assert.equal(savedPayload.exerciseType, 'STRENGTH');
      assert.deepEqual(savedPayload.contraindications, ['Acute knee pain']);
    } finally {
      mongoose.connection.readyState = origReady;
      ExerciseModel.findOne = origFindOne;
      ExerciseModel.create = origCreate;
      geminiService.generateExerciseDefinition = origGen;
    }
  });

  test('submitExerciseRequest accepts base64 photo, analyzes via AI Vision, and approveExerciseRequest overrides all fields safely', async () => {
    const reqParsed = submitExerciseRequestSchema.safeParse({
      body: {
        name: 'Pendulum Squat',
        targetMuscle: 'Quadriceps',
        howItIsDone: 'Load plates, brace core, squat down to full depth.',
        machineImageUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==',
      },
    });
    assert.equal(reqParsed.success, true);

    const approveParsed = approveExerciseRequestSchema.safeParse({
      params: { id: '507f1f77bcf86cd799439011' },
      body: {
        exerciseCode: 'QD-900',
        canonicalName: 'Pendulum Squat Machine',
        primaryMuscle: 'Quadriceps',
        secondaryMuscles: ['Glutes', ''],
        aliases: ['Pendulum Squat'],
        movementPattern: 'SQUAT',
        equipmentRequired: 'MACHINES',
        skillLevel: 'INTERMEDIATE',
        laterality: 'BILATERAL',
        exerciseType: 'STRENGTH',
        mechanics: 'COMPOUND',
        force: 'PUSH',
        instructions: ['Step 1', 'Step 2'],
        coachingCues: ['Drive through heels'],
        contraindications: ['Knee pain'],
        adminNotes: 'Verified machine photo',
      },
    });
    assert.equal(approveParsed.success, true);
    assert.deepEqual(approveParsed.data.body.secondaryMuscles, ['Glutes']);

    const origAnalyze = geminiService.analyzeExerciseRequest;
    const origReqCreate = ExerciseRequestModel.create;
    const origReqFindById = ExerciseRequestModel.findById;
    const origReqFindOneUpdate = ExerciseRequestModel.findOneAndUpdate;
    const origExFindOne = ExerciseModel.findOne;
    const origExCreate = ExerciseModel.create;
    const origAuditCreate = AuditLogModel.create;
    const origCloudConfigured = cloudinaryService.isConfigured;

    cloudinaryService.isConfigured = () => false;
    geminiService.analyzeExerciseRequest = async () => ({
      canonicalName: 'Pendulum Squat',
      aliases: [],
      movementPattern: 'SQUAT',
      primaryMuscle: 'Quadriceps',
      secondaryMuscles: ['Glutes'],
      equipmentRequired: 'MACHINES',
      skillLevel: 'INTERMEDIATE',
      laterality: 'BILATERAL',
      exerciseType: 'STRENGTH',
      mechanics: 'COMPOUND',
      force: 'PUSH',
      isRealExercise: true,
      authenticityReason: 'Real leg machine exercise.',
      instructions: ['Squat down', 'Press up'],
      coachingCues: ['Brace core'],
      contraindications: ['Knee injury'],
      machineIdentified: 'Pendulum squat machine',
      analysisSummary: 'Valid machine exercise.',
      confidence: 'HIGH',
    });

    let storedReq = null;
    ExerciseRequestModel.create = async (doc) => {
      storedReq = { _id: 'req-1', ...doc };
      return storedReq;
    };
    ExerciseRequestModel.findById = async () => storedReq;
    ExerciseRequestModel.findOneAndUpdate = async (_filter, update) => ({
      ...storedReq,
      ...update.$set,
    });
    ExerciseModel.findOne = async () => null;
    let createdExercise = null;
    ExerciseModel.create = async (doc) => {
      createdExercise = { _id: 'ex-new', ...doc };
      return createdExercise;
    };
    AuditLogModel.create = async () => ({});

    try {
      const submitted = await exerciseRequestService.submitExerciseRequest('u1', reqParsed.data.body);
      assert.equal(submitted.aiAnalysis.machineIdentified, 'Pendulum squat machine');

      const approved = await exerciseRequestService.approveExerciseRequest(
        '507f1f77bcf86cd799439011',
        'admin-1',
        approveParsed.data.body,
        '127.0.0.1'
      );
      assert.equal(approved.exercise.exerciseCode, 'QD-900');
      assert.equal(approved.exercise.mechanics, 'COMPOUND');
      assert.equal(approved.exercise.force, 'PUSH');
      assert.equal(approved.exercise.imageDemoUrl, null); // data URI safely nulled when Cloudinary is offline
      assert.equal(approved.request.status, 'APPROVED');
    } finally {
      geminiService.analyzeExerciseRequest = origAnalyze;
      ExerciseRequestModel.create = origReqCreate;
      ExerciseRequestModel.findById = origReqFindById;
      ExerciseRequestModel.findOneAndUpdate = origReqFindOneUpdate;
      ExerciseModel.findOne = origExFindOne;
      ExerciseModel.create = origExCreate;
      AuditLogModel.create = origAuditCreate;
      cloudinaryService.isConfigured = origCloudConfigured;
    }
  });
});
