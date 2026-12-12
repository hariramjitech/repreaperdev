const mongoose = require('mongoose');

const MovementPatterns = [
  'SQUAT',
  'HINGE',
  'PUSH_HORIZONTAL',
  'PUSH_VERTICAL',
  'PULL_HORIZONTAL',
  'PULL_VERTICAL',
  'CARRY',
  'CORE',
  'ISOLATION',
];

const EquipmentTypes = [
  'BODYWEIGHT',
  'DUMBBELLS',
  'BARBELL',
  'KETTLEBELL',
  'CABLES',
  'MACHINES',
  'RESISTANCE_BANDS',
  'PULL_UP_BAR',
  'FULL_GYM',
];

const SkillLevels = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
const LateralityTypes = ['BILATERAL', 'UNILATERAL'];
const ExerciseTypes = ['STRENGTH', 'BODYWEIGHT', 'CARDIO', 'MOBILITY', 'ISOMETRIC'];
const MechanicsTypes = ['COMPOUND', 'ISOLATION'];
const ForceTypes = ['PUSH', 'PULL', 'STATIC', 'OTHER'];

const UNILATERAL_NAME_REGEX =
  /\b(single[- ]arm|one[- ]arm|1[- ]arm|single[- ]leg|one[- ]leg|1[- ]leg|single[- ]side|unilateral|split squat|bulgarian|lunge|step[- ]up|pistol|concentration curl)\b/i;

function inferExerciseLaterality(exercise) {
  if (exercise?.laterality === 'UNILATERAL') {
    return 'UNILATERAL';
  }
  const text = `${exercise?.canonicalName || exercise?.name || ''} ${(exercise?.aliases || []).join(' ')}`;
  if (UNILATERAL_NAME_REGEX.test(text)) {
    return 'UNILATERAL';
  }
  return exercise?.laterality && LateralityTypes.includes(exercise.laterality)
    ? exercise.laterality
    : 'BILATERAL';
}

function buildExerciseCodePrefix(primaryMuscle) {
  const m = String(primaryMuscle || '').toUpperCase();
  if (m.includes('CHEST') || m.includes('PEC')) return 'CH';
  if (m.includes('BACK') || m.includes('LAT') || m.includes('RHOMBOID')) return 'BK';
  if (m.includes('TRAP')) return 'TR';
  if (m.includes('SHOULDER') || m.includes('DELT')) return 'SH';
  if (m.includes('BICEP') || m.includes('BRACHIAL')) return 'BI';
  if (m.includes('TRICEP')) return 'TI';
  if (m.includes('FOREARM') || m.includes('WRIST')) return 'FA';
  if (m.includes('QUAD')) return 'QD';
  if (m.includes('HAMSTRING')) return 'HM';
  if (m.includes('GLUTE')) return 'GL';
  if (m.includes('CALF') || m.includes('CALV')) return 'CF';
  if (m.includes('CORE') || m.includes('AB') || m.includes('OBLIQUE')) return 'CR';
  return 'EX';
}

