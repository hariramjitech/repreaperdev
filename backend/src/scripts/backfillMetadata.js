require('dotenv').config();
const env = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const {
  ExerciseModel,
  inferExerciseLaterality,
  inferMechanics,
  inferForce,
  inferExerciseType,
  buildExerciseCodePrefix,
} = require('../models/exercise.model');
const { WorkoutSessionModel } = require('../models/workoutSession.model');
const { NutritionFoodModel, NutritionFoodCategories } = require('../models/nutritionFood.model');
const { computeDetailedSessionMetrics } = require('../services/workout/workoutSession.helper');
const { enrichFoodBatch } = require('../services/gemini.service');

const DRY_RUN = process.argv.includes('--dry-run');
const USE_AI = !process.argv.includes('--no-ai') && Boolean(env.GEMINI_API_KEYS?.length || env.GEMINI_API_KEY);

async function backfillExercises(options = {}) {
  const dryRun = options.dryRun !== undefined ? Boolean(options.dryRun) : DRY_RUN;
  const exercises = await ExerciseModel.find({}).sort({ canonicalName: 1 }).lean();
  const usedCodes = new Set(exercises.map((e) => e.exerciseCode).filter(Boolean));
  const prefixCounters = new Map();

  for (const code of usedCodes) {
    const match = String(code).match(/^([A-Z]+)-(\d+)$/);
    if (match) {
      const prefix = match[1];
      const num = parseInt(match[2], 10);
      prefixCounters.set(prefix, Math.max(prefixCounters.get(prefix) || 0, num));
    }
  }

  const ops = [];
  for (const ex of exercises) {
    const updates = {};

    if (!ex.exerciseCode) {
      const prefix = buildExerciseCodePrefix(ex.primaryMuscle);
      let nextNum = (prefixCounters.get(prefix) || 0) + 1;
      let candidate = `${prefix}-${String(nextNum).padStart(3, '0')}`;
      while (usedCodes.has(candidate)) {
        nextNum += 1;
        candidate = `${prefix}-${String(nextNum).padStart(3, '0')}`;
      }
      prefixCounters.set(prefix, nextNum);
      usedCodes.add(candidate);
      updates.exerciseCode = candidate;
    }

    const inferredLaterality = inferExerciseLaterality(ex);
    if (ex.laterality !== inferredLaterality) {
      updates.laterality = inferredLaterality;
    }

    if (!ex.mechanics || (ex.mechanics === 'COMPOUND' && inferMechanics(ex) === 'ISOLATION')) {
      const mech = inferMechanics(ex);
      if (ex.mechanics !== mech) updates.mechanics = mech;
    }

    if (!ex.force || ex.force === 'OTHER') {
      const force = inferForce(ex);
      if (ex.force !== force) updates.force = force;
    }

    const inferredType = inferExerciseType(ex);
    if (!ex.exerciseType || (ex.exerciseType === 'STRENGTH' && inferredType !== 'STRENGTH')) {
      if (ex.exerciseType !== inferredType) updates.exerciseType = inferredType;
    }

    if (!Array.isArray(ex.targetMuscleGroups) || ex.targetMuscleGroups.length === 0) {
      const groups = [];
      if (ex.primaryMuscle) groups.push({ muscle: ex.primaryMuscle, role: 'PRIMARY' });
      (ex.secondaryMuscles || []).forEach((m) => groups.push({ muscle: m, role: 'SECONDARY' }));
      if (groups.length > 0) updates.targetMuscleGroups = groups;
    }

    if (Object.keys(updates).length > 0) {
      ops.push({
        updateOne: {
          filter: { _id: ex._id },
          update: { $set: updates },
        },
      });
    }
  }

  if (!dryRun && ops.length > 0) {
    await ExerciseModel.bulkWrite(ops);
  }
  console.log(`[Backfill] Exercises scanned: ${exercises.length}, updated: ${ops.length}`);
  return { scanned: exercises.length, updated: ops.length };
}

