import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import apiClient, {
  setAuthReady,
  routineService,
  exerciseService,
} from '../src/services/api.js';
import { queryKeys } from '../src/lib/queryKeys.js';
import { useWorkoutStore } from '../src/store/useWorkoutStore.js';
import {
  computeElapsedFromSession,
  computeClockOffsetMs,
  formatWorkoutExercises,
  getWorkoutSetPayload,
} from '../src/features/workouts/hooks/useActiveWorkout.js';
import {
  resolveExerciseSidesMultiplier,
  computeSetVolumeKg,
  computeWorkoutTotals,
  getWorkoutRewardDisplay,
  buildRoutineExercisesFromWorkout,
  sanitizeRoutineSchedule,
} from '../src/features/workouts/utils/workoutCalculations.js';
import {
  calculateSessionXpBreakdown,
  calculateSessionXpEstimate,
} from '../src/constants/progression.js';
import {
  formatDuration,
  kgToLbs,
  lbsToKg,
  formatWeight,
  formatVolume,
} from '../src/utils/formatters.js';
import {
  validateExerciseRequestInput,
  estimateDataUrlKb,
} from '../src/features/workouts/utils/exerciseRequestValidation.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('Company 8-Point Audit — Timing, Routines, Volume, Metadata, XP & Requests', () => {
  test('Item 1 (Timing): computeElapsedFromSession, clock offset, formatDuration, and store backup timing', () => {
    const startMs = Date.UTC(2026, 11, 14, 10, 0, 0);
    const session = {
      startedAt: new Date(startMs).toISOString(),
      pausedAt: null,
      totalPausedSeconds: 120,
      elapsedSeconds: 600,
    };

    // Normal clock: 12m elapsed - 2m paused = 600s
    const normalNow = startMs + 720 * 1000;
    assert.equal(computeElapsedFromSession(session, normalNow), 600);
    assert.equal(computeClockOffsetMs(session, normalNow), 0);

    // Skewed client clock (behind server by 180s): offset corrects live timer to 600s
    const skewedNow = normalNow - 180 * 1000;
    const offsetMs = computeClockOffsetMs(session, skewedNow);
    assert.equal(offsetMs, 180 * 1000);
    assert.equal(computeElapsedFromSession(session, skewedNow + offsetMs), 600);

    // Paused session freezes at pausedAt regardless of nowMs
    const pausedSession = {
      startedAt: new Date(startMs).toISOString(),
      pausedAt: new Date(startMs + 300 * 1000).toISOString(),
      totalPausedSeconds: 30,
    };
    assert.equal(computeElapsedFromSession(pausedSession, startMs + 900 * 1000), 270);

    // formatDuration handles <60s, mins, and hours accurately
    assert.equal(formatDuration(0), '0m');
    assert.equal(formatDuration(45), '45s');
    assert.equal(formatDuration(150), '2m 30s');
    assert.equal(formatDuration(900), '15m');
    assert.equal(formatDuration(4500), '1h 15m');

    // Store persists full timing + routine context
    globalThis.localStorage = createMemoryStorage();
    useWorkoutStore.getState().saveBackup('wk-timing-1', {
      routineId: '507f1f77bcf86cd799439011',
      routineDayNumber: 3,
      workoutTitle: 'Push A',
      startedAt: session.startedAt,
      pausedAt: null,
      totalPausedSeconds: 45,
      isPaused: true,
      elapsedSeconds: 400,
      exercises: [],
      revision: 2,
    });
    const backup = useWorkoutStore.getState().getBackup('wk-timing-1');
    assert.equal(backup.isPaused, true);
    assert.equal(backup.totalPausedSeconds, 45);
    assert.equal(backup.routineDayNumber, 3);
    assert.equal(backup.startedAt, session.startedAt);
    useWorkoutStore.getState().clearBackup('wk-timing-1');
  });

  test('Item 2 & 3 (Routines & Save/Update from Workout): schedule sanitization, queryKeys, and API endpoints', async () => {
    assert.deepEqual(queryKeys.routines.list(), ['routines', 'list']);
    assert.deepEqual(queryKeys.exercises.myRequests(), ['exercises', 'my-requests']);

    const sanitized = sanitizeRoutineSchedule([
      {
        _id: 'mongo-day-id',
        dayNumber: 2,
        dayName: '  Upper Pull  ',
        targetMuscleGroups: [{ muscle: 'Lats', role: 'PRIMARY' }, 'Biceps'],
        isRestDay: false,
        exercises: [
          {
            _id: 'mongo-ex-subdoc',
            exerciseId: { _id: '507f1f77bcf86cd799439011' },
            exerciseName: 'Barbell Row',
            targetSets: 20,
            targetRepsMin: 12,
            targetRepsMax: 6,
            targetRpe: null,
            restSeconds: 5,
            notes: null,
          },
        ],
      },
    ]);

    assert.equal(sanitized[0]._id, undefined);
    assert.equal(sanitized[0].dayName, 'Upper Pull');
    assert.deepEqual(sanitized[0].targetMuscleGroups, ['Lats', 'Biceps']);
    assert.equal(sanitized[0].exercises[0].exerciseId, '507f1f77bcf86cd799439011');
    assert.equal(sanitized[0].exercises[0].targetSets, 12);
    assert.equal(sanitized[0].exercises[0].targetRepsMin, 12);
    assert.equal(sanitized[0].exercises[0].targetRepsMax, 12);
    assert.equal(sanitized[0].exercises[0].targetRpe, 8);
    assert.equal(sanitized[0].exercises[0].restSeconds, 15);
    assert.equal(sanitized[0].exercises[0].notes, '');

    const built = buildRoutineExercisesFromWorkout([
      {
        id: '507f1f77bcf86cd799439011',
        name: 'Pull-Up',
        sets: [
          { type: 'WARMUP', reps: 5, rpe: 6 },
          { type: 'WORKING', reps: 10, rpe: 9 },
          { type: 'WORKING', reps: 9, rpe: 9 },
        ],
      },
      {
        id: 'invalid-local-id',
        name: 'Ignored',
        sets: [{ type: 'WORKING', reps: 8 }],
      },
    ]);
    assert.equal(built.length, 1);
    assert.equal(built[0].targetSets, 2);
    assert.equal(built[0].targetRepsMin, 10);
    assert.equal(built[0].targetRepsMax, 12);
    assert.equal(built[0].targetRpe, 9);

    const originalAdapter = apiClient.defaults.adapter;
    const calls = [];
    setAuthReady(true);
    apiClient.defaults.adapter = async (config) => {
      calls.push({
        method: String(config.method).toUpperCase(),
        url: config.url,
        data: config.data ? JSON.parse(config.data) : undefined,
      });
      return { status: 200, statusText: 'OK', headers: {}, config, data: { success: true, data: {} } };
    };

    try {
      await routineService.createFromWorkout('507f1f77bcf86cd799439012', { name: 'Saved Push' });
      await routineService.updateFromWorkout('507f1f77bcf86cd799439013', '507f1f77bcf86cd799439012', { dayNumber: 2 });
      await routineService.toggleActive('507f1f77bcf86cd799439013', true);
      await routineService.reorderExercises('507f1f77bcf86cd799439013', { dayNumber: 1, exerciseIds: ['a', 'b'] });

      assert.equal(calls[0].method, 'POST');
      assert.equal(calls[0].url, '/routines/from-workout/507f1f77bcf86cd799439012');
      assert.equal(calls[1].method, 'PUT');
      assert.equal(calls[1].url, '/routines/507f1f77bcf86cd799439013/from-workout/507f1f77bcf86cd799439012');
      assert.equal(calls[2].method, 'PATCH');
      assert.equal(calls[2].url, '/routines/507f1f77bcf86cd799439013/toggle-active');
      assert.equal(calls[3].method, 'PATCH');
      assert.equal(calls[3].url, '/routines/507f1f77bcf86cd799439013/exercises/reorder');
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });

  test('Item 4 (Volume & kg/lbs): matches backend working-set volume, unilateral sidesMultiplier, bodyweight, and unit conversion', () => {
    const unilateralEx = {
      id: '507f1f77bcf86cd799439011',
      name: 'Single-Arm Dumbbell Row',
      laterality: 'UNILATERAL',
      equipmentRequired: 'DUMBBELLS',
      primaryMuscle: 'Latissimus Dorsi',
      sets: [
        { type: 'WARMUP', weightKg: 15, reps: 10, isCompleted: true, sidesMultiplier: 2 },
        { type: 'WORKING', weightKg: 30, reps: 10, isCompleted: true, sidesMultiplier: 2 },
        { type: 'WORKING', weightKg: 30, reps: 8, isCompleted: true, sidesMultiplier: 1 },
      ],
    };
    const bilateralWithBadClientSides = {
      id: '507f1f77bcf86cd799439012',
      name: 'Barbell Bench Press',
      laterality: 'BILATERAL',
      equipmentRequired: 'BARBELL',
      primaryMuscle: 'Pectoralis Major',
      sets: [
        { type: 'WORKING', weightKg: 100, reps: 5, isCompleted: true, sidesMultiplier: 2 },
      ],
    };
    const bodyweightEx = {
      id: '507f1f77bcf86cd799439013',
      name: 'Push-Up',
      laterality: 'BILATERAL',
      equipmentRequired: 'BODYWEIGHT',
      primaryMuscle: 'Pectoralis Major',
      sets: [
        { type: 'WORKING', weightKg: 0, reps: 20, isCompleted: true },
      ],
    };

    // Bilateral must resolve to 1 even if stale sidesMultiplier=2 was present
    assert.equal(resolveExerciseSidesMultiplier(bilateralWithBadClientSides.sets[0], bilateralWithBadClientSides), 1);
    // Warmup set excluded from computeSetVolumeKg
    assert.equal(computeSetVolumeKg(unilateralEx.sets[0], unilateralEx), 0);
    // Unilateral 2-side: 30*10*2 = 600; 1-side: 30*8*1 = 240; bilateral: 100*5*1 = 500 -> total 1340kg
    const totals = computeWorkoutTotals([unilateralEx, bilateralWithBadClientSides, bodyweightEx]);
    assert.equal(totals.totalVolumeKg, 1340);
    assert.equal(totals.warmupVolumeKg, 300);
    assert.equal(totals.warmupSetsCount, 1);
    assert.equal(totals.warmupReps, 20);
    assert.equal(totals.workingSetsCount, 4);
    assert.equal(totals.totalReps, 10 * 2 + 8 * 1 + 5 + 20);
    assert.equal(totals.totalExercises, 3);
    assert.deepEqual(totals.equipmentUsed, ['DUMBBELLS', 'BARBELL', 'BODYWEIGHT']);

    // Unit conversion round-trip & display
    const lbs = kgToLbs(100, 1);
    assert.equal(lbs, 220.5);
    assert.equal(Math.round(lbsToKg(lbs, 2)), 100);
    assert.equal(formatWeight(100, 'IMPERIAL_LBS'), '220.5 lbs');
    assert.equal(formatWeight(100, 'METRIC_KG'), '100 kg');
    assert.equal(formatVolume(1000, 'IMPERIAL_LBS'), '2,205 lbs');

    // Payload normalization enforces bilateral sidesMultiplier=1
    const payload = getWorkoutSetPayload([bilateralWithBadClientSides]);
    assert.equal(payload[0].sidesMultiplier, 1);
  });

  test('Item 5 & 6 (Metadata, 0 XP Fix, Rewards): preserves full exercise metadata and awards XP for timed/bodyweight sessions', () => {
    const formatted = formatWorkoutExercises({
      _id: '507f1f77bcf86cd799439020',
      exercises: [
        {
          exerciseId: '507f1f77bcf86cd799439011',
          exerciseName: 'Bulgarian Split Squat',
          exerciseCode: 'LG-012',
          exerciseType: 'STRENGTH',
          mechanics: 'COMPOUND',
          force: 'PUSH',
          laterality: 'UNILATERAL',
          primaryMuscle: 'Quadriceps',
          secondaryMuscles: ['Gluteus Maximus'],
          equipmentRequired: 'DUMBBELLS',
          movementPattern: 'SQUAT',
          sets: [{ setNumber: 1, weightKg: 20, repsCompleted: 10, sidesMultiplier: 2, isCompleted: true }],
        },
      ],
    });
    assert.equal(formatted[0].exerciseCode, 'LG-012');
    assert.equal(formatted[0].mechanics, 'COMPOUND');
    assert.equal(formatted[0].force, 'PUSH');
    assert.equal(formatted[0].exerciseType, 'STRENGTH');
    assert.equal(formatted[0].laterality, 'UNILATERAL');
    assert.equal(formatted[0].sidesMultiplier, 2);

    // Bodyweight reps > 0 awards XP even with 0kg
    assert.ok(
      calculateSessionXpEstimate({ completedWorkingSets: 3, totalReps: 30, durationSeconds: 120 }) > 0
    );
    // Timed isometric hold (0 reps, >= 60s duration) awards XP instead of 0
    const timedXp = calculateSessionXpBreakdown({
      completedWorkingSets: 3,
      totalReps: 0,
      durationSeconds: 90,
      effortMultiplier: 1.0,
    });
    assert.equal(timedXp.totalXp, 74);
    // Zero reps and < 60s returns 0
    assert.equal(
      calculateSessionXpEstimate({ completedWorkingSets: 3, totalReps: 0, durationSeconds: 10 }),
      0
    );

    // Reward display picks Paragon > Blood > XP and respects xpCapReached
    assert.deepEqual(
      getWorkoutRewardDisplay({ xpAwarded: 0, bloodAwarded: 8, completionResult: { isXpMaxed: true } }),
      {
        value: 8,
        label: 'Blood',
        shortLabel: 'Blood',
        isBlood: true,
        isParagon: false,
        xpCapReached: false,
      }
    );
    assert.deepEqual(
      getWorkoutRewardDisplay({ xpAwarded: 0, completionResult: { xpCapReached: true } }),
      {
        value: 0,
        label: 'XP',
        shortLabel: 'XP',
        isBlood: false,
        isParagon: false,
        xpCapReached: true,
      }
    );
  });

  test('Item 8 (Exercise Requests & My Requests): validation, image size estimator, and API endpoints', async () => {
    assert.match(
      validateExerciseRequestInput({
        name: 'A',
        targetMuscle: 'Quads',
        howItIsDone: 'Sit and push smoothly',
        machineImageUrl: 'https://example.com/pic.jpg',
      }),
      /at least 2 characters/i
    );
    assert.match(
      validateExerciseRequestInput({
        name: 'Pendulum Squat',
        targetMuscle: 'Quads',
        howItIsDone: 'Short',
        machineImageUrl: 'https://example.com/pic.jpg',
      }),
      /at least 10 characters/i
    );
    assert.match(
      validateExerciseRequestInput({
        name: 'Pendulum Squat',
        targetMuscle: 'Quads',
        howItIsDone: 'Stand on platform with shoulders under pads and squat deep.',
        machineImageUrl: 'ftp://bad-url',
      }),
      /valid http\(s\) image URL/i
    );
    assert.equal(
      validateExerciseRequestInput({
        name: 'Pendulum Squat',
        targetMuscle: 'Quads',
        howItIsDone: 'Stand on platform with shoulders under pads and squat deep.',
        machineImageUrl: 'data:image/jpeg;base64,' + 'A'.repeat(16000),
      }),
      null
    );
    assert.ok(estimateDataUrlKb('data:image/jpeg;base64,' + 'A'.repeat(16000)) >= 10);

    const originalAdapter = apiClient.defaults.adapter;
    const calls = [];
    setAuthReady(true);
    apiClient.defaults.adapter = async (config) => {
      calls.push({ method: String(config.method).toUpperCase(), url: config.url });
      return { status: 200, statusText: 'OK', headers: {}, config, data: { success: true, data: {} } };
    };
    try {
      await exerciseService.submitRequest({
        name: 'Pendulum Squat',
        targetMuscle: 'Quadriceps',
        howItIsDone: 'Position shoulders under pads and squat through full range.',
        machineImageUrl: 'https://example.com/pendulum.jpg',
      });
      await exerciseService.listMyRequests();
      assert.deepEqual(calls, [
        { method: 'POST', url: '/exercises/requests' },
        { method: 'GET', url: '/exercises/requests/mine' },
      ]);
    } finally {
      apiClient.defaults.adapter = originalAdapter;
    }
  });
});
