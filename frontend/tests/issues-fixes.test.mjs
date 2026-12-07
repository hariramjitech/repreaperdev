import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMeasurePayload,
  scaleMacros,
  parsePortionGrams,
} from '../src/features/nutrition/utils/portionMeasure.js';

test('computeMeasurePayload does not multiply non-gram portions by 100 when GRAMS is selected', () => {
  for (const portion of ['1 Serving', '1 bowl', '2 slices']) {
    const result = computeMeasurePayload({
      portion,
      measureUnit: 'GRAMS',
      measureAmount: 200,
    });
    assert.equal(result.measureUnit, 'COUNT');
    assert.equal(result.quantity, 1);
    assert.equal(result.measureAmount, 1);
    assert.equal(result.supportsGrams, false);
  }
});

test('computeMeasurePayload scales custom food when portion has grams (e.g. 200g)', () => {
  const { baseGrams } = parsePortionGrams('200g');
  assert.equal(baseGrams, 200);
  const result = computeMeasurePayload({
    portion: '200g',
    measureUnit: 'GRAMS',
    measureAmount: 200,
  });
  assert.equal(result.measureUnit, 'GRAMS');
  assert.equal(result.quantity, 1);
  assert.equal(result.measureAmount, 200);
  assert.equal(result.supportsGrams, true);
});

test('EditFoodEntryModal custom food macro scaling matches submitted quantity ratio', () => {
  const initialQuantity = 2;
  const entryMacros = { calories: 400, protein: 20, carbs: 50, fat: 12 };
  const nextMeasure = computeMeasurePayload({
    portion: '1 Serving',
    measureUnit: 'COUNT',
    measureAmount: 3,
  });
  const ratio = nextMeasure.quantity / initialQuantity;
  const scaled = scaleMacros(entryMacros, ratio);
  assert.deepEqual(scaled, { calories: 600, protein: 30, carbs: 75, fat: 18 });
});
