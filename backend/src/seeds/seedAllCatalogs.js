const seedExercises = require('./seedExercises');
const seedFoods = require('./seedFoods');

async function seedAllCatalogs() {
  await seedExercises();
  await seedFoods();
}

if (require.main === module) {
  seedAllCatalogs().catch((error) => {
    console.error('Catalogue import failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = seedAllCatalogs;
