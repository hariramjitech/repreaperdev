const mongoose = require('mongoose');

const NutritionFoodCategories = [
  'PROTEIN',
  'CARBS',
  'FATS',
  'DAIRY',
  'FRUIT',
  'VEGETABLE',
  'MEALS',
  'DRINKS',
];

const NutritionFoodSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    portion: { type: String, required: true, trim: true },
    calories: { type: Number, required: true, min: 0 },
    protein: { type: Number, required: true, min: 0 },
    carbs: { type: Number, required: true, min: 0 },
    fat: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      enum: NutritionFoodCategories,
      required: true,
    },
    cuisine: { type: String, default: 'General', trim: true },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const NutritionFoodModel =
  mongoose.models.NutritionFood || mongoose.model('NutritionFood', NutritionFoodSchema);

module.exports = { NutritionFoodModel, NutritionFoodCategories };
