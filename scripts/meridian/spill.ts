import { CLINIC_DOOR, SPILL, SPILL_WIDTH } from '../../packages/shared/src/content/meridian/places.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { drawing, type Drawing } from './drawing.ts';

function drawGround({ paint }: Drawing): void {
  paint(6, 9, 49, 44, ',');
  paint(3, 26, 11, 28, '=');
  paint(13, 52, 39, 14, '%');
  paint(21, 65, 16, 6, '=');
  paint(40, 63, 8, 5, '=');
  paint(9, 21, 46, 3, '^');
  paint(9, 43, 46, 3, '^');
  for (const x of [16, 30, 45]) paint(x, 16, 3, 44, '^');
  paint(16, 56, 32, 3, '^');
}

function drawBridges({ paint, put, scatter }: Drawing): void {
  for (const y of [21, 43]) {
    paint(54, y, 10, 3, '=');
    for (const x of [55, 61]) scatter('sp-marker', [[x, y], [x, y + 2]]);
    put('sp-routes', 53, y + 3);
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
  put('sp-marker', 24, 13);
  put('w1-strip', 38, 13);
  put('sp-routes', 33, 16);
  person('alarm-kez', 29, 17);
}

function drawBunks({ scatter, put, person }: Drawing): void {
  scatter('sp-bunks', [[7, 10], [14, 11], [7, 25], [21, 25], [34, 26], [48, 26], [5, 36], [22, 37], [13, 48], [25, 48], [39, 49], [17, 60], [35, 60]]);
  scatter('sp-cages', [[8, 16], [24, 16], [35, 16], [20, 31], [38, 32], [12, 37], [49, 48], [23, 61], [42, 60]]);
  scatter('fl-rack', [[7, 30], [11, 34], [23, 29], [13, 41], [39, 30], [26, 53], [20, 64]]);
  scatter('sp-marker', [[14, 24], [19, 46], [29, 32], [33, 41], [28, 58], [49, 54], [8, 47], [15, 16], [42, 15]]);
  scatter('fl-bike', [[8, 41], [18, 29], [33, 24], [40, 42], [25, 55]]);
  scatter('sp-meter', [[9, 29], [24, 41], [41, 26]]);
  put('fl-cup', 10, 20);
  put('fl-eel', 12, 32);
  put('w1-oven', 14, 35);
  person('aunt-viv', 12, 30);
  scatter('w1-culture', [[6, 48], [8, 48], [6, 50], [8, 50]]);
  scatter('reed-bed', [[3, 33], [3, 45]]);
}

function drawCut({ paint, put, person }: Drawing): void {
  paint(34, 38, 19, 5, 'P');
  paint(44, 38, 2, 5, '!');
  put('sp-pin', 36, 39);
  put('sp-loop', 48, 39);
  person('pin-ro', 39, 42);
  person('loop-jax', 47, 42);
  put('sp-night', 42, 37);
  put('w1-synth', 35, 46);
  put('w1-locker', 37, 46);
  put('w1-press', 39, 46);
  put('sp-routes', 33, 46);
  put('fl-vend', 15, 54);
  put('fl-bolt', 22, 54);
  put('culture-bench', 52, 40);
}

function drawAdmissions({ paint, put, scatter, person }: Drawing): void {
  person('sleeper-nell', 43, 21);
  paint(42, 12, 11, 8, '.');
  paint(44, 19, 7, 1, '!');
  put('c4-clinic', 43, 14);
  put('c4-down', 44, 20);
  put('c4-up', 42, 39);
  scatter('sp-marker', [[42, 19], [52, 19]]);
  scatter('fl-waste', [[53, 15], [53, 16]]);
  put('fl-guide', 38, 20);
}

function drawDrain({ put, scatter, enemy }: Drawing): void {
  scatter('w1-drone', [[23, 67], [29, 69], [32, 66], [43, 66], [46, 64]]);
  scatter('w1-residue', [[27, 65], [31, 65], [35, 65]]);
  scatter('fl-waste', [[22, 64], [36, 64], [41, 64], [47, 64]]);
  scatter('cable-drum', [[25, 65], [34, 69]]);
  scatter('culvert-trace', [[22, 69], [36, 67], [42, 63]]);
  put('sp-marker', 30, 64);
  enemy('wire-crawler', 26, 68);
  enemy('patch-jay', 44, 65);
}

export function spill(): DistrictLayout {
  const plan = drawing(SPILL, SPILL_WIDTH, 80);
  drawGround(plan);
  drawBridges(plan);
  drawStation(plan);
  drawBunks(plan);
  drawCut(plan);
  drawAdmissions(plan);
  drawDrain(plan);

  plan.area('spill', 'The Spill', { x: 0, y: 0, width: 64, height: 80 });
  plan.area('tram-terminal', 'The Spill', { x: 23, y: 6, width: 17, height: 9 });
  plan.area('pillows', 'Pillow Court', { x: 5, y: 11, width: 16, height: 31 });
  plan.area('cut', 'The Cut', { x: 33, y: 34, width: 21, height: 15 });
  plan.area('admissions', 'C4 Sleep Clinic', { x: 41, y: 12, width: 13, height: 12 });
  plan.area('drain', 'Monitor Dump', { x: 20, y: 63, width: 29, height: 9 }, { safe: false });
  for (const offset of [21, 43]) plan.footbridge('spill', 'east', offset);

  return plan.finish({
    name: 'The Spill',
    subtitle: 'New Meridian · Sector 04',
    assemblies: [{ id: 'spill-car', assembly: 'tram-car', at: { x: 28, y: 7 } }],
    anchors: { arrival: CLINIC_DOOR, tramPlatform: { x: 31, y: 10 } },
    ambience: { darkness: 0.75, tint: '#ba9df3', fog: '#33173c', sky: '#130e29', weather: ['rain', 'mist'], haze: 0.94 },
  });
}
