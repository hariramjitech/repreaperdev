const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { WorkoutRoutineModel } = require('../../src/models/workoutRoutine.model');
const { WorkoutSessionModel } = require('../../src/models/workoutSession.model');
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
        `/v1beta/models/${env.GEMINI_MODEL}:generateContent`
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

  test('AI routine generation includes user weight and workout history when available', async () => {
    const originalReadyState = mongoose.connection.readyState;
    const originalProfileFindOne = ProfileModel.findOne;
    const originalSessionFind = WorkoutSessionModel.find;
    const originalExerciseFind = ExerciseModel.find;
    const originalGenerateAiRoutine = geminiService.generateAiRoutine;

    let capturedAiArgs = null;
    const exercises = [
      { _id: 'e1', canonicalName: 'Bench Press' },
      { _id: 'e2', canonicalName: 'Barbell Row' },
      { _id: 'e3', canonicalName: 'Back Squat' },
    ];

    try {
      mongoose.connection.readyState = 1;
      ProfileModel.findOne = () => ({
        lean: async () => ({
          weight: 78,
          targetWeight: 82,
          primaryGoal: 'HYPERTROPHY',
          trainingDaysPerWeek: 2,
          experienceLevel: 'INTERMEDIATE',
          trainingSplit: 'UPPER_LOWER',
          equipmentAccess: ['BARBELL'],
        }),
      });
      WorkoutSessionModel.find = () => ({
        sort() { return this; },
        limit() { return this; },
        select() { return this; },
        lean: async () => ([
          {
            title: 'Upper A',
            totalVolumeKg: 4200,
            avgRpe: 8,
            sets: [
              { exerciseName: 'Bench Press', weightKg: 80, repsCompleted: 8, isCompleted: true },
              { exerciseName: 'Bench Press', weightKg: 82.5, repsCompleted: 6, isCompleted: true },
            ],
          },
        ]),
      });
      ExerciseModel.find = () => ({
        select() { return this; },
        sort() { return this; },
        lean: async () => exercises,
      });
      geminiService.generateAiRoutine = async (args) => {
        capturedAiArgs = args;
        return {
          name: 'AI Upper/Lower',
          description: 'Tailored to your weight and recent bench progression.',
          days: [
            {
              name: 'Upper',
              muscles: ['Chest', 'Back'],
              exercises: [
                { name: 'Bench Press', sets: 3, repsMin: 6, repsMax: 10, rpe: 8, restSeconds: 120 },
                { name: 'Barbell Row', sets: 3, repsMin: 8, repsMax: 12, rpe: 8, restSeconds: 90 },
                { name: 'Back Squat', sets: 3, repsMin: 6, repsMax: 10, rpe: 8, restSeconds: 120 },
              ],
            },
            {
              name: 'Lower',
              muscles: ['Legs'],
              exercises: [
                { name: 'Back Squat', sets: 4, repsMin: 6, repsMax: 8, rpe: 8, restSeconds: 120 },
                { name: 'Bench Press', sets: 3, repsMin: 8, repsMax: 12, rpe: 8, restSeconds: 90 },
                { name: 'Barbell Row', sets: 3, repsMin: 8, repsMax: 12, rpe: 8, restSeconds: 90 },
              ],
            },
          ],
        };
      };

      const draft = await generateAiRoutineDraft('athlete-1', {});
      assert.equal(draft.generationSource, 'AI');
      assert.equal(draft.splitType, 'UPPER_LOWER');
      assert.equal(capturedAiArgs.bodyWeightKg, 78);
      assert.equal(capturedAiArgs.targetWeightKg, 82);
      assert.equal(capturedAiArgs.workoutHistorySummary.sessionsCompleted, 1);
      assert.equal(capturedAiArgs.workoutHistorySummary.avgVolumeKg, 4200);
      assert.match(capturedAiArgs.workoutHistorySummary.topExercises[0], /Bench Press \(2 sets, max 82\.5kg\)/);
    } finally {
      mongoose.connection.readyState = originalReadyState;
      ProfileModel.findOne = originalProfileFindOne;
      WorkoutSessionModel.find = originalSessionFind;
      ExerciseModel.find = originalExerciseFind;
      geminiService.generateAiRoutine = originalGenerateAiRoutine;
    }
  });

  test('AI routine generation handles missing profile, null RPE/volume, bodyweight sets, and incomplete sets safely', async () => {
    const originalReadyState = mongoose.connection.readyState;
    const originalProfileFindOne = ProfileModel.findOne;
    const originalSessionFind = WorkoutSessionModel.find;
    const originalExerciseFind = ExerciseModel.find;
    const originalGenerateAiRoutine = geminiService.generateAiRoutine;

    let capturedAiArgs = null;
    const exercises = [
      { _id: 'e1', canonicalName: 'Push-Up' },
      { _id: 'e2', canonicalName: 'Pull-Up' },
      { _id: 'e3', canonicalName: 'Bodyweight Squat' },
    ];

    try {
      mongoose.connection.readyState = 1;
      ProfileModel.findOne = () => ({
        lean: async () => ({
          weight: 0,
          trainingSplit: 'CUSTOM',
          trainingDaysPerWeek: 2,
          equipmentAccess: ['BODYWEIGHT'],
        }),
      });
      WorkoutSessionModel.find = () => ({
        sort() { return this; },
        limit() { return this; },
        select() { return this; },
        lean: async () => ([
          {
            title: 'Home Session',
            totalVolumeKg: null,
            avgRpe: null,
            sets: [
              { exerciseName: 'Push-Up', weightKg: 0, repsCompleted: 15, isCompleted: true },
              { exerciseName: 'Pull-Up', weightKg: 0, repsCompleted: 8, isCompleted: false },
            ],
          },
        ]),
      });
      ExerciseModel.find = () => ({
        select() { return this; },
        sort() { return this; },
        lean: async () => exercises,
      });
      geminiService.generateAiRoutine = async (args) => {
        capturedAiArgs = args;
        return {
          name: 'Bodyweight Plan',
          description: 'No equipment needed.',
          days: [
            {
              name: 'Day 1',
              muscles: ['Chest'],
              exercises: [
                { name: 'Push-Up' },
                { name: 'Pull-Up' },
                { name: 'Bodyweight Squat' },
              ],
            },
            {
              name: 'Day 2',
              muscles: ['Legs'],
              exercises: [
                { name: 'Bodyweight Squat' },
                { name: 'Push-Up' },
                { name: 'Pull-Up' },
              ],
            },
          ],
        };
      };

      const draft = await generateAiRoutineDraft('athlete-1', {});
      assert.equal(draft.generationSource, 'AI');
      assert.equal(draft.splitType, 'FULL_BODY');
      assert.equal(capturedAiArgs.bodyWeightKg, null);
      assert.equal(capturedAiArgs.preferredSplit, null);
      assert.equal(capturedAiArgs.workoutHistorySummary.avgRpe, null);
      assert.equal(capturedAiArgs.workoutHistorySummary.avgVolumeKg, 0);
      assert.deepEqual(capturedAiArgs.workoutHistorySummary.topExercises, ['Push-Up (1 sets)']);
    } finally {
      mongoose.connection.readyState = originalReadyState;
      ProfileModel.findOne = originalProfileFindOne;
      WorkoutSessionModel.find = originalSessionFind;
      ExerciseModel.find = originalExerciseFind;
      geminiService.generateAiRoutine = originalGenerateAiRoutine;
    }
  });

  test('AI routine generation continues if workout history query fails', async () => {
    const originalReadyState = mongoose.connection.readyState;
    const originalProfileFindOne = ProfileModel.findOne;
    const originalSessionFind = WorkoutSessionModel.find;
    const originalExerciseFind = ExerciseModel.find;
    const originalGenerateAiRoutine = geminiService.generateAiRoutine;

    let capturedAiArgs = null;
    const exercises = [
      { _id: 'e1', canonicalName: 'Bench Press' },
      { _id: 'e2', canonicalName: 'Barbell Row' },
      { _id: 'e3', canonicalName: 'Back Squat' },
    ];

    try {
      mongoose.connection.readyState = 1;
      ProfileModel.findOne = () => ({ lean: async () => null });
      WorkoutSessionModel.find = () => { throw new Error('history unavailable'); };
      ExerciseModel.find = () => ({
        select() { return this; },
        sort() { return this; },
        lean: async () => exercises,
      });
      geminiService.generateAiRoutine = async (args) => {
        capturedAiArgs = args;
        return {
          name: 'Resilient Plan',
          days: [
            { name: 'Day 1', exercises: [{ name: 'Bench Press' }, { name: 'Barbell Row' }, { name: 'Back Squat' }] },
            { name: 'Day 2', exercises: [{ name: 'Back Squat' }, { name: 'Bench Press' }, { name: 'Barbell Row' }] },
          ],
        };
      };

      const draft = await generateAiRoutineDraft('athlete-1', { daysPerWeek: 2 });
      assert.equal(draft.generationSource, 'AI');
      assert.equal(capturedAiArgs.workoutHistorySummary, null);
    } finally {
      mongoose.connection.readyState = originalReadyState;
      ProfileModel.findOne = originalProfileFindOne;
      WorkoutSessionModel.find = originalSessionFind;
      ExerciseModel.find = originalExerciseFind;
      geminiService.generateAiRoutine = originalGenerateAiRoutine;
    }
  });

  test('mapAiRoutineToSchedule deduplicates repeated exercises in the same day', () => {
    const exercises = [
      { _id: 'e1', canonicalName: 'Barbell Squat' },
      { _id: 'e2', canonicalName: 'Bench Press' },
      { _id: 'e3', canonicalName: 'Barbell Row' },
    ];

    const rejected = mapAiRoutineToSchedule({
      days: [{
        name: 'Day A',
        exercises: [
          { name: 'Barbell Squat' },
          { name: 'Barbell Squat' },
          { name: 'Bench Press' },
        ],
      }],
    }, exercises, 1);
    assert.equal(rejected, null);

    const accepted = mapAiRoutineToSchedule({
      days: [{
        name: 'Day A',
        exercises: [
          { name: 'Barbell Squat' },
          { name: 'Barbell Squat' },
          { name: 'Bench Press' },
          { name: 'Barbell Row' },
        ],
      }],
    }, exercises, 1);
    assert.equal(accepted.length, 1);
    assert.deepEqual(accepted[0].exercises.map((e) => e.orderIndex), [0, 1, 2]);
    assert.deepEqual(accepted[0].exercises.map((e) => e.exerciseId), ['e1', 'e2', 'e3']);
  });

  test('Gemini prompt includes athlete weight and workout history when provided', async () => {
    const originalApiKey = env.GEMINI_API_KEY;
    const originalFetch = global.fetch;
    let requestBody = null;
    env.GEMINI_API_KEY = 'test-key';
    global.fetch = async (_url, options) => {
      requestBody = JSON.parse(options.body);
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"name":"AI Plan","days":[]}' }] } }],
        }),
      };
    };

    try {
      await geminiService.generateAiRoutine({
        daysPerWeek: 3,
        bodyWeightKg: 75,
        targetWeightKg: 80,
        preferredSplit: 'FULL_BODY',
        injuriesOrLimitations: 'Left shoulder impingement',
        workoutHistorySummary: {
          sessionsCompleted: 4,
          avgVolumeKg: 3500,
          avgRpe: 8.2,
          recentTitles: ['Full Body A'],
          topExercises: ['Back Squat (12 sets, max 100kg)'],
        },
        availableExercises: ['Back Squat'],
      });

      const prompt = requestBody.contents[0].parts[0].text;
      assert.match(prompt, /Body weight: 75 kg \(target: 80 kg\)/);
      assert.match(prompt, /Preferred split style: FULL_BODY/);
      assert.match(prompt, /Injuries or limitations: Left shoulder impingement/);
      assert.match(prompt, /Recent workout history \(4 completed sessions\): avg volume 3500 kg\/session, avg RPE 8\.2/);
      assert.match(prompt, /Back Squat \(12 sets, max 100kg\)/);
    } finally {
      env.GEMINI_API_KEY = originalApiKey;
      global.fetch = originalFetch;
    }
  });

  test('AI routine validator accepts empty body and splitType, and rejects invalid splitType', () => {
    assert.equal(generateAiRoutineSchema.safeParse({ body: {} }).success, true);
    assert.equal(generateAiRoutineSchema.safeParse({ body: { splitType: 'UPPER_LOWER' } }).success, true);
    assert.equal(generateAiRoutineSchema.safeParse({ body: { splitType: 'INVALID_SPLIT' } }).success, false);
  });
});
