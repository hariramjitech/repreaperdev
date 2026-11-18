const seedExercises = require('./seedExercises');
const seedFoods = require('./seedFoods');

async function seedAllCatalogs() {
  console.log('⚡ [Seed] Initializing complete catalog seed (Exercises & Foods)...');
  await seedExercises();
  await seedFoods();
  console.log('✅ [Seed] All catalogs seeded successfully into MongoDB.');
}

if (require.main === module) {
  seedAllCatalogs().catch((error) => {
    console.error('Catalogue import failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = seedAllCatalogs;
