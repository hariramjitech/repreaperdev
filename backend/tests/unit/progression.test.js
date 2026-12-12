const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const {
  calculateLevelFromXp,
  calculateBloodLevelFromBlood,
  getRankForXp,
  calculateSessionXp,
  RANK_BANDS,
  BLOOD_BANDS,
  MAX_XP,
  MAX_BLOOD,
  XP_CONSTANTS,
} = require('../../src/constants/ranks.constants');
const { calculateEstimated1RM } = require('../../src/services/personalRecord.service');
const { calculateSubmissionScore, calculateDotsCoefficient } = require('../../src/services/scoring.service');
const { awardProgressionXp } = require('../../src/services/progression.service');
const { ProgressionLedgerModel } = require('../../src/models/progressionLedger.model');
const { ProfileModel } = require('../../src/models/profile.model');

describe('7-Level XP Progression Engine', () => {
  test('Exact 7 canonical level boundaries (990 step, 1500 final)', () => {
    const cases = [
      { xp: 0, level: 1, rank: 'Trainee', isMax: false },
      { xp: 989, level: 1, rank: 'Trainee', isMax: false },
      { xp: 990, level: 2, rank: 'Iron Initiate', isMax: false },
      { xp: 1979, level: 2, rank: 'Iron Initiate', isMax: false },
      { xp: 1980, level: 3, rank: 'Bronze Berserker', isMax: false },
      { xp: 2970, level: 4, rank: 'Silver Slayer', isMax: false },
      { xp: 3960, level: 5, rank: 'Gold Gladiator', isMax: false },
      { xp: 4950, level: 6, rank: 'Obsidian Overlord', isMax: false },
      { xp: 5940, level: 7, rank: 'Grim Reaper', isMax: false },
      { xp: 7439, level: 7, rank: 'Grim Reaper', isMax: false },
      { xp: 7440, level: 7, rank: 'Grim Reaper', isMax: true },
      { xp: 10000, level: 7, rank: 'Grim Reaper', isMax: true },
    ];

    for (const c of cases) {
      const res = calculateLevelFromXp(c.xp);
      assert.equal(res.level, c.level, `Expected level ${c.level} for ${c.xp} XP`);
      assert.equal(res.rank, c.rank, `Expected rank ${c.rank} for ${c.xp} XP`);
      assert.equal(res.isMaxXp, c.isMax, `Expected isMaxXp ${c.isMax} for ${c.xp} XP`);
      assert.ok(res.currentLevelXp >= 0, 'currentLevelXp must be >= 0');
      assert.ok(res.currentLevelXp <= res.nextLevelXp, 'currentLevelXp must be <= nextLevelXp');
    }
  });

  test('Rejects negative and non-finite XP', () => {
    assert.throws(() => calculateLevelFromXp(-1), RangeError);
    assert.throws(() => calculateLevelFromXp(NaN), RangeError);
    assert.throws(() => calculateLevelFromXp(Infinity), RangeError);
  });
});

describe('7-Level Blood Ascendance Engine', () => {
  test('Exact 7 Blood level boundaries (1,000 Blood per level, 7,000 Max)', () => {
    const cases = [
      { blood: 0, level: 1, rank: 'Sanguine Initiate', isMax: false },
      { blood: 999, level: 1, rank: 'Sanguine Initiate', isMax: false },
      { blood: 1000, level: 2, rank: 'Crimson Stalker', isMax: false },
      { blood: 2000, level: 3, rank: 'Blood Forger', isMax: false },
      { blood: 3000, level: 4, rank: 'Gore Executioner', isMax: false },
      { blood: 4000, level: 5, rank: 'Scarlet Sovereign', isMax: false },
      { blood: 5000, level: 6, rank: 'Blood Overlord', isMax: false },
      { blood: 6000, level: 7, rank: 'Ascended Blood God', isMax: false },
      { blood: 7000, level: 7, rank: 'Ascended Blood God', isMax: true },
      { blood: 9999, level: 7, rank: 'Ascended Blood God', isMax: true },
    ];

    for (const c of cases) {
      const res = calculateBloodLevelFromBlood(c.blood);
      assert.equal(res.bloodLevel, c.level, `Expected bloodLevel ${c.level} for ${c.blood} Blood`);
      assert.equal(res.bloodRank, c.rank, `Expected bloodRank ${c.rank} for ${c.blood} Blood`);
      assert.equal(res.isMaxBlood, c.isMax, `Expected isMaxBlood ${c.isMax} for ${c.blood} Blood`);
      assert.ok(res.currentLevelBlood >= 0, 'currentLevelBlood must be >= 0');
      assert.ok(res.currentLevelBlood <= res.nextLevelBlood, 'currentLevelBlood must be <= nextLevelBlood');
    }
  });

  test('Rejects negative and non-finite Blood', () => {
    assert.throws(() => calculateBloodLevelFromBlood(-1), RangeError);
    assert.throws(() => calculateBloodLevelFromBlood(NaN), RangeError);
    assert.throws(() => calculateBloodLevelFromBlood(Infinity), RangeError);
  });
});

