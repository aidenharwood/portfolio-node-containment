import { SPILL, SPILL_WIDTH } from '../../packages/shared/src/content/meridian/places.ts';
import { busy, crowdOf, type Crowd } from './crowd.ts';
import type { Drawing } from './drawing.ts';
import { throughRoads } from './roadCrowd.ts';

function lanes({ circuit, pair, post }: Crowd): void {
  circuit('lanes', ['commuter-2', 'night-owl-3', 'fitter-1'], [[32, 21], [16, 21], [16, 57], [32, 57]]);
  pair('night-owl-2', 'shopper-3', 38, 41);
  pair('dockhand-3', 'loader-3', 10, 25);
  post('courier-1', 'lean', 28, 35, 'south');
}

function cut({ post, watcher }: Crowd): void {
  post('shopper-3', 'browse', 36, 37, 'north');
  post('clerk-2', 'browse', 42, 37, 'north');
  watcher('patrol-2', 44, 42, 'south');
}

function barrel({ post }: Crowd): void {
  post('dockhand-2', 'warm', 24, 41, 'south');
  post('sweeper-3', 'warm', 24, 43, 'north');
  post('shopper-1', 'sit', 22, 42);
}

function westSide({ post }: Crowd): void {
  post('shopper-2', 'browse', 14, 21, 'north');
  post('loader-1', 'browse', 9, 43, 'north');
  post('grower-1', 'tend', 7, 48, 'west');
  post('orderly-2', 'sit', 7, 14);
}

function southYard({ post, round }: Crowd): void {
  post('fitter-2', 'browse', 27, 56, 'north');
  round('broom', 'sweeper-1', [busy('sweep', 25, 59, 'east'), busy('sweep', 44, 59, 'west')]);
}

function indoors({ post }: Crowd): void {
  post('night-owl-2', 'browse', 39, 27, 'north');
  post('courier-3', 'browse', 41, 27, 'north');
  post('dockhand-3', 'perch', 37, 29);
  post('shopper-3', 'browse', 26, 27, 'north');
  post('commuter-1', 'sit', 20, 31);
  post('clerk-1', 'sit', 44, 16);
  post('commuter-2', 'sit', 35, 50);
}

export function peopleSpill(plan: Drawing): void {
  const crowd = crowdOf(plan, { id: SPILL, left: 0, width: SPILL_WIDTH });
  for (const place of [throughRoads, lanes, cut, barrel, westSide, southYard, indoors]) place(crowd);
}
