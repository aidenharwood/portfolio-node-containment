import { CENTRAL, CENTRAL_WIDTH, CENTRAL_X } from '../../packages/shared/src/content/meridian/places.ts';
import { busy, crowdOf, sweeping, via, wait, type Crowd } from './crowd.ts';
import type { Drawing } from './drawing.ts';
import { throughRoads } from './roadCrowd.ts';

function avenue({ loop }: Crowd): void {
  loop('avenue', ['commuter-2', 'clerk-3', 'fitter-3', 'shopper-3', 'courier-3', 'orderly-3', 'commuter-3', 'dockhand-3'], [
    wait(30, 18, 12, 'north'), via(31, 24), via(31, 34), via(31, 46), wait(28, 49, 18, 'south'), via(33, 47), via(33, 36), via(33, 24), wait(35, 18, 14, 'south'),
  ]);
}

function station({ loop, post, watcher, pair }: Crowd): void {
  post('commuter-1', 'sit', 24, 16);
  post('shopper-3', 'sit', 38, 16);
  post('night-owl-3', 'sit', 40, 16);
  post('courier-2', 'lean', 28, 16, 'south');
  watcher('patrol-1', 34, 16, 'south');
  pair('clerk-1', 'commuter-3', 36, 19);
  loop('station-guide', ['orderly-1'], [busy('browse', 26, 21, 30, 'north'), busy('browse', 22, 17, 18, 'north'), busy('sit', 26, 16, 90), busy('browse', 42, 17, 18, 'north')]);
}

function square({ loop, post, watcher, pair }: Crowd): void {
  loop('promenade', ['shopper-1', 'clerk-2', 'night-owl-1', 'patrol-2', 'grower-1', 'dockhand-1'], [via(20, 47), via(31, 48), via(40, 47), wait(39, 53, 16, 'west'), via(42, 59), wait(35, 59, 24, 'west'), via(28, 60), via(20, 59), wait(20, 53, 16, 'east')]);
  for (const [npc, x] of [['night-owl-2', 31], ['shopper-2', 32], ['orderly-2', 33]] as const) watcher(npc, x, 61, 'north');
  pair('clerk-3', 'fitter-1', 36, 49);
  pair('shopper-1', 'grower-2', 28, 62);
  pair('dockhand-2', 'loader-1', 45, 41);
  post('night-owl-3', 'lean', 37, 40, 'south');
  post('courier-1', 'lean', 18, 40, 'south');
  loop('city-guide', ['commuter-2'], [busy('browse', 26, 47, 36, 'north'), busy('sit', 41, 50, 120), via(33, 50)]);
  loop('east-bench', ['fitter-2'], [busy('sit', 41, 55, 150), busy('browse', 17, 58, 26, 'west'), via(30, 60)]);
  post('grower-3', 'sit', 41, 56);
  plaza(loop);
}

function plaza(loop: Crowd['loop']): void {
  for (const [name, npc, stall, seat] of [['lunch-1', 'loader-2', 48, 50], ['lunch-2', 'commuter-1', 51, 51], ['lunch-3', 'dockhand-3', 54, 55], ['lunch-4', 'clerk-1', 57, 56]] as const) {
    loop(name, [npc], [busy('browse', 17, stall, 28, 'west'), busy('sit', 23, seat, 130), via(21, 53)]);
  }
}

function terrace({ loop, post }: Crowd): void {
  for (const [npc, x, y] of [['orderly-3', 43, 48], ['clerk-2', 45, 48], ['shopper-3', 46, 51], ['commuter-3', 48, 51], ['night-owl-1', 43, 55], ['courier-3', 46, 55], ['fitter-3', 48, 55]] as const) post(npc, 'sit', x, y);
  for (const [npc, x] of [['dockhand-1', 51], ['loader-3', 53]] as const) post(npc, 'perch', x, 51);
  for (const [npc, x, y] of [['shopper-2', 55, 53], ['grower-1', 57, 53], ['commuter-2', 57, 55], ['orderly-1', 55, 56]] as const) post(npc, 'sit', x, y);
  loop('table', ['dockhand-2'], [busy('perch', 54, 51, 140), via(49, 53), busy('sit', 45, 51, 90), via(49, 54)]);
}

