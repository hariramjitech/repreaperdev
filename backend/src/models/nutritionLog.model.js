const mongoose = require('mongoose');

const NutritionEntrySchema = new mongoose.Schema(
  {
    foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'NutritionFood', default: null },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    portion: { type: String, required: true, trim: true, maxlength: 80 },
    quantity: { type: Number, required: true, min: 0.01, max: 100, default: 1 },
    measureUnit: { type: String, enum: ['COUNT', 'GRAMS'], default: 'COUNT' },
    measureAmount: { type: Number, min: 0.01, max: 10000, default: null },
    calories: { type: Number, required: true, min: 0, max: 20000 },
    protein: { type: Number, required: true, min: 0, max: 2000 },
    carbs: { type: Number, required: true, min: 0, max: 2000 },
    fat: { type: Number, required: true, min: 0, max: 2000 },
    category: { type: String, default: 'CUSTOM', maxlength: 30 },
    phase: {
      type: String,
      enum: ['DAWN', 'MIDDAY', 'PRE_WORKOUT', 'POST_WORKOUT', 'TWILIGHT'],
      required: true,
    },
  },
  { timestamps: true }
);

const NutritionTargetsSchema = new mongoose.Schema(
  {
    calories: { type: Number, min: 500, max: 15000 },
    protein: { type: Number, min: 0, max: 1000 },
    carbs: { type: Number, min: 0, max: 2000 },
    fat: { type: Number, min: 0, max: 1000 },
    waterMl: { type: Number, min: 500, max: 20000 },
  },
  { _id: false }
);

const NutritionLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    entries: { type: [NutritionEntrySchema], default: [] },
    waterConsumedMl: { type: Number, default: 0, min: 0, max: 100000 },
    targets: { type: NutritionTargetsSchema, default: null },
  },
  { timestamps: true }
);

NutritionLogSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

const NutritionLogModel =
  mongoose.models.NutritionLog || mongoose.model('NutritionLog', NutritionLogSchema);

module.exports = { NutritionLogModel };
