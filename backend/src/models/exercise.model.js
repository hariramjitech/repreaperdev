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

function inferMechanics(exercise) {
  if (exercise?.movementPattern === 'ISOLATION') return 'ISOLATION';
  const name = `${exercise?.canonicalName || ''} ${(exercise?.aliases || []).join(' ')}`.toLowerCase();
  if (/\b(curl|extension|raise|fly|flye|kickback|shrug|calf|crunch|plank|pullover)\b/.test(name)) {
    return 'ISOLATION';
  }
  return 'COMPOUND';
}

function inferForce(exercise) {
  const pattern = exercise?.movementPattern || '';
  if (/PUSH/.test(pattern)) return 'PUSH';
  if (/PULL|HINGE/.test(pattern)) return 'PULL';
  if (pattern === 'SQUAT') return 'PUSH';
  if (pattern === 'CORE') return 'STATIC';
  const name = (exercise?.canonicalName || '').toLowerCase();
  if (/\b(plank|hold|hang|carry)\b/.test(name)) return 'STATIC';
  if (/\b(curl|row|pull|pulldown|deadlift|rdl)\b/.test(name)) return 'PULL';
  if (/\b(press|push|dip|extension|fly|raise|squat|lunge)\b/.test(name)) return 'PUSH';
  return 'OTHER';
}

function inferExerciseType(exercise) {
  const text = `${exercise?.canonicalName || ''} ${(exercise?.aliases || []).join(' ')}`.toLowerCase();
  const equipment = String(exercise?.equipmentRequired || '').toUpperCase();
  const pattern = String(exercise?.movementPattern || '').toUpperCase();
  const force = String(exercise?.force || '').toUpperCase();

  if (
    /\b(run|running|sprint|jog|jogging|cycling|stationary bike|exercise bike|biking|rowing machine|ergometer|jump rope|skipping|burpee|mountain climber|jumping jack|high knees|butt kicks|elliptical|stairmaster|stair climber|treadmill|assault bike|air bike|battle rope|box jump|skater jump|shuttle run|cardio|hiit)\b/i.test(
      text
    )
  ) {
    return 'CARDIO';
  }

  if (
    /\b(stretch|stretching|mobility|foam roll|myofascial|cat[- ]cow|world'?s greatest|hip opener|thoracic rotation|t-spine|ankle dorsiflexion|yoga|child'?s pose|pigeon pose|cobra|inchworm|shoulder dislocate|arm circle|leg swing|hip circle|thoracic bridge)\b/i.test(
      text
    )
  ) {
    return 'MOBILITY';
  }

  if (
    (force === 'STATIC' && pattern !== 'CORE') ||
    /\b(plank|side plank|wall sit|hollow hold|hollow body hold|superman hold|l[- ]sit|dead hang|flexed[- ]arm hang|isometric|static hold|pause hold|farmer'?s? (walk|carry)|suitcase carry|waiter carry|overhead carry|pallof hold|glute bridge hold|copenhagen plank)\b/i.test(
      text
    )
  ) {
    return 'ISOMETRIC';
  }

  if (
    equipment === 'BODYWEIGHT' ||
    (equipment === 'PULL_UP_BAR' && !/\bweighted\b/i.test(text)) ||
    /\bbodyweight\b/i.test(text)
  ) {
    return 'BODYWEIGHT';
  }

  return 'STRENGTH';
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
  inferMechanics,
  inferForce,
  inferExerciseType,
  buildExerciseCodePrefix,
  generateExerciseCode,
};
