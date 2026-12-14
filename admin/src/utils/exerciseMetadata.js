export const EXERCISE_SEARCH_PLACEHOLDER =
  'Search exercises by name, code (e.g. CH-001), or muscle...';

export const EMPTY_EXERCISE_METADATA = {
  movementPatterns: [],
  equipmentTypes: [],
  skillLevels: [],
  lateralityTypes: [],
  exerciseTypes: [],
  mechanicsTypes: [],
  forceTypes: [],
  muscleRegions: [],
  defaults: {
    exerciseCode: '',
    canonicalName: '',
    movementPattern: '',
    primaryMuscle: '',
    equipmentRequired: '',
    skillLevel: '',
    laterality: '',
    exerciseType: '',
    mechanics: '',
    force: '',
    isPublished: true,
    requestReview: {
      movementPattern: '',
      equipmentRequired: '',
      skillLevel: '',
      laterality: '',
      exerciseType: '',
      mechanics: '',
      force: '',
    },
  },
};

function normalizeOptionList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item.value === 'string' && item.value.trim())
    .map((item) => ({
      value: item.value.trim(),
      label: String(item.label || item.value).trim(),
      ...(item.shortLabel ? { shortLabel: String(item.shortLabel).trim() } : {}),
    }));
}

export function normalizeExerciseMetadataResponse(raw) {
  const data = raw?.data && typeof raw.data === 'object' && !Array.isArray(raw.data) ? raw.data : raw;
  if (!data || typeof data !== 'object') {
    return { ...EMPTY_EXERCISE_METADATA };
  }

  const movementPatterns = normalizeOptionList(data.movementPatterns);
  const equipmentTypes = normalizeOptionList(data.equipmentTypes);
  const skillLevels = normalizeOptionList(data.skillLevels);
  const lateralityTypes = normalizeOptionList(data.lateralityTypes);
  const exerciseTypes = normalizeOptionList(data.exerciseTypes);
  const mechanicsTypes = normalizeOptionList(data.mechanicsTypes);
  const forceTypes = normalizeOptionList(data.forceTypes);
  const muscleRegions = Array.isArray(data.muscleRegions) ? data.muscleRegions : [];

  const rawDefaults = data.defaults || {};
  const rawReqDefaults = rawDefaults.requestReview || {};

  return {
    movementPatterns,
    equipmentTypes,
    skillLevels,
    lateralityTypes,
    exerciseTypes,
    mechanicsTypes,
    forceTypes,
    muscleRegions,
    defaults: {
      exerciseCode: rawDefaults.exerciseCode ?? '',
      canonicalName: rawDefaults.canonicalName ?? '',
      movementPattern: rawDefaults.movementPattern || movementPatterns[0]?.value || '',
      primaryMuscle: rawDefaults.primaryMuscle ?? '',
      equipmentRequired: rawDefaults.equipmentRequired || equipmentTypes[0]?.value || '',
      skillLevel: rawDefaults.skillLevel || skillLevels[0]?.value || '',
      laterality: rawDefaults.laterality || lateralityTypes[0]?.value || '',
      exerciseType: rawDefaults.exerciseType || exerciseTypes[0]?.value || '',
      mechanics: rawDefaults.mechanics || mechanicsTypes[0]?.value || '',
      force: rawDefaults.force || forceTypes[0]?.value || '',
      isPublished: rawDefaults.isPublished !== false,
      requestReview: {
        movementPattern:
          rawReqDefaults.movementPattern || rawDefaults.movementPattern || movementPatterns[0]?.value || '',
        equipmentRequired:
          rawReqDefaults.equipmentRequired || rawDefaults.equipmentRequired || equipmentTypes[0]?.value || '',
        skillLevel: rawReqDefaults.skillLevel || rawDefaults.skillLevel || skillLevels[0]?.value || '',
        laterality:
          rawReqDefaults.laterality || rawDefaults.laterality || lateralityTypes[0]?.value || '',
        exerciseType:
          rawReqDefaults.exerciseType || rawDefaults.exerciseType || exerciseTypes[0]?.value || '',
        mechanics: rawReqDefaults.mechanics || rawDefaults.mechanics || mechanicsTypes[0]?.value || '',
        force: rawReqDefaults.force || rawDefaults.force || forceTypes[0]?.value || '',
      },
    },
  };
}

