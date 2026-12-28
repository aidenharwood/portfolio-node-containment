import { BLOCK_TWELVE_GATE, FLOODLINE, HEADHOUSE, PIER_END } from '../../packages/shared/src/content/meridian/places.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { BLOCK_TWELVE } from './blockTwelve.ts';
import { raise, type BuildingPlan } from './building.ts';
import { drawing, type Drawing } from './drawing.ts';
import { EAST_BANK } from './eastBank.ts';
import { peopleFloodline } from './floodlineCrowd.ts';
import { WEST_BANK } from './westBank.ts';

const BUILDINGS: readonly BuildingPlan[] = [BLOCK_TWELVE, ...WEST_BANK, ...EAST_BANK];

function drawGround({ paint }: Drawing): void {
  paint(3, 9, 43, 57, 'P');
  paint(9, 66, 29, 5, ',');
  paint(21, 64, 10, 12, '=');
  paint(54, 6, 39, 55, ',');
  paint(58, 61, 29, 7, '=');
  paint(5, 21, 40, 3, '^');
  paint(23, 16, 5, 44, '^');
  paint(10, 46, 3, 10, '^');
  paint(10, 56, 13, 4, '^');
  paint(4, 43, 41, 3, '^');
  paint(37, 21, 7, 23, '%');
  paint(54, 20, 35, 4, '^');
  paint(58, 22, 4, 24, '^');
  paint(69, 22, 5, 24, '^');
  paint(54, 43, 35, 4, '^');
  paint(85, 23, 4, 22, '^');
  paint(65, 48, 21, 12, '%');
}

