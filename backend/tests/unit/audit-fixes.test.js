const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { PassThrough } = require('node:stream');
const mongoose = require('mongoose');

const app = require('../../src/app');
const { connectDatabase, disconnectDatabase } = require('../../src/config/database');
const competitionService = require('../../src/services/competition.service');
const progressionService = require('../../src/services/progression.service');
const exerciseService = require('../../src/services/exercise.service');
const socialService = require('../../src/services/social.service');
const { mergeConflictingSets } = require('../../src/services/workout/workoutSession.helper');
const { CompetitionModel } = require('../../src/models/competition.model');
const { CompetitionSubmissionModel } = require('../../src/models/competitionSubmission.model');
const { ProgressionLedgerModel } = require('../../src/models/progressionLedger.model');
const { ProfileModel } = require('../../src/models/profile.model');
const { TeamModel, TeamMemberModel } = require('../../src/models/team.model');
const { ExerciseModel } = require('../../src/models/exercise.model');

function invokeExpressApp(expressApp, { method = 'GET', url, headers = {} }) {
  return new Promise((resolve, reject) => {
    const req = new PassThrough();
    const socket = new PassThrough();
    socket.remoteAddress = '127.0.0.1';
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    req.socket = socket;
    req.connection = socket;
    req.get = (name) => req.headers[String(name).toLowerCase()];

    const res = new EventEmitter();
    const chunks = [];
    const responseHeaders = {};
    res.statusCode = 200;
    res.locals = {};
    res.headersSent = false;
    res.writableEnded = false;
    res.setHeader = (k, v) => {
      responseHeaders[String(k).toLowerCase()] = v;
    };
    res.appendHeader = (k, v) => {
      const key = String(k).toLowerCase();
      responseHeaders[key] = responseHeaders[key] ? `${responseHeaders[key]}, ${v}` : v;
      return res;
    };
    res.getHeaderNames = () => Object.keys(responseHeaders);
    res.getHeader = (k) => responseHeaders[String(k).toLowerCase()];
    res.getHeaders = () => ({ ...responseHeaders });
    res.hasHeader = (k) => Object.prototype.hasOwnProperty.call(responseHeaders, String(k).toLowerCase());
    res.removeHeader = (k) => {
      delete responseHeaders[String(k).toLowerCase()];
    };
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.set = (k, v) => {
      res.setHeader(k, v);
      return res;
    };
    res.json = (body) => {
      res.headersSent = true;
      res.writableEnded = true;
      resolve({ status: res.statusCode, headers: responseHeaders, body });
      return res;
    };
    res.send = (body) => {
      res.headersSent = true;
      res.writableEnded = true;
      resolve({ status: res.statusCode, headers: responseHeaders, body });
      return res;
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      res.headersSent = true;
      res.writableEnded = true;
      const raw = Buffer.concat(chunks).toString('utf8');
      let parsed = raw;
      try {
        parsed = JSON.parse(raw);
      } catch {
        // plain text response
      }
      resolve({ status: res.statusCode, headers: responseHeaders, body: parsed });
    };

    req.end();
    expressApp.handle(req, res, (err) => {
      if (err) reject(err);
    });
  });
}

