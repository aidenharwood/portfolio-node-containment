import { CENTRAL, CLINIC_DOOR, SPILL, SPILL_WIDTH } from '../../packages/shared/src/content/meridian/places.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { raise } from './building.ts';
import { drawing, type Drawing } from './drawing.ts';
import { SPILL_BLOCKS } from './spillBlocks.ts';
import { peopleSpill } from './spillCrowd.ts';

function drawGround({ paint }: Drawing): void {
  paint(6, 9, 49, 44, ',');
  paint(3, 26, 11, 28, '=');
  paint(13, 52, 39, 14, '%');
  paint(21, 65, 16, 6, '=');
  paint(40, 63, 8, 5, '=');
  paint(16, 21, 39, 3, '^');
  paint(16, 43, 39, 3, '^');
  for (const x of [16, 30, 45]) paint(x, 21, 3, 38, '^');
  paint(30, 16, 3, 5, '^');
  paint(16, 56, 32, 3, '^');
}

function drawBridges({ paint, put, scatter }: Drawing): void {
  for (const y of [21, 43]) {
    paint(54, y, 10, 3, '=');
    for (const x of [55, 61]) scatter('sp-marker', [[x, y], [x, y + 2]]);
    put('sp-routes', 53, y + 3, 'north');
  }
}

function drawStation({ paint, put, person }: Drawing): void {
  paint(4, 7, 60, 2, 'T');
  paint(22, 5, 19, 11, 'C');
  paint(23, 6, 17, 9, '.');
  paint(23, 6, 17, 1, 'C');
  paint(22, 7, 19, 2, 'T');
  paint(30, 15, 3, 1, 'D');
  for (const x of [22, 40]) paint(x, 11, 1, 2, 'D');
  put('sp-marker', 24, 14);
  put('w1-strip', 38, 14);
  put('sp-routes', 33, 16);
  person('alarm-kez', 29, 17);
}

function drawPillowCourt({ put, scatter }: Drawing): void {
  scatter('fl-rack', [[19, 36], [19, 38]]);
  scatter('sp-marker', [[16, 20], [29, 20], [15, 24], [48, 24], [19, 40], [29, 37], [33, 37], [15, 42], [48, 46], [19, 46], [29, 46], [44, 47], [15, 47], [29, 55], [33, 55]]);
  scatter('sp-meter', [[12, 19], [27, 35], [53, 36]]);
  put('street-bench', 22, 42, 'east');
  put('burn-barrel', 24, 42);
  put('street-bench', 26, 42, 'west');
  put('fl-cup', 13, 19);
  put('fl-eel', 8, 41);
  put('w1-oven', 12, 39, 'east');
  scatter('w1-culture', [[6, 48], [8, 48], [6, 50], [8, 50]]);
  scatter('reed-bed', [[3, 33], [3, 45]]);
}

function drawCut({ paint, put, person }: Drawing): void {
  paint(34, 38, 19, 5, 'P');
  paint(44, 38, 2, 5, '!');
  put('sp-pin', 34, 35);
  put('sp-night', 41, 35);
  put('sp-loop', 48, 36);
  person('pin-ro', 35, 38);
  person('loop-jax', 49, 39);
  put('sp-routes', 33, 46);
  put('fl-vend', 20, 54);
  put('fl-bolt', 26, 54);
  put('culture-bench', 52, 40);
}

function drawAdmissions({ paint, put, scatter, person }: Drawing): void {
  person('sleeper-nell', 43, 21);
  paint(45, 20, 5, 1, '!');
  put('c4-down', 44, 20);
  put('c4-up', 44, 35);
  scatter('sp-marker', [[42, 20], [52, 20]]);
  scatter('fl-waste', [[54, 9], [54, 10]]);
  put('fl-guide', 38, 20);
}

function drawDrain({ put, scatter, enemy }: Drawing): void {
  scatter('wrecked-panel', [[23, 60], [23, 62]]);
  scatter('w1-drone', [[21, 67], [21, 68], [29, 70], [47, 65], [47, 66]]);
  scatter('w1-residue', [[22, 69], [30, 70], [47, 67]]);
  scatter('cable-drum', [[21, 69], [28, 70]]);
  scatter('fl-waste', [[21, 66], [36, 65], [47, 64], [35, 65]]);
  put('cargo-container', 41, 60);
  scatter('tyre-heap', [[40, 60], [40, 61], [45, 61]]);
  scatter('culvert-trace', [[25, 70], [36, 67], [42, 63]]);
  put('sp-marker', 31, 64);
  enemy('wire-crawler', 26, 68);
  enemy('patch-jay', 44, 65);
}

const AMBIENCE: DistrictLayout['ambience'] = { darkness: 0.75, tint: '#ba9df3', fog: '#33173c', sky: '#130e29', weather: ['rain', 'mist'], haze: 0.94 };

export function spillStorey(index: number): DistrictLayout {
  const plan = drawing(`${SPILL}-${index + 1}`, SPILL_WIDTH, 80, { aloft: true });
  for (const building of SPILL_BLOCKS) if (building.floors[index]) raise(plan, building, index);
  return plan.finish({ name: 'The Spill', subtitle: `New Meridian · Level ${index + 1}`, anchors: {}, ambience: AMBIENCE, recovery: { districtId: CENTRAL, anchor: 'recovery' } });
}

export function spill(): DistrictLayout {
  const plan = drawing(SPILL, SPILL_WIDTH, 80);
  drawGround(plan);
  drawBridges(plan);
  drawStation(plan);
  drawPillowCourt(plan);
  drawCut(plan);
  drawAdmissions(plan);
  drawDrain(plan);
  for (const building of SPILL_BLOCKS) raise(plan, building, 0);
  peopleSpill(plan);

  plan.area('spill', 'The Spill', { x: 0, y: 0, width: 64, height: 80 });
  plan.area('tram-terminal', 'The Spill', { x: 23, y: 6, width: 17, height: 9 }, { sign: 'tram-west' });
  plan.area('pillows', 'Pillow Court', { x: 4, y: 24, width: 14, height: 18 });
  plan.area('cut', 'The Cut', { x: 33, y: 36, width: 21, height: 11 });
  plan.area('admissions', 'C4 Sleep Clinic', { x: 41, y: 20, width: 13, height: 4 });
  plan.area('drain', 'Monitor Dump', { x: 23, y: 63, width: 26, height: 9 }, { safe: false });
  for (const offset of [21, 43]) plan.footbridge('spill', 'east', offset);

  return plan.finish({
    name: 'The Spill',
    subtitle: 'New Meridian · Sector 04',
    assemblies: [{ id: 'spill-car', assembly: 'tram-car', at: { x: 28, y: 7 } }],
    anchors: { arrival: CLINIC_DOOR, tramPlatform: { x: 31, y: 10 } },
    ambience: AMBIENCE,
    recovery: { districtId: CENTRAL, anchor: 'recovery' },
  });
}
