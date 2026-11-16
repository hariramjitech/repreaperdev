const mongoose = require('mongoose');
const { ExerciseModel } = require('../models/exercise.model');
const { ExerciseSubstitutionModel } = require('../models/exerciseSubstitution.model');
const exercisesData = require('./exercises.seed.data');
const { connectDatabase, disconnectDatabase } = require('../config/database');

async function seedExercises() {
  console.log('🌱 [Seed] Seeding exercise catalogue into MongoDB...');
  await connectDatabase();

  let insertedCount = 0;
  let updatedCount = 0;

  for (const ex of exercisesData) {
    const res = await ExerciseModel.findOneAndUpdate(
      { canonicalName: ex.canonicalName },
      { $set: ex },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (res.isNew) {
      insertedCount++;
    } else {
      updatedCount++;
    }
  }

  console.log(`✅ [Seed] Exercises processed: ${exercisesData.length} total.`);

  // ── SEED BIOMECHANICAL SUBSTITUTIONS ──
  console.log('🌱 [Seed] Mapping standard biomechanical substitutions...');

  // Map of canonical names for easy ID lookup
  const allExercises = await ExerciseModel.find({}).lean();
  const byName = {};
  allExercises.forEach((e) => {
    byName[e.canonicalName] = e._id;
  });

  const substitutionPairs = [
    {
      source: 'Barbell Back Squat',
      target: 'Goblet Squat',
      equivalenceType: 'HOME_ALTERNATIVE',
      rationale: 'Replaces barbell with dumbbells/kettlebells for home workouts or beginners.',
    },
    {
      source: 'Barbell Back Squat',
      target: 'Leg Press',
      equivalenceType: 'REGRESSION',
      rationale: 'Removes spinal load while overloading quadriceps and glutes safely.',
    },
    {
      source: 'Barbell Back Squat',
      target: 'Bodyweight Air Squat',
      equivalenceType: 'REGRESSION',
      rationale: 'Unweighted alternative for deloads or zero-equipment environments.',
    },
    {
      source: 'Barbell Bench Press',
      target: 'Flat Dumbbell Bench Press',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Provides greater unilateral range of motion and joint freedom.',
    },
    {
      source: 'Barbell Bench Press',
      target: 'Standard Push-up',
      equivalenceType: 'HOME_ALTERNATIVE',
      rationale: 'Bodyweight alternative requiring no equipment.',
    },
    {
      source: 'Barbell Bench Press',
      target: 'Parallel Bar Dips',
      equivalenceType: 'PROGRESSION',
      rationale: 'Intense compound movement for lower pec and tricep overload.',
    },
    {
      source: 'Conventional Barbell Deadlift',
      target: 'Romanian Deadlift',
      equivalenceType: 'REGRESSION',
      rationale: 'Isolates hamstring and glute hinge pattern with less central fatigue.',
    },
    {
      source: 'Conventional Barbell Deadlift',
      target: 'Kettlebell Swing',
      equivalenceType: 'HOME_ALTERNATIVE',
      rationale: 'Dynamic hip hinge requiring only a kettlebell.',
    },
    {
      source: 'Standing Overhead Press',
      target: 'Seated Dumbbell Shoulder Press',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Reduces core stabilization requirement while targeting deltoids.',
    },
    {
      source: 'Overhand Pull-up',
      target: 'Lat Pulldown',
      equivalenceType: 'REGRESSION',
      rationale: 'Allows progressive resistance below bodyweight for high-volume hypertrophy.',
    },
    {
      source: 'Overhand Pull-up',
      target: 'Chin-up',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Shifts more load onto biceps while still training vertical pull.',
    },
    {
      source: 'Bent-Over Barbell Row',
      target: 'Single-Arm Dumbbell Row',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Unilateral row eliminates lower back fatigue.',
    },
    {
      source: 'Bent-Over Barbell Row',
      target: 'Seated Cable Row',
      equivalenceType: 'REGRESSION',
      rationale: 'Fixed machine trajectory protects lower back during heavy rows.',
    },
  ];

  let subCount = 0;
  for (const pair of substitutionPairs) {
    const sourceId = byName[pair.source];
    const targetId = byName[pair.target];
    if (sourceId && targetId) {
      await ExerciseSubstitutionModel.findOneAndUpdate(
        { sourceExerciseId: sourceId, targetExerciseId: targetId },
        {
          equivalenceType: pair.equivalenceType,
          rationale: pair.rationale,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      subCount++;
    }
  }

  console.log(`✅ [Seed] Successfully mapped ${subCount} substitution relationships.`);
  await disconnectDatabase();
}

if (require.main === module) {
  seedExercises()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ [Seed Error]:', err);
      process.exit(1);
    });
}

module.exports = seedExercises;
