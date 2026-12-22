import type { TileRect } from '@containment/shared';
import { library } from '../../cache/library.ts';
import { unpackObjects, type ChunkObjects, type PackedObjects } from './chunkObjects.ts';
import { OBJECT_LIBRARY } from './objectMeshes.ts';
import { unpackStructure, type ChunkStructure, type PackedStructure } from './chunkStructure.ts';
import { isConstrained, workerCountFor } from '../../state/deviceBudget.ts';

export interface StructureJob {
  readonly structure: ChunkStructure | null;
  readonly failed: boolean;
  cancel(): void;
}

export interface ObjectsJob {
  readonly objects: ChunkObjects | null;
  readonly failed: boolean;
  cancel(): void;
}

export interface StructureRequest {
  readonly id: number;
  readonly levelId: string;
  readonly region: TileRect;
}

export interface ObjectsRequest extends StructureRequest {
  readonly held: readonly string[];
}

export interface CacheDelivery {
  readonly cache: Uint8Array;
}

export type WorkerRequest = StructureRequest | ObjectsRequest | CacheDelivery;

export type WorkerResult =
  | { readonly id: number; readonly structure: PackedStructure }
  | { readonly id: number; readonly objects: PackedObjects }
  | { readonly id: number; readonly error: string };

export type StructureReply = WorkerResult | { readonly ready: true };

interface Pending {
  readonly id: number;
  readonly make: (id: number) => StructureRequest | ObjectsRequest;
  readonly priority: () => number;
  readonly job: PoolJob;
  readonly settle: (reply: WorkerResult) => void;
}

class PoolJob implements StructureJob, ObjectsJob {
  structure: ChunkStructure | null = null;
  objects: ChunkObjects | null = null;
  failed = false;
  cancelled = false;
  started = false;
  private readonly onCancel: (job: PoolJob) => void;

  constructor(onCancel: (job: PoolJob) => void) {
    this.onCancel = onCancel;
  }

  cancel(): void {
    if (this.cancelled) return;
    this.cancelled = true;
    this.onCancel(this);
  }

  fail(): void {
    this.failed = true;
  }
}

export interface MesherWorker {
  onmessage: ((event: MessageEvent<StructureReply>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(message: WorkerRequest): void;
  terminate(): void;
}

export class ChunkMesherPool {
  private readonly idle: MesherWorker[] = [];
  private readonly busy = new Map<MesherWorker, Pending>();
  private queue: Pending[] = [];
  private nextId = 0;
  private broken = false;

  private readonly spawn: () => MesherWorker;
  private readonly ready = new WeakSet<MesherWorker>();
  private timeouts = 0;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(size: number, spawn: () => MesherWorker) {
    this.spawn = spawn;
    for (let index = 0; index < size; index++) this.idle.push(this.hire());
  }

  private hire(): MesherWorker {
    const worker = this.spawn();
    worker.onmessage = (event) => {
      const reply = event.data;
      if ('ready' in reply) {
        this.ready.add(worker);
        const pending = this.busy.get(worker);
        if (pending) this.watch(worker, pending);
        return;
      }
      this.finish(worker, reply);
    };
    this.later(() => {
      if (!this.broken && !this.ready.has(worker)) {
        worker.terminate();
        this.breakDown();
        this.busy.delete(worker);
      }
    }, BOOT_TIMEOUT_MS);
    worker.onerror = (event) => {
      event.preventDefault();
      worker.terminate();
      this.breakDown();
      this.busy.delete(worker);
    };
    return worker;
  }

  private later(run: () => void, ms: number): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, ms);
    this.timers.add(timer);
  }

  private breakDown(): void {
    this.broken = true;
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    for (const worker of this.idle) worker.terminate();
    this.idle.length = 0;
    for (const pending of [...this.queue, ...this.busy.values()]) pending.job.fail();
    this.queue = [];
  }

