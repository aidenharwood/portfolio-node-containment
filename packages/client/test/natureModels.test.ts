import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NATURE_BUILDERS, type NatureModel } from '../src/render/models/natureModels.ts';

const MODELS = Object.keys(NATURE_BUILDERS) as NatureModel[];
const VARIANTS = 8;
const FLORA: ReadonlySet<NatureModel> = new Set<NatureModel>(['wildflowers', 'tallGrass', 'fusedShards']);
const TREES: ReadonlySet<NatureModel> = new Set<NatureModel>(['broadleafTree', 'birchTree', 'windbentPine', 'deadTree']);

const variants = (model: NatureModel) => Array.from({ length: VARIANTS }, (_, seed) => NATURE_BUILDERS[model](seed));

test('every natural prop builds all of its placement variants', () => {
  for (const model of MODELS) {
    for (const [seed, parts] of variants(model).entries()) {
      assert.ok(parts.base.cells().length > 0, model + ' variant ' + seed + ' is empty');
      assert.ok(parts.heightVoxels > 0, model + ' variant ' + seed + ' has no height');
    }
  }
});

test('the variants of a natural prop differ in shape, not only in colour', () => {
  for (const model of MODELS) {
    const shapes = new Set(variants(model).map((parts) => parts.base.occupied().sort().join(' ')));
    assert.ok(shapes.size >= 4, model + ' has only ' + shapes.size + ' silhouettes across ' + VARIANTS + ' variants');
  }
});

test('every piece of a fallen log rests on the ground, with no branch or stub floating clear of the trunk', () => {
  for (const [seed, parts] of variants('fallenLog').entries()) {
    const key = (x: number, y: number, z: number) => x + ',' + y + ',' + z;
    const unvisited = new Map(parts.base.cells().map((cell) => [key(cell.x, cell.y, cell.z), cell] as const));
    while (unvisited.size > 0) {
      const [start, first] = unvisited.entries().next().value!;
      unvisited.delete(start);
      const queue = [first];
      let lowest = first.y;
      while (queue.length > 0) {
        const { x, y, z } = queue.pop()!;
        lowest = Math.min(lowest, y);
        for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
          const next = unvisited.get(key(x + dx, y + dy, z + dz));
          if (!next) continue;
          unvisited.delete(key(next.x, next.y, next.z));
          queue.push(next);
        }
      }
      assert.ok(lowest <= 0, 'fallenLog variant ' + seed + ' has a piece floating ' + lowest + ' voxels above the ground');
    }
  }
});

test('natural props stand on the ground and stay their size', () => {
  for (const model of MODELS) {
    for (const [seed, parts] of variants(model).entries()) {
      const bounds = parts.base.bounds;
      assert.ok(bounds && bounds.min[1] <= 0, model + ' variant ' + seed + ' floats above the ground');
      const top = (bounds?.max[1] ?? 0) + 1;
      if (FLORA.has(model)) assert.ok(top <= 6, model + ' variant ' + seed + ' is ' + top + ' voxels tall, too tall to walk through');
      if (TREES.has(model)) assert.ok(top >= 14, model + ' variant ' + seed + ' is only ' + top + ' voxels tall');
    }
  }
});
