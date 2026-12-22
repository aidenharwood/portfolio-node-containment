import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { DistrictDefinition } from '@containment/shared';
import { FIXTURE_CONTENT as GAME_CONTENT } from '@containment/shared/fixtures';
import { previewLevel, previewZone } from '../src/editor/previewLevel.ts';
import { previewTarget, settleRequested, SettleWatch, streamFocusOf } from '../src/editor/previewView.ts';
import { groundAt } from '../src/render/world/ground.ts';

const atrium = GAME_CONTENT.districts.get('fx-hub') as DistrictDefinition;

test('a preview level holds one district at its own coordinates', () => {
  const level = previewLevel(GAME_CONTENT, atrium.id);
  assert.equal(level.layout.width, atrium.map[0]?.length);
  assert.equal(level.layout.height, atrium.map.length);
  const core = level.objects.find((object) => object.instanceId === 'hub-crate');
  assert.deepEqual(core?.position, atrium.objects.find((object) => object.instanceId === 'hub-crate')?.position);
  assert.ok(level.spawn.x >= 0 && level.spawn.y >= 0 && level.spawn.x < level.layout.width && level.spawn.y < level.layout.height);
});

test('a preview zone walks the same tiles as the level', () => {
  const zone = previewZone(GAME_CONTENT, atrium.id);
  const plaza = atrium.rooms?.plaza;
  assert.ok(plaza);
  assert.equal(zone.grid.isWalkable({ x: plaza.x + 2, y: plaza.y + 5 }), true);
  assert.equal(zone.grid.isWalkable({ x: 0, y: 0 }), false);
});

test('every district can be previewed', () => {
  for (const id of GAME_CONTENT.districts.keys()) assert.doesNotThrow(() => previewLevel(GAME_CONTENT, id), id);
});

test('the 3D preview orbits the ground and builds around the camera', () => {
  const zone = previewZone(GAME_CONTENT, 'fx-field');
  const focus = { x: Math.floor(zone.layout.width / 2), y: Math.floor(zone.layout.height / 2) };
  assert.equal(previewTarget(zone, focus).y, groundAt(zone.layout, focus.x, focus.y));
  assert.equal(previewTarget(null, focus).y, 0);
  assert.deepEqual(streamFocusOf({ x: 100, z: 100 }, { x: 110, z: 100 }), { x: 110, y: 100 });
  assert.deepEqual(streamFocusOf({ x: 100, z: 100 }, { x: 100, z: 400 }, 24), { x: 100, y: 124 });
});

test('a settle=1 preview settles only on the second frame of a steady view with every chunk in reach built', () => {
  assert.equal(settleRequested('?level=floodline&view=3d&settle=1'), true);
  assert.equal(settleRequested('?level=floodline&view=3d&settle=0'), false);
  assert.equal(settleRequested('?level=floodline&view=3d'), false);
  const watch = new SettleWatch();
  const built = { view: 'a', pendingChunks: 0 };
  assert.equal(watch.check(built), false);
  assert.equal(watch.moved, true);
  assert.equal(watch.check(built), true);
  assert.equal(watch.moved, false);
  assert.equal(watch.check({ ...built, view: 'b' }), false);
  assert.equal(watch.moved, true);
  assert.equal(watch.check({ ...built, view: 'b' }), true);
  assert.equal(watch.check({ ...built, view: 'b', pendingChunks: 3 }), false);
  assert.equal(watch.check({ ...built, view: 'b' }), true);
  watch.reset();
  assert.equal(watch.moved, true);
  assert.equal(watch.check({ ...built, view: 'b' }), false);
  assert.equal(watch.check({ ...built, view: 'b' }), true);
});
