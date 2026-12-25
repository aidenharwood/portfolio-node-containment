import { via, wait, type Crowd } from './crowd.ts';

export function throughRoads({ through }: Crowd): void {
  through('north-road', ['commuter-1', 'courier-1', 'fitter-1', 'clerk-1', 'shopper-1', 'loader-1', 'night-owl-1', 'commuter-2', 'dockhand-1', 'orderly-1', 'shopper-3', 'courier-3'], [
    wait(24, 24, 10), via(42, 23), via(58, 23), via(78, 23), via(96, 23), via(114, 23), via(131, 23), wait(142, 20, 12), via(131, 21), via(114, 21), via(96, 21), via(78, 21), via(58, 21), via(42, 21),
  ]);
  through('south-road', ['shopper-2', 'commuter-3', 'dockhand-2', 'courier-2', 'clerk-2', 'fitter-2', 'night-owl-2', 'loader-2', 'orderly-2', 'commuter-1', 'clerk-3', 'loader-3'], [
    wait(26, 46, 10), via(42, 45), via(58, 45), via(78, 45), via(96, 45), via(114, 45), via(131, 45), wait(140, 42, 12), via(131, 43), via(114, 43), via(96, 43), via(78, 43), via(58, 43), via(42, 43),
  ]);
}
