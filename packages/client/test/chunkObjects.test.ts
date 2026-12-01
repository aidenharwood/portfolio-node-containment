import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chunkKeyOf, chunkOf, doorKeyOf } from '@containment/shared';
import { FIXTURE_CONTENT } from '@containment/shared/fixtures';
import { Mesh, MeshBasicMaterial, Object3D, Scene, type BufferGeometry } from 'three';
import { zoneOfLevel } from '../src/editor/previewLevel.ts';
import { buildChunkObjects, MeshShelf, packObjects, unpackObjects, type ChunkObjects } from '../src/render/world/chunkObjects.ts';
import { ChunkMesherPool, type MesherWorker, type ObjectsRequest, type StructureReply, type WorkerRequest } from '../src/render/world/chunkMesher.ts';
import { ChunkView, chunkRegion } from '../src/render/world/chunkView.ts';
import { decalsForLevel } from '../src/render/world/floorDecals.ts';
import { LevelScene } from '../src/render/world/levelScene.ts';
import { freezeMatrices } from '../src/render/world/frozenMatrices.ts';
import { OBJECT_LIBRARY } from '../src/render/world/objectMeshes.ts';
import { planChunkStructure, ownedLayoutOf } from '../src/render/world/chunkStructure.ts';

const chunks = [...FIXTURE_CONTENT.levels.values()].flatMap((level) => {
  const zone = zoneOfLevel(FIXTURE_CONTENT, level);
  const groups = Map.groupBy(level.objects.map((placement, index) => ({ placement, index })), ({ placement }) => chunkKeyOf(placement.position));
  return [...groups.values()].flatMap((objects) => {
    const region = chunkRegion(chunkOf(objects[0]!.placement.position), zone);
    return region ? [{ level, zone, region, objects }] : [];
  });
});
assert.ok(chunks.length > 0);

type Chunk = (typeof chunks)[number];

const order = ({ level, region }: Chunk, held: readonly string[] = []): ChunkObjects =>
  unpackObjects(structuredClone(packObjects(buildChunkObjects({ level, content: FIXTURE_CONTENT, region, decals: decalsForLevel(level), held }, new MeshShelf(64))).packed));

const viewOf = ({ zone, region, objects }: Chunk, received: ChunkObjects | null): ChunkView =>
  new ChunkView(zone, region, { objects, sconces: [], fills: [] }, new MeshBasicMaterial(), {
    content: FIXTURE_CONTENT,
    ...(received ? { requestObjects: () => ({ objects: received, failed: false, cancel: () => undefined }) } : {}),
  });

const drawn = (view: ChunkView): string[] => {
  const out: string[] = [];
  view.root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const geometry = child.geometry as BufferGeometry;
    out.push(JSON.stringify([child.parent?.name, child.name, [...geometry.getAttribute('position').array], [...(geometry.getAttribute('color')?.array ?? [])], [...(geometry.index?.array ?? [])]]));
  });
  return out.sort();
};

test('a chunk draws the same from the worker as it builds on its own', () => {
  for (const chunk of chunks) {
    const received = viewOf(chunk, order(chunk));
    const local = viewOf(chunk, null);
    assert.ok(received.build(Infinity));
    assert.ok(local.build(Infinity));
    assert.deepEqual(drawn(received), drawn(local));
    assert.deepEqual(received.lights, local.lights);
    assert.deepEqual(received.objects.map(({ instanceId, height, seed }) => [instanceId, height, seed]), local.objects.map(({ instanceId, height, seed }) => [instanceId, height, seed]));
  }
});

test('a worker sends no geometry for decor or for a model the client already holds', () => {
  const chunk = chunks.find((candidate) => order(candidate).models.some(({ meshes }) => meshes));
  assert.ok(chunk);
  const sent = order(chunk).models.filter(({ meshes }) => meshes).map(({ key }) => key);
  const again = order(chunk, sent);
  assert.ok(again.models.every(({ meshes }) => meshes === null));
  assert.deepEqual(again.models.map(({ key }) => key).sort(), order(chunk).models.map(({ key }) => key).sort());
});

test('a shelf keeps the models used last, and packing leaves what it keeps intact', () => {
  const shelf = new MeshShelf(2);
  const first = shelf.get('placeholder', 0);
  shelf.get('placeholder', 1);
  assert.equal(shelf.get('placeholder', 0).meshes, first.meshes);
  shelf.get('placeholder', 2);
  assert.equal(shelf.get('placeholder', 0).meshes, first.meshes);
  const { packed, transfer } = packObjects({ scatter: { solid: null, emissive: null, glass: null }, decor: [], models: [{ key: 'placeholder:0', ...first }] });
  structuredClone(packed, { transfer });
  assert.equal(transfer.length, 0);
  assert.ok(first.meshes.base.solid!.getAttribute('position').array.length > 0);
});

