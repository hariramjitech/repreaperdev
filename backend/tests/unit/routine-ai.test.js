const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { WorkoutRoutineModel } = require('../../src/models/workoutRoutine.model');
const { ExerciseModel } = require('../../src/models/exercise.model');
const { ProfileModel } = require('../../src/models/profile.model');
const {
  mapAiRoutineToSchedule,
  getUserRoutines,
  previewAutoRoutine,
  generateAutoRoutine,
} = require('../../src/services/routine.service');
const { generateAiRoutineSchema } = require('../../src/validators/ai.validator');
const {
  createAdminRoutineTemplateSchema,
} = require('../../src/validators/routine.validator');

describe('AI routine previews', () => {
  test('routine listing returns an empty list when no templates or personal routines exist', async () => {
    const originalReadyState = mongoose.connection.readyState;
    const originalFind = WorkoutRoutineModel.find;
    try {
      mongoose.connection.readyState = 1;
      WorkoutRoutineModel.find = () => ({ sort: () => ({ lean: async () => [] }) });
      assert.deepEqual(await getUserRoutines('athlete-1'), []);
    } finally {
      mongoose.connection.readyState = originalReadyState;
      WorkoutRoutineModel.find = originalFind;
    }
  });

  test('auto split previews do not save until explicitly generated', async () => {
    const originalReadyState = mongoose.connection.readyState;
    const originalProfileFindOne = ProfileModel.findOne;
    const originalExerciseFind = ExerciseModel.find;
    const originalCreate = WorkoutRoutineModel.create;
    const createCalls = [];
    const exercises = [
      { _id: 'exercise-1', canonicalName: 'Squat', movementPattern: 'SQUAT' },
      { _id: 'exercise-2', canonicalName: 'Press', movementPattern: 'PUSH_HORIZONTAL' },
      { _id: 'exercise-3', canonicalName: 'Pulldown', movementPattern: 'PULL_VERTICAL' },
      { _id: 'exercise-4', canonicalName: 'Hinge', movementPattern: 'HINGE' },
      { _id: 'exercise-5', canonicalName: 'Plank', movementPattern: 'CORE' },
    ];

    try {
      mongoose.connection.readyState = 1;
      ProfileModel.findOne = () => ({ lean: async () => null });
      ExerciseModel.find = () => ({ lean: async () => exercises });
      WorkoutRoutineModel.create = async (routine) => {
        createCalls.push(routine);
        return routine;
      };

      const draft = await previewAutoRoutine('athlete-1', {
        splitType: 'FULL_BODY',
        daysPerWeek: 3,
      });
      assert.equal(draft.schedule.length, 3);
      assert.equal(createCalls.length, 0);

      const saved = await generateAutoRoutine('athlete-1', {
        splitType: 'FULL_BODY',
        daysPerWeek: 3,
      });
      assert.equal(createCalls.length, 1);
      assert.equal(saved.userId, 'athlete-1');
      assert.equal(saved.isTemplate, false);
    } finally {
      mongoose.connection.readyState = originalReadyState;
      ProfileModel.findOne = originalProfileFindOne;
      ExerciseModel.find = originalExerciseFind;
      WorkoutRoutineModel.create = originalCreate;
    }
  });

  test('maps only database exercises and clamps generated set targets', () => {
    const exercises = [
      { _id: 'exercise-1', canonicalName: 'Barbell Squat' },
      { _id: 'exercise-2', canonicalName: 'Bench Press' },
      { _id: 'exercise-3', canonicalName: 'Barbell Row' },
    ];
    const schedule = mapAiRoutineToSchedule({
      days: [{
        name: 'Day A',
        muscles: ['Legs'],
        exercises: [
          { name: 'Barbell Squat', sets: 99, repsMin: 5, repsMax: 3, rpe: 0, restSeconds: 9999 },
          { name: 'Bench Press' },
          { name: 'Barbell Row' },
        ],
      }],
    }, exercises, 1);

    assert.equal(schedule.length, 1);
    assert.deepEqual(schedule[0].exercises.map((exercise) => exercise.exerciseId), [
      'exercise-1',
      'exercise-2',
      'exercise-3',
    ]);
    assert.equal(schedule[0].exercises[0].targetSets, 12);
    assert.equal(schedule[0].exercises[0].targetRepsMax, 5);
    assert.equal(schedule[0].exercises[0].targetRpe, 1);
    assert.equal(schedule[0].exercises[0].restSeconds, 600);
  });

  test('rejects a generated day with too few catalogue-matched exercises', () => {
    const schedule = mapAiRoutineToSchedule({
      days: [{
        name: 'Day A',
        exercises: [
          { name: 'Unlisted exercise' },
          { name: 'Also unlisted' },
          { name: 'Still unlisted' },
        ],
      }],
    }, [{ _id: 'exercise-1', canonicalName: 'Barbell Squat' }], 1);

    assert.equal(schedule, null);
  });

  test('AI routine request accepts only supported training preferences', () => {
    assert.equal(generateAiRoutineSchema.safeParse({
      body: { goal: 'STRENGTH', daysPerWeek: 4, equipment: ['BARBELL'], experience: 'BEGINNER' },
    }).success, true);
    assert.equal(generateAiRoutineSchema.safeParse({
      body: { goal: 'INJURY_TREATMENT', daysPerWeek: 4 },
    }).success, false);
  });

  test('admin routine templates require a complete schedule', () => {
    const result = createAdminRoutineTemplateSchema.safeParse({
      body: {
        name: 'Strength A',
        description: '',
        splitType: 'FULL_BODY',
        daysPerWeek: 1,
        schedule: [{
          dayNumber: 1,
          dayName: 'Full Body A',
          targetMuscleGroups: ['Full Body'],
          isRestDay: false,
          exercises: [{
            exerciseId: '0123456789abcdef01234567',
            exerciseName: 'Squat',
            orderIndex: 0,
            targetSets: 3,
            targetRepsMin: 5,
            targetRepsMax: 8,
            targetRpe: 8,
            restSeconds: 120,
            notes: '',
          }],
        }],
      },
    });
    assert.equal(result.success, true);
  });
});
