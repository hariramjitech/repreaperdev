import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  MAX_XP,
  MAX_BLOOD,
  getLevelProgressInfo,
} from '../src/constants/progression.js';
import { buildDeterministicSessionFeedback } from '../src/features/workouts/utils/sessionFeedback.js';
import {
  getRoutineExercises,
  getRoutineDraft,
  computeActiveSessionDateInfo,
} from '../src/features/workouts/utils/routineSessionDate.js';
import {
  formatHeight,
  calculateBMI,
  buildInitialProfileForm,
} from '../src/features/profile/constants/profileOptions.js';
import {
  formatNumber,
  formatKg,
  formatXp,
  formatBlood,
  formatDate,
  formatRelativeTime,
} from '../src/utils/formatters.js';
import {
  matchesExerciseSearch,
  searchExercises,
} from '../src/utils/exerciseSearch.js';
import {
  parsePortionGrams,
  computeMeasurePayload,
  scaleMacros,
  formatEntryMeasure,
  getLocalDateKey,
} from '../src/features/nutrition/utils/portionMeasure.js';

describe('Frontend Domain & Formatting Edge Cases', () => {
  test('getLevelProgressInfo handles XP, Blood, exact boundaries, negatives, NaN, and Infinity', () => {
    assert.deepEqual(getLevelProgressInfo(0), {
      level: 1,
      rankName: 'E-Rank Trainee',
      rankBadge: 'E-Rank',
      currentInLevel: 0,
      maxInLevel: 500,
      percent: 0,
      isMaxXp: false,
      isBlood: false,
    });
    assert.equal(getLevelProgressInfo(-100).level, 1);
    assert.equal(getLevelProgressInfo(Number.NaN).level, 1);
    assert.equal(getLevelProgressInfo(499).rankName, 'E-Rank Trainee');
    assert.equal(getLevelProgressInfo(2000).rankName, 'D-Rank Striker');
    assert.equal(getLevelProgressInfo(24499).rankName, 'A-Rank Gladiator');

    const monarchStart = getLevelProgressInfo(34500);
    assert.equal(monarchStart.level, 70);
    assert.equal(monarchStart.rankName, 'Shadow Monarch');
    assert.equal(monarchStart.currentInLevel, 0);
    assert.equal(monarchStart.maxInLevel, 500);

    const reaperMax = getLevelProgressInfo(MAX_XP);
    assert.equal(reaperMax.percent, 100);
    assert.equal(reaperMax.currentInLevel, 500);
    assert.equal(getLevelProgressInfo(Infinity).percent, 100);

    assert.equal(getLevelProgressInfo(0, true).rankName, 'Sanguine Initiate');
    assert.equal(getLevelProgressInfo(1000, true).level, 2);
    assert.equal(getLevelProgressInfo(MAX_BLOOD, true).rankName, 'Ascended Blood God');
    assert.equal(getLevelProgressInfo(MAX_BLOOD + 5000, true).percent, 100);
    assert.equal(getLevelProgressInfo(Number.NaN, true).level, 1);
  });

  test('buildDeterministicSessionFeedback handles null, incomplete/warmup sets, zero duration, and RPE brackets', () => {
    assert.equal(buildDeterministicSessionFeedback(null), null);

    const noRpe = buildDeterministicSessionFeedback({
      totalVolumeKg: 1200,
      durationSeconds: 0,
      exercises: [
        {
          exerciseName: 'Bench Press',
          sets: [
            { isCompleted: true, setType: 'WARMUP', weightKg: 40, repsCompleted: 10 },
            { isCompleted: false, setType: 'WORKING', weightKg: 150, repsCompleted: 5 },
          ],
        },
      ],
    });
    assert.match(noRpe, /1 total \(0 working\)/);
    assert.doesNotMatch(noRpe, /Infinity/);
    assert.match(noRpe, /Bench Press\*\* at \*\*40 kg × 10 reps/);
    assert.match(noRpe, /Progression cue/);

    const highRpe = buildDeterministicSessionFeedback({
      totalVolumeKg: 3000,
      durationSeconds: 1800,
      exercises: [
        {
          exerciseName: 'Squat',
          sets: [{ isCompleted: true, weightKg: 120, reps: 5, rpe: 9.5 }],
        },
      ],
    });
    assert.match(highRpe, /100 kg\/min/);
    assert.match(highRpe, /High neural\/muscular effort/);
  });

  test('routineSessionDate utilities extract exercises, validate drafts, and classify today/yesterday/old sessions', () => {
    assert.deepEqual(getRoutineExercises(null), []);
    assert.deepEqual(
      getRoutineExercises({
        schedule: [{ exercises: [{ id: 'a' }] }, { exercises: [{ id: 'b' }] }],
      }),
      [{ id: 'a' }, { id: 'b' }]
    );
    assert.deepEqual(getRoutineExercises({ exercises: [{ id: 'flat' }] }), [{ id: 'flat' }]);

    assert.equal(getRoutineDraft({ data: { draft: { name: 'Bad', schedule: [] } } }), null);
    assert.equal(
      getRoutineDraft({
        data: { data: { draft: { name: 'PPL', schedule: [{ dayNumber: 1 }] } } },
      }).name,
      'PPL'
    );

    const nowMs = new Date('2026-06-15T14:00:00Z').getTime();
    assert.equal(computeActiveSessionDateInfo(null, nowMs), null);

    const todayInfo = computeActiveSessionDateInfo(
      { startedAt: '2026-06-15T10:00:00Z', title: 'Upper Push • Mon, Jun 15' },
      nowMs
    );
    assert.equal(todayInfo.isToday, true);
    assert.equal(todayInfo.sessionName, 'Upper Push');
    assert.equal(todayInfo.notice, null);

    const yesterdayInfo = computeActiveSessionDateInfo(
      { startedAt: '2026-06-14T10:00:00Z', title: 'Leg Day' },
      nowMs
    );
    assert.equal(yesterdayInfo.isYesterday, true);
    assert.match(yesterdayInfo.notice, /yesterday/i);

    const oldInfo = computeActiveSessionDateInfo(
      { startedAt: '2026-06-10T10:00:00Z', title: 'Full Body' },
      nowMs
    );
    assert.equal(oldInfo.isOld, true);
    assert.equal(oldInfo.tag, '5d ago');
  });

  test('profileOptions helpers handle BMI brackets, height formatting, and role defaults', () => {
    assert.equal(formatHeight(0), '--');
    assert.equal(formatHeight(180), `180 cm (5'11")`);

    assert.equal(calculateBMI(0, 180), null);
    assert.equal(calculateBMI(50, 175).label, 'Underweight');
    assert.equal(calculateBMI(70, 175).label, 'Normal');
    assert.equal(calculateBMI(82, 175).label, 'Athletic');
    assert.equal(calculateBMI(105, 175).label, 'Heavyweight');

    const coachForm = buildInitialProfileForm({ displayName: 'Coach V', equipmentAccess: 'INVALID' }, 'ORGANIZER');
    assert.equal(coachForm.role, 'COACH');
    assert.equal(coachForm.isCoach, true);
    assert.deepEqual(coachForm.equipmentAccess, ['BARBELL', 'DUMBBELLS', 'BODYWEIGHT']);
    assert.ok(coachForm.timezone);
  });

  test('formatters guard null, empty strings, NaN, Infinity, and invalid dates', () => {
    assert.equal(formatNumber(null, 'N/A'), 'N/A');
    assert.equal(formatNumber(undefined, 'N/A'), 'N/A');
    assert.equal(formatNumber('', 'N/A'), 'N/A');
    assert.equal(formatNumber('   ', 'N/A'), 'N/A');
    assert.equal(formatNumber(Number.NaN, 'N/A'), 'N/A');
    assert.equal(formatNumber(Infinity, 'N/A'), 'N/A');
    assert.equal(formatNumber(0), '0');

    assert.equal(formatKg(120), '120 kg');
    assert.equal(formatXp(500), '500 XP');
    assert.equal(formatBlood(75), '75 BLOOD');
    assert.equal(formatDate('not-a-date', {}, 'Fallback'), 'Fallback');
    assert.equal(formatRelativeTime(null, 'Never'), 'Never');
    assert.equal(formatRelativeTime(new Date(Date.now() - 10 * 1000).toISOString()), 'Just now');
    assert.equal(formatRelativeTime(new Date(Date.now() - 5 * 60 * 1000).toISOString()), '5m ago');
  });

  test('exerciseSearch safely handles colloquial slang and unescaped regex characters', () => {
    const bench = {
      canonicalName: 'Barbell Bench [Flat] Press',
      primaryMuscle: 'Pectoralis Major',
      secondaryMuscles: ['Triceps'],
      equipmentRequired: 'BARBELL',
      movementPattern: 'PUSH_HORIZONTAL',
    };
    const curl = {
      canonicalName: 'Dumbbell Biceps Curl',
      primaryMuscle: 'Biceps',
      equipmentRequired: 'DUMBBELLS',
      movementPattern: 'ISOLATION',
    };

    assert.equal(matchesExerciseSearch(bench, ''), true);
    assert.equal(matchesExerciseSearch(bench, 'tight chest'), true);
    assert.equal(matchesExerciseSearch(curl, 'bice'), true);
    assert.doesNotThrow(() => matchesExerciseSearch(bench, 'bench [flat] (press?'));
    assert.equal(matchesExerciseSearch(bench, '[flat]'), true);

    const ranked = searchExercises([curl, bench], 'bench press');
    assert.equal(ranked[0].canonicalName, 'Barbell Bench [Flat] Press');
    const typoRanked = searchExercises([curl, bench], 'benc pres');
    assert.equal(typoRanked[0].canonicalName, 'Barbell Bench [Flat] Press');
    assert.deepEqual(searchExercises([], 'chest'), []);
  });

  test('nutrition portionMeasure helpers parse grams, scale macros, and format entries', () => {
    assert.deepEqual(parsePortionGrams('portion (50g)'), { baseGrams: 50, weightUnit: 'g' });
    assert.deepEqual(parsePortionGrams('1 bowl (150ml)'), { baseGrams: 150, weightUnit: 'ml' });
    assert.deepEqual(parsePortionGrams('1 medium dosa'), { baseGrams: null, weightUnit: null });

    const gramPayload = computeMeasurePayload({
      portion: 'portion (50g)',
      measureUnit: 'GRAMS',
      measureAmount: 100,
    });
    assert.equal(gramPayload.quantity, 2);
    assert.equal(gramPayload.measureUnit, 'GRAMS');
    assert.equal(gramPayload.measureAmount, 100);
    assert.equal(gramPayload.supportsGrams, true);

    const fallbackPayload = computeMeasurePayload({
      portion: '1 medium dosa',
      measureUnit: 'GRAMS',
      measureAmount: 100,
    });
    assert.equal(fallbackPayload.measureUnit, 'COUNT');
    assert.equal(fallbackPayload.supportsGrams, false);

    assert.deepEqual(
      scaleMacros({ calories: 205, protein: 12.5, carbs: 0.5, fat: 17 }, 2),
      { calories: 410, protein: 25, carbs: 1, fat: 34 }
    );

    assert.equal(formatEntryMeasure({ portion: 'portion (50g)', measureUnit: 'GRAMS', measureAmount: 100 }), '100g');
    assert.equal(formatEntryMeasure({ portion: '1 piece (120g)', measureUnit: 'COUNT', measureAmount: 2 }), '2 × 1 piece (120g)');
    assert.equal(formatEntryMeasure({ portion: '1 piece (120g)', quantity: 1 }), '1 piece (120g)');
    assert.match(getLocalDateKey(new Date(2026, 10, 29, 23, 59, 0)), /^2026-11-29$/);
  });
});
