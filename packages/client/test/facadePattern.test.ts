import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type TileKindId, type WallMaterialId } from '@containment/shared';
import { WALL_TOP } from '../src/lowpoly/walls/face.ts';
import { FACADE_ROWS, towerBlock, towerFacade, towerSpotAt, wallFacade, type FacadeVoxel } from '../src/render/far/facadePattern.ts';
import { buildChunkPlaceholder } from '../src/render/world/chunkPlaceholder.ts';
import { windowAt } from '../src/render/world/buildingWalls.ts';
import { buildTileVolume, towerFace } from '../src/render/world/levelVoxels.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { litWindowGlow, type Side } from '../src/render/world/wallFaces.ts';
import { TILE_RESOLUTION } from '../src/render/world/worldScale.ts';
import { planOf } from './support/rays.ts';
import { VOXEL_EMISSIVE, VOXEL_EMPTY } from '../src/render/voxel/voxelKinds.ts';
import type { DenseVolume } from '../src/render/voxel/denseVolume.ts';
import { Mesh } from 'three';

const R = TILE_RESOLUTION;
const STREET = 2;
const RAISED = 6;
const INWARD: Readonly<Record<Side, readonly [number, number]>> = { north: [0, 1], south: [0, -1], west: [1, 0], east: [-1, 0] };

function towerLayout(material: WallMaterialId): OwnedLayout {
  const inside = (x: number, y: number): boolean => x >= 4 && x < 10 && y >= 4 && y < 10;
  return {
    width: 16,
    height: 16,
    tileAt: ({ x, y }) => (x < 0 || y < 0 || x >= 16 || y >= 16 ? 'void' : inside(x, y) ? material : 'asphalt'),
    heightAt: ({ x, y }) => (inside(x, y) ? RAISED : STREET),
    interiorAt: () => false,
  };
}

function paintedAt(volume: DenseVolume, side: Side, vx: number, vy: number, vz: number): FacadeVoxel | null {
  const [ix, iz] = INWARD[side];
  for (const [x, z] of [[vx, vz], [vx + ix, vz + iz]] as const) {
    const kind = volume.kindAt(x, vy, z);
    if (kind !== VOXEL_EMPTY) return { color: volume.colorAt(x, vy, z), emissive: kind === VOXEL_EMISSIVE };
  }
  return null;
}

interface Face {
  readonly side: Side;
  readonly tile: readonly [number, number];
  readonly voxel: (step: number) => readonly [number, number, number];
}

const towerFaces: readonly Face[] = [5, 6, 7, 8].flatMap((t) => [
  { side: 'north' as const, tile: [t, 4] as const, voxel: (lx: number) => [t * R + lx, 0, 4 * R] as const },
  { side: 'south' as const, tile: [t, 9] as const, voxel: (lx: number) => [t * R + lx, 0, 9 * R + R - 1] as const },
  { side: 'east' as const, tile: [9, t] as const, voxel: (lz: number) => [9 * R + R - 1, 0, t * R + lz] as const },
]);

for (const material of ['cladding', 'blockwork', 'brick'] as const) {
  test(`the tower facade mirror matches the painted ${material} tower voxel for voxel`, () => {
    const volume = buildTileVolume(towerLayout(material), { x: 4, y: 4, width: 6, height: 6 });
    const street = STREET * 4;
    const top = RAISED * 4 + 17;
    let compared = 0;
    let glowing = 0;
    for (const face of towerFaces) {
      const [tx, ty] = face.tile;
      for (let step = 0; step < R; step++) {
        const [vx, , vz] = face.voxel(step);
        const along = face.side === 'east' ? vz : vx;
        for (let vy = street + 2; vy < top; vy++) {
          const painted = paintedAt(volume, face.side, vx, vy, vz);
          const mirror = towerFacade(material, face.side, along, vy, street, top, towerBlock(tx, ty));
          assert.deepEqual(painted, mirror, `${face.side} face of ${tx},${ty} at along ${along}, height ${vy}`);
          compared++;
          if (mirror.emissive) glowing++;
        }
      }
    }
    assert.ok(compared > 2500);
    assert.ok(glowing > compared * 0.05, 'some of the tower is lit');
  });
}

