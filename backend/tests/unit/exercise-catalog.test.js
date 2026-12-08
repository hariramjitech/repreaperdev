const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { ExerciseModel } = require('../../src/models/exercise.model');
const fs = require('node:fs');
const path = require('node:path');
const exerciseSeedPath = path.join(__dirname, '../../src/seeds/fixtures/exercises.seed.json');
const hasExerciseSeed = fs.existsSync(exerciseSeedPath);
const allExercises = hasExerciseSeed ? require(exerciseSeedPath) : [];
const { queryExercisesSchema } = require('../../src/validators/exercise.validator');
const { ExerciseSubstitutionModel } = require('../../src/models/exerciseSubstitution.model');
const { getExerciseById } = require('../../src/services/exercise.service');
const {
  buildMuscleFilterCondition,
  rankAndPaginateExercises,
} = require('../../src/services/exercise/exerciseSearch.helper');

describe('Exercise catalog seed data', () => {
  test('contains at least 200 unique exercises with complete movement data', { skip: !hasExerciseSeed && 'Seed fixture file not present' }, () => {
    assert.ok(allExercises.length >= 200, `Expected at least 200 exercises, found ${allExercises.length}`);
    assert.equal(
      new Set(allExercises.map((exercise) => exercise.canonicalName.toLocaleLowerCase())).size,
      allExercises.length
    );

    for (const exercise of allExercises) {
      assert.ok(exercise.primaryMuscle);
      assert.ok(exercise.movementPattern);
      assert.ok(exercise.equipmentRequired);
      assert.ok(exercise.instructions.length > 0);
      assert.ok(exercise.coachingCues.length > 0);
    }
  });

  test('exercise schema validates canonical exercise records', { skip: !hasExerciseSeed && 'Seed fixture file not present' }, async () => {
    for (const exerciseData of allExercises) {
      const exercise = new ExerciseModel(exerciseData);
      await exercise.validate();
      assert.equal(exercise.canonicalName, exerciseData.canonicalName);
    }
  });

  test('catalog search accepts normal queries and rejects excessively long input', () => {
    assert.equal(
      queryExercisesSchema.safeParse({ query: { search: 'hamstring cue' } }).success,
      true
    );
    assert.equal(
      queryExercisesSchema.safeParse({ query: { search: 'x'.repeat(101) } }).success,
      false
    );
  });

  test('public exercise details do not expose unpublished records', async () => {
    const originalFindOne = ExerciseModel.findOne;
    const originalFindSubstitutions = ExerciseSubstitutionModel.find;
    let substitutionsRequested = false;
    let detailFilter;
    ExerciseModel.findOne = (filter) => {
      detailFilter = filter;
      return { lean: async () => null };
    };
    ExerciseSubstitutionModel.find = () => {
      substitutionsRequested = true;
      throw new Error('Substitutions must not be queried for an unpublished exercise.');
    };

    try {
      await assert.rejects(getExerciseById('507f1f77bcf86cd799439011'), {
        statusCode: 404,
      });
      assert.deepEqual(detailFilter.isPublished, { $ne: false });
      assert.equal(substitutionsRequested, false);
    } finally {
      ExerciseModel.findOne = originalFindOne;
      ExerciseSubstitutionModel.find = originalFindSubstitutions;
    }
  });

  test('exercise details include both outgoing and incoming substitutions for the selected exercise', async () => {
    const originalFindOne = ExerciseModel.findOne;
    const originalFindSubstitutions = ExerciseSubstitutionModel.find;
    const exerciseId = '507f1f77bcf86cd799439011';
    const targetId = '507f1f77bcf86cd799439012';
    const sourceId = '507f1f77bcf86cd799439013';

    ExerciseModel.findOne = () => ({
      lean: async () => ({
        _id: exerciseId,
        canonicalName: 'Barbell Back Squat',
        isPublished: true,
      }),
    });
    const substitutionQuery = {
      populate: () => substitutionQuery,
      lean: async () => [
        {
          _id: 'sub-out',
          sourceExerciseId: exerciseId,
          targetExerciseId: { _id: targetId, canonicalName: 'Goblet Squat' },
          equivalenceType: 'DIRECT_EQUIVALENT',
          rationale: 'Equivalent squat pattern',
        },
        {
          _id: 'sub-in',
          sourceExerciseId: { _id: sourceId, canonicalName: 'Box Squat' },
          targetExerciseId: exerciseId,
          equivalenceType: 'REGRESSION',
          rationale: 'Easier version',
        },
      ],
    };
    ExerciseSubstitutionModel.find = () => substitutionQuery;

    try {
      const exercise = await getExerciseById(exerciseId);
      assert.equal(exercise.substitutions.length, 2);
      assert.deepEqual(
        exercise.substitutions.map((entry) => entry.direction).sort(),
        ['INCOMING', 'OUTGOING']
      );
      assert.equal(exercise.substitutions.find((entry) => entry.direction === 'OUTGOING').targetExercise.canonicalName, 'Goblet Squat');
      assert.equal(exercise.substitutions.find((entry) => entry.direction === 'INCOMING').sourceExercise.canonicalName, 'Box Squat');
    } finally {
      ExerciseModel.findOne = originalFindOne;
      ExerciseSubstitutionModel.find = originalFindSubstitutions;
    }
  });

  test('muscle filter builds targeted conditions and ranks primary target exercises first', () => {
    const gluteCond = buildMuscleFilterCondition('GLUTES');
    assert.ok(Array.isArray(gluteCond.$or));
    assert.ok(gluteCond.$or.some((c) => c.primaryMuscle));
    assert.ok(gluteCond.$or.some((c) => c['targetMuscleGroups.muscle']));

    const upperBackCond = buildMuscleFilterCondition('UPPER_BACK');
    assert.ok(upperBackCond.$or.some((c) => c.primaryMuscle?.$regex?.includes('rhomboid')));

    const neckJawCond = buildMuscleFilterCondition('NECK_JAW');
    assert.ok(neckJawCond.$or.some((c) => c.primaryMuscle?.$regex?.includes('sternocleidomastoid')));

    const ranked = rankAndPaginateExercises(
      [
        {
          canonicalName: 'Back Squat',
          primaryMuscle: 'Quadriceps',
          secondaryMuscles: ['Gluteus Maximus'],
          movementPattern: 'SQUAT',
          skillLevel: 'BEGINNER',
        },
        {
          canonicalName: 'Barbell Hip Thrust',
          primaryMuscle: 'Gluteus Maximus',
          secondaryMuscles: ['Hamstrings'],
          movementPattern: 'HINGE',
          skillLevel: 'BEGINNER',
        },
      ],
      { primaryMuscle: 'GLUTES', page: 1, skip: 0, take: 10 }
    );

    assert.equal(ranked.exercises[0].canonicalName, 'Barbell Hip Thrust');
  });
});
