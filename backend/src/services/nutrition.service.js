const mongoose = require('mongoose');
const { NutritionFoodModel } = require('../models/nutritionFood.model');
const { NutritionLogModel } = require('../models/nutritionLog.model');
const { NutritionSettingsModel } = require('../models/nutritionSettings.model');
const { ProfileModel } = require('../models/profile.model');
const { UserModel } = require('../models/user.model');
const { getLocalDateKey } = require('./progression.service');
const geminiService = require('./gemini.service');
const cache = require('../utils/cache');
const ApiError = require('../utils/ApiError');

const FOOD_STOP_WORDS = new Set([
  'normal', 'plain', 'simple', 'regular', 'basic', 'classic', 'standard', 'ordinary',
  'homemade', 'home', 'made', 'dish', 'food', 'meal', 'item', 'recipe', 'healthy',
  'small', 'medium', 'large', 'plate', 'bowl', 'cup', 'piece', 'pieces', 'serving',
  'one', 'two', 'some', 'with', 'and', 'for', 'the', 'a', 'an', 'in', 'of',
]);

const FOOD_SYNONYMS = {
  dosa: ['dosa', 'dosai', 'dhosa', 'roast', 'pesarattu', 'adai', 'uttapam'],
  dosai: ['dosa'],
  dhosa: ['dosa'],
  idly: ['idli'],
  idli: ['idli', 'thatte', 'sambar'],
  dhal: ['dal', 'lentil', 'sambar'],
  daal: ['dal', 'lentil'],
  dal: ['dal', 'dhal', 'lentil', 'tadka', 'makhani', 'moong', 'masoor', 'toor'],
  chapathi: ['roti', 'chapati', 'phulka'],
  chapati: ['roti', 'chapati', 'phulka'],
  roti: ['roti', 'chapati', 'phulka', 'bhakri'],
  parota: ['paratha', 'parotta'],
  parotta: ['paratha', 'parotta'],
  curd: ['curd', 'dahi', 'yogurt', 'raita'],
  dahi: ['dahi', 'curd', 'yogurt', 'raita'],
  yogurt: ['yogurt', 'curd', 'dahi'],
  chawal: ['rice', 'pulao', 'biryani', 'khichdi'],
  rice: ['rice', 'pulao', 'biryani', 'jeera', 'khichdi'],
  anda: ['egg', 'omelette', 'bhurji'],
  egg: ['egg', 'omelette', 'bhurji'],
  omlette: ['omelette', 'egg'],
  omlet: ['omelette', 'egg'],
  murgh: ['chicken'],
  chicken: ['chicken', 'tandoori', 'tikka', 'breast', 'curry'],
  paneer: ['paneer', 'cottage cheese'],
  sabzi: ['curry', 'bhaji', 'masala', 'sabzi'],
  subzi: ['curry', 'bhaji', 'masala', 'sabzi'],
  chai: ['tea', 'chai'],
  whey: ['whey', 'protein', 'shake'],
  shake: ['shake', 'smoothie', 'protein'],
};

function scoreFoodCandidates(foods, query) {
  const rawTokens = String(query || '')
    .toLowerCase()
    .split(/[\s,+/&_-]+/)
    .filter(Boolean);
  const meaningfulTokens = rawTokens.filter((t) => !FOOD_STOP_WORDS.has(t));
  const activeTokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;
  const wantsPlain = rawTokens.some((t) =>
    ['normal', 'plain', 'simple', 'regular', 'basic', 'classic', 'standard'].includes(t)
  );

  const scored = [];
  for (const food of foods) {
    const nameLower = (food.name || '').toLowerCase();
    const catLower = (food.category || '').toLowerCase();
    const cuisineLower = (food.cuisine || '').toLowerCase();
    let score = 0;

    for (const token of activeTokens) {
      const syns = FOOD_SYNONYMS[token] || [token];
      if (nameLower.includes(token)) {
        score += 30;
        if (new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(nameLower)) {
          score += 15;
        }
      } else {
        for (const s of syns) {
          if (nameLower.includes(s)) {
            score += 18;
            break;
          }
        }
      }
      if (catLower.includes(token) || cuisineLower.includes(token)) {
        score += 8;
      }
    }

    if (score > 0 && wantsPlain) {
      if (/\b(plain|classic|paper|roast|set|neer|steamed|boiled|simple|basic)\b/i.test(nameLower)) {
        score += 12;
      }
      if (/\b(cheese|keema|mutton|chilli|schezwan|loaded|fried)\b/i.test(nameLower)) {
        score -= 5;
      }
    }

    if (score > 0) {
      scored.push({ food, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || (a.food.name || '').localeCompare(b.food.name || ''));
  return scored.map((s) => s.food);
}

function ensureNutritionDatabaseAvailable() {
  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Nutrition catalogue is currently unavailable. Please try again shortly.');
  }
}

async function listFoods({ search, category, limit } = {}) {
  ensureNutritionDatabaseAvailable();
  const filter = { isPublished: true };
  if (category && category !== 'ALL') filter.category = category;
  if (search) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { category: { $regex: escaped, $options: 'i' } },
      { cuisine: { $regex: escaped, $options: 'i' } },
      { portion: { $regex: escaped, $options: 'i' } },
    ];
  }
  let query = NutritionFoodModel.find(filter).sort({ cuisine: 1, name: 1 });
  if (limit) {
    query = query.limit(Math.min(500, Math.max(1, Number(limit))));
  }
  const direct = await query.lean();

  if (direct.length === 0 && search && search.trim().length >= 2) {
    const baseFilter = { isPublished: true };
    if (category && category !== 'ALL') baseFilter.category = category;
    const allPublished = await NutritionFoodModel.find(baseFilter).lean();
    const scored = scoreFoodCandidates(allPublished, search);
    const take = limit ? Math.min(500, Math.max(1, Number(limit))) : 40;
    return scored.slice(0, take);
  }

  return direct;
}

