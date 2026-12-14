const { parsePositiveInt } = require('../../utils/pagination');

const STOP_WORDS = new Set([
  'and', 'or', 'with', 'for', 'the', 'a', 'an', 'to', 'in', 'on', 'at', 'of', 'by',
  'tight', 'sore', 'pump', 'burn', 'stiff', 'hurts', 'workout', 'workouts',
  'exercise', 'exercises', 'movement', 'movements', 'day', 'routine', 'training',
  'session', 'good', 'best', 'heavy', 'light',
]);

const exerciseSearchSynonyms = {
  tri: ['tricep', 'triceps', 'skull crusher', 'pushdown', 'dip', 'close grip'],
  tris: ['tricep', 'triceps', 'skull crusher', 'pushdown', 'dip'],
  trice: ['tricep', 'triceps', 'skull crusher', 'pushdown', 'dip'],
  tricep: ['triceps', 'pushdown', 'skull crusher'],
  triceps: ['tricep', 'pushdown', 'dip'],
  bi: ['bicep', 'biceps', 'curl', 'chin-up', 'hammer'],
  bis: ['bicep', 'biceps', 'curl', 'chin-up', 'hammer'],
  bice: ['bicep', 'biceps', 'curl', 'chin-up', 'preacher'],
  bicep: ['biceps', 'curl', 'preacher', 'hammer'],
  biceps: ['bicep', 'curl'],
  chest: ['pectoralis', 'pecs', 'pectoral', 'bench', 'fly', 'press', 'push-up', 'dip'],
  pec: ['chest', 'pectoralis', 'pectoral', 'bench', 'fly'],
  pecs: ['chest', 'pectoralis', 'pectoral', 'bench', 'fly'],
  pectoralis: ['chest', 'pecs', 'bench'],
  back: ['latissimus', 'lats', 'rhomboids', 'trapezius', 'row', 'pull', 'deadlift'],
  wing: ['lat', 'pulldown', 'pull-up', 'row'],
  wings: ['lat', 'pulldown', 'pull-up', 'row'],
  tight: ['stretch', 'mobility', 'face pull', 'fly', 'foam roll'],
  lat: ['back', 'latissimus', 'pulldown', 'pull-up'],
  lats: ['back', 'latissimus', 'pulldown', 'pull-up', 'row'],
  latissimus: ['back', 'lats'],
  traps: ['trapezius', 'shrug', 'upper back'],
  trapezius: ['traps', 'shrug'],
  legs: ['quadriceps', 'quads', 'hamstrings', 'glutes', 'calves', 'squat', 'leg press'],
  quad: ['quadriceps', 'quads', 'squat', 'leg extension', 'lunge'],
  quads: ['quadriceps', 'squat', 'leg extension', 'lunge', 'leg press'],
  quadriceps: ['quads', 'squat'],
  glute: ['glutes', 'gluteus', 'hip thrust', 'deadlift', 'squat'],
  glutes: ['gluteus', 'glute', 'hip thrust', 'bridge'],
  ham: ['hamstrings', 'biceps femoris', 'rdl', 'deadlift', 'leg curl'],
  hams: ['hamstrings', 'biceps femoris', 'leg curl', 'rdl'],
  hamstring: ['hamstrings', 'biceps femoris', 'leg curl', 'rdl'],
  hamstrings: ['biceps femoris', 'leg curl', 'rdl', 'good morning'],
  calves: ['calf', 'gastrocnemius', 'soleus', 'calf raise'],
  calf: ['calves', 'gastrocnemius', 'soleus', 'calf raise'],
  shoulder: ['deltoids', 'deltoid', 'delts', 'overhead press', 'lateral raise'],
  shoulders: ['deltoids', 'deltoid', 'delts', 'overhead press', 'lateral raise'],
  delt: ['deltoids', 'deltoid', 'shoulders', 'lateral raise', 'face pull'],
  delts: ['deltoids', 'deltoid', 'shoulders', 'lateral raise', 'face pull'],
  deltoids: ['shoulders', 'delts'],
  ab: ['abs', 'abdominals', 'core', 'plank', 'crunch'],
  abs: ['abdominals', 'rectus abdominis', 'core', 'plank', 'crunch', 'leg raise'],
  core: ['abs', 'abdominals', 'plank'],
  sqaut: ['squat'],
  sqauts: ['squat'],
  benc: ['bench', 'bench press'],
  deadtlift: ['deadlift'],
  rdl: ['romanian deadlift'],
  ohp: ['overhead press'],
  pullup: ['pull up', 'pull-up'],
  pullups: ['pull up', 'pull-up'],
  chinup: ['chin up', 'chin-up'],
  pushup: ['push up', 'push-up'],
  pushups: ['push up', 'push-up'],
};

