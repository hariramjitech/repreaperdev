const { NutritionFoodModel } = require('../models/nutritionFood.model');
const foodsData = require('./fixtures/foods.seed.json');
const { connectDatabase, disconnectDatabase } = require('../config/database');

async function seedFoods({ closeConnection = true } = {}) {
  console.log(`🌱 [Seed] Seeding ${foodsData.length} Indian nutrition food items into MongoDB...`);
  await connectDatabase();

  const operations = foodsData.map((food) => ({
    updateOne: {
      filter: { slug: food.slug },
      update: { $set: food },
      upsert: true,
    },
  }));

  const result = await NutritionFoodModel.bulkWrite(operations, { ordered: false });
  console.log(
    `✅ [Seed] Nutrition foods processed. Upserted: ${result.upsertedCount}, Modified: ${result.modifiedCount}, Matched: ${result.matchedCount}`
  );

  const totalInDb = await NutritionFoodModel.countDocuments();
  console.log(`📊 [Seed] Total foods in database: ${totalInDb}`);

  if (closeConnection) {
    await disconnectDatabase();
  }

  return {
    processed: foodsData.length,
    upserted: result.upsertedCount,
    modified: result.modifiedCount,
    totalInDb,
  };
}

if (require.main === module) {
  seedFoods()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ [Seed Error]:', err);
      process.exit(1);
    });
}

module.exports = seedFoods;
