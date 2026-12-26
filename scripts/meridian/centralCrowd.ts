import { CENTRAL, CENTRAL_WIDTH, CENTRAL_X } from '../../packages/shared/src/content/meridian/places.ts';
import { busy, crowdOf, type Crowd } from './crowd.ts';
import type { Drawing } from './drawing.ts';
import { throughRoads } from './roadCrowd.ts';

function avenue({ circuit }: Crowd): void {
  circuit('avenue', ['clerk-3', 'night-owl-1', 'patrol-2', 'dockhand-3'], [[31, 19], [31, 47], [21, 47], [21, 60], [40, 60], [40, 47], [33, 47], [33, 19]]);
}

function station({ post, watcher, pair }: Crowd): void {
  post('commuter-1', 'sit', 24, 16);
  post('shopper-3', 'sit', 38, 16);
  watcher('patrol-1', 34, 16, 'south');
  pair('clerk-1', 'commuter-3', 36, 19);
}

function square({ round, post, watcher, pair }: Crowd): void {
  watcher('night-owl-2', 31, 61, 'north');
  watcher('shopper-2', 32, 61, 'north');
  pair('clerk-3', 'fitter-1', 36, 49);
  pair('dockhand-2', 'loader-1', 45, 41);
  post('courier-1', 'lean', 18, 40, 'south');
  post('fitter-2', 'sit', 41, 55);
  post('grower-3', 'sit', 41, 56);
  round('lunch-1', 'loader-2', [busy('browse', 17, 48, 'west'), busy('sit', 23, 50)]);
  round('lunch-2', 'clerk-1', [busy('browse', 17, 54, 'west'), busy('sit', 23, 55)]);
}

function terrace({ post }: Crowd): void {
  for (const [npc, x, y] of [['orderly-3', 43, 48], ['clerk-2', 45, 48], ['courier-3', 46, 55], ['fitter-3', 48, 55], ['shopper-2', 55, 53], ['grower-1', 57, 53]] as const) post(npc, 'sit', x, y);
  post('dockhand-1', 'perch', 51, 51);
}

function garden({ round, post }: Crowd): void {
  round('west-beds', 'grower-1', [busy('tend', 8, 49, 'west'), busy('tend', 8, 57, 'west')]);
  post('grower-2', 'tend', 12, 55, 'east');
  post('grower-3', 'sit', 4, 53);
}

function riverside({ circuit, round, post }: Crowd): void {
  circuit('riverside', ['orderly-2', 'commuter-2'], [[13, 62], [51, 62], [51, 66], [13, 66]]);
  for (const [npc, x] of [['dockhand-3', 15], ['shopper-1', 25], ['commuter-3', 49]] as const) post(npc, 'sit', x, 64);
  round('riverside-broom', 'sweeper-2', [busy('sweep', 8, 61, 'east'), busy('sweep', 26, 61, 'west')]);
}

function indoors({ post }: Crowd): void {
  post('shopper-2', 'browse', 37, 32, 'west');
  post('loader-1', 'browse', 45, 30, 'north');
  post('fitter-2', 'tend', 49, 11, 'north');
  post('clerk-1', 'sit', 10, 12);
  post('commuter-1', 'sit', 9, 18);
  post('courier-3', 'browse', 20, 32, 'north');
}

export function peopleCentral(plan: Drawing): void {
  const crowd = crowdOf(plan, { id: CENTRAL, left: CENTRAL_X, width: CENTRAL_WIDTH });
  plan.person('sweeper-jo', 25, 51, [busy('sweep', 25, 51, 'south'), busy('sweep', 39, 51, 'south'), busy('sweep', 39, 58, 'west'), busy('sweep', 25, 58, 'north')]);
  for (const place of [throughRoads, avenue, station, square, terrace, garden, riverside, indoors]) place(crowd);
}