describe('Calibrated Session XP & Daily Pacing (~10 XP/day max)', () => {
  test('Session XP respects base requirements, set tiers, and daily caps', () => {
    // 0 working sets gets 0 XP; 1-2 working sets get proportional XP
    assert.equal(calculateSessionXp({ completedWorkingSets: 0, avgRpe: 8 }), 0);
    assert.equal(calculateSessionXp({ completedWorkingSets: 2, avgRpe: 8 }), 6);

    // 3 sets, RPE 8 (1.2x) -> (6 base + 1 set bonus) * 1.2 = 8.4 -> 8 XP (capped at 8)
    assert.equal(calculateSessionXp({ completedWorkingSets: 3, avgRpe: 8, newPrCount: 0 }), 8);

    // 6 sets, RPE 8, 1 PR -> (6 + 2 + 2) * 1.2 = 12 -> capped at 8 XP daily workout cap
    assert.equal(calculateSessionXp({ completedWorkingSets: 6, avgRpe: 8, newPrCount: 1 }), 8);

    // High volume session still capped at daily workout cap
    assert.equal(calculateSessionXp({ completedWorkingSets: 30, avgRpe: 9, newPrCount: 5 }), 8);
  });

  test('Intense workout (intensityNumber >= 2.0) scales XP for ~2-month 990 XP progression', () => {
    // 6 working sets with 2.0x intense multiplier -> (6 base + 2 set bonus) * 2.0 = 16 XP
    const intenseSessionXp = calculateSessionXp({
      completedWorkingSets: 6,
      intensityNumber: 2.0,
      newPrCount: 0,
    });
    assert.equal(intenseSessionXp, 16);

    // 6 working sets with 1 PR and 2.0x intense multiplier -> (6 + 2 + 2) * 2.0 = 20 XP
    const intenseSessionWithPrXp = calculateSessionXp({
      completedWorkingSets: 6,
      intensityNumber: 2.0,
      newPrCount: 1,
    });
    assert.equal(intenseSessionWithPrXp, 20);

    // Hard ceiling for intense sessions is 22 XP
    const maxIntenseXp = calculateSessionXp({
      completedWorkingSets: 20,
      intensityNumber: 2.5,
      newPrCount: 5,
    });
    assert.equal(maxIntenseXp, 22);

    // Progression Pacing Verification:
    // 990 XP per level / ~16.5 XP per intense workout = ~60 days (2 months)
    const daysAtBaselineIntense = 990 / intenseSessionXp; // 990 / 16 = 61.8 days (~2 months)
    assert.ok(daysAtBaselineIntense >= 55 && daysAtBaselineIntense <= 65);

    // At peak 22 XP per intense workout: 990 / 22 = 45 workouts (~2 months on a 5-day training split)
    const workoutsAtPeakIntense = 990 / maxIntenseXp;
    assert.equal(workoutsAtPeakIntense, 45);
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

test('duplicate progression awards return the original ledger grant', async () => {
  const originalStartSession = mongoose.startSession;
  const originalLedgerFindOne = ProgressionLedgerModel.findOne;
  const originalProfileFindOne = ProfileModel.findOne;
  mongoose.startSession = async () => ({
    withTransaction: async (callback) => callback(),
    endSession: async () => {},
  });
  const profile = {
    totalXp: 480,
    blood: 0,
    currentLevel: 1,
    reaperRank: 'TRAINEE',
    bloodLevel: 1,
    bloodRank: 'SANGUINE_INITIATE',
    isXpMaxed: false,
  };
  ProgressionLedgerModel.findOne = async () => ({
    xpDelta: 8,
    bloodDelta: 0,
    balanceSnapshot: 480,
    bloodSnapshot: 0,
  });
  ProfileModel.findOne = () => ({ lean: async () => profile });

  try {
    const result = await awardProgressionXp({
      userId: 'user-id',
      sourceType: 'WORKOUT_COMPLETE',
      sourceId: 'workout-id',
      xpDelta: 8,
    });

    assert.equal(result.isDuplicate, true);
    assert.equal(result.xpGranted, 8);
    assert.equal(result.newTotalXp, 480);
    assert.equal(result.newLevel, 1);
    assert.equal(result.newRank, 'TRAINEE');
  } finally {
    mongoose.startSession = originalStartSession;
    ProgressionLedgerModel.findOne = originalLedgerFindOne;
    ProfileModel.findOne = originalProfileFindOne;
  }
});

test('progression ledger and profile updates share one transaction session', async () => {
  const originalStartSession = mongoose.startSession;
  const originalLedgerFindOne = ProgressionLedgerModel.findOne;
  const originalLedgerFind = ProgressionLedgerModel.find;
  const originalLedgerCreate = ProgressionLedgerModel.create;
  const originalProfileFindOne = ProfileModel.findOne;
  let transactionRan = false;
  let ledgerOptions;
  let profileSaveOptions;
  const session = {
    id: 'transaction-session',
    withTransaction: async (callback) => {
      transactionRan = true;
      await callback();
    },
    endSession: async () => {},
  };

  mongoose.startSession = async () => session;
  ProgressionLedgerModel.findOne = () => ({
    session: () => null,
  });
  ProgressionLedgerModel.find = () => ({
    session: () => ({
      lean: async () => [],
    }),
  });
  ProgressionLedgerModel.create = async (document, options) => {
    ledgerOptions = options;
    return document;
  };
  ProfileModel.findOne = () => ({
    totalXp: 100,
    blood: 0,
    currentLevel: 1,
    reaperRank: 'TRAINEE',
    isXpMaxed: false,
    save: async (options) => {
      profileSaveOptions = options;
    },
  });

  try {
    await awardProgressionXp({
      userId: 'user-id',
      sourceType: 'WORKOUT_COMPLETE',
      sourceId: 'workout-id',
      xpDelta: 5,
    });

    assert.equal(transactionRan, true);
    assert.deepEqual(ledgerOptions, { session });
    assert.deepEqual(profileSaveOptions, { session });
  } finally {
    mongoose.startSession = originalStartSession;
    ProgressionLedgerModel.findOne = originalLedgerFindOne;
    ProgressionLedgerModel.find = originalLedgerFind;
    ProgressionLedgerModel.create = originalLedgerCreate;
    ProfileModel.findOne = originalProfileFindOne;
  }
});
