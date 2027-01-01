import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chunkOf, GAME_CONTENT, type ResolvedLevel } from '@containment/shared';
import { Box3, type BufferGeometry, Frustum, Group, Matrix4, Mesh, MeshBasicMaterial, type Object3D, OrthographicCamera, PerspectiveCamera, Vector3 } from 'three';
import { library } from '../src/cache/library.ts';
import { leewayOf, playPart } from '../src/lowpoly/partMotion.ts';
import { reachAbout } from '../src/render/world/bounds.ts';
import { buildChunkObjects, MeshShelf, packObjects, unpackObjects, type ChunkObjects } from '../src/render/world/chunkObjects.ts';
import { ChunkView, chunkRegion } from '../src/render/world/chunkView.ts';
import { decalsForLevel } from '../src/render/world/floorDecals.ts';
import { LevelScene } from '../src/render/world/levelScene.ts';
import { keepsItsBase, propMeshes, WIDE_FOOTPRINT } from '../src/render/world/objectMeshes.ts';
import { shadowHolds, Sight } from '../src/render/world/sight.ts';
import { layeredObject } from '../src/render/surface/materials.ts';
import './support/cache.ts';

const level = GAME_CONTENT.levels.get('floodline') as ResolvedLevel;
const zone = { definition: level, layout: level.layout };
const region = chunkRegion(chunkOf(level.spawn), zone)!;
const inRegion = ({ x, y }: { readonly x: number; readonly y: number }): boolean => x >= region.x && y >= region.y && x < region.x + region.width && y < region.y + region.height;
const objects = level.objects.flatMap((placement, index) => (inRegion(placement.position) ? [{ placement, index }] : []));

const received = (mergeBases: boolean): ChunkObjects =>
  unpackObjects(structuredClone(packObjects(buildChunkObjects({ level, content: GAME_CONTENT, region, decals: decalsForLevel(level), held: [], mergeBases }, new MeshShelf(400))).packed));

const built = (mergeBases: boolean, fromWorker = false): ChunkView => {
  const given = fromWorker ? received(mergeBases) : null;
  const view = new ChunkView(zone, region, { objects, sconces: [], fills: [] }, new MeshBasicMaterial(), { mergeBases, ...(given ? { requestObjects: () => ({ objects: given, failed: false, cancel: () => undefined }) } : {}) });
  while (!view.build(Infinity)) continue;
  return view;
};

const shownMeshes = (root: Object3D): Mesh[] => {
  const meshes: Mesh[] = [];
  root.traverseVisible((object) => {
    if (object instanceof Mesh && !('isInstancedMesh' in object)) meshes.push(object);
  });
  return meshes;
};

const trianglesIn = (root: Object3D): number => shownMeshes(root).reduce((sum, { geometry }) => sum + ((geometry as BufferGeometry).index?.count ?? 0) / 3, 0);

test('a part never moves further than its leeway says', () => {
  let parts = 0;
  for (const name of library().propNames) {
    for (const { at, model, motion } of library().prop(name, 0).parts) {
      parts++;
      const shape = layeredObject(propMeshes(library().model(model)));
      const { travel, growth } = leewayOf(motion);
      const limit = reachAbout(new Vector3(), shape) * growth + travel + 1e-3;
      const home = new Vector3(...at);
      for (let time = 0; time < 24; time += 0.37) {
        playPart({ at, motion }, shape, time, 5, time > 12);
        if (!shape.visible) continue;
        shape.updateMatrix();
        shape.updateMatrixWorld(true);
        assert.ok(reachOf(shape, home) <= limit, `${name} reaches ${reachOf(shape, home)}, further than ${limit}`);
      }
    }
  }
  assert.ok(parts > 50);
});

function reachOf(shape: Object3D, home: Vector3): number {
  let furthest = 0;
  const corner = new Vector3();
  shape.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const position = (child.geometry as BufferGeometry).getAttribute('position');
    for (let index = 0; index < position.count; index++) furthest = Math.max(furthest, corner.fromBufferAttribute(position, index).applyMatrix4(child.matrixWorld).distanceTo(home));
  });
  return furthest;
}

test('whatever a chunk draws lies inside the boxes it is culled by', () => {
  const view = built(false);
  const boxes: Box3[] = [];
  view.cull({ holds: (box: Box3) => boxes.push(box) > 0 } as unknown as Sight);
  const [whole, ...cells] = boxes as [Box3, ...Box3[]];
  assert.ok(cells.length > 4);
  for (const mesh of shownMeshes(view.root)) {
    const box = new Box3().setFromObject(mesh);
    if (!box.isEmpty()) assert.ok(whole.clone().expandByScalar(1e-3).containsBox(box), `${mesh.parent?.name}/${mesh.name} sticks out of its chunk`);
  }
  for (const { group, cell } of view.objects) assert.ok(cell!.box.clone().expandByScalar(1e-3).containsBox(new Box3().setFromObject(group)));
});

