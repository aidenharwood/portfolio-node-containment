import { stampPuddles } from './puddleStamps.ts';

const scope = self as unknown as { postMessage(message: Uint8Array, transfer: Transferable[]): void };
const stamped = stampPuddles();
scope.postMessage(stamped, [stamped.buffer]);
