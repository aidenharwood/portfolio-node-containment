import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WallMaterialId } from '@containment/shared';
import { Mesh } from 'three';
import { WALL_TOP } from '../src/lowpoly/walls/face.ts';
import { windowAt } from '../src/render/world/buildingWalls.ts';
import { buildChunkPlaceholder } from '../src/render/world/chunkPlaceholder.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { FACADE_ROWS, wallFacade, type FacadeVoxel } from '../src/render/world/standInFacade.ts';
import { litWindowGlow } from '../src/render/world/wallFaces.ts';
import { TILE_RESOLUTION } from '../src/render/world/worldScale.ts';
import { planOf } from './support/rays.ts';

const HALL: Readonly<Record<WallMaterialId, string>> = { wall: '#', cladding: 'C', blockwork: 'Q', brick: 'K' };
const MATERIALS = Object.keys(HALL) as WallMaterialId[];
const hallOf = (material: WallMaterialId): OwnedLayout => {
  const wall = HALL[material];
  return planOf(['P'.repeat(16), `P${wall.repeat(14)}P`, ...Array.from({ length: 6 }, () => `P${wall}${'-'.repeat(12)}${wall}P`), `P${wall.repeat(14)}P`, 'P'.repeat(16)]);
};

for (const material of MATERIALS) {
  test(`a stand-in ${material} wall has its windows where the built wall has them, framed and never showing a figure`, () => {
    const layout = hallOf(material);
    let windows = 0;
    for (const side of ['north', 'south', 'east', 'west'] as const) {
      for (let run = 2; run < 7; run++) {
        const [tx, ty] = side === 'north' ? [run, 1] : side === 'south' ? [run, 8] : side === 'west' ? [1, run] : [14, run];
        const spot = { material, tx, ty, side, storey: 0, topmost: true };
        const pane = wallFacade(spot, 14, 4);
        const near = windowAt(layout, tx, ty, side);
        assert.equal(pane !== null, near !== null, `${side} ${tx},${ty}`);
        if (!near) continue;
        windows++;
        const looks = new Set<FacadeVoxel | null>();
        for (let u = 2; u < 6; u++) for (let row = 11; row < 15; row++) looks.add(wallFacade(spot, row, u));
        assert.equal(looks.size, 1, `${side} ${tx},${ty} is one even pane`);
        assert.equal(pane?.emissive, material !== 'wall' && litWindowGlow(material, tx, ty, side) !== null);
      }
    }
    assert.ok(windows >= 6, String(windows));
  });
}

test('a stand-in for a chunk stands as tall as its walls and lights the windows of its buildings', () => {
  const layer = (group: ReturnType<typeof buildChunkPlaceholder>, name: string) => group?.children.find((child): child is Mesh => child instanceof Mesh && child.name === name) ?? null;
  for (const material of MATERIALS) {
    const hall = buildChunkPlaceholder(hallOf(material), { x: 0, y: 0, width: 16, height: 10 });
    assert.ok(layer(hall, 'emissive'), `a lit ${material} building has no lit windows`);
    const shell = layer(hall, 'solid')?.geometry.getAttribute('position');
    assert.ok(shell);
    let tallest = -Infinity;
    for (let at = 0; at < shell.count; at++) tallest = Math.max(tallest, shell.getY(at));
    assert.ok(Math.abs(tallest - WALL_TOP) < 1e-4, `${material} stand-in is ${tallest} tall`);
  }
  assert.equal(FACADE_ROWS / TILE_RESOLUTION, WALL_TOP);
  const plain = buildChunkPlaceholder({ width: 8, height: 8, tileAt: () => 'grass', heightAt: () => 1 }, { x: 0, y: 0, width: 8, height: 8 });
  assert.equal(layer(plain, 'emissive'), null);
});