async function backfillWorkouts(options = {}) {
  const dryRun = options.dryRun !== undefined ? Boolean(options.dryRun) : DRY_RUN;
  const exercises = await ExerciseModel.find({})
    .select('exerciseCode canonicalName primaryMuscle secondaryMuscles equipmentRequired movementPattern laterality mechanics force exerciseType')
    .lean();
  const exerciseMetaMap = new Map(
    exercises.map((ex) => [
      String(ex._id),
      { ...ex, laterality: inferExerciseLaterality(ex) },
    ])
  );

  const cursor = WorkoutSessionModel.find({}).cursor();
  let scanned = 0;
  let updated = 0;
  let batch = [];

  for await (const session of cursor) {
    scanned += 1;
    const rawSets = Array.isArray(session.sets) ? session.sets.map((s) => (s.toObject ? s.toObject() : s)) : [];
    let setsChanged = false;

    const normalizedSets = rawSets.map((s) => {
      const meta = exerciseMetaMap.get(String(s.exerciseId));
      const laterality = meta?.laterality || s.laterality || 'BILATERAL';
      const sidesMultiplier =
        laterality === 'UNILATERAL' ? (s.sidesMultiplier === 1 ? 1 : 2) : 1;
      const exerciseCode = meta?.exerciseCode || s.exerciseCode || '';
      if (
        s.laterality !== laterality ||
        s.sidesMultiplier !== sidesMultiplier ||
        (exerciseCode && s.exerciseCode !== exerciseCode)
      ) {
        setsChanged = true;
      }
      return {
        ...s,
        ...(exerciseCode ? { exerciseCode } : {}),
        laterality,
        sidesMultiplier,
      };
    });

    const metrics = computeDetailedSessionMetrics(normalizedSets, exerciseMetaMap);
    const needsMetricUpdate =
      setsChanged ||
      session.totalReps !== metrics.totalReps ||
      session.totalExercises !== metrics.totalExercises ||
      session.totalVolumeKg !== metrics.totalVolumeKg ||
      session.totalSetsCount !== metrics.workingSetsCount ||
      !Array.isArray(session.musclesWorked) ||
      session.musclesWorked.length !== metrics.musclesWorked.length ||
      !Array.isArray(session.equipmentUsed) ||
      session.equipmentUsed.length !== metrics.equipmentUsed.length;

    if (needsMetricUpdate) {
      updated += 1;
      batch.push({
        updateOne: {
          filter: { _id: session._id },
          update: {
            $set: {
              ...(setsChanged ? { sets: normalizedSets } : {}),
              totalVolumeKg: metrics.totalVolumeKg,
              totalSetsCount: metrics.workingSetsCount,
              totalReps: metrics.totalReps,
              totalExercises: metrics.totalExercises,
              musclesWorked: metrics.musclesWorked,
              equipmentUsed: metrics.equipmentUsed,
            },
          },
        },
      });
    }

    if (batch.length >= 200) {
      if (!dryRun) await WorkoutSessionModel.bulkWrite(batch);
      batch = [];
    }
  }

  if (!dryRun && batch.length > 0) {
    await WorkoutSessionModel.bulkWrite(batch);
  }
  console.log(`[Backfill] Workouts scanned: ${scanned}, updated: ${updated}`);
  return { scanned, updated };
}