function drawBridges({ paint, put, scatter }: Drawing): void {
  for (const y of [20, 43]) {
    paint(43, y, 14, 4, '=');
    for (const x of [44, 49, 55]) scatter('fl-guide', [[x, y], [x, y + 3]]);
    put('waypost-north', 42, y + 3, 'north');
    put('waypost-north', 57, y + 4, 'north');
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
  put('w1-strip', 17, 14);
  put('fl-guide', 31, 14);
  put('waypost', 22, 17);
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
  put('waypost', 28, 46);
  person('logistics-uma', 20, 48);
  put('w1-oven', 15, 48, 'north');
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
  put('fl-vend', 13, 28, 'west');
  scatter('trash-bags', [[11, 27], [13, 36]]);
  put('blade-sign', 13, 31, 'west');
}

function drawScrapRow({ put, scatter, enemy }: Drawing): void {
  scatter('w1-drone', [[37, 31], [37, 32], [37, 35]]);
  scatter('w1-residue', [[42, 28], [37, 36], [42, 40]]);
  scatter('scrap-mound', [[43, 28], [43, 31], [43, 34], [43, 37], [43, 39], [37, 38]]);
  scatter('cable-drum', [[43, 29], [37, 33], [43, 40]]);
  scatter('scrap-heap', [[43, 25], [43, 32]]);
  scatter('crusher-housing', [[43, 27], [43, 38]]);
  put('culvert-trace', 44, 41);
  put('bowl-dish', 37, 27);
  enemy('wire-crawler', 39, 27);
  enemy('wire-crawler', 40, 34);
  enemy('patch-jay', 41, 18);
}

function drawCanal({ scatter }: Drawing): void {
  scatter('dredge-spot', [[45, 31], [45, 40], [21, 73]]);
  scatter('reed-bed', [[45, 27], [45, 36], [54, 26], [54, 41]]);
  scatter('eel-trap', [[21, 75], [30, 69], [30, 74]]);
}

function drawStreetLife({ put, scatter, person }: Drawing): void {
  scatter('fl-eel', [[20, 46], [64, 61]]);
  scatter('fl-cup', [[30, 16], [82, 37]]);
  put('fl-bolt', 32, 46);
  scatter('fl-bike', [[15, 42], [3, 56]]);
  scatter('fl-vend', [[15, 39], [34, 16], [75, 37]]);
  put('fl-vend', 54, 36, 'east');
  put('fl-vend', 77, 62, 'west');
  put('fl-vend', 16, 24, 'north');
  put('dead-phone', 11, 38, 'east');
  person('courier-max', 13, 41);
}

function drawRinseRow({ paint, put, scatter, person }: Drawing): void {
  paint(2, 60, 11, 12, ',');
  paint(2, 72, 16, 3, '=');
  paint(3, 75, 4, 2, '=');
  paint(11, 66, 10, 6, 'P');
  paint(18, 68, 5, 3, '=');
  paint(10, 60, 3, 7, '=');
  paint(17, 66, 4, 2, '.');
  put('fl-patch', 17, 66);
  scatter('fl-rack', [[3, 66], [3, 68]]);
  put('fl-lint', 4, 76);
  put('fl-horn', 30, 71, 'west');
  scatter('fl-guide', [[10, 65], [9, 64], [17, 70]]);
  put('w1-strip', 9, 74);
  person('deckhand-dew', 27, 71);
  put('ferry', 24, 72);
  put('waypost', 23, 60);
  for (const x of [21, 30]) scatter('w1-strip', [[x, 67], [x, 72]]);
}

function drawStillwaterGate({ paint, put, scatter, person }: Drawing): void {
  paint(61, 9, 23, 11, '.');
  paint(67, 18, 9, 2, '!');
  paint(69, 20, 5, 2, '=');
  put('return-line', 62, 19);
  for (const x of [64, 79]) scatter('w1-pylon', [[x, 15], [x, 18]]);
  scatter('fl-gate', [[63, 19], [66, 19], [74, 19], [77, 19]]);
  scatter('fl-filter', [[62, 9], [78, 9]]);
  person('watch-jin', 76, 21);
}

function drawCanalWalk({ put, scatter }: Drawing): void {
  for (const y of [30, 33]) put('street-bench', 57, y, 'west');
  put('litter-bin', 57, 31);
  put('street-stall', 54, 38, 'east');
  scatter('cargo-container', [[89, 26], [89, 29], [89, 35]]);
}

function drawOutfall({ put, scatter, enemy }: Drawing): void {
  scatter('w1-drone', [[84, 50], [80, 58]]);
  scatter('w1-residue', [[66, 50]]);
  scatter('scrap-mound', [[84, 51], [85, 52], [71, 59]]);
  scatter('cable-drum', [[85, 50]]);
  scatter('lock-gear', [[65, 49], [65, 50], [65, 51]]);
  scatter('wreck-plate', [[81, 59], [82, 58], [84, 58]]);
  scatter('rivet-seam', [[83, 59], [85, 57]]);
  scatter('culvert-trace', [[65, 53], [65, 56]]);
  scatter('hull-trace', [[79, 59], [85, 59]]);
  scatter('tide-weed', [[59, 66], [66, 67], [73, 67], [86, 63]]);
  scatter('eel-trap', [[70, 67], [58, 64]]);
  put('ferry-east', 60, 65);
  put('quay-planter', 72, 61);
  put('waypost', 60, 61);
  scatter('w1-strip', [[69, 61], [75, 67]]);
  put('waypost', 78, 47);
  put('scald-sample', 83, 48);
  enemy('drill-sentry', 72, 52);
  enemy('drill-sentry', 79, 51);
}

const LITTER: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
  'fl-guide': [
    [14, 39], [22, 42], [37, 41], [28, 51], [28, 55], [22, 60], [30, 60], [8, 46], [12, 18], [22, 19], [37, 24],
    [45, 28], [45, 37], [57, 27], [54, 42], [62, 40], [74, 38], [83, 24], [90, 31], [89, 46], [63, 57], [75, 47],
  ],
  'fl-waste': [
    [82, 47], [84, 47], [85, 49], [85, 48], [65, 57], [65, 58], [72, 59], [43, 35], [37, 37], [43, 41], [55, 24], [61, 16], [83, 18], [57, 58], [68, 61], [45, 57],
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
  peopleFloodline(plan);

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
