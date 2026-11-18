const seedExercises = require('./seedExercises');

async function seedAllCatalogs() {
  await seedExercises();
}

if (require.main === module) {
  seedAllCatalogs().catch((error) => {
    console.error('Catalogue import failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = seedAllCatalogs;
