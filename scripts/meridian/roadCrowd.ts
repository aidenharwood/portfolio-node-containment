import type { Crowd } from './crowd.ts';

export function throughRoads({ cityCircuit }: Crowd): void {
  cityCircuit('through', ['commuter-1', 'courier-1', 'fitter-2', 'clerk-1', 'shopper-1', 'loader-1', 'night-owl-1', 'commuter-3', 'dockhand-2', 'orderly-1', 'shopper-3', 'patrol-3'], [[17, 22], [188, 22], [188, 44], [17, 44]]);
}
