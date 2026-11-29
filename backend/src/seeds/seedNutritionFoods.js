const { NutritionFoodModel } = require('../models/nutritionFood.model');
const foodsData = require('./fixtures/foods.seed.json');
const { connectDatabase } = require('../config/database');
const mongoose = require('mongoose');

async function seedNutritionFoods() {
  console.log('🌱 [Seed] Seeding nutrition foods catalogue into MongoDB...');
  if (mongoose.connection.readyState !== 1) {
    await connectDatabase();
  }

  let inserted = 0;
  let updated = 0;

  for (const food of foodsData) {
    const res = await NutritionFoodModel.findOneAndUpdate(
      { slug: food.slug },
      { $set: food },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (res.isNew) inserted++;
    else updated++;
  }

  console.log(`✅ [Seed] Nutrition foods processed: ${foodsData.length} total items.`);
}

if (require.main === module) {
  seedNutritionFoods()
    .then(() => {
      console.log('🌱 [Seed] Nutrition foods seed completed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ [Seed] Nutrition foods seeding failed:', err.message);
      process.exit(1);
    });
}

module.exports = seedNutritionFoods;
