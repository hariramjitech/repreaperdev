const { z } = require('zod');
const { NutritionFoodCategories } = require('../models/nutritionFood.model');

const dateKeySchema = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Date must be a valid YYYY-MM-DD date');

const phaseSchema = z.enum(['DAWN', 'MIDDAY', 'PRE_WORKOUT', 'POST_WORKOUT', 'TWILIGHT']);
const measureUnitSchema = z.enum(['COUNT', 'GRAMS']);
const nutritionTargetsSchema = z.object({
  calories: z.number().int().min(500).max(15000),
  protein: z.number().min(0).max(1000),
  carbs: z.number().min(0).max(2000),
  fat: z.number().min(0).max(1000),
  waterMl: z.number().int().min(500).max(20000),
}).strict();

const MACRO_FOCUS_VALUES = ['ALL', 'HIGH_PROTEIN', 'LOW_CAL', 'LOW_CARB', 'BALANCED'];

const foodsQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().max(80).optional(),
    category: z.enum(['ALL', 'PROTEIN', 'CARBS', 'FATS', 'DAIRY', 'FRUIT', 'VEGETABLE', 'MEALS', 'DRINKS']).optional(),
    cuisine: z.string().trim().max(60).optional(),
    macroFocus: z.enum(MACRO_FOCUS_VALUES).optional(),
    limit: z.coerce.number().int().min(1).max(500).optional(),
  }),
});

const smartSearchFoodsSchema = z.object({
  query: z
    .object({
      q: z.string().trim().max(120).optional(),
      search: z.string().trim().max(120).optional(),
      category: z.enum(['ALL', ...NutritionFoodCategories]).optional(),
      cuisine: z.string().trim().max(60).optional(),
      macroFocus: z.enum(MACRO_FOCUS_VALUES).optional(),
      limit: z.coerce.number().int().min(1).max(30).optional(),
    })
    .optional()
    .default({}),
  body: z
    .object({
      query: z.string().trim().max(120).optional(),
      q: z.string().trim().max(120).optional(),
      category: z.enum(['ALL', ...NutritionFoodCategories]).optional(),
      cuisine: z.string().trim().max(60).optional(),
      macroFocus: z.enum(MACRO_FOCUS_VALUES).optional(),
      limit: z.coerce.number().int().min(1).max(30).optional(),
    })
    .optional()
    .default({}),
});

const adminFoodsQuerySchema = z.object({
  query: z.object({
    search: z.string().trim().max(80).optional(),
    category: z.enum(NutritionFoodCategories).optional(),
  }),
});

const nutritionFoodFields = {
  slug: z.string().trim().min(1).max(140).optional(),
  name: z.string().trim().min(1).max(120),
  portion: z.string().trim().min(1).max(80),
  calories: z.number().min(0).max(20000),
  protein: z.number().min(0).max(2000),
  carbs: z.number().min(0).max(2000),
  fat: z.number().min(0).max(2000),
  category: z.enum(NutritionFoodCategories),
  cuisine: z.string().trim().max(60).optional(),
  isPublished: z.boolean().optional(),
};

const createFoodSchema = z.object({
  body: z.object(nutritionFoodFields).strict(),
});

