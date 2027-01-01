import type { TileRect } from '@containment/shared';
import { library, onceCacheOpen } from '../../cache/library.ts';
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
  readonly mergeBases: boolean;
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
  private readonly crew = new Map<MesherWorker, Pending[]>();
  private queue: Pending[] = [];
  private nextId = 0;
  private broken = false;

  private readonly spawn: () => MesherWorker;
  private readonly depth: number;
  private readonly ready = new WeakSet<MesherWorker>();
  private timeouts = 0;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(size: number, spawn: () => MesherWorker, depth = 1) {
    this.spawn = spawn;
    this.depth = depth;
    for (let index = 0; index < size; index++) this.hire();
  }

  private hire(): void {
    const worker = this.spawn();
    this.crew.set(worker, []);
    worker.onmessage = (event) => {
      const reply = event.data;
      if ('ready' in reply) {
        this.ready.add(worker);
        this.watch(worker);
        return;
      }
      this.finish(worker, reply);
    };
    this.later(() => {
      if (!this.broken && !this.ready.has(worker)) this.breakDown();
    }, BOOT_TIMEOUT_MS);
    worker.onerror = (event) => {
      event.preventDefault();
      this.breakDown();
    };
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
    const given = [...this.crew.values()].flat();
    for (const worker of this.crew.keys()) worker.terminate();
    this.crew.clear();
    for (const pending of [...this.queue, ...given]) pending.job.fail();
    this.queue = [];
  }

  private watch(worker: MesherWorker): void {
    const pending = this.crew.get(worker)?.[0];
    if (!pending) return;
    this.later(() => {
      const given = this.crew.get(worker);
      if (this.broken || given?.[0] !== pending) return;
      pending.job.cancelled = true;
      pending.job.fail();
      this.crew.delete(worker);
      worker.terminate();
      this.queue.push(...given.slice(1).filter(({ job }) => !job.cancelled));
      this.timeouts++;
      if (this.timeouts >= MAX_TIMEOUTS) {
        this.breakDown();
        return;
      }
      this.hire();
      this.pump();
    }, JOB_TIMEOUT_MS);
  }

  get queued(): number {
    return this.queue.length;
  }

  get working(): number {
    return [...this.crew.values()].filter((given) => given.length > 0).length;
  }

  request(levelId: string, region: TileRect, priority: () => number): StructureJob {
    const job = new PoolJob((cancelled) => this.drop(cancelled));
    this.enqueue(job, (id) => ({ id, levelId, region }), priority, (reply) => {
      if ('structure' in reply) job.structure = unpackStructure(reply.structure);
      else job.fail();
    });
    return job;
  }

  requestObjects(levelId: string, region: TileRect, priority: () => number, mergeBases = false): ObjectsJob {
    const job = new PoolJob((cancelled) => this.drop(cancelled));
    this.enqueue(job, (id) => ({ id, levelId, region, held: OBJECT_LIBRARY.held, mergeBases }), priority, (reply) => {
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

  private nextFree(): MesherWorker | null {
    let free: MesherWorker | null = null;
    let fewest = this.depth;
    for (const [worker, given] of this.crew) {
      if (given.length >= fewest) continue;
      fewest = given.length;
      free = worker;
    }
    return free;
  }

  private takeMostUrgent(): Pending | null {
    let best = -1;
    let bestScore = Infinity;
    this.queue.forEach((pending, index) => {
      const score = pending.priority();
      if (best >= 0 && score >= bestScore) return;
      bestScore = score;
      best = index;
    });
    return best < 0 ? null : (this.queue.splice(best, 1)[0] ?? null);
  }

  private pump(): void {
    for (let worker = this.nextFree(); worker; worker = this.nextFree()) {
      const pending = this.takeMostUrgent();
      if (!pending) return;
      const given = this.crew.get(worker)!;
      given.push(pending);
      pending.job.started = true;
      worker.postMessage(pending.make(pending.id));
      if (given.length === 1 && this.ready.has(worker)) this.watch(worker);
    }
  }

  private finish(worker: MesherWorker, reply: WorkerResult): void {
    const given = this.crew.get(worker);
    const at = given?.findIndex(({ id }) => id === reply.id) ?? -1;
    if (!given || at < 0) return;
    const [pending] = given.splice(at, 1);
    if (pending && !pending.job.cancelled) pending.settle(reply);
    if (at === 0) this.watch(worker);
    this.pump();
  }

  dispose(): void {
    this.breakDown();
  }
}

const JOB_TIMEOUT_MS = 20000;
const MAX_TIMEOUTS = 3;
const BOOT_TIMEOUT_MS = 60000;
const JOBS_AHEAD = 4;
let shared: ChunkMesherPool | null | undefined;

export function chunkMesherPool(): ChunkMesherPool | null {
  if (shared !== undefined) return shared;
  if (typeof Worker === 'undefined') {
    shared = null;
    return shared;
  }
  const size = workerCountFor(navigator.hardwareConcurrency, isConstrained());
  shared = new ChunkMesherPool(
    size,
    () => {
      const worker = new Worker(new URL('./chunkWorker.ts', import.meta.url), { type: 'module' }) as MesherWorker;
      onceCacheOpen(() => worker.postMessage({ cache: library().archive.bytes }));
      return worker;
    },
    JOBS_AHEAD,
  );
  return shared;
}
