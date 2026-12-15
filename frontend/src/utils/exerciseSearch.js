/**
 * Advanced Workout & Exercise Search Engine
 * Handles colloquial queries (e.g. "tri", "trice", "bice", "bice and back", "tight chest", "delts", "quads", "abs")
 * Normalizes stopwords, resolves slang/abbreviations, and computes relevance scores.
 */

export const STOP_WORDS = new Set([
  'and', '&', 'or', 'with', 'for', 'the', 'a', 'an', 'in', 'on', 'to', 'of',
  'workout', 'workouts', 'exercise', 'exercises', 'movement', 'movements',
  'routine', 'training', 'program', 'session', 'day', 'split',
  'tight', 'sore', 'pump', 'burn', 'best', 'good', 'heavy', 'light', 'strong',
  'big', 'bigger', 'huge', 'toned', 'cut', 'ripped', 'bulk', 'shred',
  'me', 'my', 'i', 'need', 'want', 'do', 'how', 'show'
]);

export const EXERCISE_SEARCH_SYNONYMS = {
  // Triceps
  tri: ['triceps', 'tricep', 'arms'],
  tris: ['triceps', 'tricep', 'arms'],
  trice: ['triceps', 'tricep', 'arms'],
  tricep: ['triceps', 'tricep', 'arms'],
  triceps: ['tricep', 'arms'],
  trycep: ['triceps', 'tricep', 'arms'],
  tryceps: ['triceps', 'tricep', 'arms'],

  // Biceps
  bi: ['biceps', 'bicep', 'arms'],
  bis: ['biceps', 'bicep', 'arms'],
  bice: ['biceps', 'bicep', 'arms'],
  bicep: ['biceps', 'bicep', 'arms'],
  biceps: ['bicep', 'arms'],
  bycep: ['biceps', 'bicep', 'arms'],
  byceps: ['biceps', 'bicep', 'arms'],
  guns: ['biceps', 'triceps', 'arms'],
  peaks: ['biceps'],

  // Chest / Pecs
  chest: ['pectoralis', 'pecs', 'pec', 'chest', 'push_horizontal'],
  pec: ['chest', 'pectoralis', 'pecs', 'push_horizontal'],
  pecs: ['chest', 'pectoralis', 'pec', 'push_horizontal'],
  pectoral: ['chest', 'pectoralis', 'pecs'],
  pectoralis: ['chest', 'pecs'],
  boob: ['chest', 'pectoralis'],
  boobs: ['chest', 'pectoralis'],

  // Back / Lats / Traps
  back: ['latissimus', 'lats', 'lat', 'rhomboids', 'trapezius', 'traps', 'erector spinae', 'pull_horizontal', 'pull_vertical'],
  lat: ['back', 'latissimus', 'lats', 'pull_vertical', 'pull_horizontal'],
  lats: ['back', 'latissimus', 'lat', 'pull_vertical', 'pull_horizontal'],
  latissimus: ['back', 'lats'],
  wing: ['lats', 'latissimus', 'back'],
  wings: ['lats', 'latissimus', 'back'],
  trap: ['trapezius', 'traps', 'upper back', 'shrug'],
  traps: ['trapezius', 'trap', 'upper back', 'shrug'],
  trapezius: ['traps', 'upper back'],
  rhomboid: ['rhomboids', 'upper back', 'back'],
  rhomboids: ['rhomboid', 'upper back', 'back'],
  erector: ['erector spinae', 'lower back'],
  erectors: ['erector spinae', 'lower back'],

  // Shoulders / Delts
  shoulder: ['deltoids', 'deltoid', 'delts', 'delt', 'push_vertical'],
  shoulders: ['deltoids', 'deltoid', 'delts', 'delt', 'push_vertical'],
  sholder: ['deltoids', 'deltoid', 'delts', 'shoulders'],
  sholders: ['deltoids', 'deltoid', 'delts', 'shoulders'],
  delt: ['deltoids', 'deltoid', 'delts', 'shoulders', 'push_vertical'],
  delts: ['deltoids', 'deltoid', 'delt', 'shoulders', 'push_vertical'],
  deltoid: ['shoulders', 'delts'],
  deltoids: ['shoulders', 'delts'],
  boulder: ['shoulders', 'deltoids'],
  boulders: ['shoulders', 'deltoids'],

  // Legs / Quads / Hamstrings / Glutes / Calves
  leg: ['quadriceps', 'quads', 'hamstrings', 'glutes', 'calves', 'squat', 'hinge'],
  legs: ['quadriceps', 'quads', 'hamstrings', 'glutes', 'calves', 'squat', 'hinge'],
  quad: ['quadriceps', 'quads', 'thighs', 'squat'],
  quads: ['quadriceps', 'quad', 'thighs', 'squat'],
  quadriceps: ['quads', 'thighs'],
  thigh: ['quadriceps', 'hamstrings'],
  thighs: ['quadriceps', 'hamstrings'],
  ham: ['hamstrings', 'biceps femoris', 'hinge'],
  hams: ['hamstrings', 'hammie', 'hinge'],
  hammie: ['hamstrings', 'biceps femoris', 'hinge'],
  hammies: ['hamstrings', 'biceps femoris', 'hinge'],
  hamstring: ['hamstrings', 'biceps femoris'],
  hamstrings: ['hamstring', 'biceps femoris'],
  glute: ['gluteus', 'glutes', 'gluteus maximus', 'butt', 'booty'],
  glutes: ['gluteus', 'glute', 'gluteus maximus', 'butt', 'booty'],
  gluteus: ['glutes', 'gluteus maximus'],
  butt: ['gluteus maximus', 'glutes'],
  booty: ['gluteus maximus', 'glutes', 'hip thrust'],
  calf: ['calves', 'gastrocnemius', 'soleus'],
  calves: ['calf', 'gastrocnemius', 'soleus'],
  calfs: ['calves', 'gastrocnemius', 'soleus'],
  shin: ['tibialis anterior', 'shins'],
  shins: ['tibialis anterior'],

  // Core / Abs
  ab: ['abdominals', 'abs', 'rectus abdominis', 'core'],
  abs: ['abdominals', 'ab', 'rectus abdominis', 'core', 'six pack'],
  abdominal: ['abs', 'rectus abdominis', 'core'],
  abdominals: ['abs', 'rectus abdominis', 'core'],
  core: ['abs', 'abdominals', 'rectus abdominis', 'obliques'],
  oblique: ['obliques', 'core', 'rotational'],
  obliques: ['oblique', 'core', 'rotational'],
  sixpack: ['rectus abdominis', 'abs'],
  belly: ['abs', 'core'],
  stomach: ['abs', 'core'],

  // Arms / Forearms / Grip
  arm: ['biceps', 'triceps', 'forearms'],
  arms: ['biceps', 'triceps', 'forearms'],
  forearm: ['forearms', 'wrist', 'grip'],
  forearms: ['forearm', 'wrist', 'grip'],
  grip: ['forearms', 'wrist', 'carry'],
  wrist: ['forearms'],

  // Patterns & Equipment
  push: ['push_horizontal', 'push_vertical', 'press', 'pushup'],
  pull: ['pull_horizontal', 'pull_vertical', 'row', 'pullup', 'pulldown'],
  squat: ['squat', 'leg press', 'lunge'],
  sqaut: ['squat', 'squats'],
  hinge: ['hinge', 'deadlift', 'rdl', 'hip thrust'],
  bench: ['bench press', 'chest press', 'push_horizontal'],
  benc: ['bench press', 'chest press'],
  deadlift: ['deadlift', 'hinge', 'rdl'],
  deadtlift: ['deadlift', 'hinge'],
  press: ['press', 'push_vertical', 'push_horizontal'],
  row: ['row', 'pull_horizontal'],
  curl: ['curl', 'biceps'],
  dip: ['dips', 'triceps', 'chest'],
  pulldown: ['lat pulldown', 'pull_vertical'],
  pullup: ['pull-up', 'chin-up', 'pull_vertical'],
  pushup: ['push-up', 'push_horizontal'],
  dumbbell: ['dumbbells', 'db'],
  db: ['dumbbells', 'dumbbell'],
  barbell: ['barbell', 'bb'],
  bb: ['barbell'],
  cable: ['cables', 'cable'],
  machine: ['machines', 'machine'],
};