test('a pool asks for what is not yet held when the job starts and keeps the models it gets back', async () => {
  const requests: WorkerRequest[] = [];
  const worker: MesherWorker = { onmessage: null, onerror: null, postMessage: (message) => void requests.push(message), terminate: () => undefined };
  const pool = new ChunkMesherPool(1, () => worker);
  const { level, region } = chunks[0]!;
  const job = pool.requestObjects(level.id, region, () => 0);
  const meshed = new MeshShelf(1).get('placeholder', 5);
  OBJECT_LIBRARY.receive('placeholder:late', meshed.facts, meshed.meshes);
  await new Promise<void>((resolve) => queueMicrotask(resolve));
  const request = requests[0] as ObjectsRequest;
  assert.ok(request.held.includes('placeholder:late'));
  const { packed } = packObjects({ scatter: { solid: null, emissive: null, glass: null }, decor: [], models: [{ key: 'placeholder:sent', ...meshed }] });
  worker.onmessage?.({ data: { id: request.id, objects: packed } } as MessageEvent<StructureReply>);
  assert.ok(job.objects);
  assert.ok(OBJECT_LIBRARY.held.includes('placeholder:sent'));
  const failing = pool.requestObjects(level.id, region, () => 0);
  await new Promise<void>((resolve) => queueMicrotask(resolve));
  worker.onmessage?.({ data: { id: requests[1]!.id, error: 'no' } } as unknown as MessageEvent<StructureReply>);
  assert.ok(failing.failed);
  pool.dispose();
});

test('a chunk waits for its objects, and builds them itself when the worker fails', () => {
  const chunk = chunks[0]!;
  const job = { objects: null as ChunkObjects | null, failed: false, cancelled: false, cancel: () => undefined };
  const make = () => new ChunkView(chunk.zone, chunk.region, { objects: chunk.objects, sconces: [], fills: [] }, new MeshBasicMaterial(), { content: FIXTURE_CONTENT, requestObjects: () => job });
  const waiting = make();
  assert.equal(waiting.build(performance.now() + 1000), false);
  assert.equal(waiting.root.children.length, 0);
  job.failed = true;
  while (!waiting.build(performance.now() + 1000)) continue;
  const local = viewOf(chunk, null);
  local.build(Infinity);
  assert.deepEqual(drawn(waiting), drawn(local));
});

test('a frozen chunk still follows the matrices it is given and reaches the scene', () => {
  const scene = new Scene();
  scene.matrixAutoUpdate = false;
  const root = new Object3D();
  const child = new Object3D();
  child.position.set(1, 2, 3);
  root.add(child);
  freezeMatrices(root);
  scene.add(root);
  scene.updateMatrixWorld();
  assert.deepEqual(child.matrixWorld.elements.slice(12, 15), [1, 2, 3]);
  child.position.y = 5;
  scene.updateMatrixWorld();
  assert.equal(child.matrixWorld.elements[13], 2);
  child.updateMatrix();
  scene.updateMatrixWorld();
  assert.equal(child.matrixWorld.elements[13], 5);
});

test('a chunk draws its floor as one piece however many strips it was meshed in', () => {
  const { level, zone, region } = chunks[0]!;
  const plan = planChunkStructure(ownedLayoutOf(level, zone.layout), decalsForLevel(level), region);
  for (const step of plan.steps) step();
  assert.equal(plan.result().floors.length, 1);
});

test('a door in a frozen chunk slides open for whoever stands at it, and shuts and rests when they leave', () => {
  const found = chunks.flatMap((chunk) => chunk.objects.map(({ placement }) => ({ chunk, placement, definition: FIXTURE_CONTENT.worldObjects.get(placement.objectId) }))).find(({ definition }) => definition?.door);
  assert.ok(found?.definition);
  const { chunk, placement, definition } = found;
  const level = new LevelScene(chunk.zone, { content: FIXTURE_CONTENT });
  const scene = new Scene();
  scene.matrixAutoUpdate = false;
  scene.add(level.root);
  const view = viewOf(chunk, null);
  view.build(Infinity);
  level.root.add(view.root);
  const door = view.objects.find(({ instanceId }) => instanceId === placement.instanceId);
  assert.ok(door);
  level.objects.set(door.instanceId, door);
  const open = new Set([doorKeyOf(definition)]);
  const step = (self: { x: number; y: number } | null, frames: number): number => {
    for (let frame = 0; frame < frames; frame++) {
      level.update(frame, new Set(), new Set(), new Set(), { open, self });
      scene.updateMatrixWorld();
    }
    return door.group.matrixWorld.elements[13]!;
  };
  const shut = step(null, 1);
  assert.ok(step(placement.position, 120) < shut - door.height);
  assert.equal(step(null, 120), shut);
});
