const seedExercises = require('./seedExercises');
const seedFoods = require('./seedFoods');

async function seedAllCatalogs() {
  console.log('[Seed] Initializing catalog seed (exercises and foods)...');
  await seedExercises();
  await seedFoods();
  console.log('[Seed] All catalogs seeded successfully.');
}

if (require.main === module) {
  seedAllCatalogs().catch((error) => {
    console.error('Catalogue import failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = seedAllCatalogs;
