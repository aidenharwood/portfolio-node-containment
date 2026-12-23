import { CENTRAL, CENTRAL_ROUTES, CENTRAL_WIDTH, CROSSING_AT, EXCHANGE_SQUARE, SQUARE_RECOVERY, TALLY_AT } from '../../packages/shared/src/content/meridian/places.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { raise } from './building.ts';
import { CENTRAL_BLOCKS } from './centralBlocks.ts';
import { drawing, type Drawing } from './drawing.ts';

const HEIGHT = 80;
const BRIDGES = [21, 43] as const;
const SQUARE = { x: 17, y: 29, width: 31, height: 31 } as const;

function drawGround({ paint }: Drawing): void {
  paint(4, 20, 56, 44, ',');
  paint(19, 9, 26, 11, ',');
  paint(SQUARE.x, SQUARE.y, SQUARE.width, SQUARE.height, 'P');
  paint(26, 24, 13, 5, 'P');
  paint(4, 21, 56, 3, '^');
  paint(4, 43, 56, 3, '^');
  paint(31, 16, 3, 44, '^');
  paint(CROSSING_AT.x - 6, CROSSING_AT.y - 6, 13, 13, '^');
  paint(16, 60, 33, 4, 'P');
  paint(12, 64, 41, 4, '=');
  paint(29, 68, 7, 4, '=');
}

function drawBridges({ paint, put, scatter }: Drawing): void {
  for (const y of BRIDGES) {
    for (const x of [0, 60]) paint(x, y, 4, 3, '=');
    for (const x of [4, 59]) scatter('fl-guide', [[x, y - 1], [x, y + 3]]);
  }
  put('city-guide', 15, 47);
  put('city-guide', 49, 47);
}

function drawStation({ paint, put, scatter }: Drawing): void {
  paint(0, 7, CENTRAL_WIDTH, 2, 'T');
  paint(22, 5, 20, 11, 'C');
  paint(23, 6, 18, 9, ';');
  paint(23, 6, 18, 1, 'C');
  paint(22, 7, 20, 2, 'T');
  paint(31, 15, 3, 1, 'D');
  for (const x of [22, 41]) paint(x, 11, 1, 2, 'D');
  scatter('w1-strip', [[25, 13], [38, 13]]);
  put('city-guide', 35, 17);
  scatter('street-bench', [[25, 16], [27, 16]]);
  put('litter-bin', 26, 16);
}

function drawTally({ put, scatter, person }: Drawing): void {
  put('tally', TALLY_AT.x - 4, TALLY_AT.y, 'south');
  person('counter-fenn', 24, 33);
  person('warden-aster', 28, 35);
  for (const x of [19, 21, 23, 25]) put('street-bench', x, 36, 'north');
  for (const y of [35, 37, 39, 41]) put('w1-orders', 17, y, 'east');
}

function drawExchange({ put, person }: Drawing): void {
  for (const x of [36, 39, 42, 45]) put('exchange-desk', x, 30, 'south');
  for (let y = 32; y < 38; y++) put('w1-locker', 34, y, 'east');
  person('locker-sunna', 35, 31);
  person('caller-ilya', 47, 33);
}

function drawGrove({ put, scatter }: Drawing): void {
  for (let y = 47; y < 53; y++) put('w1-locker', 17, y, 'east');
  for (const x of [20, 23, 26]) {
    scatter('overgrown-planter', [[x, 52], [x, 58]]);
    put('street-bench', x, 53, 'south');
    put('street-bench', x, 57, 'north');
  }
  put('litter-bin', 28, 55);
}

function drawBasin({ paint, put, scatter }: Drawing): void {
  paint(38, 54, 8, 5, 'w');
  paint(41, 54, 2, 5, '=');
  for (const y of [52, 54, 56, 58]) put('exchange-post', 35, y, 'east');
  for (const x of [39, 44]) put('street-bench', x, 52, 'south');
  scatter('overgrown-planter', [[37, 59], [46, 59]]);
}

function drawCrossing({ scatter, person }: Drawing): void {
  scatter('fl-guide', [[25, 37], [39, 37], [25, 51], [39, 51], [30, 30], [30, 59], [18, 42], [46, 42], [18, 46], [46, 46]]);
  for (const [npc, stops] of Object.entries(CENTRAL_ROUTES)) person(npc, stops[0]!.x, stops[0]!.y);
}

function drawStreets({ put, scatter }: Drawing): void {
  scatter('street-lamp', [[8, 20], [20, 20], [28, 20], [36, 20], [48, 20], [55, 20]]);
  scatter('fl-bike', [[20, 26], [42, 26]]);
  scatter('overgrown-planter', [[25, 25], [39, 25], [25, 27], [39, 27]]);
  put('fl-vend', 24, 17);
  put('fl-vend', 40, 17);
}

