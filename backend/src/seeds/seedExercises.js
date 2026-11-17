const { ExerciseModel } = require('../models/exercise.model');
const { ExerciseSubstitutionModel } = require('../models/exerciseSubstitution.model');
const { WorkoutRoutineModel } = require('../models/workoutRoutine.model');
const exercisesData = [
  ...require('./exercises.seed.data'),
  ...require('./exercises.seed.sourced'),
];
const routinesSeedData = require('./routines.seed.data');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { ensureExerciseSubstitutionsSeeded } = require('../services/exercise.service');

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
    // SQUAT VARIATIONS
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
      target: 'Hack Squat',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Fixed machine trajectory providing maximum quad isolation with back support.',
    },
    {
      source: 'Barbell Back Squat',
      target: 'Bulgarian Split Squat',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Unilateral compound alternative matching quad and glute hypertrophy demand.',
    },
    {
      source: 'Barbell Back Squat',
      target: 'Front Squat',
      equivalenceType: 'PROGRESSION',
      rationale: 'Demands greater upright thoracic posture and anterior core stability.',
    },
    {
      source: 'Barbell Back Squat',
      target: 'Bodyweight Air Squat',
      equivalenceType: 'REGRESSION',
      rationale: 'Unweighted alternative for deloads or zero-equipment environments.',
    },
    {
      source: 'Bodyweight Air Squat',
      target: 'Pistol Squat',
      equivalenceType: 'PROGRESSION',
      rationale: 'Elite single-leg strength and balance progression.',
    },

    // HINGE VARIATIONS
    {
      source: 'Conventional Barbell Deadlift',
      target: 'Trap Bar Deadlift',
      equivalenceType: 'REGRESSION',
      rationale: 'Neutral grip and centered mass reduces shear stress on the lumbar spine.',
    },
    {
      source: 'Conventional Barbell Deadlift',
      target: 'Sumo Deadlift',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Wider stance reduces vertical displacement and increases adductor/quad drive.',
    },
    {
      source: 'Conventional Barbell Deadlift',
      target: 'Romanian Deadlift',
      equivalenceType: 'REGRESSION',
      rationale: 'Isolates hamstring and glute hinge pattern with less central nervous fatigue.',
    },
    {
      source: 'Conventional Barbell Deadlift',
      target: 'Kettlebell Swing',
      equivalenceType: 'HOME_ALTERNATIVE',
      rationale: 'Dynamic hip hinge requiring only a kettlebell.',
    },
    {
      source: 'Romanian Deadlift',
      target: 'Dumbbell Romanian Deadlift',
      equivalenceType: 'HOME_ALTERNATIVE',
      rationale: 'Dumbbell variation allowing independent arm travel and wrist freedom.',
    },
    {
      source: 'Barbell Hip Thrust',
      target: 'Dumbbell Hip Thrust',
      equivalenceType: 'HOME_ALTERNATIVE',
      rationale: 'Accessible alternative when a barbell or bumper plates are unavailable.',
    },
    {
      source: 'Barbell Hip Thrust',
      target: 'Glute Bridge',
      equivalenceType: 'REGRESSION',
      rationale: 'Floor-based unweighted glute hinge for lower fatigue or warm-ups.',
    },
    {
      source: 'Lying Leg Curl',
      target: 'Seated Leg Curl',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Seated hip flexion position places hamstrings in optimal stretch for hypertrophy.',
    },
    {
      source: 'Lying Leg Curl',
      target: 'Nordic Hamstring Curl',
      equivalenceType: 'PROGRESSION',
      rationale: 'High-intensity eccentric bodyweight knee flexion.',
    },

    // BENCH & HORIZONTAL PUSH VARIATIONS
    {
      source: 'Barbell Bench Press',
      target: 'Flat Dumbbell Bench Press',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Provides greater unilateral range of motion and shoulder joint freedom.',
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
      source: 'Barbell Bench Press',
      target: 'Machine Chest Press',
      equivalenceType: 'REGRESSION',
      rationale: 'Fixed plane eliminates stabilizer demand and permits safe failure training.',
    },
    {
      source: 'Incline Barbell Bench Press',
      target: 'Incline Dumbbell Bench Press',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Deep upper chest stretch with unilateral control.',
    },
    {
      source: 'Standard Push-up',
      target: 'Incline Push-up',
      equivalenceType: 'REGRESSION',
      rationale: 'Elevated hands reduce relative bodyweight load.',
    },
    {
      source: 'Standard Push-up',
      target: 'Diamond Push-up',
      equivalenceType: 'PROGRESSION',
      rationale: 'Narrow hand base shifts mechanical advantage directly onto triceps.',
    },
    {
      source: 'Cable Chest Fly',
      target: 'Pec Deck Machine Fly',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Machine fly provides equivalent chest adduction in a seated position.',
    },

    // OVERHEAD & VERTICAL PUSH VARIATIONS
    {
      source: 'Standing Overhead Press',
      target: 'Seated Dumbbell Shoulder Press',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Reduces core stabilization requirement while targeting deltoids.',
    },
    {
      source: 'Standing Overhead Press',
      target: 'Push Press',
      equivalenceType: 'PROGRESSION',
      rationale: 'Integrates explosive lower body drive to handle heavier loads.',
    },
    {
      source: 'Standing Overhead Press',
      target: 'Machine Shoulder Press',
      equivalenceType: 'REGRESSION',
      rationale: 'Stable guided vertical track eliminating core fatigue.',
    },
    {
      source: 'Standing Overhead Press',
      target: 'Handstand Push-up',
      equivalenceType: 'PROGRESSION',
      rationale: 'Extreme bodyweight vertical press requiring balance and shoulder strength.',
    },
    {
      source: 'Handstand Push-up',
      target: 'Pike Push-up',
      equivalenceType: 'REGRESSION',
      rationale: 'Ground-based progression building deltoid strength for handstands.',
    },
    {
      source: 'Standing Dumbbell Lateral Raise',
      target: 'Cable Lateral Raise',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Maintains consistent resistance throughout the entire range of motion.',
    },
    {
      source: 'Face Pull',
      target: 'Dumbbell Rear Delt Fly',
      equivalenceType: 'HOME_ALTERNATIVE',
      rationale: 'Dumbbell-based horizontal pull for posterior deltoid training.',
    },

    // ROW & PULL VARIATIONS
    {
      source: 'Bent-Over Barbell Row',
      target: 'Single-Arm Dumbbell Row',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Unilateral row eliminates lower back fatigue and balances strength asymmetries.',
    },
    {
      source: 'Bent-Over Barbell Row',
      target: 'Seated Cable Row',
      equivalenceType: 'REGRESSION',
      rationale: 'Fixed machine trajectory protects lower back during heavy rows.',
    },
    {
      source: 'Bent-Over Barbell Row',
      target: 'Chest-Supported Incline Row',
      equivalenceType: 'REGRESSION',
      rationale: 'Eliminates axial spinal loading to isolate rhomboids and mid-traps.',
    },
    {
      source: 'Bent-Over Barbell Row',
      target: 'T-Bar Row',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Semi-fixed pivot provides heavy compound mid-back overload.',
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
      source: 'Overhand Pull-up',
      target: 'Neutral Grip Pull-Up',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Relieves subacromial shoulder stress via neutral wrist positioning.',
    },
    {
      source: 'Overhand Pull-up',
      target: 'Inverted Row',
      equivalenceType: 'REGRESSION',
      rationale: 'Horizontal bodyweight pull for lifters progressing toward their first pull-up.',
    },

    // ARMS & ISOLATION VARIATIONS
    {
      source: 'Barbell Bicep Curl',
      target: 'EZ-Bar Bicep Curl',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Cambered bar relieves wrist and forearm pronation strain.',
    },
    {
      source: 'Barbell Bicep Curl',
      target: 'Incline Dumbbell Curl',
      equivalenceType: 'PROGRESSION',
      rationale: 'Hyperextended shoulder position emphasizes the long head of the biceps.',
    },
    {
      source: 'Barbell Bicep Curl',
      target: 'Dumbbell Hammer Curl',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Neutral grip targets the brachialis and brachioradialis.',
    },
    {
      source: 'Triceps Rope Pushdown',
      target: 'Lying Triceps Extension (Skullcrusher)',
      equivalenceType: 'PROGRESSION',
      rationale: 'Free weight triceps overload requiring stabilization and eccentric control.',
    },
    {
      source: 'Lying Triceps Extension (Skullcrusher)',
      target: 'Overhead Dumbbell Triceps Extension',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Overhead angle places the long head of the triceps under maximal stretch.',
    },

    // CORE VARIATIONS
    {
      source: 'Hanging Leg Raise',
      target: 'Kneeling Cable Crunch',
      equivalenceType: 'DIRECT_EQUIVALENT',
      rationale: 'Loaded spinal flexion isolating the rectus abdominis.',
    },
    {
      source: 'Ab Wheel Rollout',
      target: 'Forearm Plank',
      equivalenceType: 'REGRESSION',
      rationale: 'Static isometric core brace building stability for rollouts.',
    },

    // CARRY VARIATIONS
    {
      source: 'Farmers Walk',
      target: 'Suitcase Carry',
      equivalenceType: 'PROGRESSION',
      rationale: 'Unilateral load forces intense anti-lateral flexion recruitment of obliques.',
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

  await ensureExerciseSubstitutionsSeeded();
  console.log(`✅ [Seed] Successfully mapped ${subCount} substitution relationships.`);

  // ── SEED WORKOUT ROUTINE TEMPLATES ──
  console.log('🌱 [Seed] Seeding global workout routine templates...');
  let routineCount = 0;
  for (const routine of routinesSeedData) {
    const populatedSchedule = (routine.schedule || []).map((day) => ({
      ...day,
      exercises: (day.exercises || []).map((ex) => {
        const exerciseId = byName[ex.exerciseName];
        if (!exerciseId) {
          throw new Error(
            `Cannot seed routine "${routine.name}": exercise "${ex.exerciseName}" is missing from the exercise catalogue.`
          );
        }
        return { ...ex, exerciseId };
      }),
    }));

    await WorkoutRoutineModel.findOneAndUpdate(
      { name: routine.name, isTemplate: true },
      {
        $set: {
          ...routine,
          schedule: populatedSchedule,
          isArchived: false,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    routineCount++;
  }

  console.log(`✅ [Seed] Successfully seeded ${routineCount} global workout routines.`);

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
