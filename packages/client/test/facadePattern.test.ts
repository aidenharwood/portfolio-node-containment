import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type TileKindId, type WallMaterialId } from '@containment/shared';
import { rooflineGlow, towerBlock, towerFacade, towerSpotAt, wallFacade, windowGlow, type FacadeVoxel } from '../src/render/far/facadePattern.ts';
import { buildChunkPlaceholder } from '../src/render/world/chunkPlaceholder.ts';
import { buildTileVolume, litWindowGlow, rooflineNeonGlow, towerFace, type Side } from '../src/render/world/levelVoxels.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { TILE_RESOLUTION } from '../src/render/world/worldScale.ts';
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

function rowLayout(material: WallMaterialId, side: Side = 'south'): OwnedLayout {
  const across = side === 'north' || side === 'south';
  const outside = side === 'south' || side === 'east' ? 1 : -1;
  return {
    width: 16,
    height: 16,
    tileAt: ({ x, y }): TileKindId => {
      if (x < 0 || y < 0 || x >= 16 || y >= 16) return 'void';
      const line = across ? y : x;
      const run = across ? x : y;
      if (line === 4 && run >= 2 && run < 14) return material;
      return (line - 4) * outside > 0 ? 'asphalt' : 'concrete';
    },
    heightAt: () => STREET,
    interiorAt: ({ x, y }) => ((across ? y : x) - 4) * outside < 0,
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

for (const material of ['cladding', 'brick', 'wall'] as const) {
  test(`the wall facade mirror matches the painted windows, neon and bands of a ${material} building on every side`, () => {
    const floor = STREET * 4 + 2;
    for (const side of ['north', 'south', 'east', 'west'] as const) {
      const across = side === 'north' || side === 'south';
      const volume = buildTileVolume(rowLayout(material, side), across ? { x: 2, y: 4, width: 12, height: 1 } : { x: 4, y: 2, width: 1, height: 12 });
      const plane = 4 * R + (side === 'south' || side === 'east' ? R - 1 : 0);
      let features = 0;
      let glowing = 0;
      for (let run = 3; run < 13; run++) {
        const [tx, ty] = across ? [run, 4] : [4, run];
        for (let step = 0; step < R; step++) {
          const u = side === 'south' || side === 'west' ? step : R - 1 - step;
          for (let h = 2; h < 15; h++) {
            const mirror = wallFacade(material, tx, ty, side, h, u);
            if (!mirror) continue;
            features++;
            if (mirror.emissive) glowing++;
            const along = run * R + step;
            const painted = across ? paintedAt(volume, side, along, floor + h, plane) : paintedAt(volume, side, plane, floor + h, along);
            assert.deepEqual(painted, mirror, `${side} face of ${tx},${ty} at u ${u}, h ${h}`);
          }
        }
      }
      assert.ok(features > 40, `${side} has facade features`);
      assert.ok(glowing > 0, `${side} windows glow`);
    }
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

test('the window and roofline glows agree with the near painter everywhere', () => {
  for (const material of ['cladding', 'blockwork', 'brick', 'wall'] as const) {
    for (const side of ['north', 'south', 'east', 'west'] as const) {
      for (let tx = 0; tx < 60; tx += 3) {
        for (let ty = 0; ty < 60; ty += 5) {
          assert.equal(windowGlow(material, tx, ty, side), litWindowGlow(material, tx, ty, side));
          assert.equal(rooflineGlow(material, tx, ty, side), rooflineNeonGlow(material, tx, ty, side));
        }
      }
    }
  }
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
  const row = buildChunkPlaceholder(rowLayout('brick'), { x: 0, y: 0, width: 16, height: 16 });
  assert.ok(layer(row, 'emissive'), 'a lit building placeholder has an emissive layer');
  const plain = buildChunkPlaceholder({ width: 8, height: 8, tileAt: () => 'grass', heightAt: () => 1 }, { x: 0, y: 0, width: 8, height: 8 });
  assert.equal(layer(plain, 'emissive'), null);
});
