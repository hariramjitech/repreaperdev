import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  MUSCLE_REGIONS,
  getMuscleRegionById,
} from '../src/components/shared/muscleRegions.js';

describe('Anatomical Muscle Regions Metadata', () => {
  test('all 15 muscle regions include valid anatomical names, zoom targets, and bounded callout anchors', () => {
    assert.equal(MUSCLE_REGIONS.length, 15);

    const seenIds = new Set();
    for (const region of MUSCLE_REGIONS) {
      assert.ok(region.id && !seenIds.has(region.id), `duplicate or missing id: ${region.id}`);
      seenIds.add(region.id);

      assert.ok(region.label, `missing label on ${region.id}`);
      assert.ok(region.anatomicalName, `missing anatomicalName on ${region.id}`);
      assert.ok(['FRONT', 'BACK', 'BOTH'].includes(region.view), `invalid view on ${region.id}`);
      assert.ok(region.zoom && typeof region.zoom.scale === 'number' && region.zoom.origin, `invalid zoom on ${region.id}`);
      assert.ok(region.query && region.query.primaryMuscle, `missing primaryMuscle query on ${region.id}`);
      assert.ok(Array.isArray(region.subMuscles) && region.subMuscles.length >= 2, `missing subMuscles on ${region.id}`);

      const sides = region.view === 'BOTH' ? ['FRONT', 'BACK'] : [region.view];
      for (const side of sides) {
        const c = region.callout?.[side];
        assert.ok(c, `missing ${side} callout on ${region.id}`);
        assert.ok(c.ax > 60 && c.ax < 340, `anchor ax out of body range on ${region.id}.${side}`);
        assert.ok(c.ay > 20 && c.ay < 580, `anchor ay out of body range on ${region.id}.${side}`);
        assert.ok(c.lx >= 40 && c.lx <= 360, `callout lx out of viewBox margin on ${region.id}.${side}`);
        assert.ok(c.ly >= 20 && c.ly <= 580, `callout ly out of viewBox range on ${region.id}.${side}`);
        assert.ok(['left', 'right'].includes(c.align), `invalid callout align on ${region.id}.${side}`);
      }
    }

    assert.equal(getMuscleRegionById('CHEST')?.label, 'Chest');
    assert.equal(getMuscleRegionById('NON_EXISTENT'), null);
  });
});
