const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateLevelFromXp,
  getRankForXp,
  calculateSessionXp,
  RANK_BANDS,
  XP_CONSTANTS,
} = require('../../src/constants/ranks.constants');
const { calculateEstimated1RM } = require('../../src/services/personalRecord.service');
const { calculateSubmissionScore, calculateDotsCoefficient } = require('../../src/services/scoring.service');

describe('Progression & Level Engine (TC-XP-04)', () => {
  test('Canonical rank and level boundary tests', () => {
    const cases = [
      { xp: 0, level: 1, rank: 'Trainee' },
      { xp: 499, level: 1, rank: 'Trainee' },
      { xp: 500, level: 2, rank: 'Trainee' },
      { xp: 2499, level: 5, rank: 'Trainee' },
      { xp: 2500, level: 6, rank: 'Bronze Reaper' },
      { xp: 9999, level: 15, rank: 'Bronze Reaper' },
      { xp: 10000, level: 16, rank: 'Silver Reaper' },
      { xp: 24999, level: 30, rank: 'Silver Reaper' },
      { xp: 25000, level: 31, rank: 'Gold Reaper' },
      { xp: 49999, level: 50, rank: 'Gold Reaper' },
      { xp: 50000, level: 51, rank: 'Platinum Reaper' },
      { xp: 99999, level: 75, rank: 'Platinum Reaper' },
      { xp: 100000, level: 76, rank: 'Diamond Reaper' },
      { xp: 199999, level: 99, rank: 'Diamond Reaper' },
      { xp: 200000, level: 100, rank: 'Grim Reaper' },
      { xp: 205000, level: 101, rank: 'Grim Reaper' },
    ];

    for (const c of cases) {
      const res = calculateLevelFromXp(c.xp);
      assert.equal(res.level, c.level, `Expected level ${c.level} for ${c.xp} XP`);
      assert.equal(res.rank, c.rank, `Expected rank ${c.rank} for ${c.xp} XP`);
      assert.ok(res.currentLevelXp >= 0, 'currentLevelXp must be >= 0');
      assert.ok(res.currentLevelXp < res.nextLevelXp, 'currentLevelXp must be < nextLevelXp');
    }
  });

  test('Rejects negative and non-finite XP', () => {
    assert.throws(() => calculateLevelFromXp(-1), RangeError);
    assert.throws(() => calculateLevelFromXp(NaN), RangeError);
    assert.throws(() => calculateLevelFromXp(Infinity), RangeError);
  });

  test('Session XP respects base requirements, multipliers, and daily caps', () => {
    // Less than 3 working sets gets 0 base XP
    assert.equal(calculateSessionXp({ completedWorkingSets: 2, avgRpe: 8 }), 0);

    // 10 sets, RPE 8 (1.2x) -> (100 + 100) * 1.2 = 240
    assert.equal(calculateSessionXp({ completedWorkingSets: 10, avgRpe: 8, newPrCount: 0 }), 240);

    // 10 sets, RPE 10 (1.1x) -> (100 + 100) * 1.1 = 220
    assert.equal(calculateSessionXp({ completedWorkingSets: 10, avgRpe: 10, newPrCount: 0 }), 220);

    // 15 sets, RPE 9, 2 PRs -> (100 + 150 + 100) * 1.2 = 420
    assert.equal(calculateSessionXp({ completedWorkingSets: 15, avgRpe: 9, newPrCount: 2 }), 420);

    // Single session is capped at 15 working sets + 2 PRs -> max 420 XP (under 500 daily cap)
    assert.equal(calculateSessionXp({ completedWorkingSets: 50, avgRpe: 9, newPrCount: 10 }), 420);
  });
});

describe('Sports Science Calculations', () => {
  test('Epley 1RM formula calculation', () => {
    assert.equal(calculateEstimated1RM(100, 10), 133.3);
    assert.equal(calculateEstimated1RM(100, 1), 100);
    assert.equal(calculateEstimated1RM(0, 10), 0);
  });

  test('Competition Scoring Engine', () => {
    const sets = [
      { exerciseId: '507f1f77bcf86cd799439011', weightKg: 100, repsCompleted: 5, isCompleted: true, setType: 'WORKING' },
      { exerciseId: '507f1f77bcf86cd799439011', weightKg: 100, repsCompleted: 5, isCompleted: true, setType: 'WORKING' },
    ];

    const vol = calculateSubmissionScore({
      scoringMode: 'VOLUME_LOAD',
      targetExerciseIds: ['507f1f77bcf86cd799439011'],
      workoutSets: sets,
    });
    assert.equal(vol, 1000);

    const reps = calculateSubmissionScore({
      scoringMode: 'TOTAL_REPS',
      targetExerciseIds: ['507f1f77bcf86cd799439011'],
      workoutSets: sets,
    });
    assert.equal(reps, 10);
  });
});
