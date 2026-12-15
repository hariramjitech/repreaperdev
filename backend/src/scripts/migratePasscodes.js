const mongoose = require('mongoose');
const config = require('../config/env');
const { CompetitionModel } = require('../models/competition.model');
const { hashPasscode } = require('../utils/passcode');

async function migratePasscodes({
  dryRun = false,
  Competition = CompetitionModel,
  hashFn = hashPasscode,
  log = console.log,
} = {}) {
  const legacyCompetitions = await Competition.find({
    passcode: { $type: 'string', $ne: '', $not: /^scrypt\$/ },
  })
    .select('_id passcode')
    .lean();

  let migratedCount = 0;
  for (const comp of legacyCompetitions) {
    if (!comp.passcode || String(comp.passcode).startsWith('scrypt$')) continue;
    if (!dryRun) {
      const hashed = await hashFn(comp.passcode);
      await Competition.updateOne({ _id: comp._id }, { $set: { passcode: hashed } });
    }
    migratedCount += 1;
  }

  const summary = {
    dryRun: Boolean(dryRun),
    foundLegacyCount: legacyCompetitions.length,
    migratedCount: dryRun ? 0 : migratedCount,
    wouldMigrateCount: dryRun ? migratedCount : 0,
  };
  log('[PasscodeMigration]', JSON.stringify(summary));
  return summary;
}

if (require.main === module) {
  const dryRun = process.argv.includes('--dry-run');
  (async () => {
    if (!config.MONGODB_URI) {
      throw new Error('MONGODB_URI environment variable is missing.');
    }
    await mongoose.connect(config.MONGODB_URI);
    await migratePasscodes({ dryRun });
  })()
    .catch((err) => {
      console.error('[PasscodeMigration] Failed:', err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect().catch(() => {});
    });
}

module.exports = { migratePasscodes };