/**
 * Normalizes text for phrase & typo-tolerant matching.
 */
function normalizeSearchText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[-_/]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function boundedLevenshtein(a, b, maxDist = 2) {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (la === 0) return lb;
  if (lb === 0) return la;

  let prev = new Array(lb + 1);
  let curr = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > maxDist) return maxDist + 1;
    [prev, curr] = [curr, prev];
  }
  return prev[lb];
}

/**
 * Calculates a search relevance score for an exercise given a search query.
 * Returns 0 if no match.
 */
export function scoreExercise(exercise, query) {
  if (!query || !query.trim()) return 100;
  if (!exercise) return 0;

  const rawTerms = query.trim().toLowerCase().split(/[\s,+/&]+/);
  // Filter out stop words unless all words are stop words
  const cleanTerms = rawTerms.filter((t) => t.length > 0 && !STOP_WORDS.has(t));
  const activeTerms = cleanTerms.length > 0 ? cleanTerms : rawTerms.filter((t) => t.length > 0);

  if (activeTerms.length === 0) return 100;

  const exerciseCode = (exercise.exerciseCode || '').trim().toLowerCase();
  const exName = (exercise.canonicalName || exercise.name || '').toLowerCase();
  const nameNorm = normalizeSearchText(exName);
  const nameWords = nameNorm ? nameNorm.split(' ') : [];
  const queryNorm = normalizeSearchText(query);
  const aliases = (Array.isArray(exercise.aliases) ? exercise.aliases : []).map((a) =>
    String(a).toLowerCase()
  );
  const aliasesNorm = aliases.map(normalizeSearchText);
  const primaryMuscle = (exercise.primaryMuscle || '').toLowerCase();
  const secondaryMuscles = (
    Array.isArray(exercise.secondaryMuscles) ? exercise.secondaryMuscles : []
  ).map((m) => String(m).toLowerCase());
  const movementPattern = (exercise.movementPattern || '').toLowerCase();
  const instructions = (
    Array.isArray(exercise.instructions) ? exercise.instructions : []
  ).join(' ').toLowerCase();
  const equipment = (exercise.equipmentRequired || exercise.equipment || '').toLowerCase();

  let totalScore = 0;
  let matchedConceptCount = 0;

  if (queryNorm) {
    if (nameNorm === queryNorm) totalScore += 220;
    else if (nameNorm.startsWith(queryNorm)) totalScore += 140;
    else if (nameNorm.includes(queryNorm)) totalScore += 90;
  }

  for (const term of activeTerms) {
    const normTerm = normalizeSearchText(term);
    const compactTerm = term.replace(/-/g, '');
    const candidates = [
      ...new Set([
        term,
        ...(normTerm && normTerm !== term ? [normTerm] : []),
        ...(compactTerm && compactTerm !== term ? [compactTerm] : []),
        ...(EXERCISE_SEARCH_SYNONYMS[term] || []),
        ...(compactTerm ? (EXERCISE_SEARCH_SYNONYMS[compactTerm] || []) : []),
      ]),
    ];
    let termScore = 0;

    if (exerciseCode) {
      if (exerciseCode === term || exerciseCode === query.trim().toLowerCase()) {
        termScore = Math.max(termScore, 240);
      } else if (exerciseCode.startsWith(term)) {
        termScore = Math.max(termScore, 150);
      } else if (exerciseCode.includes(term)) {
        termScore = Math.max(termScore, 90);
      }
    }

    for (const cand of candidates) {
      if (!cand) continue;
      const candNorm = normalizeSearchText(cand);
      const isDirect = cand === term || candNorm === normTerm;

      // 1. Exact / word / substring match in canonical name
      if (exName === cand || (candNorm && nameNorm === candNorm)) {
        termScore = Math.max(termScore, isDirect ? 120 : 85);
      } else if (exName.includes(cand) || (candNorm && nameNorm.includes(candNorm))) {
        const escapedCand = (candNorm || cand).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const isWord = new RegExp(`\\b${escapedCand}\\b`, 'i').test(nameNorm || exName);
        termScore = Math.max(termScore, isWord ? (isDirect ? 85 : 55) : (isDirect ? 60 : 35));
      }

      // 2. Match in aliases
      for (let i = 0; i < aliases.length; i++) {
        const al = aliases[i];
        const alNorm = aliasesNorm[i];
        if (al === cand || (candNorm && alNorm === candNorm)) termScore = Math.max(termScore, 95);
        else if (al.includes(cand) || (candNorm && alNorm.includes(candNorm))) termScore = Math.max(termScore, 55);
      }

      // 3. Match in primary muscle
      if (primaryMuscle.includes(cand)) {
        termScore = Math.max(termScore, 70);
      }

      // 4. Match in secondary muscle
      for (const sm of secondaryMuscles) {
        if (sm.includes(cand)) termScore = Math.max(termScore, 35);
      }

      // 5. Match in movement pattern
      if (movementPattern.includes(cand)) {
        termScore = Math.max(termScore, 40);
      }

      // 6. Match in equipment
      if (equipment.includes(cand)) {
        termScore = Math.max(termScore, 35);
      }

      // 7. Match in instructions / coaching cues
      if (instructions.includes(cand)) {
        termScore = Math.max(termScore, 10);
      }
    }

    if (termScore === 0 && normTerm.length >= 4) {
      const maxDist = normTerm.length >= 7 ? 2 : 1;
      for (const word of nameWords) {
        if (word.length < 3) continue;
        const dist = boundedLevenshtein(normTerm, word, maxDist);
        if (dist <= maxDist) {
          termScore = Math.max(termScore, dist === 1 ? 38 : 24);
        }
      }
    }

    if (termScore > 0) {
      totalScore += termScore;
      matchedConceptCount++;
    }
  }

  // Bonus for matching multiple concepts (e.g. "bice and back" or "chest trice")
  if (matchedConceptCount > 1) {
    totalScore += matchedConceptCount * 30;
  }

  return totalScore;
}

/**
 * Filter predicate function: returns true if exercise matches the search query.
 */
export function matchesExerciseSearch(exercise, query) {
  if (!query || !query.trim()) return true;
  return scoreExercise(exercise, query) > 0;
}

/**
 * Returns a sorted array of exercises matching the query, ordered by relevance.
 */
export function searchExercises(exercises, query) {
  if (!Array.isArray(exercises) || exercises.length === 0) return [];
  if (!query || !query.trim()) return exercises;

  const scored = exercises
    .map((ex) => ({ ex, score: scoreExercise(ex, query) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((item) => item.ex);
}
