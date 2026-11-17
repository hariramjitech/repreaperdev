const mongoose = require('mongoose');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const { ExerciseModel } = require('../models/exercise.model');
const { ProfileModel } = require('../models/profile.model');
const { ensureExercisesSeeded } = require('./exercise.service');
const ApiError = require('../utils/ApiError');

function formatRoutine(routine) {
  if (!routine) return null;
  const r = routine.toObject ? routine.toObject({ virtuals: true }) : { ...routine };
  if (!r.exercises && r.schedule) {
    r.exercises = r.schedule.flatMap((d) => d.exercises || []);
  }
  return r;
}

const routinesSeedData = require('../seeds/routines.seed.data');

async function ensureRoutinesSeeded() {
  if (mongoose.connection.readyState !== 1) {
    throw ApiError.serviceUnavailable('Workout routines are unavailable while the database is disconnected.');
  }

  const existingTemplates = await WorkoutRoutineModel.find({
    isTemplate: true,
    isArchived: false,
  }).select('name schedule').lean();
  if (!Array.isArray(routinesSeedData) || routinesSeedData.length === 0) {
    return;
  }

  const exerciseNames = [
    ...new Set(
      routinesSeedData.flatMap((routine) =>
        (routine.schedule || []).flatMap((day) =>
          (day.exercises || []).map((exercise) => exercise.exerciseName)
        )
      )
    ),
  ];
  await ensureExercisesSeeded(exerciseNames);
  const exercises = await ExerciseModel.find({ canonicalName: { $in: exerciseNames } })
    .select('canonicalName')
    .lean();
  const exerciseIdsByName = new Map(
    exercises.map((exercise) => [exercise.canonicalName, exercise._id])
  );

  const existingTemplatesByName = new Map(
    existingTemplates.map((routine) => [routine.name, routine])
  );
  const routinesToSeed = [];
  for (const routine of routinesSeedData) {
    const schedule = (routine.schedule || []).map((day) => ({
      ...day,
      exercises: (day.exercises || []).map((exercise) => {
        const exerciseId = exerciseIdsByName.get(exercise.exerciseName);
        if (!exerciseId) {
          throw ApiError.internal(
            `Cannot seed routine "${routine.name}": exercise "${exercise.exerciseName}" is missing from the exercise catalogue.`
          );
        }
        return { ...exercise, exerciseId };
      }),
    }));
    const existing = existingTemplatesByName.get(routine.name);
    const referencesAreCurrent = existing && schedule.every((day) => {
      const existingDay = existing.schedule?.find((item) => item.dayNumber === day.dayNumber);
      return day.exercises.every((exercise) =>
        existingDay?.exercises?.some(
          (stored) =>
            stored.exerciseName === exercise.exerciseName &&
            stored.exerciseId?.toString() === exercise.exerciseId.toString()
        )
      );
    });
    if (!referencesAreCurrent) {
      routinesToSeed.push({ ...routine, schedule });
    }
  }

  if (routinesToSeed.length === 0) return;

  console.log('🌱 [Routine Service] Ensuring global routine templates are persisted...');
  for (const routine of routinesToSeed) {
    await WorkoutRoutineModel.findOneAndUpdate(
      { name: routine.name, isTemplate: true },
      { $set: { ...routine, isArchived: false } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
}

/**
 * Lists active routines for a user, including pre-built system templates.
 */
async function getUserRoutines(userId) {
  await ensureRoutinesSeeded();

  const routines = await WorkoutRoutineModel.find({
    $or: [{ userId }, { isTemplate: true }],
    isArchived: false,
  })
    .sort({ isTemplate: -1, updatedAt: -1 })
    .lean();

  return routines.map(formatRoutine);
}

/**
 * Retrieves a single routine by ID with ownership verification.
 */
async function getRoutineById(id, userId) {
  const routine = await WorkoutRoutineModel.findById(id).lean();
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }

  // Allow access if owner or if it is a public template
  if (!routine.isTemplate && routine.userId.toString() !== userId.toString()) {
    throw ApiError.forbidden('You do not have access to view this routine');
  }

  return formatRoutine(routine);
}

/**
 * Creates a new custom routine for the user.
 */
async function createRoutine(userId, data) {
  let schedule = data.schedule || [];
  if (schedule.length === 0 && Array.isArray(data.exercises) && data.exercises.length > 0) {
    schedule = [
      {
        dayNumber: 1,
        dayName: data.name || 'Day 1',
        targetMuscleGroups: [],
        isRestDay: false,
        exercises: data.exercises,
      },
    ];
  }

  const routine = await WorkoutRoutineModel.create({
    name: data.name,
    description: data.description || '',
    splitType: data.splitType || 'CUSTOM',
    daysPerWeek: data.daysPerWeek || 4,
    schedule,
    userId,
    isTemplate: false,
    isArchived: false,
  });

  return formatRoutine(routine);
}

/**
 * Updates a routine with strict ownership check (BOLA defense).
 */
async function updateRoutine(id, userId, updates) {
  const routine = await WorkoutRoutineModel.findById(id);
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }

  if (routine.userId.toString() !== userId.toString()) {
    throw ApiError.forbidden('You are not authorized to modify this routine');
  }

  Object.assign(routine, updates);
  await routine.save();
  return routine;
}

/**
 * Archives (soft deletes) a user's routine.
 */
async function deleteRoutine(id, userId) {
  const routine = await WorkoutRoutineModel.findById(id);
  if (!routine || routine.isArchived) {
    throw ApiError.notFound('Workout routine not found');
  }

  if (routine.userId.toString() !== userId.toString()) {
    throw ApiError.forbidden('You are not authorized to delete this routine');
  }

  routine.isArchived = true;
  await routine.save();
  return { success: true, message: 'Routine archived successfully' };
}

/**
 * Automatically generates a personalized routine based on profile or inputs.
 * Splits:
 *   3 days -> FULL_BODY (A, B, C)
 *   4 days -> UPPER_LOWER (Upper 1, Lower 1, Upper 2, Lower 2)
 *   5-6 days -> PUSH_PULL_LEGS
 */
async function generateAutoRoutine(userId, overrides = {}) {
  const profile = await ProfileModel.findOne({ userId }).lean();

  const days = overrides.daysPerWeek || profile?.trainingDaysPerWeek || 4;
  const goal = overrides.primaryGoal || profile?.primaryGoal || 'STRENGTH';
  let split = overrides.splitType;

  if (!split) {
    if (days <= 3) split = 'FULL_BODY';
    else if (days === 4) split = 'UPPER_LOWER';
    else split = 'PUSH_PULL_LEGS';
  }

  // Query available exercises from catalog
  const equipment = profile?.equipmentAccess || ['BODYWEIGHT', 'BARBELL', 'DUMBBELLS'];
  const allExercises = await ExerciseModel.find({
    isPublished: true,
    equipmentRequired: { $in: equipment },
  }).lean();

  const schedule = buildSplitSchedule(split, days, allExercises, goal);

  const routine = await WorkoutRoutineModel.create({
    userId,
    name: `Personalized ${formatSplitName(split)} (${days}-Day)`,
    description: `Auto-generated training program optimized for ${goal.toLowerCase()} with ${days} sessions per week.`,
    splitType: split,
    daysPerWeek: days,
    isTemplate: false,
    schedule,
  });

  return routine;
}

// ───────────────────── Split Builders ─────────────────────

function buildSplitSchedule(split, days, exercises, goal) {
  const schedule = [];

  const findExercise = (pattern, fallback) => {
    const match = exercises.find((e) => e.movementPattern === pattern);
    if (match) {
      return {
        exerciseId: match._id,
        exerciseName: match.canonicalName,
        targetSets: goal === 'STRENGTH' ? 4 : 3,
        targetRepsMin: goal === 'STRENGTH' ? 5 : 8,
        targetRepsMax: goal === 'STRENGTH' ? 8 : 12,
        targetRpe: 8,
        restSeconds: goal === 'STRENGTH' ? 120 : 90,
      };
    }
    return fallback;
  };

  if (split === 'FULL_BODY') {
    for (let dayNum = 1; dayNum <= Math.min(3, days); dayNum++) {
      const dayLetter = String.fromCharCode(64 + dayNum);
      const isEven = dayNum % 2 === 0;

      schedule.push({
        dayNumber: dayNum,
        dayName: `Full Body ${dayLetter}`,
        targetMuscleGroups: ['Chest', 'Back', 'Quadriceps', 'Hamstrings', 'Deltoids'],
        isRestDay: false,
        exercises: [
          {
            ...findExercise(isEven ? 'HINGE' : 'SQUAT'),
            orderIndex: 0,
          },
          {
            ...findExercise(isEven ? 'PUSH_VERTICAL' : 'PUSH_HORIZONTAL'),
            orderIndex: 1,
          },
          {
            ...findExercise(isEven ? 'PULL_HORIZONTAL' : 'PULL_VERTICAL'),
            orderIndex: 2,
          },
          {
            ...findExercise(isEven ? 'SQUAT' : 'HINGE'),
            orderIndex: 3,
          },
          {
            ...findExercise('CORE'),
            orderIndex: 4,
          },
        ].filter((e) => e && e.exerciseId),
      });
    }
  } else if (split === 'UPPER_LOWER') {
    const dayBlueprints = [
      { name: 'Upper Strength', upper: true },
      { name: 'Lower Strength', upper: false },
      { name: 'Upper Hypertrophy', upper: true },
      { name: 'Lower Hypertrophy', upper: false },
    ];

    for (let i = 0; i < Math.min(4, days); i++) {
      const bp = dayBlueprints[i];
      if (bp.upper) {
        schedule.push({
          dayNumber: i + 1,
          dayName: bp.name,
          targetMuscleGroups: ['Chest', 'Back', 'Shoulders', 'Arms'],
          isRestDay: false,
          exercises: [
            { ...findExercise('PUSH_HORIZONTAL'), orderIndex: 0 },
            { ...findExercise('PULL_HORIZONTAL'), orderIndex: 1 },
            { ...findExercise('PUSH_VERTICAL'), orderIndex: 2 },
            { ...findExercise('PULL_VERTICAL'), orderIndex: 3 },
            { ...findExercise('ISOLATION'), orderIndex: 4 },
          ].filter((e) => e && e.exerciseId),
        });
      } else {
        schedule.push({
          dayNumber: i + 1,
          dayName: bp.name,
          targetMuscleGroups: ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves', 'Core'],
          isRestDay: false,
          exercises: [
            { ...findExercise('SQUAT'), orderIndex: 0 },
            { ...findExercise('HINGE'), orderIndex: 1 },
            { ...findExercise('SQUAT'), orderIndex: 2 },
            { ...findExercise('CORE'), orderIndex: 3 },
          ].filter((e) => e && e.exerciseId),
        });
      }
    }
  } else {
    // PUSH_PULL_LEGS
    const pplTypes = ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs'];
    for (let i = 0; i < Math.min(6, days); i++) {
      const type = pplTypes[i];
      let patterns = [];
      let muscles = [];

      if (type === 'Push') {
        patterns = ['PUSH_HORIZONTAL', 'PUSH_VERTICAL', 'PUSH_HORIZONTAL', 'ISOLATION'];
        muscles = ['Chest', 'Shoulders', 'Triceps'];
      } else if (type === 'Pull') {
        patterns = ['PULL_VERTICAL', 'PULL_HORIZONTAL', 'PULL_HORIZONTAL', 'ISOLATION'];
        muscles = ['Lats', 'Upper Back', 'Biceps'];
      } else {
        patterns = ['SQUAT', 'HINGE', 'SQUAT', 'CORE'];
        muscles = ['Quads', 'Hamstrings', 'Glutes', 'Calves'];
      }

      schedule.push({
        dayNumber: i + 1,
        dayName: `${type} Day`,
        targetMuscleGroups: muscles,
        isRestDay: false,
        exercises: patterns
          .map((pat, idx) => ({ ...findExercise(pat), orderIndex: idx }))
          .filter((e) => e && e.exerciseId),
      });
    }
  }

  return schedule;
}

function formatSplitName(split) {
  switch (split) {
    case 'FULL_BODY':
      return 'Full Body Split';
    case 'UPPER_LOWER':
      return 'Upper / Lower Split';
    case 'PUSH_PULL_LEGS':
      return 'Push / Pull / Legs Split';
    default:
      return 'Custom Routine';
  }
}

module.exports = {
  getUserRoutines,
  getRoutineById,
  createRoutine,
  updateRoutine,
  deleteRoutine,
  generateAutoRoutine,
};
