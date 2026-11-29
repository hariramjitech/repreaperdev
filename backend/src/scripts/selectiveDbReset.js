const mongoose = require('mongoose');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { purgeAllUsers } = require('../services/userDeletion.service');

function parseArgs(argv) {
  const args = new Set(argv.slice(2));
  return {
    includeAdmins: args.has('--include-admins'),
    skipClerk: args.has('--skip-clerk'),
    dryRun: args.has('--dry-run'),
    confirmed: args.has('--yes') || args.has('--confirm') || !args.has('--dry-run'),
  };
}

async function main() {
  const opts = parseArgs(process.argv);

  await connectDatabase();
  try {
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database did not reach connected state.');
    }

    const summary = await purgeAllUsers({
      includeAdmins: opts.includeAdmins,
      deleteClerk: !opts.skipClerk,
      dryRun: opts.dryRun,
    });

    console.log('\n[Selective DB Reset Summary]');
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  main()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Selective DB Reset Failed]:', err);
      process.exit(1);
    });
}

module.exports = { main, parseArgs };