export function pickValidMetadataValue(candidate, options = [], fallback = '') {
  const normalizedCandidate = typeof candidate === 'string' ? candidate.trim() : '';
  if (!Array.isArray(options) || options.length === 0) {
    return normalizedCandidate || fallback || '';
  }
  const allowed = new Set(options.map((opt) => opt.value));
  if (normalizedCandidate && allowed.has(normalizedCandidate)) {
    return normalizedCandidate;
  }
  if (fallback && allowed.has(fallback)) {
    return fallback;
  }
  return options[0]?.value || '';
}

export function getMetadataOptionLabel(value, options = [], { preferShort = false } = {}) {
  if (!value) return '';
  const match = Array.isArray(options) ? options.find((opt) => opt.value === value) : null;
  if (match) {
    return preferShort && match.shortLabel ? match.shortLabel : match.label;
  }
  return String(value)
    .toLowerCase()
    .split('_')
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

export function parseStringList(value, { splitComma = false } = {}) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || '').trim()).filter(Boolean);
  }
  if (typeof value !== 'string') return [];
  const pattern = splitComma ? /[\r\n,]+/ : /\r?\n/;
  return value
    .split(pattern)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function formatStringList(value, { separator = '\n' } = {}) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || '').trim()).filter(Boolean).join(separator);
  }
  return typeof value === 'string' ? value : '';
}

function validateStringListField(items, { label, maxItems, maxItemLength }) {
  if (items.length > maxItems) {
    return `${label} cannot exceed ${maxItems} entries.`;
  }
  const tooLong = items.find((item) => item.length > maxItemLength);
  if (tooLong) {
    return `Each ${label.toLowerCase()} entry must be ${maxItemLength} characters or fewer.`;
  }
  return null;
}

export function createExerciseFormState(exercise = null, metadata = EMPTY_EXERCISE_METADATA) {
  const defaults = metadata?.defaults || EMPTY_EXERCISE_METADATA.defaults;

  if (!exercise) {
    return {
      exerciseCode: defaults.exerciseCode || '',
      canonicalName: defaults.canonicalName || '',
      aliases: '',
      equipmentRequired: pickValidMetadataValue(defaults.equipmentRequired, metadata?.equipmentTypes),
      movementPattern: pickValidMetadataValue(defaults.movementPattern, metadata?.movementPatterns),
      primaryMuscle: defaults.primaryMuscle || '',
      secondaryMuscles: '',
      skillLevel: pickValidMetadataValue(defaults.skillLevel, metadata?.skillLevels),
      laterality: pickValidMetadataValue(defaults.laterality, metadata?.lateralityTypes),
      exerciseType: pickValidMetadataValue(defaults.exerciseType, metadata?.exerciseTypes),
      mechanics: pickValidMetadataValue(defaults.mechanics, metadata?.mechanicsTypes),
      force: pickValidMetadataValue(defaults.force, metadata?.forceTypes),
      instructions: '',
      coachingCues: '',
      contraindications: '',
      isPublished: defaults.isPublished !== false,
    };
  }

  return {
    exerciseCode: exercise.exerciseCode || '',
    canonicalName: exercise.canonicalName || exercise.name || '',
    aliases: formatStringList(exercise.aliases, { separator: ', ' }),
    equipmentRequired: pickValidMetadataValue(
      exercise.equipmentRequired,
      metadata?.equipmentTypes,
      defaults.equipmentRequired
    ),
    movementPattern: pickValidMetadataValue(
      exercise.movementPattern,
      metadata?.movementPatterns,
      defaults.movementPattern
    ),
    primaryMuscle: exercise.primaryMuscle || defaults.primaryMuscle || '',
    secondaryMuscles: formatStringList(exercise.secondaryMuscles, { separator: ', ' }),
    skillLevel: pickValidMetadataValue(
      exercise.skillLevel,
      metadata?.skillLevels,
      defaults.skillLevel
    ),
    laterality: pickValidMetadataValue(
      exercise.laterality,
      metadata?.lateralityTypes,
      defaults.laterality
    ),
    exerciseType: pickValidMetadataValue(
      exercise.exerciseType,
      metadata?.exerciseTypes,
      defaults.exerciseType
    ),
    mechanics: pickValidMetadataValue(
      exercise.mechanics,
      metadata?.mechanicsTypes,
      defaults.mechanics
    ),
    force: pickValidMetadataValue(exercise.force, metadata?.forceTypes, defaults.force),
    instructions: formatStringList(exercise.instructions, { separator: '\n' }),
    coachingCues: formatStringList(exercise.coachingCues, { separator: '\n' }),
    contraindications: formatStringList(exercise.contraindications, { separator: '\n' }),
    isPublished: exercise.isPublished !== false,
  };
}

