import { INTAKE, WORKS } from '../../packages/shared/src/content/meridian/places.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { drawing, type Drawing } from './drawing.ts';

function chamber({ paint, put, area }: Drawing, room: string, name: string, [x, y, width, height]: readonly [number, number, number, number], safe = false, multiCombat = false): void {
  paint(x - 1, y - 1, width + 2, height + 2, '#');
  paint(x, y, width, height, '.');
  area(room, name, { x, y, width, height }, { safe, multiCombat });
  put('w1-strip', x + 1, y + 1);
  put('w1-strip', x + width - 2, y + height - 2);
}

function drawServiceWalks({ paint, scatter }: Drawing): void {
  paint(8, 9, 3, 8, '=');
  paint(9, 9, 7, 3, '=');
  paint(40, 9, 3, 8, '=');
  paint(36, 9, 7, 3, '=');
  paint(8, 29, 3, 9, '=');
  paint(9, 35, 8, 3, '=');
  paint(40, 29, 3, 9, '=');
  paint(35, 35, 8, 3, '=');
  paint(24, 15, 4, 19, '=');
  for (const x of [21, 30]) {
    for (const y of [18, 23, 28]) paint(x, y, 1, 1, '.');
    scatter('w1-pylon', [[x, 18], [x, 23], [x, 28]]);
  }
}

function drawWetWell({ paint, put, scatter, enemy }: Drawing): void {
  for (const x of [18, 32]) {
    paint(x, 5, 2, 9, '~');
    paint(x, 9, 2, 3, '=');
  }
  paint(22, 8, 8, 1, '!');
  put('w1-case', 16, 6);
  put('w1-seal', 23, 4);
  scatter('vault-residue', [[21, 14], [30, 14], [35, 5]]);
  scatter('vault-bloom', [[17, 8], [34, 13], [20, 6]]);
  scatter('vault-trace', [[29, 5], [22, 12], [31, 12]]);
  enemy('night-hand', 16, 12);
  enemy('night-hand', 35, 12);
  enemy('night-foreman', 26, 11);
}

function drawGalleries({ put, scatter, enemy }: Drawing): void {
  put('w1-west', 6, 17);
  put('w1-east', 43, 17);
  scatter('w1-rack', [[12, 17], [38, 17]]);
  scatter('w1-case', [[4, 27], [47, 27]]);
  scatter('lock-gear', [[15, 19], [36, 20]]);
  scatter('directorate-salvage', [[4, 21], [15, 26], [47, 22]]);
  scatter('red-trace', [[13, 24], [37, 25], [46, 19]]);
  for (const y of [22, 26]) {
    enemy('night-hand', 9, y);
    enemy('night-hand', 42, y);
  }
}

export function stillwater(): DistrictLayout {
  const plan = drawing(WORKS, 52, 46);
  plan.area('reservoir', 'Reservoir', { x: 0, y: 0, width: 52, height: 46 }, { safe: false });
  chamber(plan, 'threshold', 'Intake', [16, 33, 20, 10], true);
  chamber(plan, 'west', 'Filter Gallery', [3, 16, 14, 14]);
  chamber(plan, 'east', 'Turbine Hall', [35, 16, 14, 14]);
  chamber(plan, 'vault', 'Wet Well', [15, 3, 22, 13], false, true);
  drawServiceWalks(plan);
  drawWetWell(plan);
  drawGalleries(plan);
  plan.paint(21, 37, 10, 2, '!');
  plan.put('w1-exit', 24, 40, 'north');
  plan.put('w1-locker', 32, 35);
  plan.person('agent-sol', 22, 35);
  return plan.finish({
    name: 'Stillwater Works',
    subtitle: 'MCorp Water · W1',
    anchors: { arrival: INTAKE },
    ambience: { darkness: 0.76, tint: '#5194c2', fog: '#101633', weather: [], haze: 0.85 },
  });
}
