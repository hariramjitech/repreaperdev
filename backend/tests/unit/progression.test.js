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
const { awardProgressionXp, updateAthleteStreak } = require('../../src/services/progression.service');
const { ProgressionLedgerModel } = require('../../src/models/progressionLedger.model');
const { ProfileModel } = require('../../src/models/profile.model');

describe('Linear Arise XP Progression Engine (500 XP / level)', () => {
  test('Linear Lv 1, Lv 2, Lv 3... boundaries (500 XP/level) & Arise rank bands', () => {
    const cases = [
      { xp: 0, level: 1, rank: 'E-Rank Trainee', isMax: false },
      { xp: 499, level: 1, rank: 'E-Rank Trainee', isMax: false },
      { xp: 500, level: 2, rank: 'E-Rank Trainee', isMax: false },
      { xp: 2000, level: 5, rank: 'D-Rank Striker', isMax: false },
      { xp: 4500, level: 10, rank: 'C-Rank Berserker', isMax: false },
      { xp: 9500, level: 20, rank: 'B-Rank Slayer', isMax: false },
      { xp: 17000, level: 35, rank: 'A-Rank Gladiator', isMax: false },
      { xp: 24500, level: 50, rank: 'S-Rank Reaper', isMax: false },
      { xp: 34500, level: 70, rank: 'Shadow Monarch', isMax: false },
      { xp: 500000, level: 1001, rank: 'Shadow Monarch', isMax: true },
      { xp: 600000, level: 1001, rank: 'Shadow Monarch', isMax: true },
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

describe('Calibrated Arise Session XP & Streak Pacing (~100-350+ XP/workout)', () => {
  test('Session XP respects base requirements, set tiers, PRs, and effort multipliers', () => {
    // 0 working sets gets 0 XP; 1-2 working sets get proportional XP
    assert.equal(calculateSessionXp({ completedWorkingSets: 0, avgRpe: 8 }), 0);
    assert.equal(calculateSessionXp({ completedWorkingSets: 2, avgRpe: 8 }), 45);

    // 3 sets, RPE 8 (1.25x) -> (50 base + 24 sets) * 1.25 = 92 XP
    assert.equal(calculateSessionXp({ completedWorkingSets: 3, avgRpe: 8, newPrCount: 0 }), 92);

    // 6 sets, RPE 8 (1.25x), 1 PR -> (50 + 48 + 35) * 1.25 = 166 XP
    assert.equal(calculateSessionXp({ completedWorkingSets: 6, avgRpe: 8, newPrCount: 1 }), 166);

    // High volume session with RPE 9 (1.25x) -> (50 + 120 + 105) * 1.25 = 343 XP
    assert.equal(calculateSessionXp({ completedWorkingSets: 30, avgRpe: 9, newPrCount: 5 }), 343);
  });

  test('Intense workouts & streaks scale motivating Arise progression', () => {
    // 6 working sets with 2.0x intense multiplier (1.5x effort) -> (50 + 48) * 1.5 = 147 XP
    const intenseSessionXp = calculateSessionXp({
      completedWorkingSets: 6,
      intensityNumber: 2.0,
      newPrCount: 0,
    });
    assert.equal(intenseSessionXp, 147);

    // 6 working sets with 1 PR and 2.0x intense multiplier -> (50 + 48 + 35) * 1.5 = 199 XP
    const intenseSessionWithPrXp = calculateSessionXp({
      completedWorkingSets: 6,
      intensityNumber: 2.0,
      newPrCount: 1,
    });
    assert.equal(intenseSessionWithPrXp, 199);

    // Active 10-day streak boosts XP by +50% -> floor(199 * 1.5) = 298 XP
    const streakBoostedXp = calculateSessionXp({
      completedWorkingSets: 6,
      intensityNumber: 2.0,
      newPrCount: 1,
      streakDays: 10,
    });
    assert.equal(streakBoostedXp, 298);

    // Peak 20-set, 5-PR intense workout -> (50 + 120 + 105) * 1.5 = 412 XP
    const maxIntenseXp = calculateSessionXp({
      completedWorkingSets: 20,
      intensityNumber: 2.5,
      newPrCount: 5,
    });
    assert.equal(maxIntenseXp, 412);
    assert.ok(500 / intenseSessionWithPrXp <= 3, 'Should level up in <= 3 intense workouts at 500 XP/level');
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

describe('Streak Maintenance & Streak Shield Engine', () => {
  test('updateAthleteStreak increments consecutive days, awards 7-day shield, and consumes shield on 1-day gap', async () => {
    const originalProfileFindOne = ProfileModel.findOne;
    const todayKey = new Date().toISOString().slice(0, 10);
    const parseUtc = (k) => {
      const [y, m, d] = k.split('-').map(Number);
      return Date.UTC(y, m - 1, d);
    };
    const dayKeyOffset = (delta) => new Date(parseUtc(todayKey) + delta * 86400000).toISOString().slice(0, 10);

    try {
      // 1. Consecutive day hitting day 7 earns +1 Streak Shield
      const day6Profile = {
        userId: 'u-streak-7',
        currentStreak: 6,
        longestStreak: 6,
        streakFreezes: 1,
        lastActivityDateKey: dayKeyOffset(-1),
        streakFreezeUsedDates: [],
        streakWeekHistory: [],
        save: async () => {},
      };
      ProfileModel.findOne = () => day6Profile;
      const res7 = await updateAthleteStreak('u-streak-7', 'UTC');
      assert.equal(res7.currentStreak, 7);
      assert.equal(res7.longestStreak, 7);
      assert.equal(res7.earnedStreakShield, true);
      assert.equal(res7.streakFreezes, 2);

      // 2. Missing 1 day (gap = 2 days) consumes 1 Streak Shield and preserves streak
      const gapProfile = {
        userId: 'u-streak-gap',
        currentStreak: 5,
        longestStreak: 5,
        streakFreezes: 1,
        lastActivityDateKey: dayKeyOffset(-2),
        streakFreezeUsedDates: [],
        streakWeekHistory: [],
        save: async () => {},
      };
      ProfileModel.findOne = () => gapProfile;
      const resGap = await updateAthleteStreak('u-streak-gap', 'UTC');
      assert.equal(resGap.streakSavedByFreeze, true);
      assert.equal(resGap.freezesConsumed, 1);
      assert.equal(resGap.streakFreezes, 0);
      assert.equal(resGap.currentStreak, 6);
    } finally {
      ProfileModel.findOne = originalProfileFindOne;
    }
  });
});