export function normalizeExerciseCode(code) {
  return String(code || '').trim().toUpperCase();
}

export function validateExerciseCode(code) {
  const normalized = normalizeExerciseCode(code);
  if (!normalized) return null;
  if (normalized.length < 2 || normalized.length > 20) {
    return 'Exercise code must be between 2 and 20 characters.';
  }
  return null;
}

export function validateAndBuildExercisePayload(form = {}, metadata = EMPTY_EXERCISE_METADATA) {
  const trimmedName = String(form.canonicalName || '').trim();
  const trimmedMuscle = String(form.primaryMuscle || '').trim();
  const normalizedCode = normalizeExerciseCode(form.exerciseCode);

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    return { error: 'Exercise name must be between 2 and 100 characters.', payload: null };
  }
  if (trimmedMuscle.length < 2) {
    return { error: 'Primary target muscle must be at least 2 characters.', payload: null };
  }

  const codeError = validateExerciseCode(normalizedCode);
  if (codeError) {
    return { error: codeError, payload: null };
  }

  const defaults = metadata?.defaults || EMPTY_EXERCISE_METADATA.defaults;
  const movementPattern = pickValidMetadataValue(
    form.movementPattern,
    metadata?.movementPatterns,
    defaults.movementPattern
  );
  const equipmentRequired = pickValidMetadataValue(
    form.equipmentRequired,
    metadata?.equipmentTypes,
    defaults.equipmentRequired
  );
  const skillLevel = pickValidMetadataValue(
    form.skillLevel,
    metadata?.skillLevels,
    defaults.skillLevel
  );
  const laterality = pickValidMetadataValue(
    form.laterality,
    metadata?.lateralityTypes,
    defaults.laterality
  );
  const exerciseType = pickValidMetadataValue(
    form.exerciseType,
    metadata?.exerciseTypes,
    defaults.exerciseType
  );
  const mechanics = pickValidMetadataValue(
    form.mechanics,
    metadata?.mechanicsTypes,
    defaults.mechanics
  );
  const force = pickValidMetadataValue(form.force, metadata?.forceTypes, defaults.force);

  if (
    !movementPattern ||
    !equipmentRequired ||
    !skillLevel ||
    !laterality ||
    !exerciseType ||
    !mechanics ||
    !force
  ) {
    return {
      error: 'Exercise metadata is still loading. Please wait or refresh metadata before saving.',
      payload: null,
    };
  }

  const aliases = parseStringList(form.aliases, { splitComma: true });
  const secondaryMuscles = parseStringList(form.secondaryMuscles, { splitComma: true });
  const instructions = parseStringList(form.instructions);
  const coachingCues = parseStringList(form.coachingCues);
  const contraindications = parseStringList(form.contraindications);

  const payload = {
    canonicalName: trimmedName,
    aliases,
    movementPattern,
    primaryMuscle: trimmedMuscle,
    secondaryMuscles,
    equipmentRequired,
    skillLevel,
    laterality,
    exerciseType,
    mechanics,
    force,
    instructions,
    coachingCues,
    contraindications,
    isPublished: Boolean(form.isPublished),
    ...(normalizedCode ? { exerciseCode: normalizedCode } : {}),
  };

  return { error: null, payload };
}

