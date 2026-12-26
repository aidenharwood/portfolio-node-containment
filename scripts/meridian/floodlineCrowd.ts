import { FLOODLINE, FLOODLINE_X } from '../../packages/shared/src/content/meridian/places.ts';
import type { Routine } from '../../packages/shared/src/world/routine.ts';
import { busy, crowdOf, via, wait, type Crowd } from './crowd.ts';
import type { Drawing } from './drawing.ts';
import { throughRoads } from './roadCrowd.ts';

const ERRANDS: Readonly<Record<string, Routine>> = {
  'runner-pip': [wait(18, 47, 'south'), via(11, 47), wait(11, 64, 'south'), via(11, 47)],
  'porter-gus': [wait(18, 20, 'south'), wait(28, 20, 'west')],
  'reader-inez': [wait(67, 24, 'south'), via(71, 28), via(71, 37), wait(74, 40, 'west'), wait(64, 41, 'south'), via(71, 41), via(71, 28)],
};

function westBank({ pair, post, watcher }: Crowd): void {
  pair('shopper-2', 'commuter-2', 30, 41);
  pair('clerk-2', 'orderly-3', 20, 19);
  post('courier-3', 'lean', 18, 39, 'south');
  watcher('patrol-3', 32, 18, 'south');
  post('commuter-3', 'sit', 17, 16);
}

function counters({ post }: Crowd): void {
  post('shopper-3', 'browse', 21, 48, 'north');
  post('loader-2', 'browse', 33, 48, 'north');
  post('commuter-1', 'browse', 31, 18, 'north');
}

function yard({ round, post }: Crowd): void {
  round('yard-beds', 'grower-3', [busy('tend', 30, 26, 'north'), busy('tend', 32, 29, 'north')]);
  post('dockhand-2', 'warm', 34, 26, 'west');
  post('shopper-1', 'sit', 28, 28);
}

function rinseRow({ circuit, round }: Crowd): void {
  circuit('rinse-road', ['dockhand-1', 'night-owl-3'], [[26, 43], [10, 43], [10, 57], [26, 57]]);
  round('washing', 'orderly-2', [busy('browse', 5, 60, 'north'), busy('tend', 5, 67, 'north')]);
  round('broom', 'sweeper-3', [busy('sweep', 30, 57, 'east'), busy('sweep', 38, 57, 'west')]);
}

function eastBank({ circuit, round, pair, post }: Crowd): void {
  circuit('east-bank', ['fitter-1', 'courier-2'], [[86, 23], [72, 23], [72, 43], [86, 43]]);
  post('dockhand-3', 'browse', 83, 39, 'north');
  pair('loader-3', 'dockhand-1', 80, 40);
  pair('fitter-2', 'patrol-2', 62, 24);
  post('commuter-3', 'sit', 57, 33);
  round('broom-east', 'sweeper-1', [busy('sweep', 62, 39, 'east'), busy('sweep', 68, 39, 'west')]);
}

function indoors({ post }: Crowd): void {
  for (const [npc, x, y] of [['loader-1', 19, 53], ['dockhand-2', 77, 29]] as const) post(npc, 'perch', x, y);
  for (const [npc, x, y] of [['shopper-1', 44, 50], ['loader-2', 80, 33]] as const) post(npc, 'sit', x, y);
}

export function peopleFloodline(plan: Drawing): void {
  for (const [npc, stops] of Object.entries(ERRANDS)) plan.person(npc, stops[0]!.x, stops[0]!.y, stops);
  const crowd = crowdOf(plan, { id: FLOODLINE, left: FLOODLINE_X, width: 96 });
  for (const place of [throughRoads, westBank, counters, yard, rinseRow, eastBank, indoors]) place(crowd);
}
