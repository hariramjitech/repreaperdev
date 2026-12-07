import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeMeasurePayload } from '../src/features/nutrition/utils/portionMeasure.js';

test('computeMeasurePayload does not multiply non-gram portions by 100 when GRAMS is selected', () => {
  const result = computeMeasurePayload({
    portion: '1 Serving',
    measureUnit: 'GRAMS',
    measureAmount: 200,
  });
  assert.equal(result.measureUnit, 'COUNT');
  assert.equal(result.quantity, 1);
  assert.equal(result.measureAmount, 1);
  assert.equal(result.supportsGrams, false);
});