async function smartSearchFoods(query, { category = 'ALL', limit = 15 } = {}) {
  if (typeof query !== 'string' || !query.trim()) {
    return { foods: [], query: '', total: 0, interpretedBy: 'EMPTY' };
  }

  ensureNutritionDatabaseAvailable();
  const cleanQuery = query.trim();
  const safeLimit = Math.min(30, Math.max(1, Number(limit) || 15));
  const cacheKey = `food:smart:${category}:${cleanQuery.toLowerCase()}:${safeLimit}`;
  const cached = await cache.getJson(cacheKey);
  if (cached) return cached;

  const baseFilter = { isPublished: true };
  if (category && category !== 'ALL') baseFilter.category = category;
  const allFoods = await NutritionFoodModel.find(baseFilter).lean();

  if (!allFoods.length) {
    return { foods: [], query: cleanQuery, total: 0, interpretedBy: 'EMPTY_CATALOGUE' };
  }

  let candidates = scoreFoodCandidates(allFoods, cleanQuery);
  if (candidates.length === 0) {
    // Fallback diverse slice so Gemini can still suggest closest related foods from DB
    candidates = allFoods.slice(0, 40);
  }

  const aiRes = await geminiService.smartSearchFoods({
    query: cleanQuery,
    candidateFoods: candidates.slice(0, 40),
    limit: safeLimit,
  });

  const byLowerName = new Map(allFoods.map((f) => [(f.name || '').toLowerCase(), f]));
  const selected = [];
  const seen = new Set();

  for (const name of aiRes?.names || []) {
    const doc = byLowerName.get(name.toLowerCase());
    if (doc && !seen.has(String(doc._id))) {
      selected.push({ ...doc, aiMatched: true });
      seen.add(String(doc._id));
    }
  }

  for (const cand of candidates) {
    if (selected.length >= safeLimit) break;
    if (!seen.has(String(cand._id))) {
      selected.push({ ...cand, aiMatched: true });
      seen.add(String(cand._id));
    }
  }

  const result = {
    foods: selected,
    query: cleanQuery,
    total: selected.length,
    interpretedBy: aiRes?.interpretedBy || 'HEURISTIC_AI',
  };
  await cache.setJson(cacheKey, result, 300);
  return result;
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
    const created = await NutritionFoodModel.create({
      ...data,
      slug: data.slug || makeFoodSlug(data.name),
      cuisine: data.cuisine || 'General',
    });
    await cache.delByPrefix('food:smart:');
    return created;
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
  await cache.delByPrefix('food:smart:');
  return food;
}