export function resolveRequestReviewValues(
  reqItem = {},
  edits = {},
  metadata = EMPTY_EXERCISE_METADATA
) {
  const ai = reqItem?.aiAnalysis || {};
  const defaults = metadata?.defaults || EMPTY_EXERCISE_METADATA.defaults;
  const reqDefaults = defaults.requestReview || defaults;
  const defaultInstructions =
    Array.isArray(ai.instructions) && ai.instructions.length > 0
      ? ai.instructions
      : reqItem?.howItIsDone
      ? [reqItem.howItIsDone]
      : [];

  return {
    exerciseCode: edits.exerciseCode ?? ai.exerciseCode ?? '',
    canonicalName: edits.canonicalName ?? ai.canonicalName ?? reqItem?.name ?? '',
    primaryMuscle: edits.primaryMuscle ?? ai.primaryMuscle ?? reqItem?.targetMuscle ?? '',
    secondaryMuscles:
      edits.secondaryMuscles !== undefined
        ? formatStringList(edits.secondaryMuscles, { separator: ', ' })
        : formatStringList(ai.secondaryMuscles, { separator: ', ' }),
    aliases:
      edits.aliases !== undefined
        ? formatStringList(edits.aliases, { separator: ', ' })
        : formatStringList(ai.aliases, { separator: ', ' }),
    equipmentRequired: pickValidMetadataValue(
      edits.equipmentRequired ?? ai.equipmentRequired,
      metadata?.equipmentTypes,
      reqDefaults.equipmentRequired
    ),
    movementPattern: pickValidMetadataValue(
      edits.movementPattern ?? ai.movementPattern,
      metadata?.movementPatterns,
      reqDefaults.movementPattern
    ),
    laterality: pickValidMetadataValue(
      edits.laterality ?? ai.laterality,
      metadata?.lateralityTypes,
      reqDefaults.laterality
    ),
    skillLevel: pickValidMetadataValue(
      edits.skillLevel ?? ai.skillLevel,
      metadata?.skillLevels,
      reqDefaults.skillLevel
    ),
    exerciseType: pickValidMetadataValue(
      edits.exerciseType ?? ai.exerciseType,
      metadata?.exerciseTypes,
      reqDefaults.exerciseType
    ),
    mechanics: pickValidMetadataValue(
      edits.mechanics ?? ai.mechanics,
      metadata?.mechanicsTypes,
      reqDefaults.mechanics
    ),
    force: pickValidMetadataValue(
      edits.force ?? ai.force,
      metadata?.forceTypes,
      reqDefaults.force
    ),
    instructions:
      edits.instructions !== undefined
        ? formatStringList(edits.instructions, { separator: '\n' })
        : formatStringList(defaultInstructions, { separator: '\n' }),
    coachingCues:
      edits.coachingCues !== undefined
        ? formatStringList(edits.coachingCues, { separator: '\n' })
        : formatStringList(ai.coachingCues, { separator: '\n' }),
    contraindications:
      edits.contraindications !== undefined
        ? formatStringList(edits.contraindications, { separator: '\n' })
        : formatStringList(ai.contraindications, { separator: '\n' }),
    adminNotes: edits.adminNotes ?? '',
  };
}

