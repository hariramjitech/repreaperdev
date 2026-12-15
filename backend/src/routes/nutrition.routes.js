const express = require('express');
const {
  requireApiAuth,
  authenticateAndSyncUser,
  requireRole,
} = require('../middleware/auth.middleware');
const { UserRoles } = require('../constants/roles.constants');
const validate = require('../middleware/validate.middleware');
const nutritionController = require('../controllers/nutrition.controller');
const {
  foodsQuerySchema,
  smartSearchFoodsSchema,
  adminFoodsQuerySchema,
  createFoodSchema,
  updateFoodSchema,
  foodIdParamSchema,
  dailyQuerySchema,
  createEntrySchema,
  updateEntrySchema,
  updateWaterSchema,
  updateTargetsSchema,
  deleteEntrySchema,
  clearDailySchema,
  historyQuerySchema,
  copyDaySchema,
  saveCustomFoodSchema,
  saveMealTemplateSchema,
  itemIdParamSchema,
  templateIdParamSchema,
  logTemplateSchema,
} = require('../validators/nutrition.validator');

const router = express.Router();
router.use(requireApiAuth, authenticateAndSyncUser);

router.get(
  '/admin/foods',
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(adminFoodsQuerySchema),
  nutritionController.listAdminFoods
);
router.post(
  '/admin/foods',
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(createFoodSchema),
  nutritionController.createFood
);
router.put(
  '/admin/foods/:foodId',
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(updateFoodSchema),
  nutritionController.updateFood
);
router.delete(
  '/admin/foods/:foodId',
  requireRole(UserRoles.ADMIN, UserRoles.SUPER_ADMIN),
  validate(foodIdParamSchema),
  nutritionController.archiveFood
);

router.get('/foods', validate(foodsQuerySchema), nutritionController.listFoods);
router.get('/foods/filters', nutritionController.getFoodFilters);
router.get('/foods/smart-search', validate(smartSearchFoodsSchema), nutritionController.smartSearchFoods);
router.post('/foods/smart-search', validate(smartSearchFoodsSchema), nutritionController.smartSearchFoods);
router.get('/manager', nutritionController.getNutritionManager);
router.post('/manager/foods', validate(saveCustomFoodSchema), nutritionController.saveCustomFood);
router.delete('/manager/foods/:itemId', validate(itemIdParamSchema), nutritionController.deleteCustomFood);
router.post('/manager/templates', validate(saveMealTemplateSchema), nutritionController.saveMealTemplate);
router.delete('/manager/templates/:templateId', validate(templateIdParamSchema), nutritionController.deleteMealTemplate);
router.post('/manager/templates/:templateId/log', validate(logTemplateSchema), nutritionController.logMealTemplate);
router.get('/history', validate(historyQuerySchema), nutritionController.getNutritionHistory);
router.post('/copy-day', validate(copyDaySchema), nutritionController.copyDayEntries);
router.get('/daily', validate(dailyQuerySchema), nutritionController.getDailyLog);
router.post('/entries', validate(createEntrySchema), nutritionController.addEntry);
router.patch('/entries/:entryId', validate(updateEntrySchema), nutritionController.updateEntry);
router.delete('/entries/:entryId', validate(deleteEntrySchema), nutritionController.removeEntry);
router.delete('/daily/clear', validate(clearDailySchema), nutritionController.clearDailyEntries);
router.patch('/daily/water', validate(updateWaterSchema), nutritionController.updateWater);
router.patch('/daily/targets', validate(updateTargetsSchema), nutritionController.updateTargets);

module.exports = router;
