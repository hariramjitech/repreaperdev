/**
 * Exercise Catalogue Quality Gate — Issue #23
 *
 * Validates an exercise document before it is persisted.
 * Call validateExerciseQuality(doc) in createExercise and updateExercise.
 *
 * Returns { valid: boolean, warnings: string[], errors: string[] }
 *
 * ERRORS block the save (thrown as 400 by the caller).
 * WARNINGS are logged but do not block the save.
 */

const EQUIPMENT_KEYWORDS = [
  'barbell', 'dumbbell', 'cable', 'machine',
  'kettlebell', 'band', 'bodyweight', 'pull_up',
];

/**
 * Validates exercise quality. Can be called with a plain object or a Mongoose document.
 *
 * @param {Object} doc - Exercise data (canonicalName, primaryMuscle, instructions, aliases, equipmentRequired, etc.)
 * @returns {{ valid: boolean, warnings: string[], errors: string[] }}
 */
function validateExerciseQuality(doc) {
  const errors = [];
  const warnings = [];

  const name = doc.canonicalName || doc.name || '(unnamed)';

  // ── ERRORS (block save) ──────────────────────────────────────────────────

  // 1. Must have a primary muscle
  if (!doc.primaryMuscle || !String(doc.primaryMuscle).trim()) {
    errors.push(`"${name}": primaryMuscle is required.`);
  }

  // 2. Warn if fewer than 2 instruction steps are provided (instructions are optional but encouraged)
  const instructions = Array.isArray(doc.instructions) ? doc.instructions : [];
  const validInstructions = instructions.filter((s) => s && String(s).trim().length > 0);
  if (validInstructions.length < 2) {
    warnings.push(
      `"${name}": fewer than 2 instruction steps provided (found ${validInstructions.length}) — consider adding step-by-step form cues.`
    );
  }

  // 3. No duplicate aliases (case-insensitive)
  const aliases = Array.isArray(doc.aliases) ? doc.aliases : [];
  const lowerAliases = aliases.map((a) => String(a).toLowerCase().trim());
  const uniqueAliases = new Set(lowerAliases);
  if (uniqueAliases.size !== lowerAliases.length) {
    errors.push(`"${name}": aliases contain duplicates — remove repeated entries.`);
  }

  // 4. Canonical name must not clash with any of its own aliases
  const canonicalLower = String(name).toLowerCase().trim();
  if (lowerAliases.includes(canonicalLower)) {
    errors.push(
      `"${name}": canonicalName must not appear in its own aliases array.`
    );
  }

  // ── WARNINGS (logged, do not block save) ─────────────────────────────────

  // 5. No coaching cues provided
  const cues = Array.isArray(doc.coachingCues) ? doc.coachingCues : [];
  if (cues.filter((c) => c && String(c).trim()).length === 0) {
    warnings.push(`"${name}": no coachingCues provided — consider adding technique cues.`);
  }

  // 6. targetMuscleGroups not populated (pre-save hook should handle this, but flag if missing)
  const tmg = Array.isArray(doc.targetMuscleGroups) ? doc.targetMuscleGroups : [];
  if (tmg.length === 0 && !doc.primaryMuscle) {
    warnings.push(`"${name}": targetMuscleGroups is empty and primaryMuscle is not set.`);
  }

  // 7. Issue #19: alias implies different equipment than equipmentRequired
  if (doc.equipmentRequired) {
    const equipLower = String(doc.equipmentRequired).toLowerCase().replace(/_/g, '');
    for (const alias of aliases) {
      const aliasLower = String(alias).toLowerCase();
      for (const kw of EQUIPMENT_KEYWORDS) {
        const kwNorm = kw.replace(/_/g, '');
        if (aliasLower.includes(kwNorm) && !equipLower.includes(kwNorm)) {
          warnings.push(
            `"${name}": alias "${alias}" implies equipment "${kw}" which differs from equipmentRequired "${doc.equipmentRequired}". ` +
            `Consider creating a separate Exercise record for this variation instead of using an alias.`
          );
          break;
        }
      }
    }
  }

  // 8. Issue #18: remind about variation modeling
  if (aliases.length > 5) {
    warnings.push(
      `"${name}": has ${aliases.length} aliases. Materially different variations (different grip, ` +
      `stance, or equipment) should be separate Exercise records linked via ExerciseSubstitution, ` +
      `not aliases.`
    );
  }

  // 9. No demo media at all
  if (!doc.videoDemoUrl && !doc.imageDemoUrl) {
    warnings.push(`"${name}": no demonstration media (videoDemoUrl or imageDemoUrl) provided.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

module.exports = { validateExerciseQuality };