function generateExerciseCode(primaryMuscle, suffix) {
  const prefix = buildExerciseCodePrefix(primaryMuscle);
  const tag =
    suffix !== undefined && suffix !== null
      ? String(suffix).toUpperCase()
      : Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${tag}`;
}

const ExerciseSchema = new mongoose.Schema(
  {
    exerciseCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    canonicalName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    aliases: {
      type: [String],
      default: [],
    },
    movementPattern: {
      type: String,
      enum: MovementPatterns,
      required: true,
      index: true,
    },
    primaryMuscle: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    secondaryMuscles: {
      type: [String],
      default: [],
    },
    equipmentRequired: {
      type: String,
      enum: EquipmentTypes,
      required: true,
      index: true,
    },
    skillLevel: {
      type: String,
      enum: SkillLevels,
      default: 'BEGINNER',
      index: true,
    },
    laterality: {
      type: String,
      enum: LateralityTypes,
      default: 'BILATERAL',
      index: true,
    },
    exerciseType: {
      type: String,
      enum: ExerciseTypes,
      default: 'STRENGTH',
    },
    mechanics: {
      type: String,
      enum: MechanicsTypes,
      default: 'COMPOUND',
    },
    force: {
      type: String,
      enum: ForceTypes,
      default: 'OTHER',
    },
    instructions: {
      type: [String],
      default: [],
    },
    coachingCues: {
      type: [String],
      default: [],
    },
    contraindications: {
      type: [String],
      default: [],
    },
    // Issue #12: Structured contraindication support (backwards-compat; keep contraindications:[String] above)
    contraindicationDetails: {
      type: [
        {
          description: { type: String, required: true, trim: true, maxlength: 500 },
          severity: { type: String, enum: ['NOTE', 'CAUTION', 'WARNING'], default: 'NOTE' },
          affectedPopulation: { type: String, default: '', maxlength: 200 },
        },
      ],
      default: [],
    },
    // Issue #13: Content provenance / review status
    contentMeta: {
      type: {
        reviewStatus: { type: String, enum: ['DRAFT', 'REVIEWED', 'APPROVED'], default: 'DRAFT' },
        reviewedBy: { type: String, default: '' },
        reviewedAt: { type: Date, default: null },
        evidenceSource: { type: String, default: '' },
        lastUpdatedBy: { type: String, default: '' },
      },
      default: () => ({ reviewStatus: 'DRAFT' }),
    },
    source: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    // Issue #20: URL validation for demo media fields
    videoDemoUrl: {
      type: String,
      default: null,
      validate: {
        validator: function (v) {
          if (!v) return true; // null/empty is ok
          return /^https?:\/\/.+/.test(v);
        },
        message: 'videoDemoUrl must be a valid URL starting with http:// or https://',
      },
    },
    imageDemoUrl: {
      type: String,
      default: null,
      validate: {
        validator: function (v) {
          if (!v) return true; // null/empty is ok
          return /^https?:\/\/.+/.test(v);
        },
        message: 'imageDemoUrl must be a valid URL starting with http:// or https://',
      },
    },
    // Issue #21: Structured variation axes — grip, stance, laterality, implement
    variationAxes: {
      type: {
        grip: { type: String, default: '' },      // e.g. 'OVERHAND', 'UNDERHAND', 'NEUTRAL', 'MIXED'
        stance: { type: String, default: '' },     // e.g. 'NARROW', 'WIDE', 'SUMO', 'STAGGERED'
        laterality: { type: String, enum: ['BILATERAL', 'UNILATERAL', ''], default: '' },
        implement: { type: String, default: '' },  // e.g. 'STRAIGHT_BAR', 'EZ_BAR', 'ROPE', 'HANDLE'
      },
      default: () => ({}),
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    targetMuscleGroups: {
      type: [
        {
          muscle: { type: String, required: true, trim: true },
          role: { type: String, enum: ['PRIMARY', 'SECONDARY', 'STABILIZER'], required: true },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Auto-populate targetMuscleGroups, laterality, and exerciseCode when missing
ExerciseSchema.pre('save', function () {
  if (!this.exerciseCode) {
    const idTail = this._id ? String(this._id).slice(-4).toUpperCase() : null;
    this.exerciseCode = generateExerciseCode(this.primaryMuscle, idTail);
  }
  if (!this.laterality || !LateralityTypes.includes(this.laterality)) {
    this.laterality = inferExerciseLaterality(this);
  } else if (this.isNew && this.laterality === 'BILATERAL') {
    this.laterality = inferExerciseLaterality(this);
  }
  if (!this.targetMuscleGroups || this.targetMuscleGroups.length === 0) {
    this.targetMuscleGroups = [];
    if (this.primaryMuscle) {
      this.targetMuscleGroups.push({ muscle: this.primaryMuscle, role: 'PRIMARY' });
    }
    (this.secondaryMuscles || []).forEach((m) => {
      this.targetMuscleGroups.push({ muscle: m, role: 'SECONDARY' });
    });
  }
});

// Virtuals for frontend compatibility
ExerciseSchema.virtual('name').get(function () {
  return this.canonicalName;
});
ExerciseSchema.virtual('equipment').get(function () {
  return this.equipmentRequired;
});
ExerciseSchema.set('toJSON', { virtuals: true });
ExerciseSchema.set('toObject', { virtuals: true });

// Compound text index for text search across name and aliases
ExerciseSchema.index({ canonicalName: 'text', aliases: 'text' });
// Compound index for filtering
ExerciseSchema.index({ movementPattern: 1, equipmentRequired: 1, skillLevel: 1 });

const ExerciseModel = mongoose.models.Exercise || mongoose.model('Exercise', ExerciseSchema);

module.exports = {
  ExerciseModel,
  MovementPatterns,
  EquipmentTypes,
  SkillLevels,
  LateralityTypes,
  ExerciseTypes,
  MechanicsTypes,
  ForceTypes,
  inferExerciseLaterality,
  buildExerciseCodePrefix,
  generateExerciseCode,
};