const EQUIPMENT_CANONICAL_MAP = {
  DUMBBELL: 'DUMBBELLS',
  CABLE: 'CABLES',
  MACHINE: 'MACHINES',
  BAND: 'RESISTANCE_BANDS',
  BANDS: 'RESISTANCE_BANDS',
  KETTLEBELLS: 'KETTLEBELL',
  PULL_UP: 'PULL_UP_BAR',
  PULLUP: 'PULL_UP_BAR',
  GYM: 'FULL_GYM',
  ALL: 'FULL_GYM',
};

const SEARCHABLE_FIELDS = [
  'exerciseCode',
  'canonicalName',
  'aliases',
  'movementPattern',
  'primaryMuscle',
  'secondaryMuscles',
  'instructions',
  'coachingCues',
  'contraindications',
];

const MUSCLE_REGION_PATTERNS = {
  CHEST: { regex: 'pectoralis|chest|serratus', patterns: ['PUSH_HORIZONTAL'] },
  BACK: { regex: 'latissimus|lats|rhomboid|trapezius|erector spinae|upper back|back|infraspinatus|rotator cuff', patterns: ['PULL_HORIZONTAL', 'PULL_VERTICAL'] },
  UPPER_BACK: { regex: 'rhomboid|upper back|posterior deltoid|rotator cuff|infraspinatus|teres', patterns: ['PULL_HORIZONTAL'] },
  LEGS: { regex: 'quadriceps|quad|gluteus|glute|hamstring|gastrocnemius|soleus|calves|calf|adductor|tibialis|tensor fasciae|leg', patterns: ['SQUAT', 'HINGE'] },
  SHOULDERS: { regex: 'deltoid|delt|shoulder|rotator cuff', patterns: ['PUSH_VERTICAL'] },
  ARMS: { regex: 'biceps|bicep|triceps|tricep|brachialis|brachioradialis|forearm|pronator|wrist|arm', patterns: [] },
  CORE: { regex: 'abdominis|abdominal|oblique|core|abs|serratus|hip flexor', patterns: ['CORE'] },
  QUADS: { regex: 'quadriceps|quad|tensor fasciae latae|adductor', patterns: ['SQUAT'] },
  HAMSTRINGS: { regex: 'hamstring|biceps femoris', patterns: ['HINGE'] },
  GLUTES: { regex: 'gluteus|glute', patterns: [] },
  CALVES: { regex: 'gastrocnemius|soleus|calves|calf|tibialis', patterns: [] },
  BICEPS: { regex: 'biceps|bicep|brachialis', patterns: [] },
  TRICEPS: { regex: 'triceps|tricep', patterns: [] },
  FOREARMS: { regex: 'forearm|brachioradialis|wrist|pronator', patterns: [] },
  TRAPS: { regex: 'trapezius|traps', patterns: [] },
  NECK_JAW: { regex: 'sternocleidomastoid|splenius|masseter|platysma|neck|jaw', patterns: [] },
  LATS: { regex: 'latissimus|lats', patterns: ['PULL_VERTICAL'] },
  LOWER_BACK: { regex: 'erector spinae|lower back', patterns: [] },
  ABS: { regex: 'abdominis|abdominal|oblique|core|abs|serratus|hip flexor', patterns: ['CORE'] },
};

function buildMuscleFilterCondition(primaryMuscle) {
  const raw = String(primaryMuscle || '').trim();
  if (!raw) return null;
  const upper = raw.toUpperCase().replace(/[\s-]+/g, '_');
  const region = MUSCLE_REGION_PATTERNS[upper];
  if (!region) {
    return { primaryMuscle: { $regex: escapeRegex(raw), $options: 'i' } };
  }
  const orConditions = [
    { primaryMuscle: { $regex: region.regex, $options: 'i' } },
    { secondaryMuscles: { $regex: region.regex, $options: 'i' } },
  ];
  if (region.patterns.length > 0) {
    orConditions.push({ movementPattern: { $in: region.patterns } });
  }
  orConditions.push({ 'targetMuscleGroups.muscle': { $regex: region.regex, $options: 'i' } });
  return { $or: orConditions };
}

