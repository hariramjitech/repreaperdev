const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ProfileModel } = require('../../src/models/profile.model');
const { ProgressionLedgerModel } = require('../../src/models/progressionLedger.model');
const { MAX_XP } = require('../../src/constants/ranks.constants');
const {
  getWeeklyLeaderboard,
  getBloodLeaderboard,
} = require('../../src/services/leaderboard.service');

test('weekly leaderboard filters public, onboarded profiles before ranking', async () => {
  const originalAggregate = ProgressionLedgerModel.aggregate;
  let pipeline;

  ProgressionLedgerModel.aggregate = async (value) => {
    pipeline = value;
    return [
      {
        _id: 'minor-user',
        weeklyXp: 12,
        profile: { totalXp: 1200, displayName: 'Private name', currentLevel: 2 },
        user: { isMinor: true },
      },
    ];
  };

  try {
    const result = await getWeeklyLeaderboard();
    const privacyFilterIndex = pipeline.findIndex(
      (stage) => stage.$match?.['profile.privacyVisibility'] === 'PUBLIC'
    );
    const finalLimitIndex = pipeline.findIndex(
      (stage, index) => index > privacyFilterIndex && stage.$limit
    );

    assert.ok(privacyFilterIndex >= 0);
    assert.ok(pipeline[privacyFilterIndex].$match['profile.isOnboardingCompleted']);
    assert.ok(finalLimitIndex > privacyFilterIndex);
    assert.equal(result.rankings[0].isMinor, true);
    assert.equal(result.rankings[0].userId, null);
    assert.equal(result.rankings[0].displayName, 'Reaper Athlete (Minor)');
  } finally {
    ProgressionLedgerModel.aggregate = originalAggregate;
  }
});

test('Blood leaderboard returns only public max-XP profiles and shields minors', async () => {
  const originalFind = ProfileModel.find;
  const originalCountDocuments = ProfileModel.countDocuments;
  let filter;

  ProfileModel.find = (value) => {
    filter = value;
    return {
      populate() {
        return this;
      },
      sort() {
        return this;
      },
      skip() {
        return this;
      },
      limit() {
        return this;
      },
      lean: async () => [
        {
          userId: { _id: 'minor-user', isMinor: true },
          displayName: 'Private name',
          totalXp: MAX_XP,
          blood: 1200,
          bloodLevel: 2,
          bloodRank: 'CRIMSON_STALKER',
        },
      ],
    };
  };
  ProfileModel.countDocuments = async () => 1;

  try {
    const result = await getBloodLeaderboard();

    assert.deepEqual(filter, {
      privacyVisibility: 'PUBLIC',
      isOnboardingCompleted: true,
      totalXp: { $gte: MAX_XP },
      blood: { $gt: 0 },
    });
    assert.equal(result.rankings[0].isMinor, true);
    assert.equal(result.rankings[0].userId, null);
    assert.equal(result.rankings[0].displayName, 'Ascended Athlete (Minor)');
    assert.equal(result.rankings[0].totalXp, MAX_XP);
  } finally {
    ProfileModel.find = originalFind;
    ProfileModel.countDocuments = originalCountDocuments;
  }
});
