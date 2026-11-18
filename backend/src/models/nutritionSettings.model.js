const mongoose = require('mongoose');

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
      calories: { type: Number, min: 500, max: 15000, required: true },
      protein: { type: Number, min: 0, max: 1000, required: true },
      carbs: { type: Number, min: 0, max: 2000, required: true },
      fat: { type: Number, min: 0, max: 1000, required: true },
      waterMl: { type: Number, min: 500, max: 20000, required: true },
    },
  },
  { timestamps: true }
);

const NutritionSettingsModel =
  mongoose.models.NutritionSettings ||
  mongoose.model('NutritionSettings', NutritionSettingsSchema);

module.exports = { NutritionSettingsModel };
