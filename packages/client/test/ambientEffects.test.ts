import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, type ResolvedLevel } from '@containment/shared';
import { Vector3 } from 'three';
import { AmbientEffects, MODEL_PLUMES, plumesNear } from '../src/render/effects/ambientEffects.ts';
import type { ParticleLayer } from '../src/render/particleLayer.ts';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import { groundAt } from '../src/render/world/ground.ts';

const city = GAME_CONTENT.levels.get('floodline') as ResolvedLevel;
const barrel = city.objects.find(({ objectId }) => GAME_CONTENT.worldObjects.get(objectId)?.model === 'burnBarrel');

test('a burning barrel smokes and throws embers from its own mouth', () => {
  assert.ok(barrel);
  const { x, y } = barrel.position;
  const plumes = plumesNear(city, { x, z: y }, 1).filter(({ instanceId }) => instanceId === barrel.instanceId);
  assert.deepEqual(plumes.map(({ plume }) => plume.preset), MODEL_PLUMES.burnBarrel?.map(({ preset }) => preset));
  for (const { at } of plumes) assert.ok(at.y > groundAt(city.layout, x, y) + 0.5);
});

test('steam rises from street hatches in the open and never indoors or upstairs', () => {
  const layout = ownedLayoutOf(city, city.layout);
  const steaming = plumesNear(city, { x: 30, z: 40 }, 30).filter(({ instanceId }) => instanceId === null);
  assert.ok(steaming.length > 3);
  for (const { at } of steaming) assert.ok(!layout.interiorAt?.({ x: at.x, y: at.z }), `${at.x},${at.z}`);
  const upstairs = GAME_CONTENT.levels.get('floodline-3') as ResolvedLevel;
  assert.ok(plumesNear(upstairs, { x: 145, z: 36 }, 30).every(({ instanceId }) => instanceId !== null));
});

test('a source goes quiet once it is spent', () => {
  assert.ok(barrel);
  const emitted: Vector3[] = [];
  const particles = { density: 1, emit: (_preset: string, at: Vector3) => emitted.push(at.clone()) } as unknown as ParticleLayer;
  const focus = new Vector3(barrel.position.x, 0, barrel.position.y);
  const near = (): number => emitted.filter((at) => at.distanceTo(focus) < 2.5 && at.y > 0.7).length;
  const run = (spent: ReadonlySet<string>): number => {
    emitted.length = 0;
    const effects = new AmbientEffects(particles);
    for (let time = 0; time < 4; time += 0.05) effects.update(city, focus, time, spent);
    return near();
  };
  assert.ok(run(new Set()) > 5);
  assert.equal(run(new Set([barrel.instanceId])), 0);
});
