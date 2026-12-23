import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHUNK_SIZE, chunkKey, chunkOf, type TileKindId, type TileLayout } from '@containment/shared';
import { Mesh } from 'three';
import { buildChunkPlaceholder, tileTint } from '../src/render/world/chunkPlaceholder.ts';
import { chunkRegion } from '../src/render/world/chunkView.ts';
import { WINDOW_EDGE } from '../src/render/sky/air.ts';
import { buildBudgetFor, HIDDEN_BUDGET_MS, LevelScene, streamReachFor } from '../src/render/world/levelScene.ts';
import { STEP_HEIGHT } from '../src/render/world/worldScale.ts';
import { openField } from './support/fields.ts';
import './support/cache.ts';

const { content, zone } = openField(128, 96);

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
    const scene = new LevelScene(zone, { content });
    const focus = { x: 48, y: 48 };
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
    const scene = new LevelScene(zone, { content });
    assert.equal(scene.pendingChunks, 0);
    const focus = { x: 48, y: 48 };
    const centre = chunkOf(focus);
    const inReach = (radius: number): number => {
      let count = 0;
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) if (chunkRegion({ cx: centre.cx + dx, cy: centre.cy + dy }, zone)) count++;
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
    const scene = new LevelScene(zone, { content });
    for (let x = 36; x <= 48; x++) scene.stream({ x, y: 48 }, Infinity, { build: 0, retain: 1, ahead: 1 });
    const centre = chunkOf({ x: 48, y: 48 });
    assert.ok(scene.builtChunks.includes(chunkKey({ cx: centre.cx + 1, cy: centre.cy })), scene.builtChunks.join(' '));
    assert.ok(!scene.builtChunks.includes(chunkKey({ cx: centre.cx - 1, cy: centre.cy + 1 })), scene.builtChunks.join(' '));
    scene.dispose();
  });
});

test('a chunk budget drops the least wanted chunks outside the build reach and never one inside it', () => {
  withFrames(() => {
    const walk = (keep?: number): string[] => {
      const scene = new LevelScene(zone, { content });
      scene.stream({ x: 16, y: 48 }, Infinity, { build: 1, retain: 2, keep });
      scene.stream({ x: 80, y: 48 }, Infinity, { build: 1, retain: 2, keep });
      const built = [...scene.builtChunks].sort();
      scene.dispose();
      return built;
    };
    const reach = [1, 2, 3].flatMap((cx) => [0, 1, 2].map((cy) => chunkKey({ cx, cy })));
    const unbounded = walk();
    assert.equal(unbounded.length, 12, unbounded.join(' '));
    const budgeted = walk(10);
    assert.deepEqual(budgeted, [...reach, chunkKey({ cx: 0, cy: 1 })].sort());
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
    const focus = { x: 48, y: 48 };
    const reach = { build: 1, retain: 1 };
    const released = new LevelScene(zone, { content, releaseArrays: true });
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

    const kept = new LevelScene(zone, { content, releaseArrays: false });
    kept.stream(focus, Infinity, reach);
    upload(kept);
    assert.ok(vertexArrays(kept).every((length) => length > 0));
    kept.rebuildAfterContextRestored();
    assert.deepEqual([...kept.builtChunks].sort(), built);
    kept.dispose();
  });
});

test('phones build less than desktops under a budget, and little memory or no workers builds least', () => {
  const desktop = { workers: true, constrained: false, shortOnMemory: false };
  const phone = { ...desktop, constrained: true };
  const smallest = streamReachFor({ ...phone, shortOnMemory: true });
  assert.deepEqual(streamReachFor({ ...phone, workers: false }), smallest);
  assert.ok(smallest.build < streamReachFor(phone).build);
  assert.ok(streamReachFor(phone).build < streamReachFor(desktop).build);
  for (const reach of [smallest, streamReachFor(phone)]) assert.ok((reach.keep ?? Infinity) >= (2 * reach.build + 1) ** 2 && reach.keep !== undefined);
  for (const reach of [streamReachFor(desktop), streamReachFor({ ...desktop, workers: false })]) assert.equal(reach.keep, undefined);
});

test('every device sees stand-ins out to where the haze closes', () => {
  for (const workers of [true, false]) {
    for (const constrained of [true, false]) {
      for (const shortOnMemory of [true, false]) assert.ok((streamReachFor({ workers, constrained, shortOnMemory }).standIn ?? 0) * CHUNK_SIZE >= WINDOW_EDGE);
    }
  }
});

test('chunks past the build reach show stand-ins, which give way to the built chunk and come back when it is dropped', () => {
  withFrames(() => {
    const scene = new LevelScene(zone, { content });
    const reach = { build: 0, retain: 0, standIn: 4 };
    const [west, east] = [{ x: 16, y: 48 }, { x: 80, y: 48 }];
    const chunks = 4 * 3;
    scene.stream(west, Infinity, reach);
    assert.deepEqual(scene.builtChunks, [chunkKey(chunkOf(west))]);
    assert.equal(scene.placeholderChunks.length, chunks - 1);
    assert.ok(!scene.placeholderChunks.includes(chunkKey(chunkOf(west))));
    scene.stream(east, Infinity, reach);
    assert.deepEqual(scene.builtChunks, [chunkKey(chunkOf(east))]);
    assert.equal(scene.placeholderChunks.length, chunks - 1);
    assert.ok(scene.placeholderChunks.includes(chunkKey(chunkOf(west))));
    scene.dispose();
    assert.deepEqual(scene.placeholderChunks, []);
  });
});

test('a hidden scene spends its time on chunks, and only draws stand-ins once it is seen or its near chunks are built', () => {
  withFrames(() => {
    const scene = new LevelScene(zone, { content });
    const reach = { build: 1, retain: 1, standIn: 4 };
    const focus = { x: 48, y: 48 };
    scene.root.visible = false;
    scene.stream(focus, 0, reach);
    assert.ok(scene.loading);
    assert.deepEqual(scene.placeholderChunks, []);
    scene.root.visible = true;
    scene.stream(focus, 0, reach);
    assert.ok(scene.placeholderChunks.length > 0);
    scene.root.visible = false;
    scene.stream(focus, Infinity, reach);
    assert.equal(scene.loading, false);
    assert.equal(scene.placeholderChunks.length, 4 * 3 - 3 * 3);
    scene.dispose();
  });
});

test('assembling chunks takes a share of a slow frame and a fixed slice of a fast one', () => {
  assert.equal(buildBudgetFor(1 / 120), buildBudgetFor(1 / 240));
  assert.ok(buildBudgetFor(0.05) > buildBudgetFor(1 / 60));
  assert.equal(buildBudgetFor(10), HIDDEN_BUDGET_MS);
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
