export function parsePortionGrams(portion) {
  if (!portion || typeof portion !== 'string') {
    return { baseGrams: null, weightUnit: null };
  }

  const parenMatch = portion.match(/\([^)]*?(\d+(?:\.\d+)?)\s*(g|grams?|ml)\b[^)]*\)/i);
  const directMatch = parenMatch || portion.match(/(\d+(?:\.\d+)?)\s*(g|grams?|ml)\b/i);
  if (!directMatch) {
    return { baseGrams: null, weightUnit: null };
  }

  const value = Number(directMatch[1]);
  if (!Number.isFinite(value) || value <= 0) {
    return { baseGrams: null, weightUnit: null };
  }

  const rawUnit = directMatch[2].toLowerCase();
  const weightUnit = rawUnit === 'ml' ? 'ml' : 'g';
  return { baseGrams: value, weightUnit };
}

export function computeMeasurePayload({ portion, measureUnit = 'COUNT', measureAmount = 1 }) {
  const { baseGrams, weightUnit } = parsePortionGrams(portion);
  const safeAmount = Math.max(0.01, Number(measureAmount) || 1);

  if (measureUnit === 'GRAMS' && baseGrams) {
    const quantity = Math.min(100, Math.max(0.01, Math.round((safeAmount / baseGrams) * 1000) / 1000));
    return {
      quantity,
      measureUnit: 'GRAMS',
      measureAmount: Math.min(10000, Math.round(safeAmount * 10) / 10),
      supportsGrams: true,
      baseGrams,
      weightUnit,
    };
  }

  if (measureUnit === 'GRAMS' && !baseGrams) {
    return {
      quantity: 1,
      measureUnit: 'COUNT',
      measureAmount: 1,
      supportsGrams: false,
      baseGrams,
      weightUnit,
    };
  }

  const quantity = Math.min(100, Math.max(0.01, Math.round(safeAmount * 100) / 100));
  return {
    quantity,
    measureUnit: 'COUNT',
    measureAmount: quantity,
    supportsGrams: Boolean(baseGrams),
    baseGrams,
    weightUnit,
  };
}

export function scaleMacros(baseItem, multiplier = 1) {
  const safeMultiplier = Math.max(0, Number(multiplier) || 0);
  const roundOne = (value) => Math.round(Number(value || 0) * safeMultiplier * 10) / 10;
  return {
    calories: Math.round(Number(baseItem?.calories || 0) * safeMultiplier),
    protein: roundOne(baseItem?.protein),
    carbs: roundOne(baseItem?.carbs),
    fat: roundOne(baseItem?.fat),
  };
}

export function formatEntryMeasure(entry) {
  if (!entry) return '';
  if (entry.measureUnit === 'GRAMS' && Number(entry.measureAmount) > 0) {
    const { weightUnit } = parsePortionGrams(entry.portion);
    return `${entry.measureAmount}${weightUnit || 'g'}`;
  }
  const count = Number(entry.measureAmount ?? entry.quantity ?? 1);
  if (count !== 1) {
    return `${count} × ${entry.portion}`;
  }
  return entry.portion || '';
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