async function archiveFood(foodId) {
  ensureNutritionDatabaseAvailable();
  const food = await NutritionFoodModel.findById(foodId);
  if (!food) throw ApiError.notFound('Food was not found in the nutrition catalogue.');
  food.isPublished = false;
  await food.save();
  await cache.delByPrefix('food:smart:');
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

function applyProfileTargetOverrides(baseTarget, profile) {
  if (!baseTarget) return null;
  const profileCalorieTarget = Number(profile?.dailyCalorieTarget);
  const profileWaterTarget = Number(profile?.dailyWaterTargetLiters);
  return {
    ...baseTarget,
    ...(profileCalorieTarget > 0
      ? {
          calories: profileCalorieTarget,
          carbs: Math.max(
            0,
            Math.round((profileCalorieTarget - (baseTarget.protein || 0) * 4 - (baseTarget.fat || 0) * 9) / 4)
          ),
        }
      : {}),
    ...(profileWaterTarget > 0
      ? { waterMl: Math.round(profileWaterTarget * 1000) }
      : {}),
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
  const defaultTargets = applyProfileTargetOverrides(recommendation, profile);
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
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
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
    measureUnit: data.measureUnit || 'COUNT',
    measureAmount: data.measureAmount ?? quantity,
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

async function updateEntry(userId, dateKey, entryId, updates = {}) {
  const log = await NutritionLogModel.findOne({ userId, dateKey });
  if (!log) throw ApiError.notFound('Nutrition entry was not found.');
  const entry = log.entries.id(entryId);
  if (!entry) throw ApiError.notFound('Nutrition entry was not found.');

  const prevQuantity = Number(entry.quantity) || 1;
  const nextQuantity = updates.quantity !== undefined ? Number(updates.quantity) : prevQuantity;
  const roundOne = (value) => Math.round(Number(value) * 10) / 10;

  if (updates.phase !== undefined) entry.phase = updates.phase;
  if (updates.name !== undefined) entry.name = updates.name;
  if (updates.portion !== undefined) entry.portion = updates.portion;
  if (updates.measureUnit !== undefined) entry.measureUnit = updates.measureUnit;
  if (updates.measureAmount !== undefined) {
    entry.measureAmount = updates.measureAmount;
  } else if (updates.quantity !== undefined && entry.measureUnit !== 'GRAMS') {
    entry.measureAmount = nextQuantity;
  }

  const hasExplicitMacros =
    updates.calories !== undefined ||
    updates.protein !== undefined ||
    updates.carbs !== undefined ||
    updates.fat !== undefined;

  if (hasExplicitMacros) {
    if (updates.calories !== undefined) entry.calories = roundOne(updates.calories);
    if (updates.protein !== undefined) entry.protein = roundOne(updates.protein);
    if (updates.carbs !== undefined) entry.carbs = roundOne(updates.carbs);
    if (updates.fat !== undefined) entry.fat = roundOne(updates.fat);
    if (updates.quantity !== undefined) entry.quantity = nextQuantity;
  } else if (updates.quantity !== undefined && nextQuantity !== prevQuantity) {
    let baseFood = null;
    if (entry.foodId && mongoose.connection.readyState === 1) {
      baseFood = await NutritionFoodModel.findById(entry.foodId).lean();
    }
    if (baseFood) {
      entry.calories = roundOne(baseFood.calories * nextQuantity);
      entry.protein = roundOne(baseFood.protein * nextQuantity);
      entry.carbs = roundOne(baseFood.carbs * nextQuantity);
      entry.fat = roundOne(baseFood.fat * nextQuantity);
      if (updates.portion === undefined) entry.portion = baseFood.portion;
    } else {
      const ratio = nextQuantity / prevQuantity;
      entry.calories = roundOne((Number(entry.calories) || 0) * ratio);
      entry.protein = roundOne((Number(entry.protein) || 0) * ratio);
      entry.carbs = roundOne((Number(entry.carbs) || 0) * ratio);
      entry.fat = roundOne((Number(entry.fat) || 0) * ratio);
    }
    entry.quantity = nextQuantity;
  }

  await log.save();
  return getDailyLog(userId, dateKey);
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
      { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ),
  ]);
  return getDailyLog(userId, dateKey);
}

async function getNutritionHistory(userId, days = 14, clientTimezone = null) {
  const limitDays = Math.min(90, Math.max(1, Number(days) || 14));

  const [user, profile, savedSettings] = await Promise.all([
    UserModel.findById(userId).select('isMinor').lean(),
    ProfileModel.findOne({ userId }).select('timezone weight height age gender activityLevel dailyCalorieTarget dailyWaterTargetLiters').lean(),
    NutritionSettingsModel.findOne({ userId }).lean(),
  ]);

  const timezone = profile?.timezone || clientTimezone || 'UTC';
  const todayKey = getLocalDateKey(new Date(), timezone);
  const [y, m, d] = todayKey.split('-').map(Number);

  const dateKeys = [];
  for (let i = 0; i < limitDays; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d - i, 12, 0, 0));
    dateKeys.push(dt.toISOString().slice(0, 10));
  }

  const endDateKey = dateKeys[0];
  const startDateKey = dateKeys[dateKeys.length - 1];

  const logs = await NutritionLogModel.find({
    userId,
    dateKey: { $gte: startDateKey, $lte: endDateKey },
  }).sort({ dateKey: -1 }).lean();

  const isMinor = Boolean(user?.isMinor || (Number(profile?.age) > 0 && Number(profile.age) < 18));
  const defaultRecommendation = calculateNutritionRecommendation(profile || {}, isMinor);
  const fallbackTargets = isMinor
    ? null
    : { calories: 2000, protein: 120, carbs: 250, fat: 65, waterMl: 2500 };
  const baseTarget = savedSettings?.targets || applyProfileTargetOverrides(defaultRecommendation || fallbackTargets, profile);

  const logMap = new Map();
  logs.forEach((l) => logMap.set(l.dateKey, l));

  const history = [];
  for (const key of dateKeys) {
    const existingLog = logMap.get(key);

    let totalCalories = 0;
    let totalProtein = 0;
    let totalCarbs = 0;
    let totalFat = 0;

    if (existingLog && Array.isArray(existingLog.entries)) {
      existingLog.entries.forEach((e) => {
        totalCalories += Number(e.calories) || 0;
        totalProtein += Number(e.protein) || 0;
        totalCarbs += Number(e.carbs) || 0;
        totalFat += Number(e.fat) || 0;
      });
    }

    const dayTargets = existingLog?.targets || baseTarget;
    history.push({
      dateKey: key,
      hasEntries: Boolean(existingLog && existingLog.entries?.length > 0),
      entriesCount: existingLog?.entries?.length || 0,
      totalCalories: Math.round(totalCalories),
      totalProtein: Math.round(totalProtein * 10) / 10,
      totalCarbs: Math.round(totalCarbs * 10) / 10,
      totalFat: Math.round(totalFat * 10) / 10,
      waterConsumedMl: existingLog?.waterConsumedMl || 0,
      targetCalories: dayTargets?.calories || 2000,
      targetProtein: dayTargets?.protein || 120,
      targetWaterMl: dayTargets?.waterMl || 2500,
      entries: (existingLog?.entries || []).map((e) => ({
        _id: e._id,
        foodId: e.foodId || null,
        name: e.name,
        portion: e.portion,
        quantity: e.quantity || 1,
        measureUnit: e.measureUnit || 'COUNT',
        measureAmount: e.measureAmount ?? e.quantity ?? 1,
        calories: e.calories,
        protein: e.protein,
        carbs: e.carbs,
        fat: e.fat,
        category: e.category,
        phase: e.phase,
      })),
    });
  }

  const trackedDays = history.filter((h) => h.hasEntries);

  return {
    history,
    summary: {
      daysTracked: trackedDays.length,
      averageCalories: trackedDays.length > 0
        ? Math.round(trackedDays.reduce((sum, h) => sum + h.totalCalories, 0) / trackedDays.length)
        : 0,
      averageProtein: trackedDays.length > 0
        ? Math.round(trackedDays.reduce((sum, h) => sum + h.totalProtein, 0) / trackedDays.length)
        : 0,
    },
  };
}

