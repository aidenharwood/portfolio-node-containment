import type { TileKindId } from '../../packages/shared/src/world/tiles.ts';
import { patch } from '../../packages/shared/src/world/blueprint.ts';

// Soundings around the lantern court. The tide runs underneath both bridges.
function surface(x: number, y: number): TileKindId {
  const distance = (u: number, v: number, rx: number, ry: number) =>
    Math.hypot((x - u) / rx, (y - v) / ry);
  const swell = 0.048 * Math.sin(x * 0.7 + y * 0.35) + 0.033 * Math.sin(y * 1.2 - x * 0.3);
  const shore = Math.min(
    distance(31, 18, 12, 12), distance(21, 21, 7, 8), distance(40, 24, 9, 8),
    distance(31, 29, 7, 6), distance(50, 18, 6, 7),
  ) + swell;
  const reef = Math.min(distance(25, 46, 14, 9), distance(40, 46, 12, 9)) + swell;
  if (y >= 23 && y <= 25 && x >= 9 && x <= 19 || x >= 9 && x <= 13 && y >= 20 && y <= 27 ||
      x >= 31 && x <= 33 && y >= 31 && y <= 40 ||
      x >= 41 && x <= 50 && y >= 18 && y <= 20) return 'boards';
  if (shore <= 1) {
    if (distance(32, 24, 5.7, 5.7) < 1 || x >= 29 && x <= 34 && y >= 16 && y < 24 ||
        y >= 23 && y <= 25 && x <= 43 || x >= 31 && x <= 33 && y >= 25) return 'paving';
    return shore > 0.84 ? 'dirt' : 'grass';
  }
  if (reef <= 1) {
    for (const u of [23, 40]) for (const v of [43, 50]) {
      if (distance(u, v, 3.6, 3.6) < 1) return 'ceramic';
    }
    return reef > 0.86 ? 'dirt' : 'gravel';
  }
  return 'water';
}

const steps = [
  { kind: 'room', id: 'court', rect: { x: 2, y: 2, width: 60, height: 34 }, floor: 'grass', shape: 'rect' },
  { kind: 'room', id: 'reef', rect: { x: 2, y: 37, width: 60, height: 25 }, floor: 'gravel', shape: 'rect' },
  patch(0, 0, 64, 64, 'water'),
];
for (let y = 0; y < 64; y++) {
  for (let x = 0; x < 64;) {
    const kind = surface(x, y);
    let end = x + 1;
    while (end < 64 && surface(end, y) === kind) end++;
    if (kind !== 'water') steps.push(patch(x, y, end - x, 1, kind));
    x = end;
  }
}

type Spot = [string, number, number];
const objects: Spot[] = [
  ['shoal-beacon', 30, 16], ['shoal-lens', 30, 23], ['shoal-skiff', 9, 21],
  ['shoal-loft', 38, 18], ['shoal-awning', 22, 19], ['shoal-awning', 48, 15],
  ['shoal-press', 38, 23], ['shoal-kiln', 41, 23], ['shoal-still', 44, 23],
  ['shoal-kettle', 23, 23], ['shoal-chest', 26, 23], ['shoal-orders', 20, 23],
  ['shoal-flower', 49, 19], ['shoal-spring', 51, 21], ['shoal-wreck', 47, 21],
  ['shoal-flower', 51, 18], ['shoal-spring', 49, 22], ['shoal-wreck', 47, 17],
  ['shoal-banner', 28, 21], ['shoal-banner', 36, 21], ['shoal-banner', 30, 31], ['shoal-banner', 34, 31],
];
function scatter(id: string, ...points: [number, number][]) {
  for (const [x, y] of points) objects.push(['shoal-' + id, x, y]);
}
scatter('pine', [28,15],[36,17],[26,17],[19,17],[18,21],[23,27],[22,26],[39,27],[42,29],[46,26],[53,16],[35,12],[32,10],[27,12],[16,46],[48,44]);
scatter('shale', [19,15],[16,20],[27,18],[25,15],[36,16],[34,9],[29,9],[40,12],[45,27],[43,30],[41,28],[35,32],[21,27],[26,28],[53,18],[51,14],[18,41],[27,39],[36,39],[44,40],[46,51],[34,53],[17,49],[15,47]);
scatter('light', [28,26],[36,26],[19,25],[13,23],[13,25],[31,33],[33,33],[31,38],[33,38],[44,18],[46,20],[31,29],[33,29]);
scatter('gull', [12,27],[14,23],[26,26],[37,22],[29,30],[33,35],[21,40],[44,49]);
const npcs: Spot[] = [['keeper-nia',33,21], ['rigger-bo',40,24], ['diver-sol',32,30], ['netter-uma',24,24]];
const creatures: Spot[] = [
  ['training-drone',22,43],['training-drone',25,43],['echo-decoy',39,43],['echo-decoy',42,43],
  ['plated-drone',22,50],['plated-drone',25,50],['sim-wisp',39,50],['sim-wisp',42,50],
];
export const SHOAL = {
  id: 'ember-shoal', name: 'Ember Shoal', subtitle: 'The lantern watch', tier: 1,
  region: 'kestrel-reach', condition: 'pristine',
  ambience: { darkness: 0.08, tint: '#ffe7bd', fog: '#70bec5', sky: '#9ddfdb', weather: [], haze: 0.75 },
  size: { width: 64, height: 64 }, steps, tiles: [],
  areas: [
    { room: 'court', name: 'Lantern Court', safe: true },
    { room: 'reef', name: 'Mirror Reef', safe: false },
  ],
  anchors: { arrival: { x: 32, y: 24 }, start: { x: 32, y: 24 } },
  recovery: { districtId: 'ember-shoal', anchor: 'arrival' },
  objects: objects.map(([object,x,y],i) => ({ id: object + '-' + i, object, at: {x,y} })),
  npcs: npcs.map(([npc,x,y]) => ({ id: 'shoal-' + npc, npc, at: {x,y} })),
  creatures: creatures.map(([creature,x,y],i) => ({ id: 'reef-' + i, creature, at: {x,y} })),
  assemblies: [], lights: [], decals: [], setPieces: [], dressing: { court: { theme: 'street', people: 0 }, reef: { theme: 'street', people: 0 } }, furnish: {},
};
