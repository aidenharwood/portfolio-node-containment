import { patch } from '../../packages/shared/src/world/blueprint.ts';
import type { TileKindId } from '../../packages/shared/src/world/tiles.ts';

// Four clean-side decks and a separate quarantine block. Cut the corners
// around the pump wells, then build bulkheads on the service side of the cut.
function deck(x: number, y: number): TileKindId {
  const u = Math.abs(x-32), v = Math.abs(y-23);
  if (u<=8 && v<=9 && u+v<=14) return 'plating';
  if (x>=16 && x<=48 && y>=22 && y<=26) return 'grate';
  if ((x>=14 && x<=25 || x>=39 && x<=50) && y>=17 && y<=29) return 'concrete';
  if (x>=7 && x<=14 && y>=20 && y<=26) return 'plating';
  if (x>=48 && x<=57 && y>=15 && y<=23) return 'plating';
  if (u<=2 && y>=30 && y<=40) return 'grate';
  if (u<=17 && y>=38 && y<=55 && u+Math.abs(y-46.5)<22) {
    if (u<=2 || y===46 || y===47) return 'grate';
    if (u===3 || y===45 || y===48) return 'hazard';
    return 'concrete';
  }
  return 'water';
}
function surface(x:number, y:number): TileKindId {
  const tile=deck(x,y);
  if (tile !== 'water') return tile;
  if (y<31 || y>=38) {
    if (deck(x,y+1)!=='water' || deck(x+1,y)!=='water' || deck(x-1,y)!=='water') return 'wall';
  }
  return tile;
}

const steps = [
  { kind: 'room', id: 'intake', rect: { x: 2, y: 2, width: 60, height: 34 }, floor: 'plating', shape: 'rect' },
  { kind: 'room', id: 'isolation', rect: { x: 2, y: 37, width: 60, height: 25 }, floor: 'concrete', shape: 'rect' },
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
  ['s09-vault',30,17], ['s09-reader',30,23], ['s09-lift',8,20],
  ['s09-armoury',39,18], ['s09-rations',21,18],
  ['s09-press',39,23], ['s09-furnace',42,23], ['s09-synth',45,23],
  ['s09-oven',23,23], ['s09-locker',26,23], ['s09-orders',20,23],
  ['s09-culture',50,18], ['s09-residue',53,18], ['s09-drone',56,18],
  ['s09-culture',50,21], ['s09-residue',53,21], ['s09-drone',56,21],
];
function place(id: string, ...points: [number, number][]) {
  for (const [x,y] of points) objects.push(['s09-'+id,x,y]);
}
place('pylon',[28,20],[36,20],[29,30],[35,30],[18,39],[46,39],[28,49],[36,49]);
place('rack',[26,17],[27,17],[37,17],[38,17],[15,18],[17,18],[46,18],[47,18],[51,16],[55,16],
  [20,38],[21,38],[43,38],[44,38],[27,38],[37,38],[16,43],[48,43],[16,50],[48,50]);
place('case',[28,16],[35,16],[41,27],[43,28],[16,26],[19,27],[11,25],[23,28],[47,20],[49,16],[57,16],
  [18,48],[27,43],[37,43],[46,48],[23,54],[41,54]);
place('strip',[27,22],[37,22],[27,27],[37,27],[23,26],[41,26],[13,23],[48,22],[30,33],[34,33],[30,38],[34,38],
  [29,45],[35,45],[29,48],[35,48],[29,54],[35,54],[17,45],[47,45]);
place('cable',[25,22],[38,27],[45,25],[32,28],[24,41],[40,41],[26,52],[38,52],[31,50],[31,35]);
const npcs: Spot[] = [['dr-nia',33,21], ['tech-bo',40,24], ['agent-sol',32,30], ['logistics-uma',24,24]];
const creatures: Spot[] = [
  ['training-drone',22,43],['training-drone',25,43],['echo-decoy',39,43],['echo-decoy',42,43],
  ['plated-drone',22,50],['plated-drone',25,50],['sim-wisp',39,50],['sim-wisp',42,50],
];
export const SITE_09 = {
  id: 'site-09', name: 'Site 09', subtitle: 'Human Continuity Division', tier: 1,
  region: 'kestrel-reach', condition: 'pristine',
  ambience: { darkness: 0.72, tint: '#4972ac', fog: '#0d1128', sky: '#070913', weather: [], haze: 1.35 },
  size: { width: 64, height: 64 }, steps, tiles: [],
  areas: [
    { room: 'intake', name: 'Identity Control', safe: true },
    { room: 'isolation', name: 'Isolation Block', safe: false },
  ],
  anchors: { arrival: { x: 32, y: 24 }, start: { x: 32, y: 24 } },
  recovery: { districtId: 'site-09', anchor: 'arrival' },
  objects: objects.map(([object,x,y],i) => ({ id: object + '-' + i, object, at: {x,y} })),
  npcs: npcs.map(([npc,x,y]) => ({ id: 's09-' + npc, npc, at: {x,y} })),
  creatures: creatures.map(([creature,x,y],i) => ({ id: 'isolation-' + i, creature, at: {x,y} })),
  assemblies: [], lights: [], decals: [], setPieces: [],
  dressing: { intake: { theme: 'street', people: 0 }, isolation: { theme: 'street', people: 0 } }, furnish: {},
};
