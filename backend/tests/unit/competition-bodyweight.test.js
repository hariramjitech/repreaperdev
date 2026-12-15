const test = require('node:test');
const assert = require('node:assert/strict');

const competitionService = require('../../src/services/competition.service');
const { calculateDotsCoefficient } = require('../../src/services/scoring.service');
const { CompetitionModel } = require('../../src/models/competition.model');
const { CompetitionParticipantModel } = require('../../src/models/competitionParticipant.model');
const { CompetitionSubmissionModel } = require('../../src/models/competitionSubmission.model');
const { WorkoutSessionModel } = require('../../src/models/workoutSession.model');
const { ProfileModel } = require('../../src/models/profile.model');

function stubSubmitDependencies({ scoringMode, profileResult }) {
  const originals = {
    compFindById: CompetitionModel.findById,
    partFindOne: CompetitionParticipantModel.findOne,
    workoutFindOne: WorkoutSessionModel.findOne,
    profileFindOne: ProfileModel.findOne,
    subFindOne: CompetitionSubmissionModel.findOne,
    subCreate: CompetitionSubmissionModel.create,
  };

  let createdSubmission = null;
  const now = Date.now();

  CompetitionModel.findById = async () => ({
    _id: 'comp-bw-1',
    status: 'ACTIVE',
    scoringMode,
    targetExerciseIds: [],
    startAt: new Date(now - 86400_000),
    endAt: new Date(now + 86400_000),
  });
  CompetitionParticipantModel.findOne = async () => ({ _id: 'part-1', status: 'REGISTERED' });
  WorkoutSessionModel.findOne = async () => ({
    _id: 'wk-1',
    userId: 'user-1',
    status: 'COMPLETED',
    completedAt: new Date(now - 1000),
    sets: [{ exerciseId: 'ex-1', isCompleted: true, setType: 'WORKING', weightKg: 180, repsCompleted: 1 }],
  });
  ProfileModel.findOne = () => ({
    select() {
      return {
        lean: async () => profileResult,
      };
    },
  });
  CompetitionSubmissionModel.findOne = async () => null;
  CompetitionSubmissionModel.create = async (payload) => {
    createdSubmission = payload;
    return payload;
  };

  return {
    getCreated: () => createdSubmission,
    restore() {
      CompetitionModel.findById = originals.compFindById;
      CompetitionParticipantModel.findOne = originals.partFindOne;
      WorkoutSessionModel.findOne = originals.workoutFindOne;
      ProfileModel.findOne = originals.profileFindOne;
      CompetitionSubmissionModel.findOne = originals.subFindOne;
      CompetitionSubmissionModel.create = originals.subCreate;
    },
  };
}

test('Competition submitEntry requires valid profile bodyweight for bodyweight-dependent scoring', async (t) => {
  await t.test('rejects RELATIVE_STRENGTH submission when profile weight is missing or invalid', async () => {
    for (const profileResult of [null, {}, { weight: null }, { weight: 0 }, { weight: -12 }, { weight: 'bad' }]) {
      const stub = stubSubmitDependencies({
        scoringMode: 'RELATIVE_STRENGTH',
        profileResult,
      });
      try {
        await assert.rejects(
          competitionService.submitEntry('comp-bw-1', 'user-1', { workoutSessionId: 'wk-1' }),
          (err) => err.statusCode === 400 && err.code === 'BODYWEIGHT_REQUIRED' && /profile/i.test(err.message)
        );
      } finally {
        stub.restore();
      }
    }
  });

  await t.test('uses profile bodyweight instead of 75kg default for RELATIVE_STRENGTH when present', async () => {
    const stub = stubSubmitDependencies({
      scoringMode: 'RELATIVE_STRENGTH',
      profileResult: { weight: 90, gender: 'MALE' },
    });
    try {
      const submission = await competitionService.submitEntry('comp-bw-1', 'user-1', {
        workoutSessionId: 'wk-1',
      });
      const expected = Math.round(180 * calculateDotsCoefficient(90, false) * 100) / 100;
      assert.equal(submission.scoreCalculated, expected);
    } finally {
      stub.restore();
    }
  });

  await t.test('does not require bodyweight for VOLUME_LOAD competitions', async () => {
    const stub = stubSubmitDependencies({
      scoringMode: 'VOLUME_LOAD',
      profileResult: null,
    });
    try {
      const submission = await competitionService.submitEntry('comp-bw-1', 'user-1', {
        workoutSessionId: 'wk-1',
      });
      assert.equal(submission.scoreCalculated, 180);
    } finally {
      stub.restore();
    }
  });
});
