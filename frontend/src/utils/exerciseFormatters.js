/**
 * Normalizes exercise muscle group entries, contraindications, and substitutions
 * across varying backend shapes (strings vs subdocuments like { muscle, role, _id }).
 */

export function getMuscleName(entry) {
  if (!entry) return '';
  if (typeof entry === 'string') return entry.trim();
  if (typeof entry === 'object') {
    return String(entry.muscle || entry.name || entry.label || '').trim();
  }
  return String(entry).trim();
}

export function getMuscleRole(entry, fallbackRole = 'SECONDARY') {
  if (!entry || typeof entry !== 'object') return fallbackRole;
  const role = String(entry.role || fallbackRole).toUpperCase();
  if (role === 'PRIMARY' || role === 'SECONDARY' || role === 'STABILIZER') {
    return role;
  }
  return fallbackRole;
}

export function normalizeTargetMuscleGroups(exercise) {
  if (!exercise) return [];
  const raw = Array.isArray(exercise.targetMuscleGroups) && exercise.targetMuscleGroups.length > 0
    ? exercise.targetMuscleGroups
    : [
        ...(exercise.primaryMuscle ? [{ muscle: exercise.primaryMuscle, role: 'PRIMARY' }] : []),
        ...((exercise.secondaryMuscles || []).map((m) => ({ muscle: m, role: 'SECONDARY' }))),
      ];

  const seen = new Set();
  const normalized = [];

  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    const muscle = getMuscleName(item);
    if (!muscle) continue;
    const key = muscle.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const role = typeof item === 'object'
      ? getMuscleRole(item, i === 0 ? 'PRIMARY' : 'SECONDARY')
      : (exercise.primaryMuscle && key === String(exercise.primaryMuscle).trim().toLowerCase()
          ? 'PRIMARY'
          : i === 0
            ? 'PRIMARY'
            : 'SECONDARY');

    normalized.push({ muscle, role });
  }

  return normalized;
}

export function getTargetMuscleNames(exercise) {
  return normalizeTargetMuscleGroups(exercise).map((item) => item.muscle);
}

export function formatEnumLabel(value, fallback = '') {
  if (!value) return fallback;
  return String(value)
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function getExerciseMetadata(exercise) {
  if (!exercise) {
    return {
      exerciseCode: '',
      exerciseType: '',
      mechanics: '',
      force: '',
      laterality: '',
      equipment: 'Bodyweight',
      skillLevel: 'Beginner',
      movementPattern: '',
    };
  }
  return {
    exerciseCode: exercise.exerciseCode ? String(exercise.exerciseCode).trim().toUpperCase() : '',
    exerciseType: exercise.exerciseType ? formatEnumLabel(exercise.exerciseType) : '',
    mechanics: exercise.mechanics ? formatEnumLabel(exercise.mechanics) : '',
    force: exercise.force ? formatEnumLabel(exercise.force) : '',
    laterality: exercise.laterality ? formatEnumLabel(exercise.laterality) : '',
    equipment: formatEnumLabel(exercise.equipmentRequired || exercise.equipment || '', 'Bodyweight'),
    skillLevel: formatEnumLabel(exercise.skillLevel || 'BEGINNER', 'Beginner'),
    movementPattern: exercise.movementPattern ? formatEnumLabel(exercise.movementPattern) : '',
  };
}

export function resolveSubstitutionTarget(sub, currentExerciseId) {
  if (!sub) return null;
  if (typeof sub === 'string') {
    return {
      name: sub,
      equipment: '',
      primaryMuscle: '',
      equivalenceType: 'Equivalent',
      rationale: null,
      adjustmentNotes: null,
    };
  }

  const currentIdStr = currentExerciseId ? String(currentExerciseId) : '';
  const targetEx = sub.targetExercise;
  const sourceEx = sub.sourceExercise;

  let altExercise = null;
  if (sub.direction === 'INCOMING') {
    altExercise = sourceEx || targetEx;
  } else if (targetEx && currentIdStr && String(targetEx._id || targetEx.id || '') === currentIdStr && sourceEx) {
    altExercise = sourceEx;
  } else {
    altExercise = targetEx || sourceEx;
  }

  const name =
    altExercise?.canonicalName ||
    altExercise?.name ||
    sub.name ||
    'Alternative';

  return {
    id: altExercise?._id || altExercise?.id || sub._id || null,
    exerciseCode: altExercise?.exerciseCode ? String(altExercise.exerciseCode).trim().toUpperCase() : '',
    name,
    equipment: formatEnumLabel(altExercise?.equipmentRequired || altExercise?.equipment || ''),
    primaryMuscle: altExercise?.primaryMuscle || '',
    equivalenceType: formatEnumLabel(sub.equivalenceType || 'EQUIVALENT'),
    rationale: sub.rationale || null,
    adjustmentNotes: sub.adjustmentNotes || null,
  };
}

export function normalizeContraindications(exercise) {
  if (!exercise) return [];
  const items = [];
  const seen = new Set();

  if (Array.isArray(exercise.contraindicationDetails)) {
    for (const detail of exercise.contraindicationDetails) {
      if (!detail) continue;
      const text = typeof detail === 'string'
        ? detail.trim()
        : String(detail.description || detail.message || '').trim();
      if (!text || seen.has(text.toLowerCase())) continue;
      seen.add(text.toLowerCase());
      items.push({
        description: text,
        severity: typeof detail === 'object' && detail.severity ? String(detail.severity).toUpperCase() : 'NOTE',
        affectedPopulation: typeof detail === 'object' ? String(detail.affectedPopulation || '').trim() : '',
      });
    }
  }

  if (Array.isArray(exercise.contraindications)) {
    for (const entry of exercise.contraindications) {
      if (!entry) continue;
      const text = typeof entry === 'string'
        ? entry.trim()
        : String(entry.description || entry.message || '').trim();
      if (!text || seen.has(text.toLowerCase())) continue;
      seen.add(text.toLowerCase());
      items.push({
        description: text,
        severity: typeof entry === 'object' && entry.severity ? String(entry.severity).toUpperCase() : 'CAUTION',
        affectedPopulation: typeof entry === 'object' ? String(entry.affectedPopulation || '').trim() : '',
      });
    }
  }

  return items;
}