  private watch(worker: MesherWorker, pending: Pending): void {
    this.later(() => {
      if (this.broken || this.busy.get(worker) !== pending) return;
      pending.job.cancelled = true;
      pending.job.fail();
      this.busy.delete(worker);
      worker.terminate();
      this.timeouts++;
      if (this.timeouts >= MAX_TIMEOUTS) {
        this.breakDown();
        return;
      }
      this.idle.push(this.hire());
      this.pump();
    }, JOB_TIMEOUT_MS);
  }

  get queued(): number {
    return this.queue.length;
  }

  get working(): number {
    return this.busy.size;
  }

  request(levelId: string, region: TileRect, priority: () => number): StructureJob {
    const job = new PoolJob((cancelled) => this.drop(cancelled));
    this.enqueue(job, (id) => ({ id, levelId, region }), priority, (reply) => {
      if ('structure' in reply) job.structure = unpackStructure(reply.structure);
      else job.fail();
    });
    return job;
  }

  requestObjects(levelId: string, region: TileRect, priority: () => number): ObjectsJob {
    const job = new PoolJob((cancelled) => this.drop(cancelled));
    this.enqueue(job, (id) => ({ id, levelId, region, held: OBJECT_LIBRARY.held }), priority, (reply) => {
      if (!('objects' in reply)) {
        job.fail();
        return;
      }
      job.objects = unpackObjects(reply.objects);
      for (const { key, facts, meshes } of job.objects.models) OBJECT_LIBRARY.receive(key, facts, meshes);
    });
    return job;
  }

  private drop(job: PoolJob): void {
    this.queue = this.queue.filter((pending) => pending.job !== job);
  }

  private enqueue(job: PoolJob, make: Pending['make'], priority: () => number, settle: (reply: WorkerResult) => void): void {
    if (this.broken) {
      job.fail();
      return;
    }
    this.queue.push({ id: this.nextId++, make, priority, job, settle });
    queueMicrotask(() => this.pump());
  }

  private pump(): void {
    while (this.idle.length > 0 && this.queue.length > 0) {
      let best = 0;
      let bestScore = Infinity;
      this.queue.forEach((pending, index) => {
        const score = pending.priority();
        if (score < bestScore) {
          bestScore = score;
          best = index;
        }
      });
      const [pending] = this.queue.splice(best, 1);
      const worker = this.idle.pop();
      if (!pending || !worker) return;
      this.busy.set(worker, pending);
      pending.job.started = true;
      worker.postMessage(pending.make(pending.id));
      if (this.ready.has(worker)) this.watch(worker, pending);
    }
  }

  private finish(worker: MesherWorker, reply: WorkerResult): void {
    const pending = this.busy.get(worker);
    this.busy.delete(worker);
    this.idle.push(worker);
    if (pending && pending.id === reply.id && !pending.job.cancelled) pending.settle(reply);
    this.pump();
  }

  dispose(): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    for (const worker of [...this.idle, ...this.busy.keys()]) worker.terminate();
    for (const pending of [...this.queue, ...this.busy.values()]) pending.job.fail();
    this.idle.length = 0;
    this.busy.clear();
    this.queue = [];
    this.broken = true;
  }
}

const JOB_TIMEOUT_MS = 20000;
const MAX_TIMEOUTS = 3;
const BOOT_TIMEOUT_MS = 60000;
let shared: ChunkMesherPool | null | undefined;

export function chunkMesherPool(): ChunkMesherPool | null {
  if (shared !== undefined) return shared;
  if (typeof Worker === 'undefined') {
    shared = null;
    return shared;
  }
  const size = workerCountFor(navigator.hardwareConcurrency, isConstrained());
  shared = new ChunkMesherPool(size, () => {
    const worker = new Worker(new URL('./chunkWorker.ts', import.meta.url), { type: 'module' }) as MesherWorker;
    worker.postMessage({ cache: library().archive.bytes });
    return worker;
  });
  return shared;
}
