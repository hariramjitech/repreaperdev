const EXERCISE_SEARCH_SYNONYMS = {
  chest: ['pectoralis', 'pecs', 'pectoral'],
  pec: ['chest', 'pectoralis', 'pectoral'],
  pecs: ['chest', 'pectoralis', 'pectoral'],
  pectoralis: ['chest', 'pecs'],
  back: ['latissimus', 'lats', 'rhomboids', 'trapezius'],
  lats: ['back', 'latissimus'],
  latissimus: ['back', 'lats'],
  legs: ['quadriceps', 'quads', 'hamstrings', 'glutes', 'calves'],
  quads: ['quadriceps'],
  quadriceps: ['quads'],
  glutes: ['gluteus'],
  glute: ['glutes', 'gluteus'],
  hamstrings: ['biceps femoris'],
  shoulders: ['deltoids', 'deltoid'],
  shoulder: ['deltoids', 'deltoid'],
  deltoids: ['shoulders'],
  biceps: ['bicep'],
  triceps: ['tricep'],
  abs: ['abdominals', 'rectus abdominis', 'core'],
  core: ['abs', 'abdominals'],
};

export function matchesExerciseSearch(exercise, query) {
  const searchTerm = query.trim().toLowerCase();
  if (!searchTerm) return true;

  const searchableFields = [
    exercise.canonicalName,
    exercise.name,
    exercise.aliases,
    exercise.movementPattern,
    exercise.primaryMuscle,
    exercise.secondaryMuscles,
    exercise.targetMuscleGroups,
    exercise.equipmentRequired,
    exercise.equipment,
    exercise.instructions,
    exercise.coachingCues,
    exercise.contraindications,
  ];

  const searchableText = searchableFields
    .flatMap((field) => (Array.isArray(field) ? field : [field]))
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const queryTerms = searchTerm.split(/\s+/);
  return queryTerms.every((term) => {
    const synonyms = EXERCISE_SEARCH_SYNONYMS[term] || [];
    return [term, ...synonyms].some((candidate) => searchableText.includes(candidate));
  });
}
