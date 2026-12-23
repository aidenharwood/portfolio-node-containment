import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIXTURE_CONTENT } from '@containment/shared/fixtures';
import { MeshBasicMaterial } from 'three';
import { zoneOfLevel } from '../src/state/levelZone.ts';
import { ChunkMesherPool, type MesherWorker, type StructureReply, type StructureRequest } from '../src/render/world/chunkMesher.ts';
import { ownedLayoutOf, packStructure, planChunkStructure, unpackStructure, type ChunkStructure } from '../src/render/world/chunkStructure.ts';
import { ChunkView, chunkRegion } from '../src/render/world/chunkView.ts';
import { decalsForLevel } from '../src/render/world/floorDecals.ts';
import './support/cache.ts';

const level = FIXTURE_CONTENT.levels.get('fx-floor');
assert.ok(level);
const zone = zoneOfLevel(FIXTURE_CONTENT, level);
const region = chunkRegion({ cx: 1, cy: 0 }, zone);
assert.ok(region);

const runPlan = (): ChunkStructure => {
  const plan = planChunkStructure(ownedLayoutOf(zone.definition, zone.layout), decalsForLevel(zone.definition), region);
  for (const step of plan.steps) step();
  return plan.result();
};

test('a packed structure unpacks to the same geometry and bounds', () => {
  const structure = runPlan();
  const { packed, transfer } = packStructure(structure);
  assert.ok(transfer.length > 0);
  const copy = unpackStructure(structuredClone(packed));
  for (const layer of ['solid', 'emissive', 'glass'] as const) {
    const [ours, theirs] = [structure.floor[layer], copy.floor[layer]];
    assert.equal(theirs === null, ours === null, layer);
    if (!ours || !theirs) continue;
    assert.deepEqual([...(theirs.index?.array ?? [])], [...(ours.index?.array ?? [])]);
    assert.deepEqual(Object.keys(theirs.attributes).sort(), Object.keys(ours.attributes).sort());
    assert.deepEqual(theirs.boundingSphere?.radius, ours.boundingSphere?.radius);
  }
  assert.ok(structure.buildings.some((band) => band.parts.count > 0));
  assert.deepEqual(copy.buildings.map((band) => band.parts.count), structure.buildings.map((band) => band.parts.count));
});

class FakeWorker implements MesherWorker {
  onmessage: ((event: MessageEvent<StructureReply>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  readonly received: StructureRequest[] = [];
  terminated = false;
  postMessage(message: StructureRequest): void {
    this.received.push(message);
  }
  terminate(): void {
    this.terminated = true;
  }
  boot(): void {
    this.onmessage?.({ data: { ready: true } } as MessageEvent<StructureReply>);
  }
  reply(structure: ChunkStructure): void {
    const request = this.received[this.received.length - 1]!;
    this.onmessage?.({ data: { id: request.id, structure: packStructure(structure).packed } } as MessageEvent<StructureReply>);
  }
}

const settle = (): Promise<void> => new Promise((resolve) => queueMicrotask(resolve));

test('the mesher pool hands out the most urgent job first and skips cancelled ones', async () => {
  const worker = new FakeWorker();
  const pool = new ChunkMesherPool(1, () => worker);
  const far = pool.request('fx-floor', region, () => 5);
  const near = pool.request('fx-floor', { ...region, x: 0 }, () => 1);
  const cancelled = pool.request('fx-floor', { ...region, x: 64 }, () => 0);
  cancelled.cancel();
  await settle();
  assert.equal(worker.received.length, 1);
  assert.equal(worker.received[0]!.region.x, 0);
  worker.reply(runPlan());
  assert.ok(near.structure);
  assert.equal(worker.received.length, 2);
  assert.equal(worker.received[1]!.region.x, region.x);
  assert.equal(far.structure, null);
  pool.dispose();
  assert.ok(far.failed);
  assert.ok(worker.terminated);
});

test('a job that outlives its timeout fails and its worker is replaced', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const workers: FakeWorker[] = [];
  const pool = new ChunkMesherPool(1, () => {
    const worker = new FakeWorker();
    workers.push(worker);
    return worker;
  });
  const stuck = pool.request('fx-floor', region, () => 0);
  const next = pool.request('fx-floor', { ...region, x: 0 }, () => 1);
  await settle();
  context.mock.timers.tick(30000);
  assert.equal(stuck.failed, false);
  workers[0]!.boot();
  context.mock.timers.tick(25000);
  assert.ok(stuck.failed);
  assert.ok(workers[0]!.terminated);
  assert.equal(workers.length, 2);
  assert.equal(workers[1]!.received[0]!.region.x, 0);
  workers[1]!.boot();
  assert.equal(next.failed, false);
  pool.dispose();
});

test('a worker is handed jobs ahead, spread evenly, so it never waits for the page between them', async () => {
  const workers = [new FakeWorker(), new FakeWorker()];
  let next = 0;
  const pool = new ChunkMesherPool(2, () => workers[next++]!, 2);
  const jobs = [0, 1, 2, 3, 4].map((at) => pool.request('fx-floor', { ...region, x: at * 32 }, () => at));
  await settle();
  assert.deepEqual(workers.map(({ received }) => received.length), [2, 2]);
  assert.deepEqual(workers.flatMap(({ received }) => received.map(({ region: { x } }) => x / 32)).sort(), [0, 1, 2, 3]);
  const [worker] = workers as [FakeWorker, FakeWorker];
  const first = worker.received[0]!;
  worker.onmessage?.({ data: { id: first.id, structure: packStructure(runPlan()).packed } } as MessageEvent<StructureReply>);
  assert.ok(jobs[first.region.x / 32]!.structure);
  assert.equal(worker.received[2]!.region.x, 4 * 32);
  pool.dispose();
  assert.ok(jobs.filter(({ structure }) => !structure).every(({ failed }) => failed));
});

test('jobs waiting behind one that times out go to the replacement worker', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const workers: FakeWorker[] = [];
  const pool = new ChunkMesherPool(
    1,
    () => {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker;
    },
    2,
  );
  const stuck = pool.request('fx-floor', region, () => 0);
  const behind = pool.request('fx-floor', { ...region, x: 0 }, () => 1);
  await settle();
  workers[0]!.boot();
  context.mock.timers.tick(25000);
  assert.ok(stuck.failed);
  assert.equal(behind.failed, false);
  assert.equal(workers[1]!.received[0]!.region.x, 0);
  workers[1]!.reply(runPlan());
  assert.ok(behind.structure);
  pool.dispose();
});