async function backfillFoods(options = {}) {
  const dryRun = options.dryRun !== undefined ? Boolean(options.dryRun) : DRY_RUN;
  const aiEnabled = options.useAi !== undefined ? Boolean(options.useAi) : USE_AI;
  const enrichBatch = typeof options.enrichBatch === 'function' ? options.enrichBatch : enrichFoodBatch;
  const foods = await NutritionFoodModel.find({}).lean();
  const deterministicOps = [];
  const aiCandidates = [];

  for (const f of foods) {
    const macroSum = (Number(f.protein) || 0) + (Number(f.carbs) || 0) + (Number(f.fat) || 0);
    if ((Number(f.calories) || 0) === 0 && macroSum > 0) {
      const estCalories = Math.round(
        (Number(f.protein) || 0) * 4 + (Number(f.carbs) || 0) * 4 + (Number(f.fat) || 0) * 9
      );
      deterministicOps.push({
        updateOne: {
          filter: { _id: f._id },
          update: { $set: { calories: estCalories } },
        },
      });
    }

    const hasMissingMacros = (Number(f.calories) || 0) === 0 && macroSum === 0;
    const cuisineTrimmed = String(f.cuisine || '').trim();
    const hasGenericCuisine = !cuisineTrimmed || /^general$/i.test(cuisineTrimmed);
    const hasMissingOrInvalidCategory = !f.category || !NutritionFoodCategories.includes(f.category);
    const needsAi = hasMissingMacros || hasGenericCuisine || hasMissingOrInvalidCategory;
    if (needsAi) {
      aiCandidates.push(f);
    }
  }

  if (!dryRun && deterministicOps.length > 0) {
    await NutritionFoodModel.bulkWrite(deterministicOps);
  }

  let aiUpdated = 0;
  if (aiEnabled && aiCandidates.length > 0) {
    const byId = new Map(aiCandidates.map((f) => [String(f._id), f]));
    for (let i = 0; i < aiCandidates.length; i += 20) {
      const chunk = aiCandidates.slice(i, i + 20);
      let enriched = [];
      try {
        enriched = await enrichBatch(chunk);
      } catch (err) {
        console.warn(`[Backfill] Gemini food enrichment failed for batch at index ${i}; continuing:`, err.message);
        continue;
      }
      if (!Array.isArray(enriched) || !enriched.length) {
        console.warn(`[Backfill] Gemini food enrichment returned empty/unavailable for batch at index ${i}; continuing.`);
        continue;
      }
      const aiOps = [];
      for (const item of enriched) {
        const orig = byId.get(String(item.id));
        if (!orig) continue;
        const patch = {};
        if (item.cuisine && typeof item.cuisine === 'string' && item.cuisine.trim() && item.cuisine.trim() !== orig.cuisine) {
          patch.cuisine = item.cuisine.trim().slice(0, 60);
        }
        if (NutritionFoodCategories.includes(item.category) && item.category !== orig.category) {
          patch.category = item.category;
        }
        const origMacroSum = (Number(orig.protein) || 0) + (Number(orig.carbs) || 0) + (Number(orig.fat) || 0);
        if (
          (Number(orig.calories) || 0) === 0 &&
          origMacroSum === 0 &&
          Number.isFinite(Number(item.calories)) &&
          Number(item.calories) > 0
        ) {
          patch.calories = Math.round(Number(item.calories));
          patch.protein = Math.max(0, Number(item.protein) || 0);
          patch.carbs = Math.max(0, Number(item.carbs) || 0);
          patch.fat = Math.max(0, Number(item.fat) || 0);
        }
        if (Object.keys(patch).length > 0) {
          aiUpdated += 1;
          aiOps.push({ updateOne: { filter: { _id: orig._id }, update: { $set: patch } } });
        }
      }
      if (!dryRun && aiOps.length > 0) {
        await NutritionFoodModel.bulkWrite(aiOps);
      }
    }
  }

  console.log(
    `[Backfill] Foods scanned: ${foods.length}, deterministic updates: ${deterministicOps.length}, AI updates: ${aiUpdated} (AI enabled: ${aiEnabled})`
  );
  return {
    scanned: foods.length,
    deterministicUpdated: deterministicOps.length,
    aiUpdated,
    aiCandidates: aiCandidates.length,
  };
}

async function main() {
  console.log(`[Backfill] Starting metadata backfill (dryRun=${DRY_RUN}, useAi=${USE_AI})...`);
  await connectDatabase();
  try {
    await backfillExercises();
    await backfillWorkouts();
    await backfillFoods();
    console.log('[Backfill] Completed successfully.');
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Backfill] Failed:', err);
    process.exit(1);
  });
}

module.exports = {
  backfillExercises,
  backfillWorkouts,
  backfillFoods,
  inferMechanics,
  inferForce,
  inferExerciseType,
};
