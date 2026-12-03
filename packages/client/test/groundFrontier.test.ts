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
      if (ward === 'glass-steppe' && kind === 'gravel') {
        assert.equal(regionAt(point), 'wreckfield');
        wreckGravelInSteppe++;
      }
      if (ward === 'wreckfield' && kind === 'soil') {
        assert.equal(regionAt(point), 'glass-steppe');
        steppeSoilInWreck++;
      }
      if (kind === 'plating') assert.equal(regionAt(point), ward);
    }
  }
  assert.ok(wreckGravelInSteppe > 50 && steppeSoilInWreck > 50);
});

test('ground far from any other region keeps its own region', () => {
  const harrow = overworld.layout.toLevelPoint('seed-fields', { x: 32, y: 32 });
  for (let y = harrow.y - 20; y < harrow.y + 20; y++) {
    for (let x = harrow.x - 20; x < harrow.x + 20; x++) {
      if (land.wardAt({ x, y }) === 'harrow-terraces') assert.equal(regionAt({ x, y }), 'harrow-terraces');
    }
  }
});