test('a worker that never boots fails its job and stops the pool', async (context) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const worker = new FakeWorker();
  const pool = new ChunkMesherPool(1, () => worker);
  const job = pool.request('fx-floor', region, () => 0);
  await settle();
  context.mock.timers.tick(120000);
  assert.ok(job.failed);
  assert.ok(worker.terminated);
  assert.ok(pool.request('fx-floor', region, () => 0).failed);
});

test('a worker error fails its job, the jobs of other workers and every later request', async () => {
  const workers = [new FakeWorker(), new FakeWorker()];
  let next = 0;
  const pool = new ChunkMesherPool(2, () => workers[next++]!);
  const job = pool.request('fx-floor', region, () => 0);
  const other = pool.request('fx-floor', { ...region, x: 0 }, () => 1);
  await settle();
  const worker = workers.find((candidate) => candidate.received.length > 0 && candidate.received[0]!.region.x === region.x)!;
  worker.onerror?.({ preventDefault: () => undefined } as ErrorEvent);
  assert.ok(job.failed);
  assert.ok(other.failed);
  assert.ok(pool.request('fx-floor', region, () => 0).failed);
  pool.dispose();
});

test('a chunk waits for its worker structure, and builds locally when the worker fails or it is needed now', () => {
  const contents = { objects: [], sconces: [], fills: [] };
  const ring = new MeshBasicMaterial();
  const structure = runPlan();
  const job = { structure: null as ChunkStructure | null, failed: false, cancel: () => undefined };
  const waiting = new ChunkView(zone, region, contents, ring, { requestStructure: () => job });
  assert.equal(waiting.build(performance.now() + 1000), false);
  assert.equal(waiting.build(performance.now() + 1000), false);
  job.structure = structure;
  assert.equal(waiting.build(Infinity), true);
  assert.ok(waiting.root.getObjectByName('floor'));

  const failing = { structure: null, failed: true, cancel: () => undefined };
  const fallback = new ChunkView(zone, region, contents, ring, { requestStructure: () => failing });
  assert.equal(fallback.build(Infinity), true);
  assert.ok(fallback.root.getObjectByName('floor'));

  let cancelled = false;
  const urgent = new ChunkView(zone, region, contents, ring, { requestStructure: () => ({ structure: null, failed: false, cancel: () => (cancelled = true) }) });
  assert.equal(urgent.build(Infinity), true);
  assert.ok(cancelled);
  assert.ok(urgent.root.getObjectByName('floor'));
});
