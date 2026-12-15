const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { WARRIOR_BADGES, evaluateWorkoutBadges } = require('../../src/constants/badges.constants');
const {
  calculateSessionXpBreakdown,
  calculateParagonFromOverflow,
  MAX_XP,
  MAX_BLOOD,
} = require('../../src/constants/ranks.constants');
const { scoreFoodCandidates } = require('../../src/services/nutrition.service');
const { rankAndPaginateExercises } = require('../../src/services/exercise/exerciseSearch.helper');
const { fallbackHeuristicSearch } = require('../../src/services/gemini.service');
const fs = require('node:fs');
const path = require('node:path');
const foodsSeedPath = path.join(__dirname, '../../src/seeds/fixtures/foods.seed.json');
const hasFoodsSeed = fs.existsSync(foodsSeedPath);
const foodsSeed = hasFoodsSeed ? require(foodsSeedPath) : [];

describe('Warrior Badges & Breakdown Engine', () => {
  test('defines 42 unique Warrior Badges across 4 categories', () => {
    assert.equal(WARRIOR_BADGES.length, 42);
    const ids = new Set(WARRIOR_BADGES.map((b) => b.id));
    assert.equal(ids.size, 42);
  });

  test('evaluateWorkoutBadges unlocks effort, tonnage, PR, and milestone badges and computes next targets', () => {
    const res = evaluateWorkoutBadges({
      profile: { totalXp: 500, blood: 0, isXpMaxed: false, badges: [] },
      workout: {
        totalVolumeKg: 5200,
        durationSeconds: 3900,
        effortMultiplier: 2.0,
        perceivedRpe: 9.5,
        sets: [
          { exerciseId: 'ex-1', exerciseName: 'Barbell Back Squat', weightKg: 140, repsCompleted: 5, setType: 'WORKING', rpe: 9, isCompleted: true },
          { exerciseId: 'ex-1', exerciseName: 'Barbell Back Squat', weightKg: 140, repsCompleted: 5, setType: 'WORKING', rpe: 9, isCompleted: true },
          { exerciseId: 'ex-1', exerciseName: 'Barbell Back Squat', weightKg: 140, repsCompleted: 5, setType: 'WORKING', rpe: 9.5, isCompleted: true },
          { exerciseId: 'ex-2', exerciseName: 'Bench Press', weightKg: 100, repsCompleted: 8, setType: 'DROPSET', rpe: 9, isCompleted: true },
        ],
      },
      newPrsCount: 2,
      totalCompletedWorkouts: 1,
      cumulativeVolumeKg: 5200,
      totalPrRecordsCount: 2,
      maxEffortWorkoutsCount: 1,
      timezone: 'UTC',
    });

    const unlockedIds = new Set(res.newlyUnlocked.map((b) => b.badgeId));
    assert.ok(unlockedIds.has('FIRST_BLOOD_EFFORT'));
    assert.ok(unlockedIds.has('ABYSS_BREAKER'));
    assert.ok(unlockedIds.has('DROPSET_DESTROYER'));
    assert.ok(unlockedIds.has('FIVE_TON_TITAN'));
    assert.ok(unlockedIds.has('DOUBLE_PR_STRIKE'));
    assert.ok(unlockedIds.has('PLATE_140'));
    assert.ok(unlockedIds.has('WARRIOR_AWAKENED'));
    assert.ok(res.nextClosestBadges.length > 0);
  });

  test('calculateSessionXpBreakdown returns itemized components and cap details', () => {
    const breakdown = calculateSessionXpBreakdown({
      completedWorkingSets: 6,
      newPrCount: 1,
      intensityNumber: 1.5,
    });
    assert.equal(breakdown.baseXp, 50);
    assert.equal(breakdown.setsBonus, 48);
    assert.equal(breakdown.prBonus, 35);
    assert.equal(breakdown.rawXp, 133);
    assert.equal(breakdown.multiplier, 1.25);
    assert.equal(breakdown.totalXp, 166);
    assert.equal(breakdown.wasCapped, false);
  });

  test('calculateParagonFromOverflow tracks infinite prestige after 500,000 XP and 7,000 Blood', () => {
    assert.equal(MAX_XP, 500000);
    assert.equal(MAX_BLOOD, 7000);
    const p = calculateParagonFromOverflow(2450);
    assert.equal(p.paragonLevel, 2);
    assert.equal(p.paragonTitle, 'Eternal Paragon 2');
    assert.equal(p.currentInTier, 450);
  });
});

describe('Smart Food & Exercise Candidate Scoring', () => {
  test('scoreFoodCandidates matches "normal dosa" to real dosa dishes in the food database', { skip: !hasFoodsSeed && 'Seed fixture file not present' }, () => {
    const matches = scoreFoodCandidates(foodsSeed, 'normal dosa');
    assert.ok(matches.length >= 10, 'Expected dosa matches for "normal dosa"');
    assert.ok(matches.slice(0, 10).every((f) => /dosa/i.test(f.name)));
  });

  test('fallbackHeuristicSearch strips filler words like "normal" and matches pushups', () => {
    const matches = fallbackHeuristicSearch('normal pushup', ['Barbell Squat', 'Pushups (Close and Wide Hand Positions)', 'Dumbbell Push-Up'], 5);
    assert.ok(matches.length >= 2);
    assert.ok(matches.every((m) => /push-?up/i.test(m.canonicalName)));
  });

  test('rankAndPaginateExercises prioritizes exact phrase matches and handles mild typos', () => {
    const pool = [
      { _id: '1', canonicalName: 'Bench Dip', primaryMuscle: 'Triceps', equipmentRequired: 'Bodyweight' },
      { _id: '2', canonicalName: 'Barbell Bench Press', primaryMuscle: 'Chest', equipmentRequired: 'Barbell' },
      { _id: '3', canonicalName: 'Incline Dumbbell Bench Press', primaryMuscle: 'Chest', equipmentRequired: 'Dumbbell' },
    ];
    const phraseRes = rankAndPaginateExercises(pool, { search: 'bench press', take: 5 });
    assert.equal(phraseRes.exercises[0].canonicalName, 'Barbell Bench Press');

    const typoRes = rankAndPaginateExercises(pool, { search: 'benc pres', take: 5 });
    assert.ok(typoRes.exercises.some((e) => e.canonicalName === 'Barbell Bench Press'));
  });

  test('scoreFoodCandidates ranks exact whole-word matches above partial substring noise (roti vs rotisserie)', () => {
    const foods = [
      { _id: 'f1', name: 'Chicken, broiler, rotisserie, BBQ, meat only', category: 'MEAT' },
      { _id: 'f2', name: 'Whole Wheat Roti / Chapati', category: 'GRAINS' },
    ];
    const ranked = scoreFoodCandidates(foods, 'roti', 5);
    assert.equal(ranked[0].name, 'Whole Wheat Roti / Chapati');
  });
});
