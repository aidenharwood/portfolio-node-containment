import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, type RegionId, type TileKindId } from '@containment/shared';
import { FRONTIER_REACH, groundRegionsOf } from '../src/render/world/groundFrontier.ts';

const overworld = GAME_CONTENT.levels.get('overworld')!;
const land = overworld.definition.land!;
const grounds = new Map<RegionId, TileKindId>([...GAME_CONTENT.regions.values()].flatMap((region) => (region.ground ? [[region.id, region.ground] as const] : [])));
const regionAt = groundRegionsOf({ width: overworld.layout.width, height: overworld.layout.height, tileAt: (point) => overworld.layout.tileAt(point), wardAt: (point) => land.wardAt(point), grounds });

test('ground that crosses a Seam keeps the colours of the region it belongs to', () => {
  let wreckGravelInSteppe = 0;
  let steppeSoilInWreck = 0;
  for (let y = 256 - FRONTIER_REACH; y < 256 + FRONTIER_REACH; y++) {
    for (let x = 780; x < 1000; x++) {
      const point = { x, y };
      const ward = land.wardAt(point);
      const kind = overworld.layout.tileAt(point);
      if (ward === 'glass-steppe' && kind === 'gravel' && regionAt(point) !== ward) {
        assert.equal(regionAt(point), 'wreckfield');
        wreckGravelInSteppe++;
      }
      if (ward === 'wreckfield' && kind === 'soil' && regionAt(point) !== ward) {
        assert.equal(regionAt(point), 'glass-steppe');
        steppeSoilInWreck++;
      }
      if (kind === 'plating') assert.equal(regionAt(point), ward);
    }
  }
  assert.ok(wreckGravelInSteppe > 50 && steppeSoilInWreck > 50);
});

test('only ground joined to the other region\'s own ground across the Seam takes its colours', () => {
  const ring = { x: 628, y: 239 };
  assert.equal(land.wardAt(ring), 'halcyon');
  assert.equal(overworld.layout.tileAt(ring), 'gravel');
  assert.equal(regionAt(ring), 'halcyon');
  let worn = 0;
  for (let y = 0; y < overworld.layout.height; y++) {
    for (let x = 0; x < overworld.layout.width; x++) {
      const ward = land.wardAt({ x, y });
      const region = regionAt({ x, y });
      if (region === ward) continue;
      worn++;
      const kind = overworld.layout.tileAt({ x, y });
      let joined = false;
      for (let dy = -3; dy <= 3 && !joined; dy++) {
        for (let dx = -3; dx <= 3 && !joined; dx++) {
          const near = { x: x + dx, y: y + dy };
          if ((dx === 0 && dy === 0) || overworld.layout.tileAt(near) !== kind || regionAt(near) !== region) continue;
          joined = Math.max(Math.abs(dx), Math.abs(dy)) === 1 || land.wardAt(near) !== ward;
        }
      }
      assert.ok(joined, kind + ' at ' + x + ',' + y + ' in ' + ward + ' takes the colours of ' + region + ' without touching its ground');
    }
  }
  assert.ok(worn > 1000);
});

test('ground far from any other region keeps its own region', () => {
  const harrow = overworld.layout.toLevelPoint('seed-fields', { x: 32, y: 32 });
  for (let y = harrow.y - 20; y < harrow.y + 20; y++) {
    for (let x = harrow.x - 20; x < harrow.x + 20; x++) {
      if (land.wardAt({ x, y }) === 'harrow-terraces') assert.equal(regionAt({ x, y }), 'harrow-terraces');
    }
  }
});
