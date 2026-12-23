import { BLOCK_TWELVE_GATE, FLOODLINE, FLOODLINE_ROUTES, HEADHOUSE, PIER_END } from '../../packages/shared/src/content/meridian/places.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { BLOCK_TWELVE } from './blockTwelve.ts';
import { raise, type BuildingPlan } from './building.ts';
import { drawing, type Drawing } from './drawing.ts';
import { EAST_BANK } from './eastBank.ts';
import { WEST_BANK } from './westBank.ts';

const BUILDINGS: readonly BuildingPlan[] = [BLOCK_TWELVE, ...WEST_BANK, ...EAST_BANK];

function drawGround({ paint }: Drawing): void {
  paint(3, 9, 43, 57, 'P');
  paint(9, 66, 29, 5, ',');
  paint(21, 64, 10, 12, '=');
  paint(54, 6, 39, 55, ',');
  paint(58, 61, 29, 7, '=');
  paint(5, 21, 40, 3, '^');
  paint(23, 16, 5, 49, '^');
  paint(10, 46, 3, 10, '^');
  paint(10, 56, 35, 4, '^');
  paint(4, 43, 41, 3, '^');
  paint(37, 21, 7, 23, '%');
  paint(54, 20, 37, 4, '^');
  paint(58, 22, 4, 24, '^');
  paint(69, 22, 5, 24, '^');
  paint(54, 43, 37, 4, '^');
  paint(85, 23, 4, 22, '^');
  paint(65, 48, 21, 12, '%');
}

function drawBridges({ paint, put, scatter }: Drawing): void {
  for (const y of [20, 43]) {
    paint(43, y, 14, 4, '=');
    for (const x of [44, 49, 55]) scatter('fl-guide', [[x, y], [x, y + 3]]);
    for (const x of [42, 57]) put('waypost-north', x, y + 3, 'north');
  }
  for (const y of [21, 43]) {
    paint(0, y, 6, 3, '=');
    scatter('sp-marker', [[2, y], [2, y + 2]]);
    put('sp-routes', 3, y - 1);
  }
}

function drawStation({ paint, put, scatter, person }: Drawing): void {
  paint(0, 7, 3, 2, 'T');
  paint(3, 7, 43, 2, 'T');
  paint(15, 5, 20, 11, 'C');
  paint(16, 6, 18, 9, '.');
  paint(16, 6, 18, 1, 'C');
  paint(15, 7, 20, 2, 'T');
  paint(24, 15, 3, 1, 'D');
  for (const x of [15, 34]) paint(x, 11, 1, 2, 'D');
  put('w1-strip', 18, 13);
  put('fl-guide', 29, 13);
  put('waypost', 23, 16);
  person('line-rae', 28, 16);
  scatter('street-bench', [[17, 16], [19, 16]]);
  put('litter-bin', 18, 16);
}

function drawBlockTwelve({ paint, put, scatter, person }: Drawing): void {
  paint(14, 24, 14, 1, 'P');
  paint(14, 39, 16, 4, '.');
  paint(24, 41, 5, 1, '!');
  put('ration-terminal', 25, 39);
  put('service-line', 28, 40);
  person('dr-nia', 23, 42);
  put('waypost', 28, 45);
  put('fl-gate', 32, 49);
  person('logistics-uma', 20, 48);
  put('w1-oven', 15, 48, 'north');
  put('w1-locker', 21, 46);
  put('w1-orders', 23, 46);
}

function drawGardenYard({ paint, put, scatter }: Drawing): void {
  paint(29, 24, 8, 7, ',');
  for (const y of [25, 28]) {
    paint(30, y, 6, 1, '.');
    scatter('w1-culture', [[30, y], [32, y], [35, y]]);
  }
  scatter('overgrown-planter', [[29, 24], [36, 24]]);
  put('street-bench', 28, 28, 'east');
  put('burn-barrel', 33, 26);
  put('fl-guide', 29, 30);
}

function drawRelayAlley({ put, scatter }: Drawing): void {
  put('ac-unit', 11, 26, 'east');
  put('cable-run', 11, 29, 'east');
  put('wall-vent', 11, 32, 'east');
  put('ac-unit', 11, 35, 'east');
  scatter('fl-vend', [[13, 28]]);
  scatter('trash-bags', [[11, 27], [13, 36]]);
  put('blade-sign', 13, 31, 'west');
}

