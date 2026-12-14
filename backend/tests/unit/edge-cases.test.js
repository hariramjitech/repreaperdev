const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { parsePositiveInt, parsePagination } = require('../../src/utils/pagination');
const { ProfileModel } = require('../../src/models/profile.model');
const { CompetitionParticipantModel } = require('../../src/models/competitionParticipant.model');
const { ExerciseModel } = require('../../src/models/exercise.model');
const { GUARDRAIL_CONSTANTS } = require('../../src/constants/ranks.constants');
const leaderboardService = require('../../src/services/leaderboard.service');
const exerciseService = require('../../src/services/exercise.service');
const {
  escapeRegex,
  normalizeEquipment,
  normalizeMuscleGroup,
  formatExercise,
  buildSearchTermConditions,
  rankAndPaginateExercises,
} = require('../../src/services/exercise/exerciseSearch.helper');
const {
  formatSubstitutionsForExercise,
} = require('../../src/services/exercise/exerciseSubstitutions.helper');
const {
  getLocalWeekday,
  validateSetCountLimits,
  getCompletionTiming,
  computeCompletedMetrics,
  mergeConflictingSets,
} = require('../../src/services/workout/workoutSession.helper');

describe('Backend Edge-Case Regression Suite', () => {
  test('pagination parser handles NaN, Infinity, blank strings, negatives, and maxLimit clamping', () => {
    assert.equal(parsePositiveInt(undefined, 50), 50);
    assert.equal(parsePositiveInt(null, 50), 50);
    assert.equal(parsePositiveInt('   ', 50), 50);
    assert.equal(parsePositiveInt('abc', 50), 50);
    assert.equal(parsePositiveInt(Infinity, 50), 50);
    assert.equal(parsePositiveInt(-5, 50), 1);
    assert.equal(parsePositiveInt('0', 50), 1);
    assert.equal(parsePositiveInt('3.9', 50), 3);

    assert.deepEqual(parsePagination({ page: 'abc', limit: 'NaN' }), {
      page: 1,
      limit: 50,
      skip: 0,
    });
    assert.deepEqual(parsePagination({ page: '2', limit: '9999' }, { defaultLimit: 50, maxLimit: 100 }), {
      page: 2,
      limit: 100,
      skip: 100,
    });
  });

  test('leaderboard services normalize malformed pagination and clamp skip consistently', async () => {
    const originalProfileFind = ProfileModel.find;
    const originalProfileCount = ProfileModel.countDocuments;
    const originalParticipantFind = CompetitionParticipantModel.find;
    const originalParticipantCount = CompetitionParticipantModel.countDocuments;

    let observedSkip = null;
    let observedLimit = null;

    ProfileModel.find = (filter) => {
      // Competition leaderboard also fetches ProfileModel.find({ userId: { $in } }).lean()
      if (filter && filter.userId) {
        return { lean: async () => [] };
      }
      return {
        populate() { return this; },
        sort() { return this; },
        skip(v) { observedSkip = v; return this; },
        limit(v) { observedLimit = v; return this; },
        lean: async () => [],
      };
    };
    ProfileModel.countDocuments = async () => 0;

    CompetitionParticipantModel.find = () => ({
      populate() { return this; },
      sort() { return this; },
      skip(v) { observedSkip = v; return this; },
      limit(v) { observedLimit = v; return this; },
      lean: async () => [],
    });
    CompetitionParticipantModel.countDocuments = async () => 0;

    try {
      const globalRes = await leaderboardService.getGlobalLeaderboard({ page: 'abc', limit: 'NaN' });
      assert.equal(observedSkip, 0);
      assert.equal(observedLimit, 50);
      assert.equal(globalRes.pagination.page, 1);
      assert.equal(globalRes.pagination.limit, 50);

      const compRes = await leaderboardService.getCompetitionLeaderboard('comp-1', { page: 2, limit: 500 });
      assert.equal(observedSkip, 100);
      assert.equal(observedLimit, 100);
      assert.equal(compRes.pagination.page, 2);
      assert.equal(compRes.pagination.limit, 100);

      const bloodRes = await leaderboardService.getBloodLeaderboard({ page: -4, limit: 0 });
      assert.equal(observedSkip, 0);
      assert.equal(observedLimit, 1);
      assert.equal(bloodRes.pagination.page, 1);
      assert.equal(bloodRes.pagination.limit, 1);
    } finally {
      ProfileModel.find = originalProfileFind;
      ProfileModel.countDocuments = originalProfileCount;
      CompetitionParticipantModel.find = originalParticipantFind;
      CompetitionParticipantModel.countDocuments = originalParticipantCount;
    }
  });

  test('exercise.listExercises clamps malformed pagination and fails 503 when DB is disconnected or empty', async () => {
    const originalReadyStateDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    const originalExists = ExerciseModel.exists;
    const originalFind = ExerciseModel.find;
    const originalCount = ExerciseModel.countDocuments;

    let capturedSkip = null;
    let capturedLimit = null;

    try {
      Object.defineProperty(mongoose.connection, 'readyState', { configurable: true, get: () => 0 });
      await assert.rejects(exerciseService.listExercises({ page: '1' }), { statusCode: 503 });

      Object.defineProperty(mongoose.connection, 'readyState', { configurable: true, get: () => 1 });
      ExerciseModel.exists = async () => null;
      await assert.rejects(exerciseService.listExercises({}), { statusCode: 503 });

      ExerciseModel.exists = async () => ({ _id: '1' });
      ExerciseModel.find = () => ({
        sort() { return this; },
        skip(v) { capturedSkip = v; return this; },
        limit(v) { capturedLimit = v; return this; },
        lean: async () => [],
      });
      ExerciseModel.countDocuments = async () => 0;

      const badQueryRes = await exerciseService.listExercises({ page: 'not-a-num', limit: 'NaN' });
      assert.equal(capturedSkip, 0);
      assert.equal(capturedLimit, 50);
      assert.equal(badQueryRes.pagination.page, 1);
      assert.equal(badQueryRes.pagination.limit, 50);

      const overLimitRes = await exerciseService.listExercises({ page: 2, limit: 9999 });
      assert.equal(capturedSkip, 500);
      assert.equal(capturedLimit, 500);
      assert.equal(overLimitRes.pagination.page, 2);
      assert.equal(overLimitRes.pagination.limit, 500);
    } finally {
      if (originalReadyStateDesc) {
        Object.defineProperty(mongoose.connection, 'readyState', originalReadyStateDesc);
      } else {
        delete mongoose.connection.readyState;
      }
      ExerciseModel.exists = originalExists;
      ExerciseModel.find = originalFind;
      ExerciseModel.countDocuments = originalCount;
    }
  });

  test('exerciseSearch helper safely escapes regex characters, normalizes categories, and ranks deterministically', () => {
    assert.equal(escapeRegex(null), '');
    assert.equal(escapeRegex(undefined), '');
    assert.equal(escapeRegex('Bench [DB] (Incline)+'), 'Bench \\[DB\\] \\(Incline\\)\\+');

    assert.equal(normalizeEquipment('dumbbell'), 'DUMBBELLS');
    assert.equal(normalizeEquipment('gym'), 'FULL_GYM');
    assert.equal(normalizeEquipment(null), null);

    assert.equal(normalizeMuscleGroup('Gastrocnemius'), 'calves');
    assert.equal(normalizeMuscleGroup('Biceps Brachii'), 'arms');
    assert.equal(normalizeMuscleGroup(undefined), '');

    const chestEx = formatExercise({
      canonicalName: 'Flat Bench',
      primaryMuscle: 'Pectoralis Major',
      movementPattern: 'PUSH_HORIZONTAL',
      secondaryMuscles: ['Triceps'],
    });
    assert.equal(chestEx.category, 'CHEST');
    assert.deepEqual(chestEx.anatomicalRegions, ['CHEST', 'ARMS']);

    const legsEx = formatExercise({
      canonicalName: 'Romanian Deadlift',
      primaryMuscle: 'Hamstrings',
      movementPattern: 'HINGE',
    });
    assert.equal(legsEx.category, 'LEGS');

    const conditions = buildSearchTermConditions('the and with [chest]');
    assert.equal(conditions.length, 1);

    const ranked = rankAndPaginateExercises(
      [
        { canonicalName: '45-Degree Barbell Press', primaryMuscle: 'Chest', skillLevel: 'INTERMEDIATE' },
        { canonicalName: 'Bench Press', primaryMuscle: 'Chest', skillLevel: 'BEGINNER' },
      ],
      { search: 'bench', skip: 0, take: 10, page: 'bad' }
    );
    assert.equal(ranked.exercises[0].canonicalName, 'Bench Press');
    assert.equal(ranked.pagination.page, 1);
  });

  test('formatSubstitutionsForExercise splits directions and excludes missing targets/sources', () => {
    const formatted = formatSubstitutionsForExercise('ex-1', [
      {
        _id: 's1',
        sourceExerciseId: { _id: 'ex-1', canonicalName: 'Barbell Squat' },
        targetExerciseId: { _id: 'ex-2', canonicalName: 'Goblet Squat' },
        equivalenceType: 'DIRECT_EQUIVALENT',
      },
      {
        _id: 's2',
        sourceExerciseId: { _id: 'ex-1', canonicalName: 'Barbell Squat' },
        targetExerciseId: null,
        equivalenceType: 'DIRECT_EQUIVALENT',
      },
      {
        _id: 's3',
        sourceExerciseId: { _id: 'ex-3', canonicalName: 'Box Squat' },
        targetExerciseId: { _id: 'ex-1', canonicalName: 'Barbell Squat' },
        equivalenceType: 'REGRESSION',
      },
      {
        _id: 's4',
        sourceExerciseId: null,
        targetExerciseId: 'ex-1',
        equivalenceType: 'REGRESSION',
      },
    ]);

    assert.equal(formatted.length, 2);
    assert.equal(formatted.outgoing.length, 1);
    assert.equal(formatted.incoming.length, 1);
    assert.equal(formatted[0].direction, 'OUTGOING');
    assert.equal(formatted[1].direction, 'INCOMING');
  });

  test('workoutSession helper covers weekday fallbacks, set caps, timing pauses, metrics, and conflict merges', () => {
    // 2026-06-15T23:30:00Z is Monday UTC (1), Tuesday in Asia/Tokyo (+9) -> 2
    assert.equal(getLocalWeekday(new Date('2026-06-15T23:30:00Z'), 'UTC'), 1);
    assert.equal(getLocalWeekday(new Date('2026-06-15T23:30:00Z'), 'Asia/Tokyo'), 2);
    assert.equal(getLocalWeekday('2026-06-15T12:00:00Z', 'Invalid/Timezone'), 1);
    assert.ok(getLocalWeekday(new Date('not-a-date'), 'Invalid/Timezone') >= 1);

    const maxSets = Array.from({ length: GUARDRAIL_CONSTANTS.MAX_SETS_PER_EXERCISE }, () => ({
      exerciseId: 'ex-cap',
    }));
    assert.doesNotThrow(() => validateSetCountLimits(maxSets));
    assert.throws(
      () => validateSetCountLimits([...maxSets, { exerciseId: 'ex-cap' }]),
      { statusCode: 400 }
    );

    const now = new Date('2026-06-15T11:00:00Z');
    assert.throws(
      () => getCompletionTiming({ startedAt: '2026-06-15T10:00:00Z' }, '2026-06-15T09:59:00Z', now),
      { statusCode: 400 }
    );
    assert.throws(
      () => getCompletionTiming({ startedAt: '2026-06-15T10:00:00Z' }, '2026-06-15T11:01:00Z', now),
      { statusCode: 400 }
    );
    assert.throws(
      () => getCompletionTiming({ startedAt: '2026-06-15T10:00:00Z' }, 'invalid-date', now),
      { statusCode: 400 }
    );

    const timing = getCompletionTiming(
      {
        startedAt: '2026-06-15T10:00:00Z',
        totalPausedSeconds: 600,
        pausedAt: '2026-06-15T10:50:00Z',
      },
      '2026-06-15T11:00:00Z',
      now
    );
    // 3600s elapsed - 600s past pause - 600s ongoing pause = 2400s
    assert.equal(timing.durationSeconds, 2400);

    const metrics = computeCompletedMetrics([
      { isCompleted: true, setType: 'WARMUP', weightKg: 40, repsCompleted: 10 },
      { isCompleted: true, setType: 'WORKING', weightKg: 100, repsCompleted: 5 },
      { isCompleted: true, setType: 'WORKING', weightKg: Number.NaN, repsCompleted: 5 },
      { isCompleted: false, setType: 'WORKING', weightKg: 200, repsCompleted: 10 },
    ]);
    assert.deepEqual(metrics, { totalVolumeKg: 500, workingSetsCount: 2 });
    assert.deepEqual(computeCompletedMetrics(null), { totalVolumeKg: 0, workingSetsCount: 0 });

    const merged = mergeConflictingSets(
      [
        {
          setId: 's-keep',
          isCompleted: true,
          weightKg: 100,
          completedAt: '2026-06-15T10:15:00Z',
        },
        {
          setId: 's-incomplete',
          isCompleted: false,
          weightKg: 60,
        },
      ],
      [
        {
          setId: 's-keep',
          isCompleted: true,
          weightKg: 95,
          completedAt: '2026-06-15T10:10:00Z',
        },
        {
          setId: 's-incomplete',
          isCompleted: true,
          weightKg: 70,
          completedAt: 'bad-date',
        },
        {
          setId: 's-new',
          isCompleted: false,
          weightKg: 80,
        },
      ]
    );
    assert.equal(merged.find((s) => s.setId === 's-keep').weightKg, 100);
    assert.equal(merged.find((s) => s.setId === 's-incomplete').weightKg, 70);
    assert.equal(merged.find((s) => s.setId === 's-new').weightKg, 80);
  });
});
