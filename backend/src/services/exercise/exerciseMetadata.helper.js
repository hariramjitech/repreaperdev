const {
  ExerciseModel,
  MovementPatterns,
  EquipmentTypes,
  SkillLevels,
  LateralityTypes,
  ExerciseTypes,
  MechanicsTypes,
  ForceTypes,
} = require('../../models/exercise.model');
const { ExerciseRequestModel } = require('../../models/exerciseRequest.model');
const { MUSCLE_REGION_PATTERNS } = require('./exerciseSearch.helper');

const MOVEMENT_PATTERN_META = {
  SQUAT: { label: 'Squat', shortLabel: 'Squat' },
  HINGE: { label: 'Hinge (Deadlift, RDL)', shortLabel: 'Hinge' },
  PUSH_HORIZONTAL: { label: 'Horizontal Push (Bench, Press)', shortLabel: 'Horizontal Push' },
  PUSH_VERTICAL: { label: 'Vertical Push (Overhead Press)', shortLabel: 'Vertical Push' },
  PULL_HORIZONTAL: { label: 'Horizontal Pull (Row)', shortLabel: 'Horizontal Pull' },
  PULL_VERTICAL: { label: 'Vertical Pull (Pull-Up, Lat Pulldown)', shortLabel: 'Vertical Pull' },
  CARRY: { label: 'Carry', shortLabel: 'Carry' },
  CORE: { label: 'Core', shortLabel: 'Core' },
  ISOLATION: { label: 'Isolation (Curls, Extensions)', shortLabel: 'Isolation' },
};

const EQUIPMENT_TYPE_META = {
  BODYWEIGHT: { label: 'Bodyweight', shortLabel: 'Bodyweight' },
  DUMBBELLS: { label: 'Dumbbells', shortLabel: 'Dumbbells' },
  BARBELL: { label: 'Barbell', shortLabel: 'Barbell' },
  KETTLEBELL: { label: 'Kettlebell', shortLabel: 'Kettlebell' },
  CABLES: { label: 'Cables', shortLabel: 'Cables' },
  MACHINES: { label: 'Machines', shortLabel: 'Machines' },
  RESISTANCE_BANDS: { label: 'Resistance Bands', shortLabel: 'Bands' },
  PULL_UP_BAR: { label: 'Pull-Up Bar', shortLabel: 'Pull-Up Bar' },
  FULL_GYM: { label: 'Full Gym', shortLabel: 'Full Gym' },
};

const LATERALITY_META = {
  BILATERAL: { label: 'Bilateral (Both Sides)', shortLabel: 'Bilateral' },
  UNILATERAL: { label: 'Unilateral (Single Side)', shortLabel: 'Unilateral' },
};

const MUSCLE_REGION_LABELS = {
  NECK_JAW: 'Neck & Jaw',
};

const PRIMARY_MUSCLE_REGION_KEYS = new Set([
  'CHEST',
  'BACK',
  'LEGS',
  'SHOULDERS',
  'ARMS',
  'CORE',
]);

let cachedMetadata = null;

function formatEnumLabel(value) {
  if (!value) return '';
  return String(value)
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function mapEnumOptions(values, metaMap = {}) {
  return values.map((value) => {
    const meta = metaMap[value];
    if (meta) {
      return {
        value,
        label: meta.label,
        ...(meta.shortLabel ? { shortLabel: meta.shortLabel } : {}),
      };
    }
    return {
      value,
      label: formatEnumLabel(value),
    };
  });
}

function getSchemaDefault(schema, pathName, fallback) {
  const schemaPath = schema?.path(pathName);
  const configured = schemaPath?.options?.default;
  return configured !== undefined && typeof configured !== 'function' ? configured : fallback;
}

/**
 * Builds the canonical exercise taxonomy & defaults payload directly from
 * Mongoose schemas and search region definitions.
 */
function buildExerciseMetadata() {
  if (cachedMetadata) return cachedMetadata;

  const exerciseSchema = ExerciseModel.schema;
  const requestSchema = ExerciseRequestModel.schema;

  const muscleRegions = Object.entries(MUSCLE_REGION_PATTERNS).map(([value, config]) => ({
    value,
    label: MUSCLE_REGION_LABELS[value] || formatEnumLabel(value),
    group: PRIMARY_MUSCLE_REGION_KEYS.has(value) ? 'PRIMARY' : 'SUBREGION',
    patterns: [...(config.patterns || [])],
  }));

  cachedMetadata = Object.freeze({
    movementPatterns: mapEnumOptions(MovementPatterns, MOVEMENT_PATTERN_META),
    equipmentTypes: mapEnumOptions(EquipmentTypes, EQUIPMENT_TYPE_META),
    skillLevels: mapEnumOptions(SkillLevels),
    lateralityTypes: mapEnumOptions(LateralityTypes, LATERALITY_META),
    exerciseTypes: mapEnumOptions(ExerciseTypes),
    mechanicsTypes: mapEnumOptions(MechanicsTypes),
    forceTypes: mapEnumOptions(ForceTypes),
    muscleRegions,
    defaults: {
      exerciseCode: '',
      canonicalName: '',
      movementPattern: MovementPatterns.includes('PUSH_HORIZONTAL') ? 'PUSH_HORIZONTAL' : MovementPatterns[0],
      primaryMuscle: 'Chest',
      equipmentRequired: EquipmentTypes.includes('BARBELL') ? 'BARBELL' : EquipmentTypes[0],
      skillLevel: getSchemaDefault(exerciseSchema, 'skillLevel', SkillLevels[0]),
      laterality: getSchemaDefault(exerciseSchema, 'laterality', LateralityTypes[0]),
      exerciseType: getSchemaDefault(exerciseSchema, 'exerciseType', ExerciseTypes[0]),
      mechanics: getSchemaDefault(exerciseSchema, 'mechanics', MechanicsTypes[0]),
      force: getSchemaDefault(exerciseSchema, 'force', ForceTypes[0]),
      isPublished: getSchemaDefault(exerciseSchema, 'isPublished', true),
      requestReview: {
        movementPattern: getSchemaDefault(requestSchema, 'aiAnalysis.movementPattern', 'ISOLATION'),
        equipmentRequired: getSchemaDefault(requestSchema, 'aiAnalysis.equipmentRequired', 'MACHINES'),
        skillLevel: getSchemaDefault(requestSchema, 'aiAnalysis.skillLevel', SkillLevels[0]),
        laterality: getSchemaDefault(requestSchema, 'aiAnalysis.laterality', LateralityTypes[0]),
        exerciseType: getSchemaDefault(requestSchema, 'aiAnalysis.exerciseType', ExerciseTypes[0]),
        mechanics: getSchemaDefault(requestSchema, 'aiAnalysis.mechanics', 'ISOLATION'),
        force: getSchemaDefault(requestSchema, 'aiAnalysis.force', 'OTHER'),
      },
    },
  });

  return cachedMetadata;
}

module.exports = {
  formatEnumLabel,
  buildExerciseMetadata,
};