export function validateAndBuildApprovePayload(
  reqItem = {},
  edits = {},
  metadata = EMPTY_EXERCISE_METADATA
) {
  const resolved = resolveRequestReviewValues(reqItem, edits, metadata);
  const canonicalName = String(resolved.canonicalName || '').trim();
  const primaryMuscle = String(resolved.primaryMuscle || '').trim();
  const normalizedCode = normalizeExerciseCode(resolved.exerciseCode);

  if (canonicalName.length < 2 || canonicalName.length > 100) {
    return { error: 'Canonical name must be between 2 and 100 characters.', payload: null };
  }
  if (primaryMuscle.length < 2 || primaryMuscle.length > 80) {
    return { error: 'Primary muscle must be between 2 and 80 characters.', payload: null };
  }

  const codeError = validateExerciseCode(normalizedCode);
  if (codeError) {
    return { error: codeError, payload: null };
  }

  if (
    !resolved.equipmentRequired ||
    !resolved.movementPattern ||
    !resolved.laterality ||
    !resolved.skillLevel ||
    !resolved.exerciseType ||
    !resolved.mechanics ||
    !resolved.force
  ) {
    return {
      error: 'Exercise metadata is still loading. Please wait or refresh metadata before approving.',
      payload: null,
    };
  }

  const aliases = parseStringList(resolved.aliases, { splitComma: true });
  const secondaryMuscles = parseStringList(resolved.secondaryMuscles, { splitComma: true });
  const instructions = parseStringList(resolved.instructions);
  const coachingCues = parseStringList(resolved.coachingCues);
  const contraindications = parseStringList(resolved.contraindications);

  const listValidations = [
    [aliases, { label: 'Aliases', maxItems: 10, maxItemLength: 80 }],
    [secondaryMuscles, { label: 'Secondary muscles', maxItems: 10, maxItemLength: 80 }],
    [instructions, { label: 'Instructions', maxItems: 15, maxItemLength: 500 }],
    [coachingCues, { label: 'Coaching cues', maxItems: 15, maxItemLength: 300 }],
    [contraindications, { label: 'Contraindications', maxItems: 15, maxItemLength: 300 }],
  ];
  for (const [items, opts] of listValidations) {
    const listError = validateStringListField(items, opts);
    if (listError) {
      return { error: listError, payload: null };
    }
  }

  const adminNotes = String(resolved.adminNotes || '').trim();
  if (adminNotes.length > 500) {
    return { error: 'Admin notes cannot exceed 500 characters.', payload: null };
  }

  const payload = {
    canonicalName,
    primaryMuscle,
    secondaryMuscles,
    aliases,
    equipmentRequired: resolved.equipmentRequired,
    movementPattern: resolved.movementPattern,
    laterality: resolved.laterality,
    skillLevel: resolved.skillLevel,
    exerciseType: resolved.exerciseType,
    mechanics: resolved.mechanics,
    force: resolved.force,
    instructions,
    coachingCues,
    contraindications,
    ...(normalizedCode ? { exerciseCode: normalizedCode } : {}),
    ...(adminNotes ? { adminNotes } : {}),
  };

  return { error: null, payload };
}

export function buildExerciseCatalogParams({
  page = 1,
  limit = 18,
  search = '',
  equipmentRequired = '',
  skillLevel = '',
  movementPattern = '',
  exerciseType = '',
  mechanics = '',
  force = '',
} = {}) {
  return {
    page,
    limit,
    search: String(search || '').trim() || undefined,
    equipmentRequired: equipmentRequired || undefined,
    skillLevel: skillLevel || undefined,
    movementPattern: movementPattern || undefined,
    exerciseType: exerciseType || undefined,
    mechanics: mechanics || undefined,
    force: force || undefined,
  };
}

export function getExerciseCardMetadataBadges(ex = {}) {
  const code = normalizeExerciseCode(ex?.exerciseCode);
  return {
    exerciseCode: code || null,
    exerciseType: ex?.exerciseType ? String(ex.exerciseType).trim() : null,
    mechanics: ex?.mechanics ? String(ex.mechanics).trim() : null,
    force: ex?.force ? String(ex.force).trim() : null,
    laterality: ex?.laterality ? String(ex.laterality).trim() : null,
  };
}