async function copyDayEntries(userId, fromDateKey, toDateKey, phase = null) {
  const sourceLog = await NutritionLogModel.findOne({ userId, dateKey: fromDateKey });
  if (!sourceLog || !Array.isArray(sourceLog.entries) || sourceLog.entries.length === 0) {
    throw ApiError.notFound(`No food entries were logged for ${fromDateKey} to copy.`);
  }

  const entriesToCopy = phase
    ? sourceLog.entries.filter((e) => e.phase === phase)
    : sourceLog.entries;

  if (entriesToCopy.length === 0) {
    throw ApiError.notFound(`No entries found in ${phase} phase on ${fromDateKey}.`);
  }

  const targetLog = await getOrCreateLog(userId, toDateKey);
  entriesToCopy.forEach((e) => {
    targetLog.entries.push({
      foodId: e.foodId || null,
      name: e.name,
      portion: e.portion,
      quantity: e.quantity || 1,
      measureUnit: e.measureUnit || 'COUNT',
      measureAmount: e.measureAmount ?? e.quantity ?? 1,
      calories: e.calories,
      protein: e.protein,
      carbs: e.carbs,
      fat: e.fat,
      category: e.category,
      phase: e.phase,
    });
  });

  await targetLog.save();
  return getDailyLog(userId, toDateKey);
}

module.exports = {
  listFoods,
  smartSearchFoods,
  scoreFoodCandidates,
  listAdminFoods,
  createFood,
  updateFood,
  archiveFood,
  calculateNutritionRecommendation,
  getDailyLog,
  getNutritionHistory,
  copyDayEntries,
  addEntry,
  updateEntry,
  removeEntry,
  clearDailyEntries,
  updateWater,
  updateTargets,
};
