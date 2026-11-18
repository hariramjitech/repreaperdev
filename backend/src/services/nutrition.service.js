const mongoose = require('mongoose');
const { NutritionFoodModel } = require('../models/nutritionFood.model');
const { NutritionLogModel } = require('../models/nutritionLog.model');
const { NutritionSettingsModel } = require('../models/nutritionSettings.model');
const { ProfileModel } = require('../models/profile.model');
const { UserModel } = require('../models/user.model');
const ApiError = require('../utils/ApiError');

function ensureNutritionDatabaseAvailable() {
  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Nutrition catalogue is currently unavailable. Please try again shortly.');
  }
}

async function listFoods({ search, category } = {}) {
  ensureNutritionDatabaseAvailable();
  const filter = { isPublished: true };
  if (category) filter.category = category;
  if (search) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { category: { $regex: escaped, $options: 'i' } },
      { cuisine: { $regex: escaped, $options: 'i' } },
      { portion: { $regex: escaped, $options: 'i' } },
    ];
  }
  return NutritionFoodModel.find(filter).sort({ cuisine: 1, name: 1 }).lean();
}

async function listAdminFoods({ search, category } = {}) {
  ensureNutritionDatabaseAvailable();
  const filter = {};
  if (category) filter.category = category;
  if (search) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { slug: { $regex: escaped, $options: 'i' } },
      { cuisine: { $regex: escaped, $options: 'i' } },
    ];
  }
  return NutritionFoodModel.find(filter).sort({ isPublished: -1, cuisine: 1, name: 1 }).lean();
}

function makeFoodSlug(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 130) || `food-${Date.now()}`;
}

async function createFood(data) {
  ensureNutritionDatabaseAvailable();
  try {
    return await NutritionFoodModel.create({
      ...data,
      slug: data.slug || makeFoodSlug(data.name),
      cuisine: data.cuisine || 'General',
    });
  } catch (error) {
    if (error.code === 11000) {
      throw ApiError.conflict('A food with this catalogue slug already exists.');
    }
    throw error;
  }
}

async function updateFood(foodId, updates) {
  ensureNutritionDatabaseAvailable();
  const food = await NutritionFoodModel.findById(foodId);
  if (!food) throw ApiError.notFound('Food was not found in the nutrition catalogue.');
  Object.assign(food, updates);
  try {
    await food.save();
  } catch (error) {
    if (error.code === 11000) {
      throw ApiError.conflict('A food with this catalogue slug already exists.');
    }
    throw error;
  }
  return food;
}

async function archiveFood(foodId) {
  ensureNutritionDatabaseAvailable();
  const food = await NutritionFoodModel.findById(foodId);
  if (!food) throw ApiError.notFound('Food was not found in the nutrition catalogue.');
  food.isPublished = false;
  await food.save();
  return food;
}

function calculateNutritionRecommendation(profile = {}, isMinor = Boolean(profile.isMinor)) {
  const weightKg = Number(profile.weight);
  if (isMinor || (Number(profile.age) > 0 && Number(profile.age) < 18)) return null;
  if (!Number.isFinite(weightKg) || weightKg <= 0) return null;

  const activityFactors = {
    SEDENTARY: 1.2,
    LIGHT: 1.375,
    MODERATE: 1.55,
    VERY_ACTIVE: 1.725,
    EXTREME: 1.9,
  };
  const activityFactor = activityFactors[profile.activityLevel] || activityFactors.MODERATE;
  const heightCm = Number(profile.height);
  const age = Number(profile.age);
  let maintenanceCalories;
  let estimateMethod = 'WEIGHT_BASED';

  if (heightCm > 0 && age >= 10) {
    const sexAdjustment = profile.gender === 'MALE' ? 5 : profile.gender === 'FEMALE' ? -161 : -78;
    const restingCalories = 10 * weightKg + 6.25 * heightCm - 5 * age + sexAdjustment;
    maintenanceCalories = restingCalories * activityFactor;
    estimateMethod = 'MIFFLIN_ST_JEOR';
  } else {
    maintenanceCalories = weightKg * 24 * activityFactor;
  }

  const calories = Math.max(1000, Math.min(15000, Math.round(maintenanceCalories / 50) * 50));
  const protein = Math.round(weightKg * 1.8);
  const fat = Math.round(weightKg * 0.8);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));

  return {
    calories,
    protein,
    carbs,
    fat,
    weightKg,
    waterMl: Math.min(6000, Math.max(2000, Math.round(weightKg * 35 / 100) * 100)),
    estimateMethod,
    note: estimateMethod === 'MIFFLIN_ST_JEOR'
      ? 'Estimated from your profile and activity level. Actual needs vary.'
      : 'Weight-based estimate; add age and height to your profile for a more tailored estimate.',
  };
}

