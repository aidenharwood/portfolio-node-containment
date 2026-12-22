import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chunkOf, type DistrictDefinition } from '@containment/shared';
import { FIXTURE_CONTENT as GAME_CONTENT } from '@containment/shared/fixtures';
import { contentWith } from '../src/editor/contentWith.ts';
import { previewZone } from '../src/editor/previewLevel.ts';
import { zoneOfLevel } from '../src/state/levelZone.ts';
import { chunkSignature, objectChanges } from '../src/render/world/chunkSignature.ts';
import { LevelScene } from '../src/render/world/levelScene.ts';
import { planWallLighting } from '../src/render/world/wallLights.ts';
import type { ActiveZone } from '../src/state/worldState.ts';
import './support/cache.ts';

const zone = previewZone(GAME_CONTENT, 'fx-field');
const lighting = planWallLighting(zone);
const first = zone.definition.objects[0];

const movedFirstObject = (by: number): ActiveZone => {
  const objects = zone.definition.objects.map((placement, index) => (index === 0 ? { ...placement, position: { x: placement.position.x + by, y: placement.position.y } } : placement));
  return { ...zone, definition: { ...zone.definition, objects } };
};

test('a chunk signature is stable for the same zone', () => {
  assert.ok(first);
  const coord = chunkOf(first.position);
  const a = chunkSignature(zone, coord, lighting);
  const b = chunkSignature(zone, coord, lighting);
  assert.equal(a.tiles, b.tiles);
  assert.deepEqual(objectChanges(a, b), { removed: [], added: [] });
});

test('moving an object shows up as one removal and one addition in its own chunk only', () => {
  assert.ok(first);
  const near = chunkOf(first.position);
  const moved = movedFirstObject(1);
  const changes = objectChanges(chunkSignature(zone, near, lighting), chunkSignature(moved, near, lighting));
  assert.deepEqual(changes.removed.map((placement) => placement.instanceId), [first.instanceId]);
  assert.deepEqual(changes.added.map(({ placement }) => placement.position), [{ x: first.position.x + 1, y: first.position.y }]);
  assert.equal(chunkSignature(moved, near, lighting).tiles, chunkSignature(zone, near, lighting).tiles);
  for (const other of [{ cx: near.cx + 1, cy: near.cy }, { cx: near.cx, cy: near.cy + 1 }]) {
    assert.deepEqual(objectChanges(chunkSignature(zone, other, lighting), chunkSignature(moved, other, lighting)), { removed: [], added: [] });
  }
});

test('an editable scene swaps a moved object in place without rebuilding its chunk', () => {
  assert.ok(first);
  const frame = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = ((run: () => void) => {
    run();
    return 0;
  }) as typeof requestAnimationFrame;
  try {
    const scene = new LevelScene(zone, { editable: true, content: GAME_CONTENT });
    const focus = { x: first.position.x, y: first.position.y };
    scene.stream(focus, Infinity, { build: 0, retain: 1 });
    scene.stream(focus, Infinity, { build: 0, retain: 1 });
    const before = scene.objects.get(first.instanceId);
    assert.ok(before);
    const result = scene.patch(movedFirstObject(1));
    assert.equal(result.rebuilt, 0);
    assert.equal(result.patched, 1);
    const after = scene.objects.get(first.instanceId);
    assert.ok(after && after !== before);
    assert.equal(after.placement.position.x, first.position.x + 1);
    scene.dispose();
  } finally {
    globalThis.requestAnimationFrame = frame;
  }
});

test('an edit in one district leaves the chunks elsewhere in the level alone', () => {
  const outpost = GAME_CONTENT.districts.get('fx-outpost') as DistrictDefinition;
  const map = outpost.map.map((row, y) => (y === 16 ? `${row.slice(0, 15)}K${row.slice(16)}` : row));
  assert.notDeepEqual(map, outpost.map);
  const edited = contentWith(GAME_CONTENT, new Map([['fx-outpost', { ...outpost, map }]]));
  const before = zoneOfLevel(GAME_CONTENT, GAME_CONTENT.levels.get('fx-floor')!);
  const after = zoneOfLevel(edited, edited.levels.get('fx-floor')!);
  const signatureOf = (from: ActiveZone, coord: { cx: number; cy: number }) => chunkSignature(from, coord, planWallLighting(from));
  const edit = chunkOf({ x: 105, y: 16 });
  assert.notEqual(signatureOf(before, edit).tiles, signatureOf(after, edit).tiles);
  for (const elsewhere of [{ cx: 0, cy: 0 }, { cx: 1, cy: 0 }]) {
    const [a, b] = [signatureOf(before, elsewhere), signatureOf(after, elsewhere)];
    assert.ok(a.tiles.length > 0);
    assert.equal(a.tiles, b.tiles);
    assert.equal(a.settle, b.settle);
    assert.deepEqual(objectChanges(a, b), { removed: [], added: [] });
  }
});
