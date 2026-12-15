import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  formatClockTime,
  formatTimerDuration,
} from '../src/features/workouts/utils/workoutTimeDisplay.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, '..');

test('workoutTimeDisplay formats clock times and timer durations safely', () => {
  assert.equal(formatClockTime(null), '');
  assert.equal(formatClockTime('not-a-date'), '');
  const formatted = formatClockTime('2026-12-15T05:45:00.000Z');
  assert.ok(typeof formatted === 'string' && formatted.length >= 4);

  assert.equal(formatTimerDuration(0), '00:00');
  assert.equal(formatTimerDuration(58), '00:58');
  assert.equal(formatTimerDuration(3665), '1:01:05');
  assert.equal(formatTimerDuration(-5), '00:00');
});

test('EditFoodEntryModal and FoodPickerModal allow arbitrary count and gram quantities without step mismatch', () => {
  const editModalSource = fs.readFileSync(
    path.join(frontendRoot, 'src/features/nutrition/components/EditFoodEntryModal.jsx'),
    'utf8'
  );
  const pickerModalSource = fs.readFileSync(
    path.join(frontendRoot, 'src/features/nutrition/components/FoodPickerModal.jsx'),
    'utf8'
  );

  assert.match(editModalSource, /id="edit-measure-amount"[\s\S]*?min=\{activeUnit === 'GRAMS' \? '1' : '0\.01'\}[\s\S]*?step="any"/);
  assert.match(pickerModalSource, /id="food-measure-amount"[\s\S]*?min=\{measureUnit === 'GRAMS' \? '1' : '0\.01'\}[\s\S]*?step="any"/);
  assert.equal(editModalSource.includes('step="0.5"'), false);
  assert.equal(pickerModalSource.includes('step="0.5"'), false);
});
