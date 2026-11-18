const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { WorkoutRoutineModel } = require('../../src/models/workoutRoutine.model');
const { ExerciseModel } = require('../../src/models/exercise.model');
const { ProfileModel } = require('../../src/models/profile.model');
const env = require('../../src/config/env');
const geminiService = require('../../src/services/gemini.service');
const {
  mapAiRoutineToSchedule,
  getUserRoutines,
  previewAutoRoutine,
  generateAutoRoutine,
  generateAiRoutineDraft,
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

  test('AI routine generation falls back to a catalogue split when Gemini is unavailable', async () => {
    const originalReadyState = mongoose.connection.readyState;
    const originalProfileFindOne = ProfileModel.findOne;
    const originalExerciseFind = ExerciseModel.find;
    const originalGenerateAiRoutine = geminiService.generateAiRoutine;
    const exercises = [
      { _id: 'exercise-1', canonicalName: 'Squat', movementPattern: 'SQUAT' },
      { _id: 'exercise-2', canonicalName: 'Press', movementPattern: 'PUSH_HORIZONTAL' },
      { _id: 'exercise-3', canonicalName: 'Pulldown', movementPattern: 'PULL_VERTICAL' },
      { _id: 'exercise-4', canonicalName: 'Hinge', movementPattern: 'HINGE' },
      { _id: 'exercise-5', canonicalName: 'Plank', movementPattern: 'CORE' },
    ];
    const exerciseQuery = {
      select() { return this; },
      sort() { return this; },
      lean: async () => exercises,
    };

    try {
      mongoose.connection.readyState = 1;
      ProfileModel.findOne = () => ({ lean: async () => null });
      ExerciseModel.find = () => exerciseQuery;
      geminiService.generateAiRoutine = async () => null;

      const draft = await generateAiRoutineDraft('athlete-1', {
        goal: 'STRENGTH',
        daysPerWeek: 3,
        equipment: ['BARBELL'],
      });

      assert.equal(draft.generationSource, 'CATALOG_FALLBACK');
      assert.match(draft.name, /^Catalogue fallback:/);
      assert.match(draft.description, /may not fully reflect selected muscle targets/);
      assert.equal(draft.schedule.length, 3);
      assert.ok(draft.schedule.every((day) => day.exercises.length >= 3));
    } finally {
      mongoose.connection.readyState = originalReadyState;
      ProfileModel.findOne = originalProfileFindOne;
      ExerciseModel.find = originalExerciseFind;
      geminiService.generateAiRoutine = originalGenerateAiRoutine;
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

  test('auto split days use distinct catalogue exercises for repeated movement patterns', async () => {
    const originalReadyState = mongoose.connection.readyState;
    const originalProfileFindOne = ProfileModel.findOne;
    const originalExerciseFind = ExerciseModel.find;
    const exercises = [
      { _id: 'press-1', canonicalName: 'Bench Press', movementPattern: 'PUSH_HORIZONTAL' },
      { _id: 'press-2', canonicalName: 'Dumbbell Press', movementPattern: 'PUSH_HORIZONTAL' },
      { _id: 'overhead-press', canonicalName: 'Overhead Press', movementPattern: 'PUSH_VERTICAL' },
      { _id: 'fly', canonicalName: 'Chest Fly', movementPattern: 'ISOLATION' },
      { _id: 'row', canonicalName: 'Row', movementPattern: 'PULL_HORIZONTAL' },
      { _id: 'pulldown', canonicalName: 'Pulldown', movementPattern: 'PULL_VERTICAL' },
    ];

    try {
      mongoose.connection.readyState = 1;
      ProfileModel.findOne = () => ({ lean: async () => null });
      ExerciseModel.find = () => ({ lean: async () => exercises });

      const draft = await previewAutoRoutine('athlete-1', {
        splitType: 'PUSH_PULL_LEGS',
        daysPerWeek: 2,
      });

      assert.equal(draft.schedule.length, 2);
      for (const day of draft.schedule) {
        const exerciseIds = day.exercises.map((exercise) => String(exercise.exerciseId));
        assert.equal(new Set(exerciseIds).size, exerciseIds.length);
      }
      assert.deepEqual(
        draft.schedule[0].exercises
          .filter((exercise) => exercise.exerciseName.includes('Press'))
          .map((exercise) => exercise.exerciseId),
        ['press-1', 'overhead-press', 'press-2']
      );
    } finally {
      mongoose.connection.readyState = originalReadyState;
      ProfileModel.findOne = originalProfileFindOne;
      ExerciseModel.find = originalExerciseFind;
    }
  });

  test('auto split previews reject days with fewer than three distinct exercises', async () => {
    const originalReadyState = mongoose.connection.readyState;
    const originalProfileFindOne = ProfileModel.findOne;
    const originalExerciseFind = ExerciseModel.find;

    try {
      mongoose.connection.readyState = 1;
      ProfileModel.findOne = () => ({ lean: async () => null });
      ExerciseModel.find = () => ({
        lean: async () => [
          { _id: 'exercise-1', canonicalName: 'Squat', movementPattern: 'SQUAT' },
          { _id: 'exercise-2', canonicalName: 'Press', movementPattern: 'PUSH_HORIZONTAL' },
        ],
      });

      await assert.rejects(
        previewAutoRoutine('athlete-1', { splitType: 'FULL_BODY', daysPerWeek: 2 }),
        /does not contain enough distinct exercises/
      );
    } finally {
      mongoose.connection.readyState = originalReadyState;
      ProfileModel.findOne = originalProfileFindOne;
      ExerciseModel.find = originalExerciseFind;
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

  test('AI routine day muscle groups are limited to the selected targets', () => {
    const schedule = mapAiRoutineToSchedule({
      days: [{
        name: 'Upper Day',
        muscles: ['Chest', 'Back', 'Arms', 'Unlisted target'],
        exercises: [
          { name: 'Barbell Squat' },
          { name: 'Bench Press' },
          { name: 'Barbell Row' },
        ],
      }],
    }, [
      { _id: 'exercise-1', canonicalName: 'Barbell Squat' },
      { _id: 'exercise-2', canonicalName: 'Bench Press' },
      { _id: 'exercise-3', canonicalName: 'Barbell Row' },
    ], 1, ['Chest', 'Back']);

    assert.deepEqual(schedule[0].targetMuscleGroups, ['Chest', 'Back']);
  });

  test('AI routine generation uses the supported Gemini model and JSON mode', async () => {
    const originalApiKey = env.GEMINI_API_KEY;
    const originalFetch = global.fetch;
    let request;
    env.GEMINI_API_KEY = 'test-key';
    global.fetch = async (url, options) => {
      request = { url, options };
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"name":"Test","days":[]}' }] } }],
        }),
      };
    };

    try {
      const result = await geminiService.generateAiRoutine({
        daysPerWeek: 2,
        targetMuscles: ['Chest', 'Back'],
        availableExercises: ['Squat'],
      });
      assert.equal(result.name, 'Test');
      assert.equal(
        new URL(request.url).pathname,
        '/v1beta/models/gemini-3.1-flash-lite:generateContent'
      );
      assert.equal(
        JSON.parse(request.options.body).generationConfig.responseMimeType,
        'application/json'
      );
      const prompt = JSON.parse(request.options.body).contents[0].parts[0].text;
      assert.match(prompt, /Target muscle groups to emphasize: Chest, Back/);
      assert.match(prompt, /published exercise catalogue/);
    } finally {
      env.GEMINI_API_KEY = originalApiKey;
      global.fetch = originalFetch;
    }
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
      body: {
        goal: 'STRENGTH',
        daysPerWeek: 4,
        equipment: ['BARBELL'],
        experience: 'BEGINNER',
        targetMuscles: ['Upper body', 'Chest'],
      },
    }).success, true);
    assert.equal(generateAiRoutineSchema.safeParse({
      body: { goal: 'INJURY_TREATMENT', daysPerWeek: 4 },
    }).success, false);
    assert.equal(generateAiRoutineSchema.safeParse({
      body: { targetMuscles: ['Unlisted muscle'] },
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
