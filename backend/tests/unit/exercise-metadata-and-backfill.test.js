const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const {
  ExerciseModel,
  ExerciseTypes,
  buildExerciseCodePrefix,
  generateExerciseCode,
} = require('../../src/models/exercise.model');
const { ExerciseRequestModel } = require('../../src/models/exerciseRequest.model');
const { ExerciseSubstitutionModel } = require('../../src/models/exerciseSubstitution.model');
const { WorkoutSessionModel } = require('../../src/models/workoutSession.model');
const { NutritionFoodModel } = require('../../src/models/nutritionFood.model');

const {
  createExerciseSchema,
  updateExerciseSchema,
} = require('../../src/validators/exercise.validator');
const exerciseService = require('../../src/services/exercise.service');
const { rankAndPaginateExercises } = require('../../src/services/exercise/exerciseSearch.helper');
const geminiService = require('../../src/services/gemini.service');
const {
  inferMechanics,
  inferForce,
  inferExerciseType,
  backfillExercises,
  backfillWorkouts,
  backfillFoods,
} = require('../../src/scripts/backfillMetadata');
const cache = require('../../src/utils/cache');

async function runPreSaveHook(doc) {
  await ExerciseModel.schema.s.hooks.execPre('save', doc, []);
  return doc;
}

describe('Exercise Code, Biomechanics Metadata, Search & Backfill Suite', () => {
  test('ExerciseSchema pre-save auto-generates exerciseCode, infers laterality, and populates targetMuscleGroups', async () => {
    assert.equal(buildExerciseCodePrefix('Pectoralis Major (Chest)'), 'CH');
    assert.equal(buildExerciseCodePrefix('Latissimus Dorsi'), 'BK');
    assert.equal(buildExerciseCodePrefix('Deltoids'), 'SH');
    assert.equal(buildExerciseCodePrefix('Biceps Brachii'), 'BI');
    assert.equal(buildExerciseCodePrefix('Triceps Brachii'), 'TI');
    assert.equal(buildExerciseCodePrefix('Quadriceps'), 'QD');
    assert.equal(buildExerciseCodePrefix('Hamstrings'), 'HM');
    assert.equal(buildExerciseCodePrefix('Gluteus Maximus'), 'GL');
    assert.equal(buildExerciseCodePrefix('Obliques'), 'CR');
    assert.equal(buildExerciseCodePrefix('Full Body'), 'EX');
    assert.equal(generateExerciseCode('Chest', '0a1b'), 'CH-0A1B');

    const autoDoc = new ExerciseModel({
      canonicalName: 'Single-Arm Dumbbell Row',
      movementPattern: 'PULL_HORIZONTAL',
      primaryMuscle: 'Back',
      secondaryMuscles: ['Biceps'],
      equipmentRequired: 'DUMBBELLS',
    });

    await runPreSaveHook(autoDoc);
    const expectedTail = String(autoDoc._id).slice(-4).toUpperCase();
    assert.equal(autoDoc.exerciseCode, `BK-${expectedTail}`);
    assert.equal(autoDoc.laterality, 'UNILATERAL');
    assert.equal(autoDoc.targetMuscleGroups.length, 2);
    assert.equal(autoDoc.targetMuscleGroups[0].role, 'PRIMARY');
    assert.equal(autoDoc.targetMuscleGroups[1].role, 'SECONDARY');

    const explicitDoc = new ExerciseModel({
      exerciseCode: ' ch-001 ',
      canonicalName: 'Barbell Bench Press',
      movementPattern: 'PUSH_HORIZONTAL',
      primaryMuscle: 'Chest',
      equipmentRequired: 'BARBELL',
    });
    await runPreSaveHook(explicitDoc);
    assert.equal(explicitDoc.exerciseCode, 'CH-001');
  });

  test('rankAndPaginateExercises prioritizes exact, prefix, and substring exerciseCode matches', () => {
    const ranked = rankAndPaginateExercises(
      [
        {
          canonicalName: 'Chest Dip',
          exerciseCode: 'CH-100',
          primaryMuscle: 'Chest',
          skillLevel: 'BEGINNER',
        },
        {
          canonicalName: 'Incline Cable Fly',
          exerciseCode: 'CH-001',
          primaryMuscle: 'Chest',
          skillLevel: 'ADVANCED',
        },
        {
          canonicalName: 'Dumbbell Press CH-0010 Variant',
          exerciseCode: 'CH-0010',
          primaryMuscle: 'Chest',
          skillLevel: 'BEGINNER',
        },
        {
          canonicalName: 'Cable Crossover',
          exerciseCode: 'EX-CH-001',
          primaryMuscle: 'Chest',
          skillLevel: 'BEGINNER',
        },
      ],
      { search: 'CH-001', page: 1, skip: 0, take: 10 }
    );

    assert.equal(ranked.exercises[0].exerciseCode, 'CH-001');
    assert.equal(ranked.exercises[1].exerciseCode, 'CH-0010');
    assert.equal(ranked.exercises[2].exerciseCode, 'EX-CH-001');
  });

  test('listExercises queries exact/prefix exerciseCode ahead of pool and bypasses 500 cap for code-like queries', async () => {
    const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    const origExists = ExerciseModel.exists;
    const origFind = ExerciseModel.find;
    const origCount = ExerciseModel.countDocuments;
    const origCacheGet = cache.getJson;
    const origCacheSet = cache.setJson;

    const capturedCalls = [];
    try {
      Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
      cache.getJson = async () => null;
      cache.setJson = async () => {};
      ExerciseModel.exists = async () => ({ _id: '1' });
      ExerciseModel.countDocuments = async () => 1;

      ExerciseModel.find = (filter) => {
        const call = { filter, limit: null, select: null };
        capturedCalls.push(call);
        return {
          select(s) {
            call.select = s;
            return this;
          },
          limit(n) {
            call.limit = n;
            return this;
          },
          lean: async () => {
            if (filter.exerciseCode) {
              return [
                {
                  _id: 'ex-exact',
                  exerciseCode: 'CH-001',
                  canonicalName: 'Barbell Bench Press',
                  primaryMuscle: 'Chest',
                  equipmentRequired: 'BARBELL',
                  skillLevel: 'BEGINNER',
                },
              ];
            }
            return [
              {
                _id: 'ex-other',
                exerciseCode: 'CH-099',
                canonicalName: 'CH-001 Warmup Pushup',
                primaryMuscle: 'Chest',
                equipmentRequired: 'BODYWEIGHT',
                skillLevel: 'BEGINNER',
              },
            ];
          },
        };
      };

      const res = await exerciseService.listExercises({ search: 'CH-001', page: 1, limit: 20 });
      assert.equal(res.exercises.length, 2);
      assert.equal(res.exercises[0].exerciseCode, 'CH-001');
      assert.ok(capturedCalls.some((c) => c.filter.exerciseCode?.$regex === '^CH-001'));
      assert.equal(
        capturedCalls.every((c) => c.limit === null),
        true,
        'Code-like queries should bypass the 500-doc cap'
      );

      capturedCalls.length = 0;
      await exerciseService.listExercises({ search: 'CH', page: 1, limit: 20 });
      assert.ok(capturedCalls.some((c) => c.filter.exerciseCode?.$regex === '^CH'));
      assert.ok(capturedCalls.some((c) => c.limit === 500));
    } finally {
      if (origReadyState) Object.defineProperty(mongoose.connection, 'readyState', origReadyState);
      else delete mongoose.connection.readyState;
      ExerciseModel.exists = origExists;
      ExerciseModel.find = origFind;
      ExerciseModel.countDocuments = origCount;
      cache.getJson = origCacheGet;
      cache.setJson = origCacheSet;
    }
  });

  test('fallbackHeuristicSearch preserves hyphenated codes and smartSearchExercises + getExerciseById include exerciseCode & biomechanics', async () => {
    const catalog = [
      { exerciseCode: 'CH-001', canonicalName: 'Incline Dumbbell Press', primaryMuscle: 'Chest', equipmentRequired: 'DUMBBELLS' },
      { exerciseCode: 'CH-002', canonicalName: 'Cable Fly', primaryMuscle: 'Chest', equipmentRequired: 'CABLES' },
      { exerciseCode: 'BK-001', canonicalName: 'Pull-Up', primaryMuscle: 'Lats', equipmentRequired: 'PULL_UP_BAR' },
      { exerciseCode: 'CR-001', canonicalName: 'Crunch', primaryMuscle: 'Abs', equipmentRequired: 'BODYWEIGHT' },
    ];

    const exact = geminiService.fallbackHeuristicSearch('CH-001', catalog, 5);
    assert.equal(exact.length, 1);
    assert.equal(exact[0].canonicalName, 'Incline Dumbbell Press');

    const prefix = geminiService.fallbackHeuristicSearch('CH-', catalog, 5);
    assert.equal(prefix.length, 2);
    assert.deepEqual(
      prefix.map((m) => m.canonicalName).sort(),
      ['Cable Fly', 'Incline Dumbbell Press']
    );

    const hyphenName = geminiService.fallbackHeuristicSearch('pull-up', catalog, 5);
    assert.equal(hyphenName[0].canonicalName, 'Pull-Up');

    // Verify smartSearchExercises select fields & exact code short-circuit
    const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    const origExFind = ExerciseModel.find;
    const origExFindOne = ExerciseModel.findOne;
    const origSubFind = ExerciseSubstitutionModel.find;
    const origCacheGet = cache.getJson;
    const origCacheSet = cache.setJson;

    let capturedSmartSelect = '';
    const capturedPopulateSelects = [];
    try {
      Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
      cache.getJson = async () => null;
      cache.setJson = async () => {};

      ExerciseModel.find = () => ({
        select(s) {
          capturedSmartSelect = s;
          return {
            lean: async () => [
              {
                _id: 'ex-ch-1',
                exerciseCode: 'CH-001',
                canonicalName: 'Incline Dumbbell Press',
                primaryMuscle: 'Chest',
                equipmentRequired: 'DUMBBELLS',
                laterality: 'BILATERAL',
                mechanics: 'COMPOUND',
                force: 'PUSH',
                exerciseType: 'STRENGTH',
              },
            ],
          };
        },
      });

      const smartRes = await exerciseService.smartSearchExercises('CH-001', 5);
      for (const field of ['exerciseCode', 'laterality', 'mechanics', 'force', 'exerciseType']) {
        assert.ok(capturedSmartSelect.includes(field), `smartSearchExercises select missing ${field}`);
      }
      assert.equal(smartRes.exercises[0].exerciseCode, 'CH-001');
      assert.equal(smartRes.exercises[0].mechanics, 'COMPOUND');
      assert.equal(smartRes.exercises[0].force, 'PUSH');
      assert.equal(smartRes.exercises[0].exerciseType, 'STRENGTH');

      ExerciseModel.findOne = () => ({
        lean: async () => ({
          _id: 'ex-1',
          exerciseCode: 'CH-001',
          canonicalName: 'Barbell Bench Press',
          isPublished: true,
        }),
      });
      const subQuery = {
        populate(opts) {
          capturedPopulateSelects.push(opts.select);
          return subQuery;
        },
        lean: async () => [
          {
            _id: 'sub-1',
            sourceExerciseId: 'ex-1',
            targetExerciseId: {
              _id: 'ex-2',
              exerciseCode: 'CH-002',
              canonicalName: 'Dumbbell Bench Press',
            },
            equivalenceType: 'DIRECT_EQUIVALENT',
            rationale: 'Same horizontal press',
          },
        ],
      };
      ExerciseSubstitutionModel.find = () => subQuery;

      const detail = await exerciseService.getExerciseById('ex-1');
      assert.equal(capturedPopulateSelects.length, 2);
      assert.ok(capturedPopulateSelects.every((s) => s.includes('exerciseCode')));
      assert.equal(detail.substitutions[0].targetExercise.exerciseCode, 'CH-002');
    } finally {
      if (origReadyState) Object.defineProperty(mongoose.connection, 'readyState', origReadyState);
      else delete mongoose.connection.readyState;
      ExerciseModel.find = origExFind;
      ExerciseModel.findOne = origExFindOne;
      ExerciseSubstitutionModel.find = origSubFind;
      cache.getJson = origCacheGet;
      cache.setJson = origCacheSet;
    }
  });

  test('exercise.validator.js accepts exerciseCode and createExercise/updateExercise normalize & check uniqueness', async () => {
    const validCreate = createExerciseSchema.safeParse({
      body: {
        exerciseCode: ' ch-001 ',
        canonicalName: 'Barbell Bench Press',
        movementPattern: 'PUSH_HORIZONTAL',
        primaryMuscle: 'Chest',
        equipmentRequired: 'BARBELL',
      },
    });
    assert.equal(validCreate.success, true);
    assert.equal(validCreate.data.body.exerciseCode, 'ch-001');

    const tooShort = createExerciseSchema.safeParse({
      body: {
        exerciseCode: 'A',
        canonicalName: 'Barbell Bench Press',
        movementPattern: 'PUSH_HORIZONTAL',
        primaryMuscle: 'Chest',
        equipmentRequired: 'BARBELL',
      },
    });
    assert.equal(tooShort.success, false);

    const validUpdate = updateExerciseSchema.safeParse({
      body: { exerciseCode: 'BK-042' },
    });
    assert.equal(validUpdate.success, true);

    const unknownField = updateExerciseSchema.safeParse({
      body: { exerciseCode: 'BK-042', unexpected: true },
    });
    assert.equal(unknownField.success, false);

    const origFindOne = ExerciseModel.findOne;
    const origFindById = ExerciseModel.findById;
    const origCreate = ExerciseModel.create;
    const origDelByPrefix = cache.delByPrefix;
    try {
      cache.delByPrefix = async () => {};
      ExerciseModel.findOne = async (filter) => {
        if (filter.exerciseCode === 'CH-001') return { _id: 'dup-id', exerciseCode: 'CH-001' };
        return null;
      };
      await assert.rejects(
        exerciseService.createExercise({
          exerciseCode: ' ch-001 ',
          canonicalName: 'New Chest Lift',
          primaryMuscle: 'Chest',
          movementPattern: 'PUSH_HORIZONTAL',
          equipmentRequired: 'BARBELL',
        }),
        (err) => err.statusCode === 409
      );

      let createdPayload = null;
      ExerciseModel.findOne = async () => null;
      ExerciseModel.create = async (doc) => {
        createdPayload = doc;
        return doc;
      };
      await exerciseService.createExercise({
        exerciseCode: ' ch-005 ',
        canonicalName: 'Decline Press',
        primaryMuscle: 'Chest',
        movementPattern: 'PUSH_HORIZONTAL',
        equipmentRequired: 'BARBELL',
      });
      assert.equal(createdPayload.exerciseCode, 'CH-005');

      const existingDoc = {
        _id: 'ex-1',
        exerciseCode: 'CH-005',
        canonicalName: 'Decline Press',
        primaryMuscle: 'Chest',
        equipmentRequired: 'BARBELL',
        save: async () => {},
      };
      ExerciseModel.findById = async () => existingDoc;
      ExerciseModel.findOne = async (filter) => {
        if (filter.exerciseCode === 'CH-001') return { _id: 'ex-2' };
        return null;
      };
      await assert.rejects(
        exerciseService.updateExercise('ex-1', { exerciseCode: 'ch-001' }),
        (err) => err.statusCode === 409
      );
    } finally {
      ExerciseModel.findOne = origFindOne;
      ExerciseModel.findById = origFindById;
      ExerciseModel.create = origCreate;
      cache.delByPrefix = origDelByPrefix;
    }
  });

  test('bulkImportExercises passes through validated exerciseCode, laterality, exerciseType, mechanics, and force', async () => {
    const origFindOne = ExerciseModel.findOne;
    const origCreate = ExerciseModel.create;
    const origDelByPrefix = cache.delByPrefix;
    const createdPayloads = [];

    try {
      cache.delByPrefix = async () => {};
      ExerciseModel.findOne = async () => null;
      ExerciseModel.create = async (doc) => {
        createdPayloads.push(doc);
        return doc;
      };

      const res = await exerciseService.bulkImportExercises([
        {
          exerciseCode: ' bk-007 ',
          canonicalName: 'Single-Arm Cable Row',
          primaryMuscle: 'Lats',
          movementPattern: 'PULL_HORIZONTAL',
          equipmentRequired: 'CABLES',
          laterality: 'unilateral',
          exerciseType: 'strength',
          mechanics: 'compound',
          force: 'pull',
        },
        {
          canonicalName: 'Invalid Type Lift',
          primaryMuscle: 'Legs',
          exerciseType: 'PLYOMETRIC',
        },
        {
          exerciseCode: 'X',
          canonicalName: 'Short Code Lift',
          primaryMuscle: 'Arms',
        },
      ]);

      assert.equal(res.imported, 1);
      assert.equal(res.skipped, 2);
      assert.equal(res.errors.length, 2);
      assert.equal(createdPayloads[0].exerciseCode, 'BK-007');
      assert.equal(createdPayloads[0].laterality, 'UNILATERAL');
      assert.equal(createdPayloads[0].exerciseType, 'STRENGTH');
      assert.equal(createdPayloads[0].mechanics, 'COMPOUND');
      assert.equal(createdPayloads[0].force, 'PULL');
    } finally {
      ExerciseModel.findOne = origFindOne;
      ExerciseModel.create = origCreate;
      cache.delByPrefix = origDelByPrefix;
    }
  });

  test('analyzeExerciseRequest aligns exerciseType to ExerciseTypes, preserves authenticity & biomechanics, and passes Mongoose validation', async () => {
    const origFetch = global.fetch;
    const origApiKey = process.env.GEMINI_API_KEY;
    const envConfig = require('../../src/config/env');
    const origConfigKeys = envConfig.GEMINI_API_KEYS;
    const origConfigKey = envConfig.GEMINI_API_KEY;

    let capturedPrompt = '';
    try {
      envConfig.GEMINI_API_KEYS = ['test-key-1'];
      envConfig.GEMINI_API_KEY = 'test-key-1';

      // 1. Valid BODYWEIGHT + isRealExercise: false response
      global.fetch = async (_url, init) => {
        const body = JSON.parse(init.body);
        capturedPrompt = body.contents[0].parts.find((p) => typeof p.text === 'string')?.text || '';
        return {
          ok: true,
          json: async () => ({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        canonicalName: 'Wall Plank Hold',
                        aliases: ['Static Wall Plank'],
                        movementPattern: 'CORE',
                        primaryMuscle: 'Core',
                        secondaryMuscles: ['Shoulders'],
                        equipmentRequired: 'BODYWEIGHT',
                        skillLevel: 'BEGINNER',
                        laterality: 'BILATERAL',
                        exerciseType: 'ISOMETRIC',
                        mechanics: 'ISOLATION',
                        force: 'STATIC',
                        isRealExercise: false,
                        authenticityReason: 'Submitted joke description does not match a valid movement.',
                        instructions: ['Brace core'],
                        coachingCues: ['Keep spine neutral'],
                        contraindications: ['Lower back pain'],
                        machineIdentified: 'None',
                        analysisSummary: 'Flagged as likely non-real exercise.',
                        confidence: 'LOW',
                      }),
                    },
                  ],
                },
              },
            ],
          }),
        };
      };

      const res = await geminiService.analyzeExerciseRequest({
        name: 'Wall Plank Hold',
        howItIsDone: 'Hold static plank against wall for 30s',
        targetMuscle: 'Core',
        machineImageUrl: 'data:image/png;base64,AAAA',
      });

      for (const type of ExerciseTypes) {
        assert.ok(capturedPrompt.includes(type), `Prompt should include ${type}`);
      }
      assert.equal(capturedPrompt.includes('PLYOMETRIC'), false);
      assert.equal(capturedPrompt.includes('OLYMPIC'), false);
      assert.equal(res.exerciseType, 'ISOMETRIC');
      assert.equal(res.mechanics, 'ISOLATION');
      assert.equal(res.force, 'STATIC');
      assert.equal(res.isRealExercise, false);
      assert.match(res.authenticityReason, /joke description/i);

      const reqDoc = new ExerciseRequestModel({
        userId: new mongoose.Types.ObjectId(),
        name: 'Wall Plank Hold',
        howItIsDone: 'Hold static plank against wall for 30s',
        targetMuscle: 'Core',
        machineImageUrl: 'https://example.com/img.jpg',
        aiAnalysis: res,
      });
      await reqDoc.validate();

      // 2. Out-of-enum exerciseType (e.g. PLYOMETRIC) falls back to STRENGTH
      global.fetch = async () => ({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      canonicalName: 'Box Jump',
                      movementPattern: 'SQUAT',
                      primaryMuscle: 'Quads',
                      equipmentRequired: 'BODYWEIGHT',
                      exerciseType: 'PLYOMETRIC',
                      mechanics: 'COMPOUND',
                      force: 'PUSH',
                      isRealExercise: true,
                      authenticityReason: 'Valid plyometric lower-body movement.',
                    }),
                  },
                ],
              },
            },
          ],
        }),
      });

      const coerced = await geminiService.analyzeExerciseRequest({
        name: 'Box Jump',
        howItIsDone: 'Jump onto plyo box with both feet',
        targetMuscle: 'Quads',
        machineImageUrl: 'data:image/png;base64,AAAA',
      });
      assert.equal(coerced.exerciseType, 'STRENGTH');
      assert.equal(coerced.isRealExercise, true);

      // 3. Offline deterministic fallback
      envConfig.GEMINI_API_KEYS = [];
      envConfig.GEMINI_API_KEY = '';
      const offline = await geminiService.analyzeExerciseRequest({
        name: 'Single-Arm Cable Fly',
        howItIsDone: 'Pull cable across chest with one arm',
        targetMuscle: 'Chest',
        machineImageUrl: '',
      });
      assert.equal(offline.laterality, 'UNILATERAL');
      assert.equal(offline.exerciseType, 'STRENGTH');
      assert.equal(offline.isRealExercise, true);
      assert.ok(offline.authenticityReason.length > 0);
    } finally {
      global.fetch = origFetch;
      envConfig.GEMINI_API_KEYS = origConfigKeys;
      envConfig.GEMINI_API_KEY = origConfigKey;
      if (origApiKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = origApiKey;
    }
  });

  test('enrichFoodBatch parses array/wrapped responses cleanly and handles invalid JSON', async () => {
    const origFetch = global.fetch;
    const envConfig = require('../../src/config/env');
    const origConfigKeys = envConfig.GEMINI_API_KEYS;
    const origConfigKey = envConfig.GEMINI_API_KEY;

    try {
      envConfig.GEMINI_API_KEYS = ['test-key-1'];
      envConfig.GEMINI_API_KEY = 'test-key-1';

      global.fetch = async () => ({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify([
                      {
                        id: 'food-1',
                        calories: 210,
                        protein: 6,
                        carbs: 38,
                        fat: 4,
                        category: 'meals',
                        cuisine: ' South Indian ',
                      },
                    ]),
                  },
                ],
              },
            },
          ],
        }),
      });

      const items = await geminiService.enrichFoodBatch([
        { _id: 'food-1', name: 'Masala Dosa', portion: '1 piece', calories: 0, protein: 0, carbs: 0, fat: 0, category: 'MEALS', cuisine: 'General' },
      ]);
      assert.equal(items.length, 1);
      assert.equal(items[0].category, 'MEALS');
      assert.equal(items[0].cuisine, 'South Indian');

      // Malformed JSON returns [] gracefully
      global.fetch = async () => ({
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: 'not valid json at all' }] } }],
        }),
      });
      const bad = await geminiService.enrichFoodBatch([{ _id: 'food-2', name: 'Oats' }]);
      assert.deepEqual(bad, []);
    } finally {
      global.fetch = origFetch;
      envConfig.GEMINI_API_KEYS = origConfigKeys;
      envConfig.GEMINI_API_KEY = origConfigKey;
    }
  });

  test('backfillMetadata inference helpers and backfillExercises/backfillWorkouts/backfillFoods work end-to-end', async () => {
    // Inference helpers
    assert.equal(inferMechanics({ canonicalName: 'Bicep Curl', movementPattern: 'ISOLATION' }), 'ISOLATION');
    assert.equal(inferMechanics({ canonicalName: 'Lateral Raise', movementPattern: 'PUSH_VERTICAL' }), 'ISOLATION');
    assert.equal(inferMechanics({ canonicalName: 'Barbell Squat', movementPattern: 'SQUAT' }), 'COMPOUND');

    assert.equal(inferForce({ canonicalName: 'Bench Press', movementPattern: 'PUSH_HORIZONTAL' }), 'PUSH');
    assert.equal(inferForce({ canonicalName: 'Barbell Row', movementPattern: 'PULL_HORIZONTAL' }), 'PULL');
    assert.equal(inferForce({ canonicalName: 'Plank', movementPattern: 'CORE' }), 'STATIC');

    assert.equal(inferExerciseType({ canonicalName: 'Treadmill Sprint', equipmentRequired: 'FULL_GYM' }), 'CARDIO');
    assert.equal(inferExerciseType({ canonicalName: 'Jump Rope', equipmentRequired: 'BODYWEIGHT' }), 'CARDIO');
    assert.equal(inferExerciseType({ canonicalName: "World's Greatest Stretch", equipmentRequired: 'BODYWEIGHT' }), 'MOBILITY');
    assert.equal(inferExerciseType({ canonicalName: 'Plank', movementPattern: 'CORE', equipmentRequired: 'BODYWEIGHT' }), 'ISOMETRIC');
    assert.equal(inferExerciseType({ canonicalName: 'Push-Up', equipmentRequired: 'BODYWEIGHT' }), 'BODYWEIGHT');
    assert.equal(inferExerciseType({ canonicalName: 'Barbell Bench Press', equipmentRequired: 'BARBELL' }), 'STRENGTH');

    // Mocked backfillExercises, backfillWorkouts, backfillFoods
    const origExFind = ExerciseModel.find;
    const origExBulk = ExerciseModel.bulkWrite;
    const origWkFind = WorkoutSessionModel.find;
    const origWkBulk = WorkoutSessionModel.bulkWrite;
    const origFoodFind = NutritionFoodModel.find;
    const origFoodBulk = NutritionFoodModel.bulkWrite;

    try {
      let exOps = [];
      ExerciseModel.find = () => ({
        sort: () => ({
          lean: async () => [
            {
              _id: 'e1',
              canonicalName: 'Push-Up',
              primaryMuscle: 'Chest',
              secondaryMuscles: ['Triceps'],
              movementPattern: 'PUSH_HORIZONTAL',
              equipmentRequired: 'BODYWEIGHT',
              exerciseType: 'STRENGTH',
              laterality: 'BILATERAL',
              mechanics: 'COMPOUND',
              force: 'OTHER',
            },
            {
              _id: 'e2',
              canonicalName: 'Treadmill Sprint',
              primaryMuscle: 'Quads',
              movementPattern: 'SQUAT',
              equipmentRequired: 'FULL_GYM',
            },
          ],
        }),
      });
      ExerciseModel.bulkWrite = async (ops) => {
        exOps = ops;
      };

      const exSummary = await backfillExercises({ dryRun: false });
      assert.equal(exSummary.scanned, 2);
      assert.equal(exSummary.updated, 2);
      assert.equal(exOps[0].updateOne.update.$set.exerciseType, 'BODYWEIGHT');
      assert.equal(exOps[0].updateOne.update.$set.force, 'PUSH');
      assert.equal(exOps[0].updateOne.update.$set.exerciseCode, 'CH-001');
      assert.equal(exOps[1].updateOne.update.$set.exerciseType, 'CARDIO');

      // backfillWorkouts
      let wkOps = [];
      ExerciseModel.find = () => ({
        select: () => ({
          lean: async () => [
            { _id: 'e-uni', canonicalName: 'Single-Arm Dumbbell Row', primaryMuscle: 'Back', equipmentRequired: 'DUMBBELLS', laterality: 'UNILATERAL' },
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
              { exerciseId: 'e-uni', exerciseName: 'Single-Arm Dumbbell Row', weightKg: 20, repsCompleted: 10, setType: 'WORKING', isCompleted: true },
            ],
          };
        },
      });
      WorkoutSessionModel.bulkWrite = async (ops) => {
        wkOps = ops;
      };

      const wkSummary = await backfillWorkouts({ dryRun: false });
      assert.equal(wkSummary.scanned, 1);
      assert.equal(wkSummary.updated, 1);
      assert.equal(wkOps[0].updateOne.update.$set.sets[0].laterality, 'UNILATERAL');
      assert.equal(wkOps[0].updateOne.update.$set.sets[0].sidesMultiplier, 2);

      // backfillFoods: deterministic calories + queuing generic cuisine with >0 calories + continuing past empty AI batch
      const foodList = [];
      for (let i = 0; i < 21; i += 1) {
        foodList.push({
          _id: `f-${i}`,
          name: i === 0 ? 'Protein Shake' : `Dosa ${i}`,
          calories: i === 0 ? 0 : 200,
          protein: i === 0 ? 25 : 5,
          carbs: i === 0 ? 5 : 35,
          fat: i === 0 ? 2 : 4,
          category: 'MEALS',
          cuisine: i === 0 ? 'American' : 'General',
        });
      }
      foodList.push({
        _id: 'f-missing-macros',
        name: 'Idli',
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        category: 'MEALS',
        cuisine: 'General',
      });

      const foodBulkWrites = [];
      NutritionFoodModel.find = () => ({ lean: async () => foodList });
      NutritionFoodModel.bulkWrite = async (ops) => {
        foodBulkWrites.push(ops);
      };

      let batchCalls = 0;
      const foodSummary = await backfillFoods({
        dryRun: false,
        useAi: true,
        enrichBatch: async (chunk) => {
          batchCalls += 1;
          if (batchCalls === 1) return []; // First batch fails/empty -> must continue to batch 2!
          return chunk.map((c) => ({
            id: String(c._id),
            cuisine: 'South Indian',
            category: 'MEALS',
            calories: 140,
            protein: 4,
            carbs: 28,
            fat: 1,
          }));
        },
      });

      assert.equal(foodSummary.deterministicUpdated, 1);
      assert.equal(foodSummary.aiCandidates, 21); // 20 'General' + 1 missing macros (f-0 has 'American' + macroSum > 0)
      assert.equal(batchCalls, 2);
      assert.equal(foodSummary.aiUpdated, 1);
      assert.equal(foodBulkWrites[0][0].updateOne.update.$set.calories, 138); // 25*4 + 5*4 + 2*9
      assert.equal(foodBulkWrites[1][0].updateOne.update.$set.cuisine, 'South Indian');
      assert.equal(foodBulkWrites[1][0].updateOne.update.$set.calories, 140);
    } finally {
      ExerciseModel.find = origExFind;
      ExerciseModel.bulkWrite = origExBulk;
      WorkoutSessionModel.find = origWkFind;
      WorkoutSessionModel.bulkWrite = origWkBulk;
      NutritionFoodModel.find = origFoodFind;
      NutritionFoodModel.bulkWrite = origFoodBulk;
    }
  });

  test('GET /api/v1/exercises/metadata derives canonical taxonomies and registers before /:id', async () => {
    const exerciseRoutes = require('../../src/routes/exercise.routes');
    const exerciseController = require('../../src/controllers/exercise.controller');
    const {
      MovementPatterns,
      EquipmentTypes,
      SkillLevels,
      LateralityTypes,
      MechanicsTypes,
      ForceTypes,
      inferMechanics: modelInferMechanics,
      inferForce: modelInferForce,
      inferExerciseType: modelInferExerciseType,
    } = require('../../src/models/exercise.model');
    const { MUSCLE_REGION_PATTERNS } = require('../../src/services/exercise/exerciseSearch.helper');

    // Canonical inference helpers live on exercise.model.js and are reused by backfillMetadata.js
    assert.equal(inferMechanics, modelInferMechanics);
    assert.equal(inferForce, modelInferForce);
    assert.equal(inferExerciseType, modelInferExerciseType);

    // Route registration order: /metadata must be mounted before /:id and remain public + cached
    const routePaths = exerciseRoutes.stack
      .filter((layer) => layer.route?.methods?.get)
      .map((layer) => layer.route.path);
    const metadataIdx = routePaths.indexOf('/metadata');
    const idIdx = routePaths.indexOf('/:id');
    assert.ok(metadataIdx !== -1, '/metadata GET route must be registered');
    assert.ok(idIdx !== -1, '/:id GET route must be registered');
    assert.ok(metadataIdx < idIdx, '/metadata must be registered before /:id');

    const metadataLayer = exerciseRoutes.stack.find(
      (layer) => layer.route?.path === '/metadata' && layer.route?.methods?.get
    );
    const headers = {};
    let statusCode = null;
    let body = null;
    const req = { headers: {}, ip: '127.0.0.1' };
    const res = {
      set(k, v) {
        headers[k] = v;
      },
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        body = payload;
        return this;
      },
    };

    // Invoke middleware chain up to controller (verify cache header and payload)
    const handlers = metadataLayer.route.stack.map((s) => s.handle);
    assert.equal(handlers.includes(exerciseController.getExerciseMetadata), true);

    for (const fn of handlers) {
      let nextErr = null;
      let nextCalled = false;
      await fn(req, res, (err) => {
        nextErr = err;
        nextCalled = true;
      });
      if (nextErr) throw nextErr;
      if (!nextCalled && body) break;
    }

    assert.equal(statusCode, 200);
    assert.equal(body.success, true);
    assert.match(headers['Cache-Control'], /^public, max-age=\d+/);

    const meta = body.data;
    assert.deepEqual(meta.movementPatterns.map((x) => x.value), MovementPatterns);
    assert.deepEqual(meta.equipmentTypes.map((x) => x.value), EquipmentTypes);
    assert.deepEqual(meta.skillLevels.map((x) => x.value), SkillLevels);
    assert.deepEqual(meta.lateralityTypes.map((x) => x.value), LateralityTypes);
    assert.deepEqual(meta.exerciseTypes.map((x) => x.value), ExerciseTypes);
    assert.deepEqual(meta.mechanicsTypes.map((x) => x.value), MechanicsTypes);
    assert.deepEqual(meta.forceTypes.map((x) => x.value), ForceTypes);
    assert.deepEqual(meta.muscleRegions.map((x) => x.value), Object.keys(MUSCLE_REGION_PATTERNS));

    const primaryRegions = meta.muscleRegions.filter((r) => r.group === 'PRIMARY').map((r) => r.value);
    assert.deepEqual(primaryRegions, ['CHEST', 'BACK', 'LEGS', 'SHOULDERS', 'ARMS', 'CORE']);

    assert.equal(meta.defaults.equipmentRequired, 'BARBELL');
    assert.equal(meta.defaults.movementPattern, 'PUSH_HORIZONTAL');
    assert.equal(meta.defaults.skillLevel, 'BEGINNER');
    assert.equal(meta.defaults.laterality, 'BILATERAL');
    assert.equal(meta.defaults.exerciseType, 'STRENGTH');
    assert.equal(meta.defaults.mechanics, 'COMPOUND');
    assert.equal(meta.defaults.force, 'OTHER');
    assert.equal(meta.defaults.requestReview.equipmentRequired, 'MACHINES');
    assert.equal(meta.defaults.requestReview.movementPattern, 'ISOLATION');
  });

  test('profile, auth, and AI validators share canonical model enums without drift', () => {
    const { EquipmentTypes, SkillLevels } = require('../../src/models/exercise.model');
    const { PrimaryGoals, PreferredUnits } = require('../../src/models/profile.model');
    const { AiRoutineSplitTypes } = require('../../src/models/workoutRoutine.model');
    const profileValidator = require('../../src/validators/profile.validator');
    const authValidator = require('../../src/validators/auth.validator');
    const aiValidator = require('../../src/validators/ai.validator');

    for (const eq of EquipmentTypes) {
      assert.equal(
        profileValidator.updateProfileSchema.safeParse({ body: { equipmentAccess: [eq] } }).success,
        true
      );
      assert.equal(
        authValidator.updateProfileSchema.safeParse({ body: { equipmentAccess: [eq] } }).success,
        true
      );
    }

    assert.equal(
      authValidator.updateProfileSchema.safeParse({ body: { equipmentAccess: ['INVALID_GEAR'] } }).success,
      false
    );

    for (const goal of PrimaryGoals) {
      for (const level of SkillLevels) {
        assert.equal(
          authValidator.onboardingSchema.safeParse({
            body: {
              experienceLevel: level,
              primaryGoal: goal,
              equipmentAccess: ['BODYWEIGHT'],
              preferredUnits: PreferredUnits[0],
            },
          }).success,
          true
        );
      }
    }

    for (const splitType of AiRoutineSplitTypes) {
      assert.equal(
        aiValidator.generateAiRoutineSchema.safeParse({ body: { splitType } }).success,
        true
      );
    }
    assert.equal(
      aiValidator.generateAiRoutineSchema.safeParse({ body: { splitType: 'CUSTOM' } }).success,
      false
    );
  });
});