const HALL: Readonly<Record<WallMaterialId, string>> = { wall: '#', cladding: 'C', blockwork: 'Q', brick: 'K' };
const hallOf = (material: WallMaterialId): OwnedLayout => {
  const wall = HALL[material];
  return planOf(['P'.repeat(16), `P${wall.repeat(14)}P`, ...Array.from({ length: 6 }, () => `P${wall}${'-'.repeat(12)}${wall}P`), `P${wall.repeat(14)}P`, 'P'.repeat(16)]);
};

for (const material of ['cladding', 'blockwork', 'brick', 'wall'] as const) {
  test(`a distant ${material} wall has its windows where the near wall has them, framed and never showing a figure`, () => {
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

test('the tower facade mirror matches the near tower face all the way up a tall shell', () => {
  let lit = 0;
  let compared = 0;
  for (const material of ['cladding', 'blockwork', 'brick', 'wall'] as const) {
    for (const side of ['north', 'south', 'east', 'west'] as const) {
      for (const [street, top, block] of [[8, 41, 523], [20, 57, 17], [4, 37, 996]] as const) {
        for (let along = 296; along < 336; along++) {
          for (let vy = street; vy < top + 280; vy += 3) {
            const near = towerFace(material, side, along, vy, street, top, block);
            const mirror = towerFacade(material, side, along, vy, street, top, block);
            assert.equal(mirror.color, near.color, `${material} ${side} at along ${along}, height ${vy}`);
            assert.equal(mirror.emissive, near.kind === VOXEL_EMISSIVE);
            compared++;
            if (mirror.emissive) lit++;
          }
        }
      }
    }
  }
  assert.ok(lit > compared * 0.04 && lit < compared * 0.4, `${lit} of ${compared} lit`);
});

test('chunk placeholders light the windows of towers and buildings', () => {
  const layer = (group: ReturnType<typeof buildChunkPlaceholder>, name: string) => group?.children.find((child): child is Mesh => child instanceof Mesh && child.name === name) ?? null;
  const tower = buildChunkPlaceholder(towerLayout('cladding'), { x: 0, y: 0, width: 16, height: 16 });
  const lit = layer(tower, 'emissive');
  assert.ok(lit, 'a tower placeholder has an emissive layer');
  assert.ok(lit.geometry.getIndex()!.count >= 6 * 20, 'with many lit panes');
  const spot = towerSpotAt(towerLayout('cladding'), 6, 6);
  assert.ok(spot && spot.roof > spot.top + 8 * 10, 'the synthetic block is a tall tower');
  const roofY = (spot.roof + 1 - 2) / TILE_RESOLUTION;
  const solid = layer(tower, 'solid');
  assert.ok(solid);
  const heights = solid.geometry.getAttribute('position');
  let highest = -Infinity;
  for (let at = 0; at < heights.count; at++) highest = Math.max(highest, heights.getY(at));
  assert.ok(Math.abs(highest - roofY) < 1e-4, `the placeholder stands as tall as the tower (${highest} vs ${roofY})`);
  const glows = lit.geometry.getAttribute('position');
  let lifted = 0;
  for (let at = 0; at < glows.count; at++) if (glows.getY(at) > (spot.top + 8) / TILE_RESOLUTION) lifted++;
  assert.ok(lifted > 40, 'lit panes run up the shell above the old block');
  for (const material of ['wall', 'brick', 'blockwork', 'cladding'] as const) {
    const hall = buildChunkPlaceholder(hallOf(material), { x: 0, y: 0, width: 16, height: 10 });
    assert.ok(layer(hall, 'emissive'), `a lit ${material} building placeholder has an emissive layer`);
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
