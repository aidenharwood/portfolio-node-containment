import { patch } from '../../packages/shared/src/world/blueprint.ts';
import type { TileKindId } from '../../packages/shared/src/world/tiles.ts';

const width = 112, height = 96;
// Gameplay areas share the same boundaries as the map's sector names.
// Keep all old coordinates and instance IDs intact, especially the reader
// and cell, whose use is stored separately for every character.
const sectors = [
  ['records', 'Records', true, 2, 1, 57, 12],
  ['intake', 'Identity Control', true, 2, 13, 57, 24],
  ['isolation', 'Isolation', false, 2, 37, 54, 23],
  ['concourse', 'Concourse', true, 59, 1, 28, 36],
  ['botany', 'Botany', true, 87, 1, 24, 36],
  ['cryo', 'Cryonics', true, 56, 37, 31, 23],
  ['pumps', 'Pumps', false, 87, 37, 24, 23],
  ['reactor', 'Reactor', false, 2, 60, 50, 34],
  ['signal', 'Broadcast', false, 52, 60, 59, 34],
] as const;

function deck(x: number, y: number): TileKindId {
  const rect = (x0:number,y0:number,x1:number,y1:number) => x>=x0 && x<=x1 && y>=y0 && y<=y1;
  const octagon = (cx:number,cy:number,w:number,h:number,cut:number) =>
    Math.abs(x-cx)<=w && Math.abs(y-cy)<=h && Math.abs(x-cx)+Math.abs(y-cy)<=w+h-cut;

  // The archive aisles run above the original clean rooms. A staff walk
  // follows the west wall all the way from the lift to the reactor.
  if (octagon(30,7,24,4,3)) return 'plating';
  if (rect(15,11,19,18) || rect(45,11,49,18) || rect(53,6,72,9)) return 'grate';
  if (rect(7,26,11,73) || rect(11,45,16,48)) return 'grate';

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

  // The main concourse and the specimen ring share two independent crossings.
  if (octagon(73,20,11,13,5)) return 'plating';
  if (rect(57,19,63,23) || rect(83,14,92,17) || rect(81,26,94,29)) return 'grate';
  if (octagon(98,20,9,13,5)) {
    if (rect(93,16,94,22) || rect(102,16,103,22)) return 'water';
    return 'plating';
  }

  // Cryonics is a safe through-route. The filter platforms to the east
  // have broken away, leaving two narrow maintenance bridges.
  if (octagon(71,48,12,9,4)) return 'plating';
  if (rect(69,32,73,40) || rect(49,45,60,49) || rect(96,33,100,41)) return 'grate';
  if (rect(82,42,92,45) || rect(82,52,92,55)) return 'grate';
  if (octagon(98,49,10,10,5)) return rect(96,46,100,51) ? 'water' : 'concrete';

  // South loop. Each flank of the turbine trench can be reached without
  // crossing the main arena. The access road along the bottom is continuous.
  if (rect(30,55,34,66) || rect(69,57,73,68) || rect(96,59,100,78)) return 'grate';
  if (octagon(30,75,22,13,7)) {
    if (rect(17,68,20,79) || rect(40,68,43,79)) return 'water';
    if (rect(24,65,36,77) && !rect(25,66,35,76)) return 'hazard';
    return 'concrete';
  }
  if (rect(49,70,60,74) || rect(43,83,65,86)) return 'grate';
  if (octagon(74,76,16,13,6)) return 'plating';
  if (rect(90,74,96,78) || rect(89,80,93,84)) return 'grate';
  if (octagon(100,81,6,6,3)) return 'concrete';
  return 'water';
}

function surface(x:number, y:number): TileKindId {
  const tile=deck(x,y);
  if (tile !== 'water') return tile;
  // Keep open gantries and a clear view across coolant trenches.
  if (y>=31 && y<38 || y>=60 && y<62) return tile;
  const back = deck(x,y+1);
  if (back !== 'water' && back !== 'grate') return 'wall';
  if (y<31 || x<54 && y<56) {
    for (const side of [deck(x+1,y),deck(x-1,y)]) if (side!=='water' && side!=='grate') return 'wall';
  }
  return tile;
}

