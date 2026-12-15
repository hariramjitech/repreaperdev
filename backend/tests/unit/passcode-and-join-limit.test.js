const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const http = require('node:http');

const { hashPasscode, verifyPasscode } = require('../../src/utils/passcode');
const { migratePasscodes } = require('../../src/scripts/migratePasscodes');
const { createCompetitionJoinLimiter, competitionJoinLimiter } = require('../../src/middleware/rateLimit.middleware');
const competitionRoutes = require('../../src/routes/competition.routes');
const competitionService = require('../../src/services/competition.service');
const { CompetitionModel } = require('../../src/models/competition.model');
const { CompetitionParticipantModel } = require('../../src/models/competitionParticipant.model');

test('Passcode Hashing, Migration, and Competition Join Rate Limit', async (t) => {
  await t.test('hashPasscode and verifyPasscode handle valid, wrong, legacy, and malformed values asynchronously', async () => {
    const hashed = await hashPasscode('iron-temple-42');
    assert.ok(typeof hashed === 'string' && hashed.startsWith('scrypt$'));
    assert.equal(await verifyPasscode('iron-temple-42', hashed), true);
    assert.equal(await verifyPasscode('wrong-passcode', hashed), false);
    assert.equal(await verifyPasscode('', hashed), false);
    assert.equal(await verifyPasscode('iron-temple-42', null), false);

    // Legacy plaintext fallback (timing-safe comparison)
    assert.equal(await verifyPasscode('legacy-secret', 'legacy-secret'), true);
    assert.equal(await verifyPasscode('legacy-wrong', 'legacy-secret'), false);
    assert.equal(await verifyPasscode('short', 'much-longer-legacy-secret'), false);

    // Malformed scrypt$ values must fail closed without throwing
    assert.equal(await verifyPasscode('abc', 'scrypt$onlyonepart'), false);
    assert.equal(await verifyPasscode('abc', 'scrypt$$abcdef'), false);
    assert.equal(await verifyPasscode('abc', 'scrypt$salt$nothex!'), false);
    assert.equal(await verifyPasscode('abc', 'scrypt$salt$abc'), false);
    assert.equal(await verifyPasscode('abc', 'scrypt$salt$deadbeef'), false);
  });

  await t.test('competitionService awaits async hashPasscode and verifyPasscode on create and join', async () => {
    const origCreate = CompetitionModel.create;
    const origFindById = CompetitionModel.findById;
    const origParticipantFindOne = CompetitionParticipantModel.findOne;

    try {
      let storedDoc = null;
      CompetitionModel.create = async (doc) => {
        storedDoc = { ...doc, _id: 'comp-1', toObject() { return { ...this }; } };
        return storedDoc;
      };

      const created = await competitionService.createCompetition('org-1', {
        title: 'Private Meet',
        description: 'Invite only',
        scoringMode: 'VOLUME_LOAD',
        startAt: new Date(Date.now() + 3600_000),
        endAt: new Date(Date.now() + 86400_000),
        registrationDeadline: new Date(Date.now() + 7200_000),
        isPrivate: true,
        passcode: 'vault-999',
      });

      assert.equal(created.passcode, undefined);
      assert.ok(storedDoc.passcode.startsWith('scrypt$'));

      CompetitionModel.findById = async () => ({
        _id: 'comp-1',
        status: 'ACTIVE',
        isPrivate: true,
        passcode: storedDoc.passcode,
        registrationDeadline: new Date(Date.now() + 7200_000),
        participantsCount: 0,
        participantLimit: 100,
      });
      CompetitionParticipantModel.findOne = async () => null;

      await assert.rejects(
        competitionService.joinCompetition('comp-1', 'user-1', 'wrong-code'),
        (err) => err.statusCode === 403
      );
    } finally {
      CompetitionModel.create = origCreate;
      CompetitionModel.findById = origFindById;
      CompetitionParticipantModel.findOne = origParticipantFindOne;
    }
  });

  await t.test('migratePasscodes hashes legacy passcodes, supports dry-run, and never logs passcodes', async () => {
    const rows = [
      { _id: 'c1', passcode: 'plain-secret-1' },
      { _id: 'c2', passcode: 'plain-secret-2' },
    ];
    const updates = [];
    const logs = [];
    const fakeModel = {
      find() {
        return {
          select() {
            return {
              lean: async () => rows,
            };
          },
        };
      },
      async updateOne(filter, update) {
        updates.push({ filter, update });
      },
    };

    const drySummary = await migratePasscodes({
      dryRun: true,
      Competition: fakeModel,
      log: (...args) => logs.push(args.join(' ')),
    });
    assert.equal(drySummary.dryRun, true);
    assert.equal(drySummary.foundLegacyCount, 2);
    assert.equal(drySummary.wouldMigrateCount, 2);
    assert.equal(drySummary.migratedCount, 0);
    assert.equal(updates.length, 0);

    const applySummary = await migratePasscodes({
      dryRun: false,
      Competition: fakeModel,
      log: (...args) => logs.push(args.join(' ')),
    });
    assert.equal(applySummary.migratedCount, 2);
    assert.equal(updates.length, 2);
    for (const u of updates) {
      assert.ok(u.update.$set.passcode.startsWith('scrypt$'));
    }
    const combinedLogs = logs.join('\n');
    assert.equal(combinedLogs.includes('plain-secret-1'), false);
    assert.equal(combinedLogs.includes('plain-secret-2'), false);
  });

  await t.test('competition join route attaches competitionJoinLimiter and enforces 5 attempts per user+competition', async () => {
    const joinLayer = competitionRoutes.stack.find(
      (layer) => layer.route?.path === '/:id/join' && layer.route?.methods?.post
    );
    assert.ok(joinLayer, 'POST /:id/join route should exist');
    const handles = joinLayer.route.stack.map((s) => s.handle);
    assert.ok(handles.includes(competitionJoinLimiter), 'POST /:id/join must use competitionJoinLimiter');

    const testApp = express();
    const limiter = createCompetitionJoinLimiter({ skip: () => false });
    testApp.post(
      '/competitions/:id/join',
      (req, _res, next) => {
        req.user = { _id: req.headers['x-test-user'] || 'user-a' };
        next();
      },
      limiter,
      (_req, res) => res.status(200).json({ ok: true })
    );

    const server = http.createServer(testApp);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();

    try {
      const hitJoin = (compId, userId) =>
        fetch(`http://127.0.0.1:${port}/competitions/${compId}/join`, {
          method: 'POST',
          headers: { 'x-test-user': userId },
        });

      for (let i = 0; i < 5; i += 1) {
        const res = await hitJoin('comp-1', 'user-a');
        assert.equal(res.status, 200);
      }

      const blocked = await hitJoin('comp-1', 'user-a');
      assert.equal(blocked.status, 429);
      const blockedBody = await blocked.json();
      assert.equal(blockedBody.error?.code, 'RATE_LIMIT_EXCEEDED');

      // Different competition or different user still gets a fresh bucket
      const otherComp = await hitJoin('comp-2', 'user-a');
      assert.equal(otherComp.status, 200);
      const otherUser = await hitJoin('comp-1', 'user-b');
      assert.equal(otherUser.status, 200);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
