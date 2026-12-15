const mongoose = require('mongoose');

const CustomFoodItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    portion: { type: String, required: true, trim: true, maxlength: 80, default: '1 serving' },
    calories: { type: Number, required: true, min: 0, max: 20000 },
    protein: { type: Number, required: true, min: 0, max: 2000 },
    carbs: { type: Number, required: true, min: 0, max: 2000 },
    fat: { type: Number, required: true, min: 0, max: 2000 },
    category: { type: String, default: 'CUSTOM', maxlength: 30 },
  },
  { timestamps: true }
);

const MealTemplateItemSchema = new mongoose.Schema(
  {
    foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'NutritionFood', default: null },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    portion: { type: String, required: true, trim: true, maxlength: 80 },
    quantity: { type: Number, min: 0.01, max: 100, default: 1 },
    measureUnit: { type: String, enum: ['COUNT', 'GRAMS'], default: 'COUNT' },
    measureAmount: { type: Number, min: 0.01, max: 10000, default: 1 },
    calories: { type: Number, required: true, min: 0, max: 20000 },
    protein: { type: Number, required: true, min: 0, max: 2000 },
    carbs: { type: Number, required: true, min: 0, max: 2000 },
    fat: { type: Number, required: true, min: 0, max: 2000 },
    category: { type: String, default: 'CUSTOM', maxlength: 30 },
  },
  { _id: false }
);

const MealTemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    defaultPhase: {
      type: String,
      enum: ['DAWN', 'MIDDAY', 'PRE_WORKOUT', 'POST_WORKOUT', 'TWILIGHT'],
      default: 'MIDDAY',
    },
    items: { type: [MealTemplateItemSchema], default: [] },
  },
  { timestamps: true }
);

const NutritionSettingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    targets: {
      calories: { type: Number, min: 500, max: 15000, default: 2000 },
      protein: { type: Number, min: 0, max: 1000, default: 120 },
      carbs: { type: Number, min: 0, max: 2000, default: 250 },
      fat: { type: Number, min: 0, max: 1000, default: 65 },
      waterMl: { type: Number, min: 500, max: 20000, default: 2500 },
    },
    customFoods: { type: [CustomFoodItemSchema], default: [] },
    mealTemplates: { type: [MealTemplateSchema], default: [] },
  },
  { timestamps: true }
);

const NutritionSettingsModel =
  mongoose.models.NutritionSettings ||
  mongoose.model('NutritionSettings', NutritionSettingsSchema);

module.exports = { NutritionSettingsModel };
