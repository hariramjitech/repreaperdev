const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { ExerciseModel } = require('../../src/models/exercise.model');
const curatedExercises = require('../../src/seeds/exercises.seed.data');
const sourcedExercises = require('../../src/seeds/exercises.seed.sourced');
const { queryExercisesSchema } = require('../../src/validators/exercise.validator');
const { ExerciseSubstitutionModel } = require('../../src/models/exerciseSubstitution.model');
const { getExerciseById } = require('../../src/services/exercise.service');

describe('Exercise catalog seed data', () => {
  const allExercises = [...curatedExercises, ...sourcedExercises];

  test('contains exactly 200 unique exercises with complete movement data', () => {
    assert.equal(allExercises.length, 200);
    assert.equal(
      new Set(allExercises.map((exercise) => exercise.canonicalName.toLocaleLowerCase())).size,
      200
    );

    for (const exercise of allExercises) {
      assert.ok(exercise.primaryMuscle);
      assert.ok(exercise.movementPattern);
      assert.ok(exercise.equipmentRequired);
      assert.ok(exercise.instructions.length > 0);
      assert.ok(exercise.coachingCues.length > 0);
    }
  });

  test('sourced records retain per-exercise attribution and compatible license metadata', () => {
    assert.equal(sourcedExercises.length, 63);
    for (const exercise of sourcedExercises) {
      assert.equal(exercise.source.provider, 'wger Exercise Database');
      assert.ok(exercise.source.recordId);
      assert.ok(exercise.source.attribution);
      assert.ok(exercise.source.url.startsWith('https://wger.de/en/exercise/'));
      assert.equal(exercise.source.license, 'CC BY-SA 4.0');
    }
  });

  test('exercise schema accepts persisted source attribution', async () => {
    const exercise = new ExerciseModel(sourcedExercises[0]);
    await exercise.validate();
    assert.equal(exercise.source.recordId, 43);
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
});