function garden({ loop, post }: Crowd): void {
  loop('west-beds', ['grower-1'], [busy('tend', 8, 49, 50, 'west'), busy('tend', 8, 51, 40, 'west'), busy('tend', 8, 55, 40, 'west'), busy('tend', 8, 57, 50, 'west')]);
  loop('east-beds', ['grower-2'], [busy('tend', 12, 57, 50, 'east'), busy('tend', 12, 55, 40, 'east'), busy('tend', 12, 51, 40, 'east'), busy('tend', 12, 49, 50, 'east')]);
  loop('garden-visit', ['shopper-3'], [busy('sit', 14, 53, 110), wait(9, 53, 20, 'west'), busy('browse', 6, 51, 24, 'west')]);
  post('grower-3', 'sit', 4, 53);
}

function riverside({ loop, post }: Crowd): void {
  loop('riverside', ['night-owl-2', 'orderly-2', 'courier-1', 'clerk-3', 'patrol-3'], [via(14, 62), via(32, 63), via(50, 62), wait(47, 67, 22, 'south'), via(38, 66), wait(32, 70, 30, 'south'), via(26, 66), wait(17, 67, 22, 'south')]);
  for (const [npc, x] of [['dockhand-3', 15], ['shopper-1', 25], ['fitter-1', 39], ['commuter-3', 49]] as const) post(npc, 'sit', x, 64);
  loop('riverside-broom', ['sweeper-1'], [...sweeping([[18, 61], [20, 61], [22, 61], [24, 61]], 'east'), ...sweeping([[40, 61], [42, 61], [44, 61], [46, 61]], 'east')]);
}

function indoors({ loop, post }: Crowd): void {
  loop('traders', ['shopper-2', 'loader-1', 'courier-2', 'dockhand-1'], [busy('browse', 37, 32, 34, 'west'), busy('browse', 39, 30, 44, 'north'), busy('browse', 45, 30, 40, 'north'), via(42, 37), wait(42, 41, 14, 'south'), via(41, 37)]);
  post('clerk-3', 'browse', 37, 34, 'west');
  post('fitter-2', 'tend', 49, 11, 'north');
  post('loader-2', 'tend', 53, 11, 'north');
  post('clerk-1', 'sit', 10, 12);
  post('clerk-2', 'sit', 14, 12);
  post('commuter-1', 'sit', 9, 18);
  post('shopper-3', 'sit', 14, 18);
  loop('lockers', ['courier-3', 'night-owl-3'], [busy('browse', 20, 32, 26, 'north'), via(22, 37), wait(22, 41, 12, 'south'), via(23, 37), busy('browse', 25, 32, 26, 'north')]);
}

export function peopleCentral(plan: Drawing): void {
  const crowd = crowdOf(plan, { id: CENTRAL, left: CENTRAL_X, width: CENTRAL_WIDTH });
  plan.person('sweeper-jo', 25, 47, [...sweeping([[25, 47], [25, 50], [25, 53]], 'south'), via(25, 58), busy('sweep', 31, 59, 20, 'west'), via(39, 58), busy('sweep', 39, 47, 16, 'north'), via(32, 47), busy('sweep', 32, 28, 14, 'north'), via(32, 40)]);
  for (const place of [throughRoads, avenue, station, square, terrace, garden, riverside, indoors]) place(crowd);
  crowd.loop('north-broom', ['sweeper-2'], [...sweeping([[18, 24], [20, 24], [22, 25]], 'east'), ...sweeping([[42, 25], [44, 24], [46, 24]], 'east')]);
}
