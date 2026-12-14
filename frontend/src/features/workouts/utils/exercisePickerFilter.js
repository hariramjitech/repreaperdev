import { getMuscleRegionById } from '../../../components/shared/muscleRegions';
import { getTargetMuscleNames } from '../../../utils/exerciseFormatters';
import { matchesExerciseSearch, scoreExercise } from '../../../utils/exerciseSearch';

const LEGACY_EQUIPMENT_MAP = {
  DUMBBELL: 'DUMBBELLS',
  CABLE: 'CABLES',
  MACHINE: 'MACHINES',
};

export function normalizePickerEquipmentValue(value) {
  if (!value || value === 'ALL') return 'ALL';
  const upper = String(value).trim().toUpperCase();
  return LEGACY_EQUIPMENT_MAP[upper] || upper;
}

/**
 * Builds query parameters for `exerciseService.list` in `ExercisePickerModal`,
 * forwarding `debouncedSearch` so the full server catalog is searchable.
 */
export function buildExercisePickerListParams({
  debouncedSearch = '',
  selectedDiagramMuscle = null,
  selectedCategory = 'ALL',
  selectedEquipment = 'ALL',
} = {}) {
  const params = { limit: 200 };
  const trimmedSearch = typeof debouncedSearch === 'string' ? debouncedSearch.trim() : '';
  const region = selectedDiagramMuscle ? getMuscleRegionById(selectedDiagramMuscle) : null;

  if (trimmedSearch) {
    params.search = trimmedSearch;
  } else if (region?.query?.search) {
    params.search = region.query.search;
  }

  if (region?.query?.primaryMuscle) {
    params.primaryMuscle = region.query.primaryMuscle;
  } else if (selectedCategory !== 'ALL') {
    params.primaryMuscle = selectedCategory;
  }

  const normalizedEquip = normalizePickerEquipmentValue(selectedEquipment);
  if (normalizedEquip !== 'ALL') {
    params.equipmentRequired = normalizedEquip;
  }

  return params;
}

function matchesEquipmentFilter(exercise, selectedEquipment) {
  if (!selectedEquipment || selectedEquipment === 'ALL') return true;
  const normalizedTarget = normalizePickerEquipmentValue(selectedEquipment);
  const rawEquip = String(exercise?.equipmentRequired || exercise?.equipment || '').toUpperCase();
  const normalizedExEquip = normalizePickerEquipmentValue(rawEquip);
  return (
    normalizedExEquip === normalizedTarget ||
    rawEquip.includes(String(selectedEquipment).toUpperCase()) ||
    rawEquip.includes(normalizedTarget)
  );
}

/**
 * Filters and ranks loaded picker exercises inline (including `exerciseCode`),
 * merging AI smart-search results only when fewer than 5 direct matches exist.
 */
export function filterPickerExercises({
  exercises = [],
  search = '',
  selectedCategory = 'ALL',
  selectedEquipment = 'ALL',
  selectedDiagramMuscle = null,
  smartMatches = [],
} = {}) {
  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  const q = trimmedSearch.toLowerCase();

  const direct = exercises.filter((ex) => {
    const name = ex.canonicalName || ex.name || '';
    const code = (ex.exerciseCode || '').trim().toLowerCase();
    const aliases = (ex.aliases || []).join(' ');
    const equip = (ex.equipmentRequired || ex.equipment || '').toUpperCase();
    const category = (ex.category || '').toUpperCase();
    const primaryMuscle = (ex.primaryMuscle || '').toUpperCase();
    const muscles = getTargetMuscleNames(ex).join(' ').toUpperCase();

    if (trimmedSearch) {
      const matchesQuery =
        matchesExerciseSearch(ex, trimmedSearch) ||
        code.includes(q) ||
        name.toLowerCase().includes(q) ||
        aliases.toLowerCase().includes(q) ||
        equip.toLowerCase().includes(q) ||
        primaryMuscle.toLowerCase().includes(q) ||
        muscles.toLowerCase().includes(q);
      if (!matchesQuery) return false;
    }

    if (selectedCategory !== 'ALL' && !selectedDiagramMuscle) {
      const regions = (ex.anatomicalRegions || []).map((r) => String(r).toUpperCase());
      const inCat =
        regions.includes(selectedCategory) ||
        category.includes(selectedCategory) ||
        primaryMuscle.includes(selectedCategory) ||
        muscles.includes(selectedCategory);
      if (!inCat) return false;
    }

    if (!matchesEquipmentFilter(ex, selectedEquipment)) {
      return false;
    }

    return true;
  });

  const sortedDirect = trimmedSearch
    ? [...direct].sort((a, b) => scoreExercise(b, trimmedSearch) - scoreExercise(a, trimmedSearch))
    : direct;

  if (!trimmedSearch || sortedDirect.length >= 5) {
    return { filteredExercises: sortedDirect, usingAiMatches: false };
  }

  const aiMatches = Array.isArray(smartMatches) ? smartMatches : [];
  const seen = new Set(
    sortedDirect.map((ex) => String(ex._id || ex.id || ex.canonicalName || ex.name))
  );
  const mergedExtras = aiMatches.filter((ex) => {
    const key = String(ex._id || ex.id || ex.canonicalName || ex.name);
    if (seen.has(key)) return false;
    if (!matchesEquipmentFilter(ex, selectedEquipment)) return false;
    seen.add(key);
    return true;
  });

  return {
    filteredExercises: [...sortedDirect, ...mergedExtras],
    usingAiMatches: sortedDirect.length === 0 && mergedExtras.length > 0,
  };
}
