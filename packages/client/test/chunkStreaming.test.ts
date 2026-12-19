import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chunkKey, chunkOf, type TileKindId, type TileLayout } from '@containment/shared';
import { FIXTURE_CONTENT } from '@containment/shared/fixtures';
import { Mesh } from 'three';
import { zoneOfLevel } from '../src/editor/previewLevel.ts';
import { buildChunkPlaceholder, tileTint } from '../src/render/world/chunkPlaceholder.ts';
import { chunkRegion } from '../src/render/world/chunkView.ts';
import { LevelScene, streamReachFor } from '../src/render/world/levelScene.ts';
import { STEP_HEIGHT } from '../src/render/world/worldScale.ts';

const level = FIXTURE_CONTENT.levels.get('fx-wilds');
assert.ok(level);
const wilds = zoneOfLevel(FIXTURE_CONTENT, level);

const withFrames = (run: () => void): void => {
  const frame = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = ((next: () => void) => {
    next();
    return 0;
  }) as typeof requestAnimationFrame;
  try {
    run();
  } finally {
    globalThis.requestAnimationFrame = frame;
  }
};

test('every chunk queued to build that is not built yet stands in as a placeholder, and loses it once built', () => {
  withFrames(() => {
    const scene = new LevelScene(wilds, { content: FIXTURE_CONTENT });
    const focus = { x: 48, y: 16 };
    scene.stream(focus, 0, { build: 1, retain: 1 });
    scene.stream(focus, 0, { build: 1, retain: 1 });
    const centre = chunkKey(chunkOf(focus));
    assert.deepEqual(scene.builtChunks, [centre]);
    assert.ok(!scene.placeholderChunks.includes(centre));
    assert.ok(scene.placeholderChunks.length >= 3, scene.placeholderChunks.join(' '));
    scene.stream(focus, Infinity, { build: 1, retain: 1 });
    assert.deepEqual(scene.placeholderChunks, []);
    scene.dispose();
  });
});

test('the scene counts the chunks in its build reach that are not built yet', () => {
  withFrames(() => {
    const scene = new LevelScene(wilds, { content: FIXTURE_CONTENT });
    assert.equal(scene.pendingChunks, 0);
    const focus = { x: 48, y: 16 };
    const centre = chunkOf(focus);
    const inReach = (radius: number): number => {
      let count = 0;
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) if (chunkRegion({ cx: centre.cx + dx, cy: centre.cy + dy }, wilds)) count++;
      return count;
    };
    assert.ok(inReach(1) > 1 && inReach(2) > inReach(1));
    scene.stream(focus, 0, { build: 1, retain: 2 });
    assert.equal(scene.pendingChunks, inReach(1) - 1);
    scene.stream(focus, Infinity, { build: 1, retain: 2 });
    assert.equal(scene.pendingChunks, 0);
    scene.stream(focus, 0, { build: 2, retain: 2 });
    assert.equal(scene.pendingChunks, inReach(2) - inReach(1));
    scene.stream(focus, Infinity, { build: 2, retain: 2 });
    assert.equal(scene.pendingChunks, 0);
    assert.equal(scene.builtChunks.length, inReach(2));
    scene.dispose();
  });
});

test('walking east builds the chunk ahead before the one behind', () => {
  withFrames(() => {
    const scene = new LevelScene(wilds, { content: FIXTURE_CONTENT });
    for (let x = 36; x <= 48; x++) scene.stream({ x, y: 16 }, Infinity, { build: 0, retain: 1, ahead: 1 });
    const centre = chunkOf({ x: 48, y: 16 });
    assert.ok(scene.builtChunks.includes(chunkKey({ cx: centre.cx + 1, cy: centre.cy })), scene.builtChunks.join(' '));
    assert.ok(!scene.builtChunks.includes(chunkKey({ cx: centre.cx - 1, cy: centre.cy + 1 })), scene.builtChunks.join(' '));
    scene.dispose();
  });
});