function splitDelimitedLine(line, delimiter) {
  if (delimiter === '\t') {
    return line.split('\t').map((c) => c.replace(/^["']|["']$/g, '').trim());
  }
  const cols = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cols.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

export function parseExerciseImportRows(text, metadata = EMPTY_EXERCISE_METADATA) {
  const lines = String(text || '').trim().split(/\r?\n/);
  if (lines.length === 0) return [];

  const firstNonEmptyLine = lines.find((l) => l.trim()) || '';
  if (!firstNonEmptyLine) return [];

  const delimiter = firstNonEmptyLine.includes('\t') ? '\t' : ',';
  const firstCols = splitDelimitedLine(firstNonEmptyLine, delimiter).map((c) =>
    c.toLowerCase().replace(/[^a-z0-9]/g, '')
  );
  const hasHeader =
    firstCols.includes('name') ||
    firstCols.includes('canonicalname') ||
    firstCols.includes('exercisename') ||
    firstCols.includes('primarymuscle') ||
    firstCols.includes('muscle');

  const defaults = metadata?.defaults || EMPTY_EXERCISE_METADATA.defaults;
  const rows = [];

  const getColIndex = (aliases, fallbackIdx) => {
    if (!hasHeader) return fallbackIdx;
    const found = firstCols.findIndex((h) => aliases.includes(h));
    return found >= 0 ? found : -1;
  };

  const colMap = {
    name: getColIndex(['canonicalname', 'name', 'exercisename'], 0),
    pattern: getColIndex(['movementpattern', 'pattern'], 1),
    muscle: getColIndex(['primarymuscle', 'muscle', 'targetmuscle'], 2),
    equipment: getColIndex(['equipmentrequired', 'equipment'], 3),
    skill: getColIndex(['skilllevel', 'skill', 'level'], 4),
    instructions: getColIndex(['instructions'], 5),
    code: getColIndex(['exercisecode', 'code'], -1),
    exerciseType: getColIndex(['exercisetype', 'type'], -1),
    mechanics: getColIndex(['mechanics'], -1),
    force: getColIndex(['force'], -1),
    laterality: getColIndex(['laterality'], -1),
    aliases: getColIndex(['aliases', 'alias'], -1),
    secondaryMuscles: getColIndex(['secondarymuscles', 'secondarymuscle'], -1),
    coachingCues: getColIndex(['coachingcues', 'cues'], -1),
    contraindications: getColIndex(['contraindications', 'warnings'], -1),
  };

  const normalizeToken = (val) => String(val || '').trim().toUpperCase().replace(/\s+/g, '_');
  const parseImportCellList = (val) =>
    String(val || '')
      .split(/[|;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

  const start = hasHeader ? 1 : 0;
  for (let i = start; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const parts = splitDelimitedLine(line, delimiter);
    const name = colMap.name >= 0 ? String(parts[colMap.name] || '').trim() : '';
    if (!name) continue;

    const rawPattern = colMap.pattern >= 0 ? normalizeToken(parts[colMap.pattern]) : '';
    const rawEquip = colMap.equipment >= 0 ? normalizeToken(parts[colMap.equipment]) : '';
    const rawSkill = colMap.skill >= 0 ? normalizeToken(parts[colMap.skill]) : '';
    const rawCode = colMap.code >= 0 ? normalizeExerciseCode(parts[colMap.code]) : '';
    const rawType = colMap.exerciseType >= 0 ? normalizeToken(parts[colMap.exerciseType]) : '';
    const rawMechanics = colMap.mechanics >= 0 ? normalizeToken(parts[colMap.mechanics]) : '';
    const rawForce = colMap.force >= 0 ? normalizeToken(parts[colMap.force]) : '';
    const rawLaterality = colMap.laterality >= 0 ? normalizeToken(parts[colMap.laterality]) : '';
    const rawMuscle = colMap.muscle >= 0 ? String(parts[colMap.muscle] || '').trim() : '';
    const rawInstructions = colMap.instructions >= 0 ? String(parts[colMap.instructions] || '').trim() : '';
    const aliases = colMap.aliases >= 0 ? parseImportCellList(parts[colMap.aliases]) : [];
    const secondaryMuscles =
      colMap.secondaryMuscles >= 0 ? parseImportCellList(parts[colMap.secondaryMuscles]) : [];
    const coachingCues =
      colMap.coachingCues >= 0 ? parseImportCellList(parts[colMap.coachingCues]) : [];
    const contraindications =
      colMap.contraindications >= 0 ? parseImportCellList(parts[colMap.contraindications]) : [];

    const row = {
      canonicalName: name,
      movementPattern: pickValidMetadataValue(
        rawPattern,
        metadata?.movementPatterns,
        defaults.movementPattern
      ),
      primaryMuscle: rawMuscle || defaults.primaryMuscle,
      equipmentRequired: pickValidMetadataValue(
        rawEquip,
        metadata?.equipmentTypes,
        defaults.equipmentRequired
      ),
      skillLevel: pickValidMetadataValue(rawSkill, metadata?.skillLevels, defaults.skillLevel),
      instructions: rawInstructions ? parseImportCellList(rawInstructions) : [],
    };

    if (aliases.length > 0) row.aliases = aliases;
    if (secondaryMuscles.length > 0) row.secondaryMuscles = secondaryMuscles;
    if (coachingCues.length > 0) row.coachingCues = coachingCues;
    if (contraindications.length > 0) row.contraindications = contraindications;
    if (rawCode) row.exerciseCode = rawCode;
    if (rawType) {
      row.exerciseType = pickValidMetadataValue(
        rawType,
        metadata?.exerciseTypes,
        defaults.exerciseType
      );
    }
    if (rawMechanics) {
      row.mechanics = pickValidMetadataValue(
        rawMechanics,
        metadata?.mechanicsTypes,
        defaults.mechanics
      );
    }
    if (rawForce) {
      row.force = pickValidMetadataValue(rawForce, metadata?.forceTypes, defaults.force);
    }
    if (rawLaterality) {
      row.laterality = pickValidMetadataValue(
        rawLaterality,
        metadata?.lateralityTypes,
        defaults.laterality
      );
    }

    rows.push(row);
  }

  return rows;
}

export function buildSampleExerciseCsv(metadata = EMPTY_EXERCISE_METADATA) {
  const firstPattern = metadata?.movementPatterns?.[0]?.value || metadata?.defaults?.movementPattern || '';
  const secondPattern = metadata?.movementPatterns?.[1]?.value || firstPattern;
  const firstEquip = metadata?.equipmentTypes?.[0]?.value || metadata?.defaults?.equipmentRequired || '';
  const secondEquip = metadata?.equipmentTypes?.[1]?.value || firstEquip;
  const firstSkill = metadata?.skillLevels?.[0]?.value || metadata?.defaults?.skillLevel || '';
  const firstType = metadata?.exerciseTypes?.[0]?.value || metadata?.defaults?.exerciseType || '';
  const firstMechanics = metadata?.mechanicsTypes?.[0]?.value || metadata?.defaults?.mechanics || '';
  const firstForce = metadata?.forceTypes?.[0]?.value || metadata?.defaults?.force || '';
  const firstLaterality = metadata?.lateralityTypes?.[0]?.value || metadata?.defaults?.laterality || '';

  return [
    'Name,MovementPattern,PrimaryMuscle,Equipment,SkillLevel,Instructions,ExerciseCode,ExerciseType,Mechanics,Force,Laterality,Aliases,SecondaryMuscles,CoachingCues,Contraindications',
    `Incline Dumbbell Press,${firstPattern},Upper Chest,${firstEquip},${firstSkill},Set bench to 30 degrees;Press smoothly.,CH-001,${firstType},${firstMechanics},${firstForce},${firstLaterality},Incline DB Press;30-Degree DB Press,Triceps;Anterior Deltoid,Keep shoulder blades retracted;Control the eccentric,Avoid flaring elbows on shoulder impingement`,
    `Romanian Deadlift,${secondPattern},Hamstrings,${secondEquip},${firstSkill},Hinge back at the hips with a flat back.,,${firstType},${firstMechanics},${firstForce},${firstLaterality},RDL;Stiff-Leg RDL,Glutes;Lower Back,Keep bar close to shins;Brace lats,Lower back rounding under heavy load`,
  ].join('\n');
}