const updateFoodSchema = z.object({
  params: z.object({ foodId: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
  body: z.object(nutritionFoodFields).partial().strict().refine(
    (body) => Object.keys(body).length > 0,
    'At least one food field must be provided'
  ),
});

const foodIdParamSchema = z.object({
  params: z.object({ foodId: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
});

const dailyQuerySchema = z.object({
  query: z.object({ date: dateKeySchema }),
});

const createEntrySchema = z.object({
  body: z.object({
    dateKey: dateKeySchema,
    phase: phaseSchema,
    quantity: z.number().min(0.01).max(100).default(1),
    measureUnit: measureUnitSchema.optional(),
    measureAmount: z.number().min(0.01).max(10000).optional(),
    foodId: z.string().trim().min(1).max(80).optional(),
    customFood: z.object({
      name: z.string().trim().min(1).max(120),
      portion: z.string().trim().min(1).max(80),
      calories: z.number().min(0).max(20000).optional(),
      protein: z.number().min(0).max(2000),
      carbs: z.number().min(0).max(2000),
      fat: z.number().min(0).max(2000),
    }).strict().optional(),
  }).strict().refine((body) => Boolean(body.foodId) !== Boolean(body.customFood), {
    message: 'Provide either a catalogue foodId or customFood details',
  }),
});

const updateEntrySchema = z.object({
  params: z.object({ entryId: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
  body: z.object({
    dateKey: dateKeySchema,
    phase: phaseSchema.optional(),
    quantity: z.number().min(0.01).max(100).optional(),
    measureUnit: measureUnitSchema.optional(),
    measureAmount: z.number().min(0.01).max(10000).optional(),
    name: z.string().trim().min(1).max(120).optional(),
    portion: z.string().trim().min(1).max(80).optional(),
    calories: z.number().min(0).max(20000).optional(),
    protein: z.number().min(0).max(2000).optional(),
    carbs: z.number().min(0).max(2000).optional(),
    fat: z.number().min(0).max(2000).optional(),
  }).strict().refine(
    (body) => Object.keys(body).some((key) => key !== 'dateKey'),
    'At least one field to update must be provided'
  ),
});

const updateWaterSchema = z.object({
  body: z.object({
    dateKey: dateKeySchema,
    waterConsumedMl: z.number().int().min(0).max(100000),
  }).strict(),
});

const updateTargetsSchema = z.object({
  body: z.object({
    dateKey: dateKeySchema,
    targets: nutritionTargetsSchema,
  }).strict(),
});

const deleteEntrySchema = z.object({
  params: z.object({ entryId: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
  query: z.object({ date: dateKeySchema }),
});

const clearDailySchema = z.object({
  query: z.object({ date: dateKeySchema.optional() }).optional(),
  body: z
    .object({
      date: dateKeySchema.optional(),
      dateKey: dateKeySchema.optional(),
    })
    .optional(),
}).refine(
  (data) => Boolean(data.query?.date || data.body?.date || data.body?.dateKey),
  { message: 'A valid YYYY-MM-DD date is required', path: ['query', 'date'] }
);

const historyQuerySchema = z.object({
  query: z.object({
    days: z.coerce.number().int().min(1).max(90).default(14),
    timezone: z.string().trim().min(1).max(64).optional(),
  }),
});

const copyDaySchema = z.object({
  body: z.object({
    fromDateKey: dateKeySchema,
    toDateKey: dateKeySchema,
    phase: phaseSchema.optional(),
  }).strict(),
});

const saveCustomFoodSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(120),
    portion: z.string().trim().min(1).max(80).default('1 serving'),
    calories: z.number().min(0).max(20000).optional(),
    protein: z.number().min(0).max(2000).default(0),
    carbs: z.number().min(0).max(2000).default(0),
    fat: z.number().min(0).max(2000).default(0),
    category: z.string().trim().max(30).optional(),
  }).strict(),
});

const saveMealTemplateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(100),
    defaultPhase: phaseSchema.default('MIDDAY'),
    items: z.array(
      z.object({
        foodId: z.string().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
        name: z.string().trim().min(1).max(120),
        portion: z.string().trim().min(1).max(80),
        quantity: z.number().min(0.01).max(100).default(1),
        measureUnit: measureUnitSchema.default('COUNT'),
        measureAmount: z.number().min(0.01).max(10000).default(1),
        calories: z.number().min(0).max(20000),
        protein: z.number().min(0).max(2000),
        carbs: z.number().min(0).max(2000),
        fat: z.number().min(0).max(2000),
        category: z.string().trim().max(30).optional(),
      }).strict()
    ).min(1).max(25),
  }).strict(),
});

const itemIdParamSchema = z.object({
  params: z.object({ itemId: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
});

const logTemplateSchema = z.object({
  params: z.object({ templateId: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
  body: z.object({
    dateKey: dateKeySchema,
    phase: phaseSchema.optional(),
  }).strict(),
});

const templateIdParamSchema = z.object({
  params: z.object({ templateId: z.string().regex(/^[0-9a-fA-F]{24}$/) }),
});

module.exports = {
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
};
