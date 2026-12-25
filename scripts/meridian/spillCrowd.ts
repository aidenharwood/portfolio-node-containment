import { SPILL, SPILL_WIDTH } from '../../packages/shared/src/content/meridian/places.ts';
import { busy, crowdOf, sweeping, via, wait, type Crowd } from './crowd.ts';
import type { Drawing } from './drawing.ts';
import { throughRoads } from './roadCrowd.ts';

function lanes({ loop, pair, post }: Crowd): void {
  loop('lanes', ['night-owl-1', 'commuter-1', 'shopper-2', 'courier-3', 'loader-2', 'night-owl-3', 'fitter-1', 'dockhand-1'], [
    via(18, 23), via(18, 33), via(18, 43), via(18, 57), wait(34, 59, 14, 'north'), via(46, 57), via(46, 45), via(46, 34), via(46, 23), wait(33, 20, 10, 'south'),
  ]);
  loop('middle-lane', ['shopper-1', 'clerk-3', 'night-owl-2', 'orderly-3'], [wait(28, 19, 16, 'south'), via(30, 30), via(30, 42), wait(33, 52, 12, 'west'), via(32, 42), via(32, 30)]);
  pair('night-owl-2', 'shopper-3', 38, 41);
  pair('dockhand-3', 'loader-3', 10, 25);
  pair('commuter-2', 'orderly-1', 50, 41);
  post('night-owl-3', 'lean', 21, 35, 'south');
  post('courier-1', 'lean', 28, 35, 'south');
}

function cut({ loop, watcher }: Crowd): void {
  loop('booths', ['night-owl-1', 'shopper-3', 'courier-2', 'clerk-2', 'fitter-3'], [busy('browse', 36, 37, 30, 'north'), via(39, 39), busy('browse', 42, 37, 34, 'north'), busy('browse', 48, 38, 30, 'north'), via(47, 42), via(35, 41)]);
  watcher('patrol-2', 44, 42, 'south');
}

function barrel({ post }: Crowd): void {
  post('dockhand-2', 'warm', 24, 41, 'south');
  post('sweeper-3', 'warm', 24, 43, 'north');
  post('shopper-1', 'sit', 22, 42);
  post('night-owl-1', 'sit', 26, 42);
}

function westSide({ loop, post }: Crowd): void {
  loop('west-side', ['loader-1', 'shopper-2', 'commuter-3', 'dockhand-1', 'grower-2'], [busy('browse', 14, 21, 32, 'north'), via(9, 23), via(8, 31), via(14, 34), busy('browse', 9, 43, 32, 'north'), via(17, 47), wait(9, 46, 16, 'south'), via(15, 40), via(17, 30)]);
  loop('drums', ['grower-1'], [busy('tend', 7, 48, 40, 'west'), busy('tend', 7, 50, 40, 'east'), wait(11, 47, 20, 'south')]);
  post('orderly-2', 'sit', 7, 14);
}

function southYard({ loop }: Crowd): void {
  loop('south-yard', ['fitter-2', 'courier-1', 'loader-3'], [busy('browse', 27, 56, 30, 'north'), busy('browse', 20, 55, 18, 'north'), via(17, 50), via(17, 56)]);
  loop('broom', ['sweeper-1'], [...sweeping([[21, 57], [23, 57], [25, 58]], 'east'), via(33, 58), ...sweeping([[35, 57], [37, 57], [39, 58]], 'east')]);
}

function indoors({ post, loop }: Crowd): void {
  for (const [npc, x] of [['night-owl-2', 39], ['courier-3', 41], ['night-owl-3', 43]] as const) post(npc, 'browse', x, 27, 'north');
  post('dockhand-3', 'perch', 37, 29);
  post('shopper-3', 'browse', 26, 27, 'north');
  post('commuter-1', 'sit', 20, 31);
  post('orderly-3', 'sit', 44, 14);
  post('clerk-1', 'sit', 44, 16);
  loop('pawn', ['commuter-2'], [busy('sit', 35, 50, 100), via(40, 55), wait(44, 59, 20, 'south')]);
}

export function peopleSpill(plan: Drawing): void {
  const crowd = crowdOf(plan, { id: SPILL, left: 0, width: SPILL_WIDTH });
  for (const place of [throughRoads, lanes, cut, barrel, westSide, southYard, indoors]) place(crowd);
}
