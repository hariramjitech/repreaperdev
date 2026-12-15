const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const nutritionService = require('../services/nutrition.service');

const listFoods = asyncHandler(async (req, res) => {
  const foods = await nutritionService.listFoods(req.validated?.query || req.query);
  return ApiResponse.success(res, { foods }, 'Nutrition foods retrieved successfully');
});

const smartSearchFoods = asyncHandler(async (req, res) => {
  const vQuery = req.validated?.query || req.query || {};
  const vBody = req.validated?.body || req.body || {};
  const rawQuery = vQuery.q || vQuery.search || vBody.query || vBody.q || '';
  const query = typeof rawQuery === 'string' ? rawQuery : '';
  const category = vQuery.category || vBody.category || 'ALL';
  const cuisine = vQuery.cuisine || vBody.cuisine || 'ALL';
  const macroFocus = vQuery.macroFocus || vBody.macroFocus || 'ALL';
  const limit = vQuery.limit || vBody.limit || 15;
  const result = await nutritionService.smartSearchFoods(query, { category, cuisine, macroFocus, limit });
  return ApiResponse.success(res, result, 'Smart nutrition search completed');
});

const getFoodFilters = asyncHandler(async (_req, res) => {
  const filters = await nutritionService.getFoodFilters();
  return ApiResponse.success(res, filters, 'Food filters retrieved successfully');
});

const getNutritionManager = asyncHandler(async (req, res) => {
  const data = await nutritionService.getNutritionManager(req.user._id);
  return ApiResponse.success(res, data, 'Nutrition manager library retrieved');
});

const saveCustomFood = asyncHandler(async (req, res) => {
  const data = await nutritionService.saveCustomFood(req.user._id, req.validated?.body || req.body);
  return ApiResponse.created(res, data, 'Custom food saved to your library');
});

const deleteCustomFood = asyncHandler(async (req, res) => {
  const { itemId } = req.validated?.params || req.params;
  const data = await nutritionService.deleteCustomFood(req.user._id, itemId);
  return ApiResponse.success(res, data, 'Custom food removed from library');
});

const saveMealTemplate = asyncHandler(async (req, res) => {
  const data = await nutritionService.saveMealTemplate(req.user._id, req.validated?.body || req.body);
  return ApiResponse.created(res, data, 'Meal template saved');
});

const deleteMealTemplate = asyncHandler(async (req, res) => {
  const { templateId } = req.validated?.params || req.params;
  const data = await nutritionService.deleteMealTemplate(req.user._id, templateId);
  return ApiResponse.success(res, data, 'Meal template removed');
});

const logMealTemplate = asyncHandler(async (req, res) => {
  const { templateId } = req.validated?.params || req.params;
  const { dateKey, phase } = req.validated?.body || req.body;
  const daily = await nutritionService.logMealTemplate(req.user._id, templateId, { dateKey, phase });
  return ApiResponse.success(res, { daily }, 'Saved meal logged successfully');
});

const listAdminFoods = asyncHandler(async (req, res) => {
  const foods = await nutritionService.listAdminFoods(req.validated?.query || req.query);
  return ApiResponse.success(res, { foods }, 'Nutrition catalogue retrieved successfully');
});

const createFood = asyncHandler(async (req, res) => {
  const food = await nutritionService.createFood(req.validated?.body || req.body);
  return ApiResponse.created(res, { food }, 'Nutrition food created successfully');
});

const updateFood = asyncHandler(async (req, res) => {
  const { foodId } = req.validated?.params || req.params;
  const updates = req.validated?.body || req.body;
  const food = await nutritionService.updateFood(foodId, updates);
  return ApiResponse.success(res, { food }, 'Nutrition food updated successfully');
});

const archiveFood = asyncHandler(async (req, res) => {
  const { foodId } = req.validated?.params || req.params;
  const food = await nutritionService.archiveFood(foodId);
  return ApiResponse.success(res, { food }, 'Nutrition food unpublished successfully');
});

const getDailyLog = asyncHandler(async (req, res) => {
  const { date } = req.validated?.query || req.query;
  const daily = await nutritionService.getDailyLog(req.user._id, date);
  return ApiResponse.success(res, { daily }, 'Daily nutrition log retrieved successfully');
});

const addEntry = asyncHandler(async (req, res) => {
  const daily = await nutritionService.addEntry(req.user._id, req.validated?.body || req.body);
  return ApiResponse.success(res, { daily }, 'Food added to nutrition log');
});

const updateEntry = asyncHandler(async (req, res) => {
  const { entryId } = req.validated?.params || req.params;
  const payload = req.validated?.body || req.body;
  const daily = await nutritionService.updateEntry(req.user._id, payload.dateKey, entryId, payload);
  return ApiResponse.success(res, { daily }, 'Food entry updated');
});

const removeEntry = asyncHandler(async (req, res) => {
  const { entryId } = req.validated?.params || req.params;
  const date = req.validated?.query?.date || req.query?.date || req.body?.date || req.body?.dateKey;
  const daily = await nutritionService.removeEntry(req.user._id, date, entryId);
  return ApiResponse.success(res, { daily }, 'Food removed from nutrition log');
});

const clearDailyEntries = asyncHandler(async (req, res) => {
  const date = req.validated?.query?.date || req.query?.date || req.body?.date || req.body?.dateKey;
  const daily = await nutritionService.clearDailyEntries(req.user._id, date);
  return ApiResponse.success(res, { daily }, 'Daily food entries cleared successfully');
});

const updateWater = asyncHandler(async (req, res) => {
  const { dateKey, waterConsumedMl } = req.validated?.body || req.body;
  const daily = await nutritionService.updateWater(req.user._id, dateKey, waterConsumedMl);
  return ApiResponse.success(res, { daily }, 'Water intake updated');
});

const updateTargets = asyncHandler(async (req, res) => {
  const { dateKey, targets } = req.validated?.body || req.body;
  const daily = await nutritionService.updateTargets(req.user._id, dateKey, targets);
  return ApiResponse.success(res, { daily }, 'Nutrition targets updated');
});

const getNutritionHistory = asyncHandler(async (req, res) => {
  const { days = 14, timezone } = req.validated?.query || req.query;
  const result = await nutritionService.getNutritionHistory(req.user._id, days, timezone);
  return ApiResponse.success(res, result, 'Nutrition history retrieved successfully');
});

const copyDayEntries = asyncHandler(async (req, res) => {
  const { fromDateKey, toDateKey, phase } = req.validated?.body || req.body;
  const daily = await nutritionService.copyDayEntries(req.user._id, fromDateKey, toDateKey, phase);
  return ApiResponse.success(res, { daily }, 'Meals copied successfully');
});

module.exports = {
  listFoods,
  getFoodFilters,
  smartSearchFoods,
  listAdminFoods,
  createFood,
  updateFood,
  archiveFood,
  getDailyLog,
  getNutritionHistory,
  copyDayEntries,
  addEntry,
  updateEntry,
  removeEntry,
  clearDailyEntries,
  updateWater,
  updateTargets,
  getNutritionManager,
  saveCustomFood,
  deleteCustomFood,
  saveMealTemplate,
  deleteMealTemplate,
  logMealTemplate,
};