async function getDailyLog(userId, dateKey) {
  const [log, profile, user, savedSettings] = await Promise.all([
    NutritionLogModel.findOne({ userId, dateKey }).lean(),
    ProfileModel.findOne({ userId }).select('weight height age gender activityLevel dailyCalorieTarget dailyWaterTargetLiters').lean(),
    UserModel.findById(userId).select('isMinor').lean(),
    NutritionSettingsModel.findOne({ userId }).lean(),
  ]);
  const isMinor = Boolean(user?.isMinor || (Number(profile?.age) > 0 && Number(profile.age) < 18));
  const recommendation = calculateNutritionRecommendation(profile || {}, isMinor);
  const profileCalorieTarget = Number(profile?.dailyCalorieTarget);
  const defaultTargets = recommendation
    ? {
        ...recommendation,
        ...(profileCalorieTarget > 0
          ? {
              calories: profileCalorieTarget,
              carbs: Math.max(0, Math.round(
                (profileCalorieTarget - recommendation.protein * 4 - recommendation.fat * 9) / 4
              )),
            }
          : {}),
        ...(profile?.dailyWaterTargetLiters > 0
          ? { waterMl: Math.round(profile.dailyWaterTargetLiters * 1000) }
          : {}),
      }
    : null;
  return {
    dateKey,
    entries: log?.entries || [],
    waterConsumedMl: log?.waterConsumedMl || 0,
    targets: log?.targets || savedSettings?.targets || defaultTargets,
    recommendation,
    hasProfileWeight: Number(profile?.weight) > 0,
    isMinor,
  };
}

async function getOrCreateLog(userId, dateKey) {
  try {
    return await NutritionLogModel.findOneAndUpdate(
      { userId, dateKey },
      { $setOnInsert: { userId, dateKey } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    return NutritionLogModel.findOne({ userId, dateKey });
  }
}

async function addEntry(userId, data) {
  let food;
  if (data.foodId) {
    ensureNutritionDatabaseAvailable();
    food = await NutritionFoodModel.findOne({
      isPublished: true,
      $or: [{ slug: data.foodId }, ...(mongoose.isValidObjectId(data.foodId) ? [{ _id: data.foodId }] : [])],
    }).lean();
    if (!food) throw ApiError.notFound('Food was not found in the nutrition catalogue.');
  } else {
    food = {
      ...data.customFood,
      portion: data.customFood.portion || '1 serving',
      calories: data.customFood.calories ??
        Math.round(data.customFood.protein * 4 + data.customFood.carbs * 4 + data.customFood.fat * 9),
      category: 'CUSTOM',
    };
  }

  const quantity = data.quantity || 1;
  const round = (value) => Math.round(value * quantity * 10) / 10;
  const log = await getOrCreateLog(userId, data.dateKey);
  log.entries.push({
    foodId: food._id || null,
    name: food.name,
    portion: food.portion,
    quantity,
    calories: round(food.calories),
    protein: round(food.protein),
    carbs: round(food.carbs),
    fat: round(food.fat),
    category: food.category,
    phase: data.phase,
  });
  await log.save();
  return getDailyLog(userId, data.dateKey);
}

async function removeEntry(userId, dateKey, entryId) {
  const log = await NutritionLogModel.findOne({ userId, dateKey });
  if (!log) throw ApiError.notFound('Nutrition entry was not found.');
  const entry = log.entries.id(entryId);
  if (!entry) throw ApiError.notFound('Nutrition entry was not found.');
  entry.deleteOne();
  await log.save();
  return getDailyLog(userId, dateKey);
}

async function clearDailyEntries(userId, dateKey) {
  const log = await NutritionLogModel.findOne({ userId, dateKey });
  if (log) {
    log.entries = [];
    await log.save();
  }
  return getDailyLog(userId, dateKey);
}

async function updateWater(userId, dateKey, waterConsumedMl) {
  const log = await getOrCreateLog(userId, dateKey);
  log.waterConsumedMl = waterConsumedMl;
  await log.save();
  return getDailyLog(userId, dateKey);
}

async function updateTargets(userId, dateKey, targets) {
  await Promise.all([
    getOrCreateLog(userId, dateKey).then(async (log) => {
      log.targets = targets;
      await log.save();
    }),
    NutritionSettingsModel.findOneAndUpdate(
      { userId },
      { $set: { targets } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ),
  ]);
  return getDailyLog(userId, dateKey);
}

module.exports = {
  listFoods,
  listAdminFoods,
  createFood,
  updateFood,
  archiveFood,
  calculateNutritionRecommendation,
  getDailyLog,
  addEntry,
  removeEntry,
  clearDailyEntries,
  updateWater,
  updateTargets,
};
