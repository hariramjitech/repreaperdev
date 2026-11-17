const { ExerciseModel } = require('../models/exercise.model');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { ensureExercisesSeeded } = require('../services/exercise.service');
const curatedExercises = require('./exercises.seed.data');
const sourcedExercises = require('./exercises.seed.sourced');

async function seedExerciseCatalog() {
  await connectDatabase();

  try {
    await ensureExercisesSeeded();
    const publishedCount = await ExerciseModel.countDocuments({ isPublished: { $ne: false } });
    const seedCount = curatedExercises.length + sourcedExercises.length;

    if (publishedCount < seedCount) {
      throw new Error(`Exercise catalog seed incomplete: expected at least ${seedCount} published records, found ${publishedCount}.`);
    }

    console.log(`✅ Exercise catalog ready: ${publishedCount} published database records (${seedCount} bundled seed records).`);
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  seedExerciseCatalog().catch((error) => {
    console.error('❌ Exercise catalog seed failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = seedExerciseCatalog;