function escapeRegex(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeEquipment(equipment) {
  if (!equipment) return equipment;
  return EQUIPMENT_CANONICAL_MAP[String(equipment).toUpperCase()] || equipment;
}

function normalizeMuscleGroup(muscle) {
  const normalized = String(muscle || '').toLowerCase().replace(/[^a-z]/g, '');
  if (/quadriceps|quads/.test(normalized)) return 'quadriceps';
  if (/glute/.test(normalized)) return 'glutes';
  if (/hamstring/.test(normalized)) return 'hamstrings';
  if (/calf|calves|gastrocnemius|soleus|tibialis/.test(normalized)) return 'calves';
  if (/deltoid|shoulder/.test(normalized)) return 'shoulders';
  if (/trapezius|traps|upperback/.test(normalized)) return 'upperback';
  if (/abdominal|oblique|core/.test(normalized)) return 'core';
  if (/bicep|tricep|forearm/.test(normalized)) return 'arms';
  return normalized;
}

function formatExercise(e) {
  if (!e) return e;
  const canonical = e.canonicalName || e.name || 'Unnamed Exercise';
  const equip = e.equipmentRequired || e.equipment || 'BARBELL';

  let category = e.category;
  if (!category) {
    const muscle = (e.primaryMuscle || '').toUpperCase();
    const pattern = (e.movementPattern || '').toUpperCase();
    if (muscle.includes('CHEST') || pattern === 'PUSH_HORIZONTAL') category = 'CHEST';
    else if (muscle.includes('LAT') || muscle.includes('BACK') || pattern === 'PULL_HORIZONTAL' || pattern === 'PULL_VERTICAL') category = 'BACK';
    else if (muscle.includes('QUAD') || muscle.includes('HAMSTRING') || muscle.includes('GLUTE') || muscle.includes('CALF') || pattern === 'SQUAT' || pattern === 'HINGE') category = 'LEGS';
    else if (muscle.includes('DELTOID') || muscle.includes('SHOULDER') || pattern === 'PUSH_VERTICAL') category = 'SHOULDERS';
    else if (muscle.includes('BICEP') || muscle.includes('TRICEP') || muscle.includes('FOREARM') || muscle.includes('ARM') || (pattern === 'ISOLATION' && (muscle.includes('BICEPS') || muscle.includes('TRICEPS')))) category = 'ARMS';
    else if (muscle.includes('AB') || muscle.includes('CORE') || muscle.includes('OBLIQUE') || pattern === 'CORE') category = 'CORE';
    else category = 'OTHER';
  }

  const targetMuscles = e.targetMuscleGroups && e.targetMuscleGroups.length > 0
    ? e.targetMuscleGroups
    : [e.primaryMuscle, ...(e.secondaryMuscles || [])].filter(Boolean);

  const allMuscles = [e.primaryMuscle, ...(e.secondaryMuscles || [])].filter(Boolean);
  const regionMap = {
    chest: 'CHEST', pec: 'CHEST', pectoralis: 'CHEST',
    lat: 'BACK', back: 'BACK', rhomboid: 'BACK', trapezius: 'BACK',
    quad: 'LEGS', glute: 'LEGS', hamstring: 'LEGS', calf: 'LEGS',
    deltoid: 'SHOULDERS', shoulder: 'SHOULDERS',
    bicep: 'ARMS', tricep: 'ARMS', forearm: 'ARMS',
    ab: 'CORE', core: 'CORE', oblique: 'CORE',
  };
  const anatomicalRegions = [...new Set(allMuscles.map((m) => {
    const lower = m.toLowerCase();
    for (const [key, region] of Object.entries(regionMap)) {
      if (lower.includes(key)) return region;
    }
    return 'OTHER';
  }))];

  return {
    ...e,
    name: canonical,
    canonicalName: canonical,
    equipment: equip,
    equipmentRequired: equip,
    category,
    anatomicalRegions,
    targetMuscleGroups: targetMuscles,
    imageDemoUrl: e.imageDemoUrl || null,
    videoDemoUrl: e.videoDemoUrl || null,
  };
}

function buildSearchTermConditions(search) {
  const rawTerms = search.trim().toLowerCase().split(/[\s,+/&]+/);
  const nonStopTerms = rawTerms.filter((term) => term.length > 0 && !STOP_WORDS.has(term));
  const searchTerms = nonStopTerms.length > 0 ? nonStopTerms : rawTerms.filter((t) => t.length > 0);

  return searchTerms.map((term) => {
    const candidates = [term, ...(exerciseSearchSynonyms[term] || [])];
    return {
      $or: candidates.flatMap((candidate) =>
        SEARCHABLE_FIELDS.map((field) => ({
          [field]: { $regex: escapeRegex(candidate), $options: 'i' },
        }))
      ),
    };
  });
}

function rankAndPaginateExercises(allMatches, { search, primaryMuscle, skip, take, page }) {
  const qTerms = search
    ? search.trim().toLowerCase().split(/[\s,+/&]+/).filter((t) => t.length > 0 && !STOP_WORDS.has(t))
    : [];
  const pmTerm = primaryMuscle ? primaryMuscle.trim().toLowerCase() : '';
  const pmUpper = primaryMuscle ? primaryMuscle.trim().toUpperCase().replace(/[\s-]+/g, '_') : '';
  const pmRegion = pmUpper ? MUSCLE_REGION_PATTERNS[pmUpper] : null;
  const pmRegex = pmRegion ? new RegExp(pmRegion.regex, 'i') : null;

  const scored = allMatches.map((ex) => {
    let score = 0;
    const codeLower = (ex.exerciseCode || '').toLowerCase();
    const nameLower = (ex.canonicalName || '').toLowerCase();
    const aliasesLower = (ex.aliases || []).map((a) => a.toLowerCase());
    const primaryLower = (ex.primaryMuscle || '').toLowerCase();
    const secondaryJoined = (ex.secondaryMuscles || []).join(' ').toLowerCase();

    if (search && codeLower) {
      const searchLower = search.trim().toLowerCase();
      if (codeLower === searchLower) score += 250;
      else if (codeLower.startsWith(searchLower)) score += 150;
      else if (codeLower.includes(searchLower)) score += 90;
    }

    if (pmRegex) {
      if (pmRegex.test(ex.primaryMuscle || '')) score += 100;
      else if (pmRegex.test(secondaryJoined)) score += 35;
      else if (pmRegion.patterns.includes(ex.movementPattern)) score += 10;
    } else if (pmTerm && primaryLower.includes(pmTerm)) {
      score += 100;
    }

    for (const term of qTerms) {
      const candidates = [term, ...(exerciseSearchSynonyms[term] || [])];
      if (candidates.some((c) => nameLower.includes(c))) score += 50;
      if (candidates.some((c) => aliasesLower.some((a) => a.includes(c)))) score += 40;
      if (candidates.some((c) => primaryLower.includes(c))) score += 35;
    }

    if (ex.skillLevel === 'BEGINNER') score += 15;
    else if (ex.skillLevel === 'INTERMEDIATE') score += 5;

    if (!search || !/^\d/.test(search.trim())) {
      if (/^(\d|1\.5|45-degree|pause|tempo)/i.test(nameLower)) score -= 20;
    }

    return { ex, score };
  });

  scored.sort((a, b) => b.score - a.score || (a.ex.canonicalName || '').localeCompare(b.ex.canonicalName || ''));
  const total = scored.length;
  const safeSkip = Math.max(0, Number.isFinite(Number(skip)) ? Math.floor(Number(skip)) : 0);
  const safeTake = Math.max(1, Number.isFinite(Number(take)) ? Math.floor(Number(take)) : 50);
  const normalizedPage = parsePositiveInt(page, 1);
  const paged = scored.slice(safeSkip, safeSkip + safeTake).map((item) => formatExercise(item.ex));

  return {
    exercises: paged,
    pagination: {
      total,
      page: normalizedPage,
      limit: safeTake,
      totalPages: Math.ceil(total / safeTake),
      hasMore: safeSkip + paged.length < total,
    },
  };
}

module.exports = {
  STOP_WORDS,
  exerciseSearchSynonyms,
  MUSCLE_REGION_PATTERNS,
  buildMuscleFilterCondition,
  escapeRegex,
  normalizeEquipment,
  normalizeMuscleGroup,
  formatExercise,
  buildSearchTermConditions,
  rankAndPaginateExercises,
};
