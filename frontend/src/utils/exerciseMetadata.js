import { formatEnumLabel } from './exerciseFormatters';

export const EMPTY_EXERCISE_METADATA = Object.freeze({
  movementPatterns: [],
  equipmentTypes: [],
  skillLevels: [],
  lateralityTypes: [],
  exerciseTypes: [],
  mechanicsTypes: [],
  forceTypes: [],
  muscleRegions: [],
  defaults: {},
});

function normalizeOption(item) {
  if (!item) return null;
  if (typeof item === 'string') {
    const value = item.trim().toUpperCase();
    if (!value) return null;
    const label = formatEnumLabel(value);
    return { value, label, shortLabel: label };
  }
  const value = String(item.value || item.id || '').trim().toUpperCase();
  if (!value) return null;
  const label = String(item.label || formatEnumLabel(value)).trim();
  const shortLabel = String(item.shortLabel || label).trim();
  return {
    ...item,
    value,
    label,
    shortLabel,
  };
}

function normalizeOptionList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const result = [];
  for (const item of list) {
    const normalized = normalizeOption(item);
    if (!normalized || seen.has(normalized.value)) continue;
    seen.add(normalized.value);
    result.push(normalized);
  }
  return result;
}

/**
 * Normalizes the GET /api/v1/exercises/metadata payload (raw or ApiResponse envelope).
 */
export function normalizeExerciseMetadata(rawResponse) {
  const payload = rawResponse?.data?.data || rawResponse?.data || rawResponse || {};
  const defaults = payload.defaults && typeof payload.defaults === 'object' ? payload.defaults : {};

  return {
    movementPatterns: normalizeOptionList(payload.movementPatterns),
    equipmentTypes: normalizeOptionList(payload.equipmentTypes),
    skillLevels: normalizeOptionList(payload.skillLevels),
    lateralityTypes: normalizeOptionList(payload.lateralityTypes),
    exerciseTypes: normalizeOptionList(payload.exerciseTypes),
    mechanicsTypes: normalizeOptionList(payload.mechanicsTypes),
    forceTypes: normalizeOptionList(payload.forceTypes),
    muscleRegions: normalizeOptionList(payload.muscleRegions),
    defaults,
  };
}

/**
 * Prepends an ALL filter option and optionally maps labels to compact shortLabels.
 */
export function withAllOption(options = [], allLabel = 'All', { useShortLabel = false } = {}) {
  const mapped = (Array.isArray(options) ? options : []).map((opt) => ({
    ...opt,
    label: useShortLabel ? opt.shortLabel || opt.label : opt.label,
  }));
  return [{ value: 'ALL', label: allLabel, shortLabel: allLabel }, ...mapped];
}

export function getPrimaryMuscleRegions(metadata) {
  const regions = metadata?.muscleRegions;
  if (!Array.isArray(regions)) return [];
  return regions.filter((region) => !region.group || region.group === 'PRIMARY');
}

export function resolveMetadataLabel(options = [], value, fallback = '') {
  if (!value) return fallback;
  const key = String(value).trim().toUpperCase();
  const match = Array.isArray(options)
    ? options.find((opt) => opt?.value === key)
    : null;
  if (match?.label) return match.label;
  return formatEnumLabel(key, fallback || key);
}

/**
 * Builds initial form defaults for exercise creation from backend metadata.defaults.
 */
export function getExerciseFormDefaults(metadata) {
  const d = metadata?.defaults || {};
  return {
    exerciseCode: d.exerciseCode ?? '',
    canonicalName: d.canonicalName ?? '',
    aliases: '',
    movementPattern: d.movementPattern || metadata?.movementPatterns?.[0]?.value || '',
    primaryMuscle: d.primaryMuscle ?? '',
    secondaryMuscles: '',
    equipmentRequired: d.equipmentRequired || metadata?.equipmentTypes?.[0]?.value || '',
    skillLevel: d.skillLevel || metadata?.skillLevels?.[0]?.value || '',
    laterality: d.laterality || metadata?.lateralityTypes?.[0]?.value || '',
    exerciseType: d.exerciseType || metadata?.exerciseTypes?.[0]?.value || '',
    mechanics: d.mechanics || metadata?.mechanicsTypes?.[0]?.value || '',
    force: d.force || metadata?.forceTypes?.[0]?.value || '',
    instructions: '',
    coachingCues: '',
    contraindications: '',
    videoDemoUrl: '',
    isPublished: d.isPublished !== undefined ? Boolean(d.isPublished) : true,
  };
}