test('a chunk out of sight is hidden whole, and comes back with only the cells in sight', () => {
  const view = built(false);
  view.cull({ holds: () => false } as unknown as Sight);
  assert.equal(view.root.visible, false);
  const wanted = view.objects[0]!.cell!;
  view.cull({ holds: (box: Box3) => box === wanted.box || box.containsBox(wanted.box) } as unknown as Sight);
  assert.equal(view.root.visible, true);
  assert.equal(wanted.group.visible, true);
  assert.ok(view.objects.some(({ cell }) => !cell!.group.visible));
});

test('bases that never change are merged into the decor, the same from the worker as on the page', () => {
  const [apart, merged, sent] = [built(false), built(true), built(true, true)];
  assert.equal(trianglesIn(merged.root), trianglesIn(apart.root));
  assert.equal(trianglesIn(sent.root), trianglesIn(apart.root));
  assert.equal(shownMeshes(sent.root).length, shownMeshes(merged.root).length);
  assert.ok(shownMeshes(merged.root).length < shownMeshes(apart.root).length * 0.75);
  for (const view of merged.objects) {
    const base = shownMeshes(view.group).filter((mesh) => !view.animated.some(({ shape }) => shape === mesh.parent));
    assert.equal(base.length > 0, !keepsItsBase(view.definition), view.definition.id);
  }
});

test('a wide prop between the camera and the player steps aside, and returns when the camera moves on', () => {
  const wide = level.objects.find(({ objectId }) => {
    const definition = GAME_CONTENT.worldObjects.get(objectId);
    return definition && definition.interactions.length > 0 && (definition.footprint?.width ?? 1) >= WIDE_FOOTPRINT;
  })!;
  const frame = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = ((next: (now: number) => void) => (next(0), 0)) as typeof requestAnimationFrame;
  try {
    const scene = new LevelScene(zone);
    for (let pass = 0; pass < 2; pass++) scene.stream(wide.position, Infinity, { build: 0, retain: 1, ahead: 0 });
    const { group, ground } = scene.objects.get(wide.instanceId)!;
    const beyond = new Vector3(group.position.x, ground + 0.8, group.position.z - 5);
    scene.updateCutaway(new Vector3(group.position.x, ground + 1.5, group.position.z + 6), beyond);
    assert.equal(group.visible, false);
    scene.updateCutaway(new Vector3(group.position.x, ground + 1.5, group.position.z - 12), beyond);
    assert.equal(group.visible, true);
    scene.updateCutaway(new Vector3(group.position.x, ground + 1.5, group.position.z + 6), beyond);
    assert.equal(group.visible, false);
    scene.updateCutaway(new Vector3(group.position.x + 90, ground + 8, group.position.z), new Vector3(group.position.x + 84, ground + 0.8, group.position.z));
    assert.equal(group.visible, true);
    scene.dispose();
  } finally {
    globalThis.requestAnimationFrame = frame;
  }
});

test('sight takes in the view and whatever can throw a shadow into it', () => {
  const camera = new PerspectiveCamera(40, 1, 0.3, 200);
  camera.position.set(0, 8, 12);
  camera.lookAt(0, 0, 0);
  const at = (x: number, y: number, z: number): Box3 => new Box3().setFromCenterAndSize(new Vector3(x, y, z), new Vector3(1, 1, 1));
  const toLight = new Vector3(-4, 12, 9).normalize();
  const right = new Vector3().crossVectors(toLight, new Vector3(0, 1, 0)).normalize();
  const up = new Vector3().crossVectors(right, toLight).normalize();
  const shadow = { centre: new Vector3(), axes: [right, up, toLight] as const, across: 10, along: 30 };
  const sight = new Sight();
  assert.ok(sight.aim(camera, null).holds(at(0, 0, 0)));
  assert.ok(!sight.holds(at(0, 1, 16)));
  assert.ok(sight.aim(camera, shadow).holds(at(-4, 12, 9)));
  assert.ok(!sight.holds(at(60, 0, 0)));
  const sun = new OrthographicCamera(-10, 10, 10, -10, 0, 60);
  sun.position.copy(toLight).multiplyScalar(30);
  sun.lookAt(0, 0, 0);
  sun.updateMatrixWorld();
  const lit = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse));
  for (let x = -24; x <= 24; x += 3) for (let y = -6; y <= 24; y += 3) for (let z = -24; z <= 24; z += 3) if (lit.intersectsBox(at(x, y, z))) assert.ok(shadowHolds(shadow, at(x, y, z)) || !lit.containsPoint(new Vector3(x, y, z)), `${x},${y},${z}`);
});