function drawScrapRow({ put, scatter, enemy }: Drawing): void {
  scatter('w1-drone', [[39, 35], [42, 32], [40, 31]]);
  scatter('w1-residue', [[39, 40], [41, 42], [38, 28]]);
  scatter('scrap-mound', [[38, 36], [41, 33], [42, 30], [42, 37], [40, 43], [37, 38]]);
  scatter('cable-drum', [[44, 29], [38, 31], [44, 38]]);
  scatter('scrap-heap', [[43, 25], [43, 34]]);
  scatter('crusher-housing', [[37, 26], [39, 38]]);
  put('culvert-trace', 44, 41);
  enemy('wire-crawler', 39, 27);
  enemy('wire-crawler', 41, 34);
  enemy('patch-jay', 41, 18);
}

function drawCanal({ scatter }: Drawing): void {
  scatter('dredge-spot', [[45, 31], [45, 40], [21, 73]]);
  scatter('reed-bed', [[45, 27], [45, 36], [54, 26], [54, 41]]);
  scatter('eel-trap', [[21, 70], [30, 70], [30, 74]]);
}

function drawStreetLife({ put, scatter, person }: Drawing): void {
  scatter('fl-eel', [[17, 45], [64, 61]]);
  scatter('fl-cup', [[13, 19], [76, 39]]);
  scatter('fl-bolt', [[3, 41], [35, 17]]);
  scatter('fl-bike', [[15, 42], [29, 46], [31, 51], [32, 19], [6, 56], [64, 22], [80, 42], [56, 59], [9, 20]]);
  scatter('fl-vend', [[18, 40], [37, 20], [29, 59], [54, 36], [82, 39], [77, 60]]);
  put('fl-vend', 16, 24, 'north');
  put('dead-phone', 11, 38);
  person('courier-max', 13, 41);
  for (const [npc, stops] of Object.entries(FLOODLINE_ROUTES)) person(npc, stops[0]!.x, stops[0]!.y);
}

function drawRinseRow({ paint, put, scatter, person }: Drawing): void {
  paint(2, 60, 11, 12, ',');
  paint(2, 72, 16, 3, '=');
  paint(3, 75, 4, 2, '=');
  paint(11, 66, 10, 6, 'P');
  paint(18, 68, 5, 3, '=');
  paint(10, 60, 3, 7, '=');
  paint(13, 66, 4, 2, '.');
  put('fl-patch', 13, 66);
  scatter('fl-rack', [[3, 66], [10, 71]]);
  put('fl-lint', 4, 75);
  put('fl-horn', 28, 70);
  scatter('fl-guide', [[11, 65], [7, 70], [18, 69]]);
  put('w1-strip', 5, 74);
  person('deckhand-dew', 27, 71);
  put('ferry', 24, 72);
  put('waypost', 23, 65);
  for (const x of [21, 30]) scatter('w1-strip', [[x, 68], [x, 72], [x, 75]]);
}

function drawStillwaterGate({ paint, put, scatter, person }: Drawing): void {
  paint(61, 9, 23, 11, '.');
  paint(67, 18, 9, 2, '!');
  paint(69, 20, 5, 2, '=');
  put('return-line', 66, 20);
  for (const x of [64, 79]) scatter('w1-pylon', [[x, 15], [x, 20]]);
  scatter('fl-gate', [[63, 19], [66, 19], [74, 19], [77, 19]]);
  scatter('fl-filter', [[62, 9], [78, 9]]);
  person('watch-jin', 76, 21);
}

function drawCanalWalk({ put, scatter }: Drawing): void {
  for (const y of [30, 33]) put('street-bench', 57, y, 'west');
  put('litter-bin', 57, 31);
  put('street-stall', 55, 39);
  scatter('cargo-container', [[89, 26], [89, 29], [89, 35]]);
}

