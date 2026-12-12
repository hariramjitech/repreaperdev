import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import apiClient, {
  competitionService,
  profileService,
  workoutService,
} from '../src/services/api.js';
import {
  formatWorkoutExercises,
  getWorkoutSetPayload,
} from '../src/features/workouts/hooks/useActiveWorkout.js';
import { TRAINING_SPLITS } from '../src/features/profile/constants/profileOptions.js';
import {
  REAPER_RANK_TIERS,
  LANDING_RANK_SUMMARY,
  calculateSessionXpEstimate,
  formatRankLabel,
} from '../src/constants/progression.js';
import {
  getMuscleName,
  normalizeTargetMuscleGroups,
  getTargetMuscleNames,
  resolveSubstitutionTarget,
  normalizeContraindications,
  formatEnumLabel,
} from '../src/utils/exerciseFormatters.js';

describe('Frontend Bugfix Regressions', () => {
  test('getWorkoutSetPayload emits DROPSET instead of DROP and allows null completedAt on incomplete sets', () => {
    const sets = getWorkoutSetPayload([
      {
        id: '507f1f77bcf86cd799439011',
        name: 'Bench Press',
        sets: [
          { id: 's1', setNumber: 1, type: 'DROP', weightKg: 80, reps: 8, rpe: 9, isCompleted: false, completedAt: null },
          { id: 's2', setNumber: 2, type: 'DROPSET', weightKg: 60, reps: 10, rpe: 8, isCompleted: true },
          { id: 's3', setNumber: 3, type: 'WARMUP', weightKg: 40, reps: 12, rpe: 6, isCompleted: true },
        ],
      },
    ]);

    assert.equal(sets[0].setType, 'DROPSET');
    assert.equal(sets[0].isCompleted, false);
    assert.equal(sets[0].completedAt, null);
    assert.equal(sets[1].setType, 'DROPSET');
    assert.equal(sets[1].isCompleted, true);
    assert.ok(sets[1].completedAt);
    assert.equal(sets[2].setType, 'WARMUP');
  });

  test('TRAINING_SPLITS matches backend canonical SplitTypes enum', () => {
    const splitIds = TRAINING_SPLITS.map((s) => s.id);
    assert.equal(splitIds.includes('POWERLIFTING'), true);
    assert.equal(splitIds.includes('POWERLIFTING_SPLIT'), false);
    assert.equal(splitIds.includes('ARNOLD_SPLIT'), true);
    assert.equal(splitIds.includes('CALISTHENICS'), true);
  });

  test('competitionService.join omits empty passcode and workoutService.syncSets forwards metadata cleanly', async () => {
    const originalAdapter = apiClient.defaults.adapter;
    const calls = [];
    apiClient.defaults.adapter = async (config) => {
      calls.push({ url: config.url, method: config.method, data: JSON.parse(config.data || '{}') });
      return { status: 200, statusText: 'OK', headers: {}, config, data: { success: true, data: {} } };
    };

    try {
      await competitionService.join('comp-1');
      await competitionService.join('comp-1', 'secret-123');
      await workoutService.syncSets('wk-1', [], 2, { title: 'Push A', notes: 'Heavy' });

      assert.deepEqual(calls[0].data, {});
      assert.deepEqual(calls[1].data, { passcode: 'secret-123' });
      assert.deepEqual(calls[2].data, { sets: [], expectedRevision: 2, title: 'Push A', notes: 'Heavy' });
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });

  test('calculateSessionXpEstimate and canonical REAPER_RANK_TIERS align with backend formulas', () => {
    assert.equal(REAPER_RANK_TIERS.length, 7);
    assert.equal(REAPER_RANK_TIERS[1].name, 'Iron Initiate');
    assert.equal(formatRankLabel('OBSIDIAN_OVERLORD'), 'Obsidian Overlord');
    assert.equal(formatRankLabel('NONE', 'Trainee'), 'Trainee');

    assert.equal(calculateSessionXpEstimate({ completedWorkingSets: 0, effortMultiplier: 2.0 }), 0);
    assert.equal(calculateSessionXpEstimate({ completedWorkingSets: 2, effortMultiplier: 2.0 }), 8);
    assert.equal(calculateSessionXpEstimate({ completedWorkingSets: 3, effortMultiplier: 1.0 }), 7);
    assert.equal(calculateSessionXpEstimate({ completedWorkingSets: 6, effortMultiplier: 1.5 }), 12);
    assert.equal(calculateSessionXpEstimate({ completedWorkingSets: 6, effortMultiplier: 2.0 }), 16);
    assert.equal(calculateSessionXpEstimate({ completedWorkingSets: 20, effortMultiplier: 2.5, newPrCount: 2 }), 22);

    assert.equal(LANDING_RANK_SUMMARY.length, 7);
    assert.equal(LANDING_RANK_SUMMARY[1].colorVar, 'var(--rank-iron)');
    assert.equal(LANDING_RANK_SUMMARY[5].colorVar, 'var(--rank-obsidian)');
  });

  test('profileService.deleteMyAccount hits DELETE /profile/me', async () => {
    const originalAdapter = apiClient.defaults.adapter;
    const calls = [];
    apiClient.defaults.adapter = async (config) => {
      calls.push(`${String(config.method).toUpperCase()} ${config.url}`);
      return { status: 200, statusText: 'OK', headers: {}, config, data: { success: true } };
    };
    try {
      await profileService.deleteMyAccount();
      assert.deepEqual(calls, ['DELETE /profile/me']);
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });

  test('exerciseFormatters normalize {muscle, role, _id} subdocuments, contraindications, and substitutions safely', () => {
    assert.equal(getMuscleName({ muscle: 'Chest', role: 'PRIMARY', _id: '123' }), 'Chest');
    assert.equal(getMuscleName('Triceps'), 'Triceps');
    assert.equal(formatEnumLabel('PUSH_HORIZONTAL'), 'Push Horizontal');

    const normalized = normalizeTargetMuscleGroups({
      primaryMuscle: 'Pectoralis Major',
      targetMuscleGroups: [
        { muscle: 'Pectoralis Major', role: 'PRIMARY', _id: 'm1' },
        { muscle: 'Anterior Deltoid', role: 'SECONDARY', _id: 'm2' },
        { muscle: 'pectoralis major', role: 'SECONDARY', _id: 'm3' },
        'Triceps Brachii',
      ],
    });
    assert.deepEqual(normalized, [
      { muscle: 'Pectoralis Major', role: 'PRIMARY' },
      { muscle: 'Anterior Deltoid', role: 'SECONDARY' },
      { muscle: 'Triceps Brachii', role: 'SECONDARY' },
    ]);
    assert.deepEqual(
      getTargetMuscleNames({
        targetMuscleGroups: [{ muscle: 'Lats', role: 'PRIMARY', _id: '1' }],
      }),
      ['Lats']
    );

    const incomingSub = resolveSubstitutionTarget(
      {
        _id: 'sub1',
        direction: 'INCOMING',
        equivalenceType: 'DIRECT_EQUIVALENT',
        sourceExercise: { _id: 'ex-2', canonicalName: 'Dumbbell Press', equipmentRequired: 'DUMBBELLS' },
        targetExercise: { _id: 'ex-1', canonicalName: 'Barbell Bench Press' },
        rationale: 'Easier on shoulders.',
      },
      'ex-1'
    );
    assert.equal(incomingSub.name, 'Dumbbell Press');
    assert.equal(incomingSub.equipment, 'Dumbbells');
    assert.equal(incomingSub.equivalenceType, 'Direct Equivalent');

    const cautions = normalizeContraindications({
      contraindicationDetails: [
        { description: 'Avoid deep shoulder extension if impinged.', severity: 'WARNING', affectedPopulation: 'Shoulder injury' },
      ],
      contraindications: ['Avoid deep shoulder extension if impinged.', 'Use spotter for heavy singles.'],
    });
    assert.equal(cautions.length, 2);
    assert.equal(cautions[0].severity, 'WARNING');
    assert.equal(cautions[1].description, 'Use spotter for heavy singles.');
  });

  test('formatWorkoutExercises assigns distinct client set IDs across multiple sets without server IDs', () => {
    const formatted = formatWorkoutExercises({
      _id: '507f1f77bcf86cd799439011',
      exercises: [
        {
          id: 'ex-1',
          name: 'Squat',
          sets: [
            { setNumber: 1, weightKg: 100, reps: 5 },
            { setNumber: 2, weightKg: 100, reps: 5 },
          ],
        },
        {
          id: 'ex-2',
          name: 'Bench Press',
          sets: [
            { setNumber: 1, weightKg: 80, reps: 5 },
          ],
        },
      ],
    });

    const ids = formatted.flatMap((ex) => ex.sets.map((s) => s.id));
    assert.equal(ids.length, 3);
    assert.equal(new Set(ids).size, 3);
  });

  test('workoutService.analyze forwards forceRefresh flag and session snapshot', async () => {
    const originalAdapter = apiClient.defaults.adapter;
    let capturedBody = null;
    apiClient.defaults.adapter = async (config) => {
      capturedBody = JSON.parse(config.data || '{}');
      return { status: 200, statusText: 'OK', headers: {}, config, data: { success: true, data: { verdict: 'Solid' } } };
    };

    try {
      await workoutService.analyze({
        workoutId: '507f1f77bcf86cd799439011',
        forceRefresh: true,
        session: { totalVolumeKg: 2400 },
      });
      assert.equal(capturedBody.workoutId, '507f1f77bcf86cd799439011');
      assert.equal(capturedBody.forceRefresh, true);
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });
});