describe('Audit Bugfix Regression Suite', () => {
  test('Express 5 req.query NoSQL operator sanitization strips nested $ne without getter TypeError', async () => {
    const origExExists = ExerciseModel.exists;
    const origExFind = ExerciseModel.find;
    const origExCount = ExerciseModel.countDocuments;
    const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');

    try {
      Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
      ExerciseModel.exists = async () => true;
      ExerciseModel.find = () => ({
        sort: () => ({
          skip: () => ({
            limit: () => ({ lean: async () => [] }),
          }),
        }),
      });
      ExerciseModel.countDocuments = async () => 0;

      const res = await invokeExpressApp(app, {
        method: 'GET',
        url: '/api/v1/exercises?search[$ne]=hack&page=1',
      });
      assert.ok(res.status === 200 || res.status === 400, `Unexpected status ${res.status}`);
    } finally {
      ExerciseModel.exists = origExExists;
      ExerciseModel.find = origExFind;
      ExerciseModel.countDocuments = origExCount;
      if (origReadyState) {
        Object.defineProperty(mongoose.connection, 'readyState', origReadyState);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });

  test('connectDatabase can reconnect cleanly after disconnectDatabase', async () => {
    const origConnect = mongoose.connect;
    const origDisconnect = mongoose.disconnect;
    const origReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    let connectCalls = 0;
    let fakeState = 0;

    try {
      Object.defineProperty(mongoose.connection, 'readyState', {
        configurable: true,
        get: () => fakeState,
      });
      mongoose.connect = async () => {
        connectCalls += 1;
        fakeState = 1;
        return mongoose.connection;
      };
      mongoose.disconnect = async () => {
        fakeState = 0;
      };

      await connectDatabase();
      assert.equal(connectCalls, 1);

      await disconnectDatabase();
      await connectDatabase();
      assert.equal(connectCalls, 2);
    } finally {
      await disconnectDatabase().catch(() => {});
      mongoose.connect = origConnect;
      mongoose.disconnect = origDisconnect;
      if (origReadyState) {
        Object.defineProperty(mongoose.connection, 'readyState', origReadyState);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });

  test('competitionService resolves active time windows from UPCOMING and parses NaN pagination safely in getReviewQueue', async () => {
    const origFindById = CompetitionModel.findById;
    const origCompUpdateOne = CompetitionModel.updateOne;
    const origSubFind = CompetitionSubmissionModel.find;
    const origSubCount = CompetitionSubmissionModel.countDocuments;

    try {
      CompetitionModel.updateOne = async () => ({ acknowledged: true });
      const now = Date.now();
      const fakeComp = {
        _id: '507f1f77bcf86cd799439011',
        status: 'UPCOMING',
        startAt: new Date(now - 3600_000).toISOString(),
        endAt: new Date(now + 3600_000).toISOString(),
        organizerId: '507f1f77bcf86cd799439012',
        isPrivate: false,
      };
      CompetitionModel.findById = () => ({
        select: () => ({
          populate: () => ({
            populate: () => ({
              lean: async () => fakeComp,
            }),
          }),
        }),
      });

      const comp = await competitionService.getCompetitionById('507f1f77bcf86cd799439011');
      assert.equal(comp.status, 'ACTIVE');

      let capturedSkip = null;
      let capturedLimit = null;
      CompetitionModel.findById = () => ({
        lean: async () => fakeComp,
      });
      CompetitionSubmissionModel.find = () => ({
        populate: () => ({
          populate: () => ({
            sort: () => ({
              skip: (s) => {
                capturedSkip = s;
                return {
                  limit: (l) => {
                    capturedLimit = l;
                    return { lean: async () => [] };
                  },
                };
              },
            }),
          }),
        }),
      });
      CompetitionSubmissionModel.countDocuments = async () => 0;

      const queueRes = await competitionService.getReviewQueue(
        '507f1f77bcf86cd799439011',
        { page: 'abc', limit: 'invalid' },
        { reviewerId: '507f1f77bcf86cd799439012', reviewerRole: 'ORGANIZER' }
      );
      assert.equal(capturedSkip, 0);
      assert.equal(capturedLimit, 20);
      assert.equal(queueRes.pagination.page, 1);
      assert.equal(queueRes.pagination.limit, 20);

      await competitionService.getReviewQueue(
        '507f1f77bcf86cd799439011',
        { page: '-2', limit: '-5' },
        { reviewerId: '507f1f77bcf86cd799439012', reviewerRole: 'ORGANIZER' }
      );
      assert.equal(capturedLimit, 1);
    } finally {
      CompetitionModel.findById = origFindById;
      CompetitionModel.updateOne = origCompUpdateOne;
      CompetitionSubmissionModel.find = origSubFind;
      CompetitionSubmissionModel.countDocuments = origSubCount;
    }
  });

  test('progressionService counts xpDelta + bloodDelta + paragonDelta and WORKOUT_EDIT_CORRECTION toward daily caps', async () => {
    const origLedgerFindOne = ProgressionLedgerModel.findOne;
    const origLedgerFind = ProgressionLedgerModel.find;
    const origLedgerCreate = ProgressionLedgerModel.create;
    const origProfileFindOne = ProfileModel.findOne;
    const origStartSession = mongoose.startSession;

    try {
      const fakeSession = {
        withTransaction: async (fn) => fn(),
        endSession: async () => {},
      };
      mongoose.startSession = async () => fakeSession;

      const fakeProfile = {
        _id: 'p-1',
        userId: 'u-cap-1',
        totalXp: 7440,
        blood: 10,
        paragon: 0,
        currentLevel: 7,
        reaperRank: 'REAPER',
        bloodLevel: 0,
        bloodRank: 'SANGUINE_INITIATE',
        isXpMaxed: true,
        save: async () => fakeProfile,
      };
      ProfileModel.findOne = () => fakeProfile;
      ProgressionLedgerModel.findOne = () => null;
      ProgressionLedgerModel.find = () => ({
        lean: async () => [
          {
            createdAt: new Date(),
            sourceType: 'WORKOUT_COMPLETE',
            xpDelta: 400,
            bloodDelta: 200,
            paragonDelta: 0,
            metadata: { intensityNumber: 1.0 },
          },
        ],
      });
      ProgressionLedgerModel.create = async () => [{}];

      const grant = await progressionService.awardProgressionXp({
        userId: 'u-cap-1',
        sourceType: 'WORKOUT_EDIT_CORRECTION',
        sourceId: 'src-1',
        xpDelta: 100,
        eventKey: 'evt_cap_crossover_1',
        metadata: { intensityNumber: 1.0 },
      });

      // Same-day WORKOUT_COMPLETE (400 XP + 200 Blood = 600 total) exhausted the 600-point daily workout cap
      assert.equal(grant.xpGranted, 0);
      assert.equal(grant.bloodGranted, 0);
    } finally {
      ProgressionLedgerModel.findOne = origLedgerFindOne;
      ProgressionLedgerModel.find = origLedgerFind;
      ProgressionLedgerModel.create = origLedgerCreate;
      ProfileModel.findOne = origProfileFindOne;
      mongoose.startSession = origStartSession;
    }
  });

  test('mergeConflictingSets converts Mongoose subdocuments cleanly via toObject', () => {
    const serverSubdoc = {
      toObject() {
        return { setId: 's1', weightKg: 100, repsCompleted: 5, isCompleted: false };
      },
    };
    const merged = mergeConflictingSets([serverSubdoc], [
      { setId: 's1', weightKg: 105, repsCompleted: 5, isCompleted: true, completedAt: '2026-12-08T10:00:00Z' },
    ]);
    assert.equal(merged.length, 1);
    assert.equal(merged[0].setId, 's1');
    assert.equal(merged[0].weightKg, 105);
    assert.equal(merged[0].isCompleted, true);
  });

  test('smartSearchExercises handles non-string input without crashing', async () => {
    const res = await exerciseService.smartSearchExercises({ $ne: '' }, 10);
    assert.deepEqual(res, { exercises: [], query: '', total: 0, interpretedBy: 'EMPTY' });
  });

  test('leaveTeam only decrements memberCount when membership document actually existed', async () => {
    const origMemberFindOne = TeamMemberModel.findOne;
    const origMemberDelete = TeamMemberModel.findOneAndDelete;
    const origTeamUpdate = TeamModel.updateOne;
    let decremented = 0;

    try {
      TeamMemberModel.findOne = async () => ({ _id: 'tm-1', role: 'MEMBER' });
      TeamMemberModel.findOneAndDelete = async () => null;
      TeamModel.updateOne = async () => {
        decremented += 1;
      };

      await assert.rejects(
        socialService.leaveTeam('t-1', 'member-2'),
        (err) => err.statusCode === 400
      );
      assert.equal(decremented, 0);
    } finally {
      TeamMemberModel.findOne = origMemberFindOne;
      TeamMemberModel.findOneAndDelete = origMemberDelete;
      TeamModel.updateOne = origTeamUpdate;
    }
  });

  test('awardProgressionXp passes an array to ProgressionLedgerModel.create when binding a session', async () => {
    const origProfileFindOne = ProfileModel.findOne;
    const origLedgerFindOne = ProgressionLedgerModel.findOne;
    const origLedgerFind = ProgressionLedgerModel.find;
    const origLedgerCreate = ProgressionLedgerModel.create;
    const capturedCalls = [];

    try {
      ProfileModel.findOne = () => ({
        session: () => ({
          totalXp: 7440,
          blood: 100,
          paragonXp: 0,
          currentLevel: 7,
          reaperRank: 'DEATH',
          isXpMaxed: true,
          timezone: 'UTC',
          save: async () => {},
        }),
      });
      ProgressionLedgerModel.findOne = () => ({ session: () => null });
      ProgressionLedgerModel.find = () => ({
        session: () => ({ lean: async () => [] }),
      });
      ProgressionLedgerModel.create = async (docs, options) => {
        capturedCalls.push({ docs, options });
        return docs;
      };

      const session = { id: 'tx-session-1' };
      await progressionService.awardProgressionXp({
        userId: 'user-max-1',
        sourceType: 'WORKOUT_COMPLETE',
        sourceId: 'workout-max-1',
        xpDelta: 8,
        timezone: 'UTC',
        session,
      });

      assert.equal(capturedCalls.length, 1);
      assert.equal(Array.isArray(capturedCalls[0].docs), true);
      assert.deepEqual(capturedCalls[0].options, { session });
    } finally {
      ProfileModel.findOne = origProfileFindOne;
      ProgressionLedgerModel.findOne = origLedgerFindOne;
      ProgressionLedgerModel.find = origLedgerFind;
      ProgressionLedgerModel.create = origLedgerCreate;
    }
  });

  test('env enables TRUST_PROXY on Vercel even when NODE_ENV is development', () => {
    const envPath = require.resolve('../../src/config/env');
    const prevVercel = process.env.VERCEL;
    const prevTrustProxy = process.env.TRUST_PROXY;
    const prevNodeEnv = process.env.NODE_ENV;

    try {
      delete require.cache[envPath];
      process.env.VERCEL = '1';
      delete process.env.TRUST_PROXY;
      process.env.NODE_ENV = 'development';
      const vercelConfig = require('../../src/config/env');
      assert.equal(vercelConfig.TRUST_PROXY, 1);
    } finally {
      delete require.cache[envPath];
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
      if (prevTrustProxy === undefined) delete process.env.TRUST_PROXY;
      else process.env.TRUST_PROXY = prevTrustProxy;
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;
      require('../../src/config/env');
    }
  });
});