function drawOutfall({ put, scatter, enemy }: Drawing): void {
  scatter('w1-drone', [[76, 54], [81, 57]]);
  scatter('w1-residue', [[61, 29], [67, 51]]);
  scatter('scrap-mound', [[67, 55], [79, 52], [71, 57]]);
  scatter('cable-drum', [[84, 54]]);
  scatter('lock-gear', [[70, 49], [85, 50], [68, 59]]);
  scatter('wreck-plate', [[74, 58], [84, 59], [78, 48]]);
  scatter('rivet-seam', [[72, 54], [86, 56]]);
  scatter('culvert-trace', [[65, 53], [82, 54]]);
  scatter('hull-trace', [[75, 60], [83, 60]]);
  scatter('tide-weed', [[59, 66], [66, 67], [73, 65], [86, 63]]);
  scatter('eel-trap', [[70, 67], [58, 64]]);
  put('ferry-east', 60, 65);
  put('waypost', 64, 62);
  scatter('w1-strip', [[59, 62], [69, 62], [75, 67]]);
  put('waypost', 80, 49);
  put('scald-sample', 83, 48);
  enemy('drill-sentry', 72, 52);
  enemy('drill-sentry', 79, 51);
}

const LITTER: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
  'fl-guide': [
    [14, 39], [21, 41], [37, 41], [22, 48], [29, 50], [22, 57], [23, 62], [30, 60], [8, 45], [12, 18], [22, 19], [37, 24],
    [45, 28], [45, 37], [55, 27], [55, 42], [63, 40], [74, 38], [83, 21], [90, 31], [89, 48], [85, 58], [63, 55], [62, 65], [75, 52],
  ],
  'fl-waste': [
    [82, 47], [80, 48], [79, 49], [86, 49], [67, 56], [68, 56], [74, 50], [41, 28], [38, 33], [43, 40], [55, 24], [62, 16], [82, 18], [57, 58], [68, 61], [45, 57],
  ],
};

const AMBIENCE: DistrictLayout['ambience'] = { darkness: 0.72, tint: '#80b4ef', fog: '#201838', sky: '#091126', weather: ['rain', 'mist'], haze: 0.98 };

export function floodlineStorey(index: number): DistrictLayout {
  const plan = drawing(`${FLOODLINE}-${index + 1}`, 96, 80, { aloft: true });
  for (const building of BUILDINGS) if (building.floors[index]) raise(plan, building, index);
  return plan.finish({ name: 'Floodline', subtitle: `New Meridian · Level ${index + 1}`, anchors: {}, ambience: AMBIENCE });
}

export function floodline(): DistrictLayout {
  const plan = drawing(FLOODLINE, 96, 80);
  drawGround(plan);
  drawBridges(plan);
  drawStation(plan);
  drawBlockTwelve(plan);
  drawGardenYard(plan);
  drawRelayAlley(plan);
  drawScrapRow(plan);
  drawCanal(plan);
  drawStreetLife(plan);
  drawRinseRow(plan);
  drawStillwaterGate(plan);
  drawCanalWalk(plan);
  drawOutfall(plan);
  for (const building of BUILDINGS) raise(plan, building, 0);
  for (const [object, spots] of Object.entries(LITTER)) plan.scatter(object, spots);

  plan.area('district', 'Floodline', { x: 0, y: 0, width: 96, height: 80 });
  plan.area('plaza', 'Block 12', { x: 10, y: 33, width: 27, height: 14 });
  plan.area('stacks', 'Scrap Row', { x: 37, y: 16, width: 9, height: 27 }, { safe: false });
  plan.area('boundary', 'Stillwater Works', { x: 62, y: 7, width: 19, height: 18 });
  plan.area('bank', 'Outfall', { x: 64, y: 47, width: 23, height: 14 }, { safe: false });
  plan.area('quay', 'Outfall Quay', { x: 58, y: 61, width: 29, height: 7 });
  plan.area('rinse-row', 'Rinse Row', { x: 2, y: 57, width: 19, height: 20 });
  plan.area('pier', 'Rinse Row Pier', { x: 21, y: 66, width: 10, height: 10 });
  plan.area('tram-terminal', 'Floodline Station', { x: 16, y: 6, width: 18, height: 9 }, { sign: 'tram-east' });
  for (const offset of [21, 43]) plan.footbridge('district', 'west', offset);

  return plan.finish({
    name: 'Floodline',
    subtitle: 'New Meridian · Sector 12',
    assemblies: [{ id: 'floodline-car', assembly: 'tram-car', at: { x: 22, y: 7 } }],
    anchors: { start: PIER_END, recovery: BLOCK_TWELVE_GATE, arrival: HEADHOUSE, tramPlatform: { x: 25, y: 10 } },
    ambience: AMBIENCE,
  });
}