function drawCourierYard({ put, scatter }: Drawing): void {
  scatter('street-stall', [[51, 28], [55, 28], [51, 33], [55, 33]]);
  put('food-stall', 53, 37);
  put('fl-cup', 50, 39);
  scatter('fl-bike', [[51, 26], [54, 26], [57, 26]]);
  scatter('utility-pole', [[59, 30], [59, 38]]);
  scatter('trash-bags', [[58, 36], [59, 27]]);
  put('burn-barrel', 57, 40);
  scatter('w1-strip', [[52, 41], [58, 34]]);
  put('cargo-container', 55, 30);
}

function drawGarden({ paint, put, scatter }: Drawing): void {
  paint(5, 48, 10, 12, '"');
  paint(9, 48, 2, 12, '*');
  paint(5, 53, 10, 2, '*');
  scatter('overgrown-planter', [[5, 48], [14, 48], [5, 59], [14, 59], [7, 50], [12, 57]]);
  scatter('w1-culture', [[6, 56], [7, 57], [12, 50], [13, 51]]);
  put('street-bench', 8, 52, 'south');
  put('street-bench', 11, 55, 'north');
  scatter('path-light', [[8, 49], [11, 58]]);
}

function drawRiverside({ put, scatter, person }: Drawing): void {
  for (const x of [15, 20, 25, 39, 44, 49]) put('street-bench', x, 65, 'south');
  scatter('w1-strip', [[13, 66], [22, 66], [42, 66], [51, 66], [30, 70], [34, 70]]);
  scatter('mooring-post', [[12, 67], [28, 67], [36, 67], [52, 67]]);
  scatter('food-stall', [[20, 61], [42, 61]]);
  scatter('overgrown-planter', [[17, 61], [47, 61]]);
  scatter('eel-trap', [[29, 71], [35, 71]]);
  person('busker-lio', 32, 63);
}

const AMBIENCE: DistrictLayout['ambience'] = { darkness: 0.66, tint: '#f0c79a', fog: '#241d35', sky: '#0f1430', weather: ['rain', 'mist'], haze: 0.8 };

export function centralStorey(index: number): DistrictLayout {
  const plan = drawing(`${CENTRAL}-${index + 1}`, CENTRAL_WIDTH, HEIGHT, { aloft: true });
  for (const building of CENTRAL_BLOCKS) if (building.floors[index]) raise(plan, building, index);
  return plan.finish({ name: 'Meridian Central', subtitle: `New Meridian · Level ${index + 1}`, anchors: {}, ambience: AMBIENCE, recovery: { districtId: CENTRAL, anchor: 'recovery' } });
}

export function central(): DistrictLayout {
  const plan = drawing(CENTRAL, CENTRAL_WIDTH, HEIGHT);
  drawGround(plan);
  drawBridges(plan);
  drawStation(plan);
  drawTally(plan);
  drawExchange(plan);
  drawGrove(plan);
  drawBasin(plan);
  drawCrossing(plan);
  drawStreets(plan);
  drawCourierYard(plan);
  drawGarden(plan);
  drawRiverside(plan);
  for (const building of CENTRAL_BLOCKS) raise(plan, building, 0);

  plan.area('central', 'Meridian Central', { x: 0, y: 0, width: CENTRAL_WIDTH, height: HEIGHT });
  plan.area(EXCHANGE_SQUARE, 'Exchange Square', SQUARE);
  plan.area('courier-yard', 'Courier Yard', { x: 50, y: 25, width: 10, height: 17 });
  plan.area('ration-garden', 'Ration Garden', { x: 4, y: 47, width: 12, height: 14 });
  plan.area('riverside', 'Riverside', { x: 12, y: 60, width: 41, height: 12 });
  plan.area('tram-terminal', 'Central Station', { x: 23, y: 6, width: 18, height: 9 }, { sign: 'tram-central' });
  for (const offset of BRIDGES) for (const side of ['west', 'east'] as const) plan.footbridge('central', side, offset);

  return plan.finish({
    name: 'Meridian Central',
    subtitle: 'New Meridian · Sector 01',
    assemblies: [{ id: 'central-car', assembly: 'tram-car', at: { x: 29, y: 7 } }],
    anchors: { arrival: SQUARE_RECOVERY, recovery: SQUARE_RECOVERY, tramPlatform: { x: 32, y: 10 } },
    ambience: AMBIENCE,
    recovery: { districtId: CENTRAL, anchor: 'recovery' },
  });
}
