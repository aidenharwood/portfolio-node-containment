import { FLOODLINE, FLOODLINE_X } from '../../packages/shared/src/content/meridian/places.ts';
import type { NpcStop } from '../../packages/shared/src/world/routine.ts';
import { busy, crowdOf, sweeping, via, wait, type Crowd } from './crowd.ts';
import type { Drawing } from './drawing.ts';
import { throughRoads } from './roadCrowd.ts';

const step = (x: number, y: number): NpcStop => wait(x, y, 1);

const ERRANDS: Readonly<Record<string, readonly NpcStop[]>> = {
  'runner-pip': [wait(18, 47, 22), step(11, 47), step(11, 57), wait(11, 64, 24), wait(15, 68, 18), step(22, 67), step(24, 55), step(24, 47)],
  'porter-gus': [wait(15, 21, 28), step(21, 21), wait(27, 17, 18), step(27, 21), wait(18, 20, 16)],
  'reader-inez': [wait(70, 26, 18), step(70, 32), wait(74, 40, 24), step(70, 43), wait(64, 41, 14), step(60, 32)],
};

function westBank({ loop, pair, post, watcher }: Crowd): void {
  loop('block', ['commuter-1', 'shopper-1', 'courier-1', 'clerk-1', 'loader-1', 'night-owl-1', 'orderly-1', 'fitter-1'], [via(12, 23), via(12, 33), via(12, 44), wait(20, 42, 12, 'south'), via(29, 44), via(29, 33), via(28, 22), wait(20, 20, 12, 'south')]);
  loop('bridges', ['fitter-2', 'dockhand-1', 'commuter-3', 'loader-3', 'patrol-1', 'courier-2'], [via(29, 23), via(50, 23), via(70, 23), via(71, 32), via(71, 40), via(56, 45), via(38, 45), via(29, 43), via(29, 32)]);
  pair('shopper-2', 'commuter-2', 30, 41);
  pair('night-owl-3', 'fitter-3', 30, 58);
  pair('clerk-2', 'orderly-3', 20, 19);
  post('courier-3', 'lean', 18, 39, 'south');
  post('night-owl-2', 'lean', 22, 16, 'south');
  watcher('patrol-3', 32, 18, 'south');
  post('commuter-3', 'sit', 17, 16);
  post('orderly-2', 'sit', 19, 16);
}

function counters({ loop }: Crowd): void {
  loop('counters', ['shopper-3', 'loader-2', 'dockhand-3', 'night-owl-1', 'clerk-3'], [busy('browse', 21, 48, 32, 'north'), via(26, 52), busy('browse', 33, 48, 32, 'north'), via(30, 56), wait(29, 59, 16, 'west'), via(24, 52)]);
  loop('north-counter', ['commuter-1', 'courier-3'], [busy('browse', 31, 18, 34, 'north'), via(30, 21), wait(29, 20, 12, 'south'), busy('browse', 34, 17, 18, 'north')]);
}

function yard({ loop, post }: Crowd): void {
  loop('yard-beds', ['grower-3'], [busy('tend', 30, 26, 50, 'north'), busy('tend', 32, 26, 50, 'north'), busy('tend', 32, 29, 40, 'north'), busy('tend', 30, 29, 40, 'north')]);
  post('dockhand-2', 'warm', 34, 26, 'west');
  post('sweeper-2', 'warm', 33, 27, 'north');
  post('shopper-1', 'sit', 28, 28);
}

function rinseRow({ loop }: Crowd): void {
  loop('south-lane', ['dockhand-1', 'shopper-2', 'commuter-2'], [via(23, 61), via(23, 50), wait(29, 50, 14, 'west'), via(26, 61)]);
  loop('washing', ['orderly-2'], [busy('browse', 5, 60, 34, 'north'), via(6, 64), busy('tend', 5, 67, 30, 'north'), via(6, 65)]);
  loop('broom', ['sweeper-3'], [...sweeping([[12, 57], [14, 57], [16, 57]], 'east'), ...sweeping([[30, 57], [32, 57], [34, 57]], 'east')]);
}

function eastBank({ loop, pair, post }: Crowd): void {
  loop('east-bank', ['fitter-1', 'loader-1', 'dockhand-2', 'fitter-3', 'patrol-2', 'courier-1', 'loader-2', 'orderly-1'], [via(59, 22), via(73, 23), via(86, 22), via(87, 28), via(86, 40), via(73, 41), wait(62, 41, 14, 'south'), wait(57, 32, 12, 'west')]);
  loop('quayside', ['dockhand-3', 'night-owl-3', 'shopper-1'], [busy('browse', 83, 39, 32, 'north'), via(80, 42), busy('browse', 75, 38, 18, 'north'), wait(66, 42, 16, 'south'), via(76, 43)]);
  pair('loader-3', 'dockhand-1', 80, 40);
  pair('fitter-2', 'patrol-3', 62, 24);
  post('dockhand-3', 'sit', 57, 30);
  post('commuter-3', 'sit', 57, 33);
  loop('broom-east', ['sweeper-1'], [...sweeping([[62, 39], [64, 39], [66, 39]], 'east'), ...sweeping([[68, 40], [70, 40], [72, 40]], 'east')]);
}

function indoors({ post }: Crowd): void {
  for (const [npc, x, y] of [['loader-1', 19, 53], ['night-owl-2', 21, 53], ['courier-2', 36, 51], ['dockhand-2', 77, 29]] as const) post(npc, 'perch', x, y);
  for (const [npc, x, y] of [['shopper-1', 44, 50], ['grower-2', 44, 52], ['dockhand-1', 76, 33], ['loader-2', 80, 33]] as const) post(npc, 'sit', x, y);
}

export function peopleFloodline(plan: Drawing): void {
  for (const [npc, stops] of Object.entries(ERRANDS)) plan.person(npc, stops[0]!.x, stops[0]!.y, stops);
  const crowd = crowdOf(plan, { id: FLOODLINE, left: FLOODLINE_X, width: 96 });
  for (const place of [throughRoads, westBank, counters, yard, rinseRow, eastBank, indoors]) place(crowd);
}
