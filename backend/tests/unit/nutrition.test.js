const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { NutritionFoodModel } = require('../../src/models/nutritionFood.model');
const { NutritionLogModel } = require('../../src/models/nutritionLog.model');
const {
  calculateNutritionRecommendation,
} = require('../../src/services/nutrition.service');
const {
  dailyQuerySchema,
  createEntrySchema,
  updateEntrySchema,
  updateTargetsSchema,
  createFoodSchema,
  updateFoodSchema,
  historyQuerySchema,
  copyDaySchema,
} = require('../../src/validators/nutrition.validator');

describe('Nutrition data and recommendations', () => {
  test('nutrition food records require serving-level values and valid categories', async () => {
    const food = new NutritionFoodModel({
      slug: 'masala-dosa',
      name: 'Masala Dosa',
      portion: '1 medium dosa',
      calories: 220,
      protein: 5,
      carbs: 35,
      fat: 7,
      category: 'MEALS',
      cuisine: 'Indian',
    });
    await assert.doesNotReject(() => food.validate());
    const invalidFood = new NutritionFoodModel({
      slug: 'invalid-food',
      name: 'Invalid Food',
      portion: '1 serving',
      calories: 100,
      protein: 5,
      carbs: 10,
      fat: 2,
      category: 'INVALID',
    });
    await assert.rejects(invalidFood.validate(), (error) => Boolean(error.errors.category));
  });

  test('catalogue and daily logs have database uniqueness constraints', () => {
    const foodUniqueIndex = NutritionFoodModel.schema.indexes().find(([, options]) => options.unique);
    assert.deepEqual(foodUniqueIndex[0], { slug: 1 });

    const dailyIndex = NutritionLogModel.schema.indexes().find(([, options]) => options.unique);
    assert.deepEqual(dailyIndex[0], { userId: 1, dateKey: 1 });
  });

  test('recommendation uses profile metrics when available and weight-based fallback otherwise', () => {
    const fullProfile = calculateNutritionRecommendation({
      weight: 70,
      height: 175,
      age: 30,
      gender: 'MALE',
      activityLevel: 'MODERATE',
    });
    assert.equal(fullProfile.estimateMethod, 'MIFFLIN_ST_JEOR');
    assert.equal(fullProfile.calories, 2550);
    assert.equal(fullProfile.protein, 126);
    assert.equal(fullProfile.weightKg, 70);

    const weightOnly = calculateNutritionRecommendation({ weight: 70 });
    assert.equal(weightOnly.estimateMethod, 'WEIGHT_BASED');
    assert.equal(weightOnly.calories, 2600);
    assert.equal(calculateNutritionRecommendation({ weight: 55, age: 16 }), null);
    assert.equal(calculateNutritionRecommendation({ weight: 55 }, true), null);
    assert.equal(calculateNutritionRecommendation({}), null);
  });

  test('nutrition endpoints reject invalid dates and require one food input type', () => {
    assert.equal(dailyQuerySchema.safeParse({ query: { date: '2026-02-30' } }).success, false);
    assert.equal(dailyQuerySchema.safeParse({ query: { date: '2026-11-17' } }).success, true);
    assert.equal(createEntrySchema.safeParse({
      body: { dateKey: '2026-11-17', phase: 'MIDDAY' },
    }).success, false);
    assert.equal(createEntrySchema.safeParse({
      body: { dateKey: '2026-11-17', phase: 'MIDDAY', foodId: 'roti', quantity: 1.5 },
    }).success, true);
    assert.equal(createEntrySchema.safeParse({
      body: {
        dateKey: '2026-11-17',
        phase: 'DAWN',
        foodId: 'cheddar',
        quantity: 2,
        measureUnit: 'GRAMS',
        measureAmount: 100,
      },
    }).success, true);
    assert.equal(updateEntrySchema.safeParse({
      params: { entryId: '0123456789abcdef01234567' },
      body: { dateKey: '2026-11-17', quantity: 0.5, measureUnit: 'GRAMS', measureAmount: 25 },
    }).success, true);
    assert.equal(updateEntrySchema.safeParse({
      params: { entryId: '0123456789abcdef01234567' },
      body: { dateKey: '2026-11-17' },
    }).success, false);
    assert.equal(updateTargetsSchema.safeParse({
      body: {
        dateKey: '2026-11-17',
        targets: { calories: 2200, protein: 130, carbs: 280, fat: 70, waterMl: 3000 },
      },
    }).success, true);
    assert.equal(historyQuerySchema.safeParse({ query: { days: 14 } }).success, true);
    assert.equal(copyDaySchema.safeParse({
      body: { fromDateKey: '2026-11-16', toDateKey: '2026-11-17' },
    }).success, true);
  });

  test('admin food endpoints validate editable catalogue fields', () => {
    const food = {
      name: 'Masala Dosa',
      portion: '1 medium dosa',
      calories: 220,
      protein: 5,
      carbs: 35,
      fat: 7,
      category: 'MEALS',
      cuisine: 'Indian',
    };
    assert.equal(createFoodSchema.safeParse({ body: food }).success, true);
    assert.equal(createFoodSchema.safeParse({
      body: { ...food, category: 'CUSTOM' },
    }).success, false);
    assert.equal(updateFoodSchema.safeParse({
      params: { foodId: '0123456789abcdef01234567' },
      body: { protein: 8, isPublished: false },
    }).success, true);
  });

  test('indian food catalogue seed contains 500+ unique validated items with proper nutrition charts', async (t) => {
    const fs = require('node:fs');
    const path = require('node:path');
    const seedPath = path.join(__dirname, '../../src/seeds/fixtures/foods.seed.json');
    if (!fs.existsSync(seedPath)) {
      t.skip('Seed fixture file not present');
      return;
    }
    const foodsSeed = require(seedPath);
    const indianFoods = foodsSeed.filter((food) => food.cuisine === 'Indian');
    assert.ok(indianFoods.length >= 500, `Expected at least 500 items, got ${indianFoods.length}`);

    const seenSlugs = new Set();
    const { NutritionFoodCategories } = require('../../src/models/nutritionFood.model');

      for (const food of indianFoods) {
        assert.ok(food.slug, `Food ${food.name} must have a slug`);
        assert.equal(seenSlugs.has(food.slug), false, `Duplicate slug found: ${food.slug}`);
        seenSlugs.add(food.slug);

        assert.ok(food.name && food.name.trim().length > 0, 'Food must have a non-empty name');
        assert.ok(food.portion && food.portion.trim().length > 0, 'Food must have a non-empty portion');
        assert.ok(typeof food.calories === 'number' && food.calories >= 0, `Invalid calories for ${food.name}`);
        assert.ok(typeof food.protein === 'number' && food.protein >= 0, `Invalid protein for ${food.name}`);
        assert.ok(typeof food.carbs === 'number' && food.carbs >= 0, `Invalid carbs for ${food.name}`);
        assert.ok(typeof food.fat === 'number' && food.fat >= 0, `Invalid fat for ${food.name}`);
        assert.ok(NutritionFoodCategories.includes(food.category), `Invalid category ${food.category} for ${food.name}`);
        assert.equal(food.cuisine, 'Indian');
        assert.equal(food.isPublished, true);

        const model = new NutritionFoodModel(food);
        await assert.doesNotReject(() => model.validate());
      }
    });
});
