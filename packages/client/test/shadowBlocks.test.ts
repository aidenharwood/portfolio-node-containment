import './support/cache.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLOODLINE_X, GAME_CONTENT, rectContains } from '@containment/shared';
import { BufferAttribute, Mesh, Vector3, type BufferGeometry } from 'three';
import { ownedLayoutOf, packStructure, planChunkStructure, unpackStructure } from '../src/render/world/chunkStructure.ts';
import { FadeBatch, type BatchParts } from '../src/render/world/fadeBatch.ts';
import { EVERY_SIDE, NO_SIDE, ShadowBlocks } from '../src/render/world/shadowBlocks.ts';

const street = GAME_CONTENT.levels.get('floodline')!;
const BLOCK_TWELVE = { x: FLOODLINE_X, y: 0, width: 32, height: 32 };

const structureOf = (region = BLOCK_TWELVE) => {
  const plan = planChunkStructure(ownedLayoutOf(street, street.layout), new Map(), region);
  for (const step of plan.steps) step();
  return plan.result();
};

const trianglesOf = (geometry: BufferGeometry): Vector3[][] => {
  const position = geometry.getAttribute('position');
  const index = geometry.index as BufferAttribute;
  return Array.from({ length: index.count / 3 }, (_, at) => [0, 1, 2].map((corner) => new Vector3().fromBufferAttribute(position, index.getX(at * 3 + corner))));
};

test('every face of a shadow block looks outward, and only the open sides are closed off', () => {
  const blocks = new ShadowBlocks();
  blocks.add([0, 0, 0], [2, 3, 1], EVERY_SIDE);
  blocks.close();
  blocks.add([5, 0, 0], [6, 1, 1], NO_SIDE);
  blocks.close();
  blocks.close();
  const { geometry, ranges } = blocks.layer()!;
  assert.deepEqual(ranges, [{ start: 0, count: 36 }, { start: 36, count: 12 }, null]);
  const centre = new Vector3(1, 1.5, 0.5);
  for (const [a, b, c] of trianglesOf(geometry).slice(0, 12)) {
    const normal = b!.clone().sub(a!).cross(c!.clone().sub(a!));
    const middle = a!.clone().add(b!).add(c!).divideScalar(3);
    assert.ok(normal.dot(middle.sub(centre)) > 0);
  }
});

test('the blocks that cast for walls, upper floors and roofs cost a fraction of what they stand for', () => {
  const { buildings, roofs, shells } = structureOf();
  const all: BatchParts[] = [...buildings.map(({ parts }) => parts), roofs!.parts, shells!.parts];
  const count = (pick: (parts: BatchParts) => BufferGeometry | undefined): number => all.reduce((sum, parts) => sum + (pick(parts)?.index?.count ?? 0) / 3, 0);
  const [drawn, casting] = [count(({ layers }) => layers.solid?.geometry), count(({ shade }) => shade?.geometry)];
  assert.ok(casting > 0 && casting * 8 < drawn, `${casting} triangles cast for ${drawn}`);
});

test('a block never reaches past the wall it casts for, so no wall darkens itself', () => {
  for (const { parts } of [...structureOf().buildings, structureOf().shells!]) {
    const { layers, shade } = parts;
    shade!.ranges.forEach((range, piece) => {
      const own = layers.solid!.ranges[piece];
      if (!range || !own) return;
      const reach = (geometry: BufferGeometry, { start, count }: { readonly start: number; readonly count: number }): [Vector3, Vector3] => {
        const [low, high] = [new Vector3(Infinity, Infinity, Infinity), new Vector3(-Infinity, -Infinity, -Infinity)];
        const point = new Vector3();
        for (let at = start; at < start + count; at++) {
          point.fromBufferAttribute(geometry.getAttribute('position'), geometry.index!.getX(at));
          low.min(point);
          high.max(point);
        }
        return [low, high];
      };
      const [low, high] = reach(shade!.geometry, range);
      const [wallLow, wallHigh] = reach(layers.solid!.geometry, own);
      for (const axis of ['x', 'y', 'z'] as const) assert.ok(low[axis] >= wallLow[axis] - 0.07 && high[axis] <= wallHigh[axis] + 0.07, `piece ${piece} along ${axis}: ${low[axis]}…${high[axis]} against ${wallLow[axis]}…${wallHigh[axis]}`);
    });
  }
});

test('the detailed mesh stops casting where blocks stand in, and a hidden piece takes its block along', () => {
  const shells = structureOf().shells!;
  const batch = new FadeBatch(shells.parts);
  const meshes: Mesh[] = [];
  batch.root.traverse((child) => {
    if (child instanceof Mesh) meshes.push(child);
  });
  assert.deepEqual(meshes.filter(({ castShadow }) => castShadow).map(({ name }) => name), ['shade']);
  const shade = meshes.find(({ name }) => name === 'shade')!;
  const all = shade.geometry.index!.count;
  batch.setHidden(0, true);
  batch.flush();
  assert.equal(shade.geometry.drawRange.count, all - shells.parts.shade!.ranges[0]!.count);
});

test('blocks survive the trip from the worker', () => {
  const structure = structureOf();
  const back = unpackStructure(packStructure(structure).packed);
  assert.deepEqual(back.shells!.parts.shade!.ranges, structure.shells!.parts.shade!.ranges);
  assert.deepEqual([...back.shells!.parts.shade!.geometry.index!.array], [...structure.shells!.parts.shade!.geometry.index!.array]);
});

test('storefront glass lets the light into the lobby of Block 12', () => {
  const lobby = street.areas.find(({ id }) => id === 'b12-lobby')!.rect;
  const { layout } = street;
  const panes = Array.from({ length: lobby.width }, (_, step) => ({ x: lobby.x + step, y: lobby.y + lobby.height })).filter((point) => layout.tileAt(point) === 'glass');
  assert.ok(panes.length > 0);
  const region = { x: Math.floor(lobby.x / 32) * 32, y: 32, width: 32, height: 32 };
  const low = structureOf(region).buildings.flatMap(({ tiles, parts }) => tiles.flatMap((tile, piece) => {
    const range = parts.shade?.ranges[piece];
    if (!range || !rectContains({ ...lobby, height: lobby.height + 1 }, tile) || layout.tileAt(tile) !== 'glass') return [];
    const { geometry } = parts.shade!;
    return [Math.min(...Array.from({ length: range.count }, (_, at) => geometry.getAttribute('position').getY(geometry.index!.getX(range.start + at))))];
  }));
  assert.equal(low.length, panes.length);
  assert.ok(low.every((height) => height > 2));
});
