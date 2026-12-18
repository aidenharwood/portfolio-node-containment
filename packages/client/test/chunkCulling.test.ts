import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHUNK_SIZE, type ResolvedLevel } from '@containment/shared';
import { FIXTURE_CONTENT } from '@containment/shared/fixtures';
import { Box3, OrthographicCamera, Scene, Vector3, type Object3D } from 'three';
import { zoneOfLevel } from '../src/editor/previewLevel.ts';
import { LevelScene } from '../src/render/world/levelScene.ts';

const level = FIXTURE_CONTENT.levels.get('fx-wilds') as ResolvedLevel;
const zone = zoneOfLevel(FIXTURE_CONTENT, level);
const CENTRE = { cx: 1, cy: 0 };

const streamedScene = (): LevelScene => {
  const frame = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = ((run: () => void) => {
    run();
    return 0;
  }) as typeof requestAnimationFrame;
  try {
    const scene = new LevelScene(zone, { content: FIXTURE_CONTENT });
    const focus = { x: (CENTRE.cx + 0.5) * CHUNK_SIZE, y: (CENTRE.cy + 0.5) * CHUNK_SIZE };
    for (let pass = 0; pass < 3; pass++) scene.stream(focus, Infinity, { build: 1, retain: 2 });
    return scene;
  } finally {
    globalThis.requestAnimationFrame = frame;
  }
};

const cameraOver = (x: number, z: number, half: number): OrthographicCamera => {
  const camera = new OrthographicCamera(-half, half, half, -half, 0.1, 200);
  camera.up.set(0, 0, -1);
  camera.position.set(x, 100, z);
  camera.lookAt(x, 0, z);
  camera.updateMatrixWorld();
  return camera;
};

const chunkOfRoot = (root: Object3D): string => {
  const centre = new Box3().setFromObject(root).getCenter(new Vector3());
  return `${Math.floor(centre.x / CHUNK_SIZE)},${Math.floor(centre.z / CHUNK_SIZE)}`;
};

const shownChunks = (scene: LevelScene): string[] => scene.root.children.filter((child) => child.visible).map(chunkOfRoot).sort();

test('only chunks that reach the view, or cast shadows into it, are drawn', () => {
  const scene = streamedScene();
  new Scene().add(scene.root);
  assert.equal(scene.builtChunks.length, 9);
  const centre = { x: (CENTRE.cx + 0.5) * CHUNK_SIZE, z: (CENTRE.cy + 0.5) * CHUNK_SIZE };

  scene.cullTo(cameraOver(centre.x, centre.z, 4));
  assert.deepEqual(shownChunks(scene), [`${CENTRE.cx},${CENTRE.cy}`]);

  scene.cullTo(cameraOver(centre.x, centre.z, CHUNK_SIZE * 2));
  assert.equal(shownChunks(scene).length, 9);

  scene.cullTo(cameraOver(-500, -500, 4));
  assert.deepEqual(shownChunks(scene), []);
  assert.deepEqual(scene.shownInteractiveObjects(), []);
  scene.dispose();
});

test('a chunk stays drawn while the shadow it casts falls in view', () => {
  const scene = streamedScene();
  new Scene().add(scene.root);
  const southEdge = (CENTRE.cy + 1) * CHUNK_SIZE;
  const middle = (CENTRE.cx + 0.5) * CHUNK_SIZE;
  scene.cullTo(cameraOver(middle, southEdge - 4, 1));
  assert.ok(shownChunks(scene).includes(`${CENTRE.cx},${CENTRE.cy + 1}`), 'the chunk to the south casts towards the north');
  scene.cullTo(cameraOver(middle, southEdge + 3.5, 1));
  assert.ok(!shownChunks(scene).includes(`${CENTRE.cx},${CENTRE.cy}`), 'the chunk to the north casts away from the south');
  scene.dispose();
});
