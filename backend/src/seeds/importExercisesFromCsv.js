/**
 * Exercise CSV Import Utility for RepReaper
 *
 * Usage:
 *   node src/seeds/importExercisesFromCsv.js [optional-path-to-csv]
 *
 * Supports common columns from Kaggle datasets, Hevy/Strong exports, or custom sheets:
 *   - Name / Title / Exercise
 *   - Equipment / Equipment Required
 *   - Movement Pattern / Category / Type
 *   - Primary Muscle / BodyPart / Target
 *   - Skill Level / Level
 *   - Instructions / Cues / Description
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('../config/env');
const { ExerciseModel, MovementPatterns, EquipmentTypes, SkillLevels } = require('../models/exercise.model');

// Normalizers
function normalizeEquipment(raw = '') {
  const upper = raw.toUpperCase().trim();
  if (upper.includes('BARBELL') || upper.includes('EZ')) return 'BARBELL';
  if (upper.includes('DUMBBELL')) return 'DUMBBELLS';
  if (upper.includes('BODY') || upper.includes('CALISTHENIC') || upper.includes('NONE')) return 'BODYWEIGHT';
  if (upper.includes('CABLE')) return 'CABLES';
  if (upper.includes('MACHINE') || upper.includes('LEVER') || upper.includes('SLED')) return 'MACHINES';
  if (upper.includes('KETTLEBELL')) return 'KETTLEBELL';
  if (upper.includes('BAND')) return 'RESISTANCE_BANDS';
  if (upper.includes('PULL') || upper.includes('BAR')) return 'PULL_UP_BAR';
  return 'BARBELL';
}

function normalizeMovementPattern(raw = '', muscle = '') {
  const upper = raw.toUpperCase().trim();
  const muscleUpper = muscle.toUpperCase().trim();

  if (upper.includes('SQUAT') || upper.includes('LUNGE') || upper.includes('QUAD')) return 'SQUAT';
  if (upper.includes('HINGE') || upper.includes('DEADLIFT') || upper.includes('HAMSTRING') || upper.includes('GLUTE')) return 'HINGE';
  if (upper.includes('PUSH') || upper.includes('CHEST') || upper.includes('BENCH')) return 'PUSH_HORIZONTAL';
  if (upper.includes('OVERHEAD') || upper.includes('SHOULDER') || upper.includes('PRESS')) return 'PUSH_VERTICAL';
  if (upper.includes('PULL_UP') || upper.includes('LAT') || upper.includes('CHIN')) return 'PULL_VERTICAL';
  if (upper.includes('ROW') || upper.includes('BACK')) return 'PULL_HORIZONTAL';
  if (upper.includes('CORE') || upper.includes('ABS') || upper.includes('PLANK')) return 'CORE';
  if (upper.includes('CARRY') || upper.includes('FARMER')) return 'CARRY';
  if (upper.includes('ISOLATION') || upper.includes('ARM') || upper.includes('BICEPS') || upper.includes('TRICEPS') || upper.includes('CALF')) return 'ISOLATION';

  // Fallback heuristic based on target muscle
  if (muscleUpper.includes('CHEST')) return 'PUSH_HORIZONTAL';
  if (muscleUpper.includes('SHOULDER')) return 'PUSH_VERTICAL';
  if (muscleUpper.includes('LAT') || muscleUpper.includes('BACK')) return 'PULL_HORIZONTAL';
  if (muscleUpper.includes('QUAD')) return 'SQUAT';
  if (muscleUpper.includes('HAMSTRING') || muscleUpper.includes('GLUTE')) return 'HINGE';
  if (muscleUpper.includes('ABS')) return 'CORE';

  return 'ISOLATION';
}

function normalizeSkillLevel(raw = '') {
  const upper = raw.toUpperCase().trim();
  if (upper.includes('ADV')) return 'ADVANCED';
  if (upper.includes('INT')) return 'INTERMEDIATE';
  return 'BEGINNER';
}

/**
 * Parses a simple CSV format (handling basic commas and quoted strings)
 */
function parseCsv(csvText) {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const headers = splitCsvRow(lines[0]).map((h) => h.trim().toLowerCase());
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = splitCsvRow(lines[i]);
    if (values.length === 0) continue;
    const rowObj = {};
    headers.forEach((header, colIdx) => {
      rowObj[header] = values[colIdx] ? values[colIdx].trim() : '';
    });
    rows.push(rowObj);
  }

  return rows;
}