test('a chunk budget drops the least wanted chunks outside the build reach and never one inside it', () => {
  withFrames(() => {
    const walk = (keep?: number): string[] => {
      const scene = new LevelScene(wilds, { content: FIXTURE_CONTENT });
      scene.stream({ x: 16, y: 16 }, Infinity, { build: 1, retain: 2, keep });
      scene.stream({ x: 80, y: 16 }, Infinity, { build: 1, retain: 2, keep });
      const built = [...scene.builtChunks].sort();
      scene.dispose();
      return built;
    };
    const reach = [1, 2, 3].flatMap((cx) => [-1, 0, 1].map((cy) => chunkKey({ cx, cy })));
    const unbounded = walk();
    assert.equal(unbounded.length, 12, unbounded.join(' '));
    const budgeted = walk(10);
    assert.deepEqual(budgeted, [...reach, chunkKey({ cx: 0, cy: 0 })].sort());
    assert.deepEqual(walk(4), [...reach].sort());
  });
});

test('a scene that releases uploaded arrays rebuilds its chunks once the WebGL context is restored', () => {
  withFrames(() => {
    const vertexArrays = (scene: LevelScene): number[] => {
      const lengths: number[] = [];
      scene.root.traverse((object) => {
        if (object instanceof Mesh && object.geometry.attributes.position) lengths.push(object.geometry.attributes.position.array.length);
      });
      return lengths;
    };
    const upload = (scene: LevelScene): void => {
      scene.root.traverse((object) => {
        if (object instanceof Mesh) for (const attribute of Object.values(object.geometry.attributes)) (attribute as { onUploadCallback(): void }).onUploadCallback();
      });
    };
    const focus = { x: 48, y: 16 };
    const reach = { build: 1, retain: 1 };
    const released = new LevelScene(wilds, { content: FIXTURE_CONTENT, releaseArrays: true });
    released.stream(focus, Infinity, reach);
    const built = [...released.builtChunks].sort();
    upload(released);
    assert.ok(vertexArrays(released).some((length) => length === 0));
    released.rebuildAfterContextRestored();
    assert.deepEqual(released.builtChunks, []);
    released.stream(focus, Infinity, reach);
    assert.deepEqual([...released.builtChunks].sort(), built);
    assert.ok(vertexArrays(released).every((length) => length > 0));
    released.dispose();

    const kept = new LevelScene(wilds, { content: FIXTURE_CONTENT, releaseArrays: false });
    kept.stream(focus, Infinity, reach);
    upload(kept);
    assert.ok(vertexArrays(kept).every((length) => length > 0));
    kept.rebuildAfterContextRestored();
    assert.deepEqual([...kept.builtChunks].sort(), built);
    kept.dispose();
  });
});

test('constrained devices stream a small reach under a budget, whether or not they have workers', () => {
  assert.deepEqual(streamReachFor(true, true), streamReachFor(false, true));
  assert.ok((streamReachFor(true, true).keep ?? Infinity) < Infinity);
  assert.ok(streamReachFor(true, true).build < streamReachFor(true, false).build);
  assert.equal(streamReachFor(true, false).keep, undefined);
  assert.equal(streamReachFor(false, false).keep, undefined);
});

test('a placeholder tile sits at the height of the floor it stands in for', () => {
  const layout: TileLayout = { width: 2, height: 1, tileAt: ({ x, y }): TileKindId => (y === 0 && x >= 0 && x < 2 ? 'grass' : 'void'), heightAt: ({ x }) => (x === 1 ? 2 : 1) };
  const placeholder = buildChunkPlaceholder(layout, { x: 0, y: 0, width: 2, height: 1 });
  assert.ok(placeholder);
  const mesh = placeholder.children[0];
  assert.ok(mesh instanceof Mesh);
  const heights = new Set<number>();
  const positions = mesh.geometry.getAttribute('position');
  for (let index = 0; index < positions.count; index++) heights.add(Math.round(positions.getY(index) * 1000) / 1000);
  assert.ok(heights.has(Math.round(STEP_HEIGHT * 1000) / 1000), [...heights].join(' '));
  assert.ok(heights.has(Math.round(2 * STEP_HEIGHT * 1000) / 1000), [...heights].join(' '));
  assert.ok(tileTint('grass').green > tileTint('grass').blue);
});
