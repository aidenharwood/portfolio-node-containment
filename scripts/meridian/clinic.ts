import { ADMISSIONS, CENTRAL, CLINIC } from '../../packages/shared/src/content/meridian/places.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { drawing, type Drawing } from './drawing.ts';

function ward({ paint, put, area }: Drawing, room: string, name: string, [x, y, width, height]: readonly [number, number, number, number], safe = false): void {
  paint(x - 1, y - 1, width + 2, height + 2, '#');
  paint(x, y, width, height, '.');
  area(room, name, { x, y, width, height }, { safe });
  put('sp-marker', x + 1, y + 1);
  put('sp-marker', x + width - 2, y + height - 2);
}

function drawCorridors({ paint }: Drawing): void {
  for (const x of [8, 35]) {
    paint(x, 8, 3, 8, '=');
    paint(x, 27, 3, 11, '=');
  }
  paint(8, 8, 6, 3, '=');
  paint(8, 35, 5, 3, '=');
  paint(32, 8, 6, 3, '=');
  paint(33, 35, 5, 3, '=');
  paint(21, 11, 4, 6, '=');
  paint(21, 27, 4, 6, '=');
  paint(20, 23, 6, 1, '!');
  paint(18, 39, 10, 1, '!');
}

function drawWards({ put, scatter, enemy }: Drawing): void {
  put('c4-exit', 21, 40, 'north');
  put('c4-register', 17, 35);
  put('c4-pulse', 7, 18);
  put('c4-voice', 22, 5);
  put('c4-sight', 36, 18);
  put('c4-bed', 21, 19);
  scatter('c4-pod', [[4, 18], [4, 23], [12, 18], [12, 23], [32, 18], [32, 23], [40, 18], [40, 23], [17, 5], [27, 5], [15, 38], [30, 38]]);
  scatter('w1-residue', [[5, 21], [39, 21]]);
  scatter('amber-trace', [[8, 21], [36, 24], [15, 9], [31, 7]]);
  scatter('culture-bench', [[14, 33], [32, 33], [24, 3]]);
  scatter('red-moss', [[3, 26], [42, 26], [18, 26]]);
  scatter('sprung-cell-door', [[27, 26], [13, 7], [31, 25]]);
  for (const x of [10, 34]) enemy('c4-orderly', x, 24);
  for (const x of [18, 27]) enemy('c4-orderly', x, 9);
  for (const x of [20, 25]) enemy('c4-blink', x, 24);
}

export function clinic(): DistrictLayout {
  const plan = drawing(CLINIC, 46, 46);
  plan.area('sleep-floor', 'C4 Sleep Clinic', { x: 0, y: 0, width: 46, height: 46 }, { safe: false });
  ward(plan, 'registry', 'Admissions', [12, 32, 22, 10], true);
  ward(plan, 'pulse', '1 · Pulse', [3, 15, 12, 13]);
  ward(plan, 'voice', '2 · Voice', [13, 3, 20, 9]);
  ward(plan, 'sight', '3 · Sight', [31, 15, 12, 13]);
  ward(plan, 'bed-eight', 'Bed 08', [18, 16, 10, 12]);
  drawCorridors(plan);
  drawWards(plan);
  return plan.finish({
    name: 'C4 Sleep Clinic',
    subtitle: 'MCorp Somatics',
    anchors: { arrival: ADMISSIONS },
    recovery: { districtId: CENTRAL, anchor: 'recovery' },
    ambience: { darkness: 0.78, tint: '#af9dff', fog: '#170e2a', weather: [], haze: 0.7 },
  });
}