function splitCsvRow(row) {
  const result = [];
  let current = '';
  let insideQuote = false;

  for (let i = 0; i < row.length; i++) {
    const char = row[i];
    if (char === '"' || char === "'") {
      insideQuote = !insideQuote;
    } else if (char === ',' && !insideQuote) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

/**
 * Maps arbitrary CSV rows into canonical RepReaper ExerciseModel shape
 */
function mapRowToExercise(row) {
  const name =
    row.canonicalname ||
    row.name ||
    row.title ||
    row.exercise ||
    row.exercise_name ||
    '';

  if (!name || name.trim().length < 2) return null;

  const primaryMuscle =
    row.primarymuscle ||
    row.muscle ||
    row.target ||
    row.bodypart ||
    'Full Body';

  const rawEquip =
    row.equipmentrequired ||
    row.equipment ||
    row.equip ||
    'BARBELL';

  const rawPattern =
    row.movementpattern ||
    row.pattern ||
    row.category ||
    row.type ||
    '';

  const rawSkill =
    row.skilllevel ||
    row.level ||
    row.difficulty ||
    'BEGINNER';

  const instructions = row.instructions || row.description || row.desc || '';
  const parsedInstructions = instructions
    ? instructions.split(/\.\s+/).filter(Boolean).map((s) => (s.endsWith('.') ? s : `${s}.`))
    : ['Perform movement with strict control through complete active range of motion.'];

  return {
    canonicalName: name.trim(),
    aliases: [name.trim()],
    movementPattern: normalizeMovementPattern(rawPattern, primaryMuscle),
    primaryMuscle: primaryMuscle.trim(),
    secondaryMuscles: [],
    equipmentRequired: normalizeEquipment(rawEquip),
    skillLevel: normalizeSkillLevel(rawSkill),
    instructions: parsedInstructions,
    coachingCues: ['Maintain steady tempo', 'Brace core throughout movement'],
    contraindications: [],
    isPublished: true,
  };
}

async function runImport(filePath) {
  const resolvedPath = filePath || path.join(__dirname, 'exercises.csv');

  if (!fs.existsSync(resolvedPath)) {
    console.error(`❌ CSV file not found at: ${resolvedPath}`);
    console.log('💡 Tip: Place your CSV file in backend/src/seeds/exercises.csv or pass the file path:');
    console.log('   node src/seeds/importExercisesFromCsv.js C:\\path\\to\\my_exercises.csv');
    return;
  }

  console.log(`📄 Reading exercise CSV from: ${resolvedPath}`);
  const csvContent = fs.readFileSync(resolvedPath, 'utf8');
  const rows = parseCsv(csvContent);
  console.log(`📊 Found ${rows.length} rows in CSV.`);

  const exercisesToInsert = [];
  const seenNames = new Set();

  for (const row of rows) {
    const exercise = mapRowToExercise(row);
    if (exercise && !seenNames.has(exercise.canonicalName.toLowerCase())) {
      seenNames.add(exercise.canonicalName.toLowerCase());
      exercisesToInsert.push(exercise);
    }
  }

  console.log(`✅ Normalized ${exercisesToInsert.length} distinct exercises from CSV.`);

  if (exercisesToInsert.length === 0) {
    console.warn('⚠️ No valid exercises found in CSV.');
    return;
  }

  // Connect to MongoDB if not connected
  if (mongoose.connection.readyState !== 1) {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(config.MONGODB_URI, { autoIndex: true });
    console.log('✅ Connected to MongoDB.');
  }

  let insertedCount = 0;
  let skippedCount = 0;

  for (const ex of exercisesToInsert) {
    try {
      const existing = await ExerciseModel.findOne({
        canonicalName: { $regex: new RegExp(`^${ex.canonicalName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      });
      if (existing) {
        skippedCount++;
      } else {
        await ExerciseModel.create(ex);
        insertedCount++;
      }
    } catch {
      skippedCount++;
    }
  }

  console.log('====================================================');
  console.log(`🎉 CSV Import Completed!`);
  console.log(`✨ Inserted: ${insertedCount} new movements`);
  console.log(`⏭️  Skipped:  ${skippedCount} duplicates/existing`);
  console.log('====================================================');
}

module.exports = {
  parseCsv,
  mapRowToExercise,
  runImport,
};

if (require.main === module) {
  const targetFile = process.argv[2];
  runImport(targetFile)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Error importing CSV:', err);
      process.exit(1);
    });
}