const steps = [
  ...sectors.map(([id,,,x,y,width,height]) => ({ kind:'room', id, rect:{x,y,width,height}, floor:'plating', shape:'rect' })),
  patch(0, 0, width, height, 'water'),
];
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width;) {
    const kind = surface(x, y);
    let end = x + 1;
    while (end < width && surface(end, y) === kind) end++;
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

// Records. Rows of optical stacks leave a clear aisle between both stairs.
place('film',[26,4]);
place('index',[12,6],[49,6]);
place('rack',[11,4],[12,4],[13,4],[20,4],[21,4],[22,4],[36,4],[37,4],[38,4],[46,4],[47,4],[48,4],
  [10,9],[11,9],[22,9],[23,9],[36,9],[37,9],[51,9],[52,9]);
place('tape',[9,6],[33,5],[42,9]);
place('desk',[19,7],[39,7]);
place('cache',[7,7]);
place('strip',[15,10],[19,10],[45,10],[49,10],[55,6],[55,9]);
place('beacon',[17,17],[46,16],[56,22],[9,29],[51,46],[32,57]);

// Staff concourse. Open 24 hours, even after every clock in the site stopped.
place('clock',[71,12]);
place('market',[65,17]);
place('pickup',[68,18]);
place('locker',[66,24],[77,43],[17,82]);
place('orders',[69,25]);
place('oven',[81,20]);
place('desk',[66,15],[79,15],[76,26],[68,29]);
place('rack',[69,8],[76,8],[77,8],[82,14],[82,15],[63,26]);
place('pylon',[69,15],[77,15],[63,18],[83,23]);
place('strip',[61,19],[61,23],[69,33],[73,33],[88,14],[88,17],[88,26],[88,29]);
place('case',[65,26],[80,17],[81,26],[64,13],[72,9]);
place('cable',[75,18],[64,21],[78,28]);

// Arboretum. A wishbone catwalk splits around the roots of the specimen.
place('tree',[96,14]);
place('bud',[94,11],[102,11],[92,15],[104,15],[95,24],[101,24],[93,29],[103,29]);
place('culture',[91,18],[91,21],[105,18],[105,21]);
place('fibre',[96,10],[100,10],[99,29],[102,28]);
place('synth',[94,26]);
place('cache',[98,8]);
place('strip',[95,21],[101,21],[96,34],[100,34]);

// Cryonics, then the flooded pump gallery.
place('cradle',[69,40]);
place('pod',[63,41],[66,41],[74,41],[80,41],[62,52],[65,52],[77,52],[80,52]);
place('desk',[62,44],[73,45],[74,54]);
place('residue',[61,49],[74,47]);
place('leak',[70,54],[79,44]);
place('strip',[58,45],[58,49],[69,58],[73,58],[85,42],[85,45],[88,52],[88,55]);
place('fan',[91,42],[102,42],[94,54],[101,54]);
place('shaft',[91,49],[105,49],[98,56]);
place('drone',[94,46],[103,51],[98,42]);
place('pylon',[89,46],[107,46],[96,62],[100,62]);
place('cable',[93,52],[102,48],[100,44],[62,47]);
place('case',[90,50],[105,53],[95,41],[80,49]);

// Reactor shielding, copper recovery bays and the outer west walkway.
place('strip',[7,34],[11,34],[7,53],[11,53],[7,65],[11,67],[30,62],[34,62],[52,70],[52,74],[55,83],[55,86]);
place('pylon',[13,42],[13,51],[23,66],[37,66],[23,78],[37,78],[12,71],[48,71]);
place('core',[28,67]);
place('fan',[13,65],[43,65],[24,82],[34,82]);
place('spool',[14,70],[14,74],[46,70],[46,74],[28,83],[31,83]);
place('shaft',[15,78],[45,78]);
place('press',[38,83]);
place('furnace',[40,83]);
place('drone',[22,72],[38,72],[17,65]);
place('case',[22,68],[26,65],[40,64],[15,81],[48,75],[9,39],[8,57]);
place('cable',[25,73],[33,75],[37,80],[11,76],[10,49]);

// The last broadcast passes through a chamber walled with dead displays.
place('array',[71,65]);
place('rack',[64,65],[65,65],[66,65],[81,65],[82,65],[83,65],[60,72],[60,76],[87,70],[87,71],
  [65,84],[66,84],[82,84],[83,84],[95,81],[96,81]);
place('pylon',[68,70],[80,70],[68,82],[80,82],[89,74],[89,78]);
place('desk',[63,69],[82,69],[69,85],[76,85]);
place('residue',[64,80],[82,80],[84,77]);
place('leak',[74,86],[85,72]);
place('cable',[71,71],[77,75],[79,83],[98,81],[63,77]);
place('strip',[69,62],[73,62],[96,64],[100,64],[96,72],[100,72],[92,74],[92,78]);
place('tape',[102,80],[99,84]);
place('cache',[103,83]);

// Append new placements to preserve the per-character cache and panel keys.
place('north-car',[77,22]);
place('south-car',[72,82]);

npcs.push(['s09-mara',42,25],['s09-ori',31,7],['s09-lev',71,20],['s09-fern',97,25],['s09-ada',68,46],['s09-ivo',76,53]);

creatures.push(
  ['s09-strainer',93,46],['s09-strainer',104,47],['s09-strainer',98,54],['s09-strainer',101,82],
  ['s09-cinder',13,76],['s09-cinder',26,72],['s09-cinder',34,71],['s09-cinder',47,78],['s09-cinder',31,81],
  ['s09-monitor',65,74],['s09-monitor',77,78],['s09-monitor',83,73],['s09-monitor',70,81],
);

export const SITE_09 = {
  id: 'site-09', name: 'Site 09', subtitle: 'Human Continuity Division', tier: 3,
  region: 'kestrel-reach', condition: 'pristine',
  ambience: { darkness: 0.72, tint: '#4972ac', fog: '#0d1128', sky: '#070913', weather: [], haze: 1.35 },
  size: { width, height }, steps, tiles: [],
  areas: sectors.map(([room,name,safe]) => ({room,name,safe})),
  anchors: { arrival: { x: 32, y: 24 }, start: { x: 32, y: 24 } },
  recovery: { districtId: 'site-09', anchor: 'arrival' },
  objects: objects.map(([object,x,y],i) => ({ id: object + '-' + i, object, at: {x,y} })),
  npcs: npcs.map(([npc,x,y]) => ({ id: npc.startsWith('s09-') ? npc : 's09-' + npc, npc, at: {x,y} })),
  creatures: creatures.map(([creature,x,y],i) => ({ id: (i<8 ? 'isolation-' : 'perimeter-') + i, creature, at: {x,y} })),
  assemblies: [], lights: [], decals: [], setPieces: [],
  dressing: Object.fromEntries(sectors.map(([room]) => [room, { theme:'street', people:0 }])), furnish: {},
};
