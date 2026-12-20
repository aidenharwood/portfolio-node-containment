import { buildIsland, type BuildProgress, type Island } from './island.ts';
import type { IslandWorkerReply } from './islandWorker.ts';

export interface IslandLoad {
  readonly island: Promise<Island>;
  cancel(): void;
}

export function loadIsland(progress: BuildProgress): IslandLoad {
  if (typeof Worker === 'undefined') {
    return { island: new Promise((resolve) => setTimeout(() => resolve(buildIsland(progress)), 0)), cancel: () => undefined };
  }
  const worker = new Worker(new URL('./islandWorker.ts', import.meta.url), { type: 'module', name: 'grainholm' });
  const island = new Promise<Island>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<IslandWorkerReply>) => {
      const reply = event.data;
      if (reply.kind === 'progress') progress(reply.fraction, reply.stage);
      else {
        worker.terminate();
        if (reply.kind === 'ready') resolve(reply.island);
        else reject(new Error(reply.reason));
      }
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message || 'The island builder stopped.'));
    };
  });
  worker.postMessage(null);
  return { island, cancel: () => worker.terminate() };
}
