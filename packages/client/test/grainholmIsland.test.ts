import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Explorer, STILL } from '../src/grainholm/explorer.ts';
import { formatCount, formatScale, ResolutionGovernor } from '../src/grainholm/frameBudget.ts';
import { buildIsland, groundHeight, MAX_DEPTH, placeProps, planIsland, ROOT_SIZE, TEXTURE_WIDTH, WATER_LEVEL } from '../src/grainholm/island.ts';
import { isSolidAt, traceRay } from '../src/grainholm/octreeTracer.ts';
import { MATERIALS } from '../src/grainholm/shapes.ts';

const plan = planIsland();
const island = buildIsland(() => undefined, () => 0);
const VOXEL = 0.125;

function groundProbe(x: number, z: number) {
  return traceRay(island, x, 200, z, 0, -1, 0, { maxDistance: 400, lodPerDistance: 0, minCell: VOXEL, maxSteps: 1024 });
}

test('the island plan is the same every time and lands the visitor on a dry beach', () => {
  assert.deepEqual(planIsland(), plan);
  const ground = groundHeight(plan, plan.spawn.x, plan.spawn.z);
  assert.ok(ground > WATER_LEVEL && ground < WATER_LEVEL + 4, `spawn ground ${ground}`);
  assert.ok(plan.henge.height > plan.arch.height, 'the henge crowns the island above the arch');
  assert.equal((plan.arch.x - 8) % 16, 0);
  assert.equal((plan.arch.z - 8) % 16, 0);
});

test('every placed prop sits on its own cell grid above the sea', () => {
  const placements = placeProps(plan);
  assert.ok(placements.length > 150, `${placements.length} placements`);
  for (const placement of placements) {
    assert.equal(placement.x % placement.prop.cellSize, 0, `${placement.prop.id} x ${placement.x}`);
    assert.equal(placement.z % placement.prop.cellSize, 0, `${placement.prop.id} z ${placement.z}`);
    assert.ok(placement.baseY >= WATER_LEVEL, `${placement.prop.id} is not under water`);
  }
  assert.ok(placements.filter((placement) => placement.prop.id.startsWith('monolith')).length >= 10, 'the henge keeps its ring');
});

test('the island fits one texture and counts quadrillions of points', () => {
  assert.equal(island.words.length % (TEXTURE_WIDTH * 4), 0);
  assert.ok(island.words.length / 4 / TEXTURE_WIDTH <= 2048, 'rows stay within a 2048 texture');
  assert.ok(island.stats.bytes < 48 * 1024 * 1024, `${island.stats.bytes} bytes`);
  assert.ok(island.stats.pointsAtMillimetre > 1e15);
  assert.equal(island.rootSize, ROOT_SIZE);
  assert.equal(island.maxDepth, MAX_DEPTH);
});

test('rays land on the planned ground and the open sea floor', () => {
  const spawn = groundProbe(island.spawn.x, island.spawn.z);
  assert.ok(spawn, 'the spawn has ground under it');
  assert.ok(Math.abs(spawn.y - island.spawn.y) < VOXEL * 2, `spawn ground at ${spawn.y}, planned ${island.spawn.y}`);
  const sea = groundProbe(6, 6);
  assert.ok(sea, 'the sea has a floor');
  assert.ok(Math.abs(sea.y - island.seaFloor) < VOXEL * 2, `sea floor at ${sea.y}`);
  assert.ok(island.seaFloor < WATER_LEVEL);
});

test('grass blocks show grass on top, never the buried soil', () => {
  const corners = ROOT_SIZE / 4 + 1;
  let grassy = 0;
  let green = 0;
  for (let j = 0; j < corners - 1; j += 3) {
    for (let i = 0; i < corners - 1; i += 3) {
      const kinds = [plan.materials[j * corners + i], plan.materials[j * corners + i + 1], plan.materials[(j + 1) * corners + i], plan.materials[(j + 1) * corners + i + 1]];
      if (!kinds.every((kind) => kind === 'grass')) continue;
      for (const [du, dv] of [[0.9, 1.3], [2.6, 2.1], [1.7, 3.4]] as const) {
        const hit = groundProbe(i * 4 + du, j * 4 + dv);
        if (!hit || hit.y > groundHeight(plan, i * 4 + du, j * 4 + dv) + 0.5) continue;
        grassy++;
        if (hit.material === MATERIALS.grass) green++;
      }
    }
  }
  assert.ok(grassy > 300, `${grassy} grass probes`);
  assert.ok(green / grassy > 0.97, `${grassy - green} of ${grassy} grass probes hit something else`);
});

test('the ruined arch stands on its clearing with an open doorway', () => {
  const y = plan.arch.height + 3;
  assert.equal(isSolidAt(island, plan.arch.x - 4.25, y, plan.arch.z, VOXEL), true, 'west pillar');
  assert.equal(isSolidAt(island, plan.arch.x + 4.25, y, plan.arch.z, VOXEL), true, 'east pillar');
  assert.equal(isSolidAt(island, plan.arch.x, y, plan.arch.z, VOXEL), false, 'doorway');
});

test('a visitor walks along the ground, shrinks to a grain and flies', () => {
  const explorer = new Explorer(island, island.water, island.spawn);
  const start = { x: explorer.x, z: explorer.z };
  for (let frame = 0; frame < 30; frame++) explorer.update(0.05, { ...STILL, forward: 1 });
  const walked = Math.hypot(explorer.x - start.x, explorer.z - start.z);
  assert.ok(walked > 3 && walked < 6, `walked ${walked} m in 1.5 s`);
  assert.ok(Math.abs(explorer.y - groundHeight(plan, explorer.x, explorer.z)) < 0.4, 'feet stay on the ground');
  for (let step = 0; step < 40; step++) explorer.resize(0.5);
  assert.equal(explorer.scale, 1 / 32);
  const ground = explorer.y;
  for (let frame = 0; frame < 20; frame++) explorer.update(0.05, { ...STILL, forward: 1 });
  assert.ok(Math.abs(explorer.y - ground) < 0.2, 'a tiny visitor keeps to the surface');
  explorer.toggleFlight();
  const height = explorer.y;
  for (let frame = 0; frame < 10; frame++) explorer.update(0.1, { ...STILL, rise: 1 });
  assert.ok(explorer.y > height, 'flying lifts the visitor');
});

test('the resolution governor trades pixels for frame time within its limits', () => {
  const governor = new ResolutionGovernor(1, { lowest: 0.25, highest: 1.5, targetMs: 20 });
  for (let frame = 0; frame < 20; frame++) governor.record(60);
  assert.ok(governor.resolution < 1);
  for (let frame = 0; frame < 400; frame++) governor.record(60);
  assert.equal(governor.resolution, 0.25);
  for (let frame = 0; frame < 4000; frame++) governor.record(5);
  assert.equal(governor.resolution, 1.5);
});

test('counts and scales read as words', () => {
  assert.equal(formatCount(1.44e15), '1.4 quadrillion');
  assert.equal(formatCount(986818), '986,818');
  assert.equal(formatCount(250e6), '250 million');
  assert.equal(formatScale(1), '1×');
  assert.equal(formatScale(1 / 32), '1/32');
  assert.equal(formatScale(2 ** 0.25), '1.2×');
});
