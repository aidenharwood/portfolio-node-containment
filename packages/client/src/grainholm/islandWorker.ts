import { buildIsland, type Island } from './island.ts';

export type IslandWorkerReply =
  | { readonly kind: 'progress'; readonly fraction: number; readonly stage: string }
  | { readonly kind: 'ready'; readonly island: Island }
  | { readonly kind: 'failed'; readonly reason: string };

const scope = self as unknown as {
  onmessage: (() => void) | null;
  postMessage(message: IslandWorkerReply, transfer?: Transferable[]): void;
};

scope.onmessage = () => {
  try {
    let reported = -1;
    const island = buildIsland((fraction, stage) => {
      if (fraction - reported < 0.02 && fraction < 1) return;
      reported = fraction;
      scope.postMessage({ kind: 'progress', fraction, stage });
    });
    scope.postMessage({ kind: 'ready', island }, [island.words.buffer]);
  } catch (error) {
    scope.postMessage({ kind: 'failed', reason: error instanceof Error ? error.message : String(error) });
  }
};
