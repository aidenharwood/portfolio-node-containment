import type { ModelBuilder, Point } from '../builder.ts';
import { barrel, byFacing, chamfered, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, symbol, type Finish, type Outline, type Panel } from '../hardware.ts';
import { AMBER, bolted, cable, cooler, cross, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, of, outlined, pane, ringAt, run, RUST, screen, skin, slide, SOFT, south, STEEL, TEAL, under, west, type Hue, type Neon, type Pair } from '../scenery.ts';
import { mark, script } from '../signage.ts';
import { roller } from '../street.ts';
import { carcass, parapet, windowOf } from './housing.ts';
import { blink, diceOf, prop, spin, type PropDesign } from './kit.ts';
import { aerial, beacon, occupant, payPad, plate, readout, roofUnit, stack, steam, tank } from './parts.ts';
import { doorway, storeys } from './scale.ts';

function shopfront(b: ModelBuilder, [x0, x1]: Pair, y: number, z: number, tall: number, { trim, sign, size, neon, edge, look = DARK, at = 0, weight = size * 0.17 }: { readonly trim: Neon; readonly sign: string; readonly size: number; readonly neon: Neon; readonly edge: Neon; readonly look?: Finish; readonly at?: number; readonly weight?: number }): Panel {
  const [wide, middle] = [x1 - x0, (x0 + x1) / 2];
  const board = bolted(b, south(middle, y, z), [0, 0], [wide, tall], 0.3, 0.07, look);
  plate(b, board, [0, 0], [wide - 0.24, tall - 0.24], 0.1, of('glass'));
  outlined(b, board, [0, 0], [wide - 0.26, tall - 0.26], 0.1, 0.045, lit(edge), LIFT * 2);
  script(b, slide(board, at, 0), sign, { size, weight, lift: LIFT * 2 }, lit(neon));
  glint(b, south(middle, y - tall / 2 - 0.04, z + 0.2), [0, 0], [wide - 0.1, 0.07], trim);
  return board;
}

function organ(b: ModelBuilder, panel: Panel, [x, y]: Pair, neon: Neon, shape: Outline): void {
  const jar = slide(panel, x, y);
  plate(b, jar, [0, 0], [0.42, 0.56], 0.1, lit('dimGreen'), LIFT * 2);
  decal(b, jar, shape, lit(neon), LIFT * 3);
  patch(b, jar, [0, 0.32], [0.36, 0.08], of('steelLight'), LIFT * 3);
  patch(b, jar, [0, -0.35], [0.4, 0.1], of('graphiteDeep'), LIFT * 3);
  patch(b, jar, [0, -0.35], [0.22, 0.035], lit('amber'), LIFT * 4);
}

const HEART: Outline = [[0, -0.18], [0.13, -0.04], [0.14, 0.09], [0.06, 0.15], [0, 0.09], [-0.07, 0.15], [-0.14, 0.09], [-0.13, -0.04]];
const LUNG: Outline = [[-0.13, -0.16], [-0.02, -0.12], [0.02, -0.12], [0.13, -0.16], [0.13, 0.03], [0.05, 0.16], [-0.05, 0.16], [-0.13, 0.03]];
const EYE: Outline = [[-0.16, 0], [-0.06, -0.09], [0.06, -0.09], [0.16, 0], [0.06, 0.09], [-0.06, 0.09]];

export const medBay = prop((b, moving, variant) => {
  const dice = diceOf(variant + 5);
  const [right, back, front, top] = [2.86, -1.86, 1.46, 3.5];
  carcass(b, [-right, 0, back], [right, top, front], 0.12, skin('enamel', 'enamel', 0.8), 'enamelLight');
  const face = south(0, 0, front);
  bolted(b, face, [0, 0.17], [5.76, 0.34], 0.14, 0.04, DARK);
  patch(b, face, [0, 0.44], [5.5, 0.08], of('hazard'), LIFT);
  const bay = bolted(b, face, [-1.2, 1.36], [2.5, 2.56], 0.2, 0.07, SOFT);
  patch(b, bay, [0, -0.06], doorway(b, 2.14, 2.32), of('graphiteDeep'), LIFT);
  roller(b, slide(bay, 0, 0.46, LIFT), [2.1, 1.28], 'enamelDeep');
  patch(b, bay, [0, -0.7], [2.1, 1.0], lit('dimGreen'), LIFT * 2);
  for (const x of [-0.62, 0.1, 0.72]) decal(b, bay, [[x - 0.13, -1.06], [x + 0.13, -1.06], [x + 0.1, -0.74], [x + 0.16, -0.36], [x - 0.12, -0.36], [x - 0.09, -0.74]], of('graphiteDeep'), LIFT * 3);
  cross(b, slide(bay, 0, 0.36), [0, 0], 0.7, lit('green'), LIFT * 4);
  hatchTape(b, slide(bay, 0, -0.34), [0, 0], [2.1, 0.12]);
  for (const x of [-1.2, 1.2]) glint(b, slide(bay, x, -0.06), [0, 0], [0.05, 2.0], 'green');
  const shelf = bolted(b, face, [1.45, 1.52], [2.36, 1.5], 0.12, 0.05, DARK);
  patch(b, shelf, [0, 0.08], [2.16, 1.2], of('glass'), LIFT);
  ([['pink', HEART], ['violet', LUNG], ['cyan', EYE], ['pink', HEART]] as const).forEach(([neon, shape], index) => organ(b, slide(shelf, -0.78 + index * 0.52, 0.16), [0, 0], neon, shape));
  for (let slot = 0; slot < 4; slot++) patch(b, shelf, [-0.78 + slot * 0.52, -0.58], [0.34, 0.08], slot === 2 ? lit('red') : of('steel'), LIFT * 2);
  const counter = bolted(b, face, [1.45, 0.6], [2.3, 0.22], 0.34, 0.05, STEEL);
  script(b, counter, 'ON CREDIT', { size: 0.12, lift: LIFT }, of('graphiteDeep'));
  payPad(b, face, [0.14, 1.36], [0.26, 0.36]);
  cuboid(b, [0, 2.66, front + 0.16], [5.9, 0.18, 0.72], 0.05, DARK);
  patch(b, under(-1.2, 2.66, front + 0.26), [0, 0], [2.2, 0.14], lit('cold'), LIFT);
  patch(b, under(1.45, 2.66, front + 0.26), [0, 0], [2.2, 0.14], lit('green'), LIFT);
  const board = shopfront(b, [-2.94, 2.94], 3.4, front, 1.2, { trim: 'green', sign: 'MED', size: 0.78, neon: 'green', edge: 'dimGreen', at: 0.02 });
  cross(b, slide(board, -1.86, 0), [0, 0], 0.76, lit('green'), LIFT * 2);
  script(b, slide(board, 2.1, 0), '24H', { size: 0.26, lift: LIFT * 2 }, lit('cold'));
  outlined(b, slide(board, 2.1, 0), [0, 0], [0.94, 0.56], 0.08, 0.035, lit('pink'), LIFT * 2);
  for (const way of [1, -1] as const) {
    const wall = way === 1 ? east(right, 0, -0.2) : west(-right, 0, -0.2);
    patch(b, wall, [0, 2.2], [3.2, 0.16], lit('dimGreen'), LIFT);
    windowOf(b, wall, [way * -0.8, 1.5], [1.0, 0.7], dice, 'dimGreen');
    cooler(b, slide(wall, way * 0.7, 1.5), [1.0, 0.7], 0.2, ENAMEL);
    bolted(b, wall, [0, 0.17], [3.2, 0.34], 0.06, 0.03, DARK);
    run(b, [[way * (right + 0.08), 0.3, -1.5], [way * (right + 0.08), 3.3, -1.5]], 0.07, way > 0 ? 'crimson' : 'steel', 'graphiteLight');
  }
  const rear = north(0, 0, back);
  const service = bolted(b, rear, [1.5, 1.27], [1.2, 2.5], 0.06, 0.03, GREY);
  script(b, slide(service, 0, 0.5), 'RETURNS', { size: 0.16, lift: LIFT }, of('ink'));
  for (const x of [-1.6, -0.3]) cooler(b, slide(rear, x, 1.7), [1.1, 0.8], 0.18);
  louvres(b, rear, [-0.95, 2.8], [2.6, 0.5], 4, of('enamelDark'), LIFT);
  parapet(b, [-right - 0.05, back - 0.05], [right + 0.05, front + 0.05], top, 0.24);
  roofUnit(b, [-1.7, top, -0.6], [1.5, 0.66, 1.1], ENAMEL);
  roofUnit(b, [0.1, top, -0.8], [1.2, 0.54, 1.0], ENAMEL);
  run(b, [[-0.9, top + 0.36, -0.6], [0.1, top + 0.36, -0.2], [1.3, top + 0.36, -0.2], [1.3, top, -0.2]], 0.13, 'steel', 'graphiteLight');
  for (const x of [1.75, 2.3]) tank(b, [x, top, -1.2], 0.24, 0.96, 'crimson', 'enamel');
  aerial(b, [2.3, top, 0.4], 1.5, 'red', 2);
  moving([-1.2, 2.86, front + 0.36], blink(2.6), (part) => beacon(part, [0, 0, 0], 'red', 0.08));
  moving([1.45 - 0.78 + 0.02, 1.68, front + 0.12], (part, time, seed) => {
    part.scale.setScalar(1 + Math.max(0, Math.sin(time * 5 + seed)) * 0.16);
  }, (part) => decal(part, south(0, 0, 0), HEART, lit('pink'), LIFT * 4));
});

export const rigShop = prop((b, moving, variant) => {
  const dice = diceOf(variant + 9);
  const [right, back, front, top] = [2.86, -1.86, 1.46, 3.0];
  carcass(b, [-right, 0, back], [right, top, front], 0.1, skin('corrugated', 'rustLight', 1), 'rustDeep');
  const face = south(0, 0, front);
  bolted(b, face, [0, 0.17], [5.76, 0.34], 0.14, 0.04, DARK);
  const bay = bolted(b, face, [-0.5, 1.26], [3.3, 2.48], 0.22, 0.07, SOFT);
  patch(b, bay, [0, -0.02], doorway(b, 2.94, 2.3), of('graphiteDeep'), LIFT);
  patch(b, bay, [0, -0.36], [2.9, 1.44], lit('dimWarm'), LIFT * 2);
  roller(b, slide(bay, 0, 0.72, LIFT * 2), [2.94, 0.6], 'steelLight');
  for (const [x, wide, tall] of [[-1.1, 0.42, 0.9], [1.12, 0.4, 0.7]] as const) patch(b, bay, [x, -1.06 + tall / 2], [wide, tall], of('graphiteDeep'), LIFT * 3);
  for (let tool = 0; tool < 7; tool++) patch(b, bay, [-0.7 + tool * 0.22, 0.12], [0.05, 0.2 + (tool % 3) * 0.07], of('graphiteDeep'), LIFT * 3);
  patch(b, bay, [-0.04, 0.24], [1.66, 0.05], of('graphite'), LIFT * 3);
  decal(b, bay, [[-0.62, -1.06], [0.66, -1.06], [0.66, -0.8], [0.4, -0.72], [0.3, -0.42], [-0.2, -0.36], [-0.42, -0.7], [-0.62, -0.78]], of('graphiteDeep'), LIFT * 3);
  glint(b, bay, [0.08, -0.56], [0.2, 0.05], 'cyan', LIFT * 4);
  hatchTape(b, slide(bay, 0, -1.09), [0, 0], [2.94, 0.13]);
  const office = bolted(b, face, [2.05, 1.46], [1.3, 1.3], 0.12, 0.05, DARK);
  patch(b, office, [0, 0], [1.1, 1.1], lit('dimWarm'), LIFT);
  for (let slat = 0; slat < 4; slat++) patch(b, office, [0, 0.42 - slat * 0.13], [1.1, 0.07], of('graphite'), LIFT * 2);
  decal(b, office, [[-0.26, -0.55], [0.2, -0.55], [0.16, -0.3], [0.06, -0.14], [0.04, 0.06], [-0.12, 0.06], [-0.14, -0.14], [-0.24, -0.3]], of('graphiteDeep'), LIFT * 3);
  readout(b, slide(face, 2.05, 0.6), [0, 0], [0.7, 0.24], 'amber', 5);
  cuboid(b, [0, 2.44, front + 0.18], [5.9, 0.16, 0.78], 0.05, DARK);
  for (const x of [-1.4, 0.4]) patch(b, under(x, 2.44, front + 0.3), [0, 0], [1.4, 0.13], lit('warm'), LIFT);
  const board = shopfront(b, [-2.94, 1.6], 3.1, front, 1.1, { trim: 'orange', sign: 'RIG', size: 0.76, neon: 'orange', edge: 'dimWarm', at: -0.9 });
  mark(b, slide(board, 1.2, 0.06), 'directorate', { size: 0.5, weight: 0.1, lift: LIFT * 2 }, lit('dimCyan'));
  for (const [x, y, wide, tilt] of [[1.2, 0.2, 1.0, 0.12], [1.14, 0.0, 1.1, -0.1], [1.24, -0.18, 0.94, 0.08]] as const) decal(b, board, [[x - wide / 2, y - 0.1 - tilt * 0.4], [x + wide / 2, y - 0.09 + tilt * 0.4], [x + wide / 2, y + 0.1 + tilt * 0.4], [x - wide / 2, y + 0.09 - tilt * 0.4]], of('hazard'), LIFT * 3);
  for (const x of [0.86, 1.28, 1.5]) patch(b, board, [x, -0.36], [0.05, 0.2 + (x % 0.3)], of('hazard'), LIFT * 3);
  for (const [z, y] of [[1.0, 0.0], [1.0, 0.26], [0.4, 0.0]] as const) {
    barrel(b, [3.0, y + 0.02, z], [3.0, y + 0.26, z], [[0, 0.24, of('rubber')], [0.3, 0.29, of('rubber')], [0.7, 0.29, of('rubber')], [1, 0.24, of('rubber')]], { sides: 10, end: of('graphite') });
    disc(b, floor(3.0, y + 0.26, z), 0.13, 8, of('graphiteDeep'), LIFT);
  }
  const wallE = east(right, 0, -0.2);
  windowOf(b, wallE, [0.8, 1.6], [1.0, 0.7], dice, 'dimWarm');
  cooler(b, slide(wallE, -0.7, 1.9), [1.0, 0.7], 0.2, RUST);
  const wallW = west(-right, 0, -0.2);
  louvres(b, wallW, [-0.6, 1.8], [1.4, 0.8], 6, of('graphiteDeep'), LIFT);
  script(b, slide(wallW, 0.9, 1.8), 'BO', { size: 0.6, weight: 0.12, lift: LIFT }, of('hazard'));
  run(b, [[-right - 0.08, 0.3, -1.5], [-right - 0.08, 2.9, -1.5]], 0.07, 'steel', 'graphiteLight');
  const rear = north(0, 0, back);
  const service = bolted(b, rear, [1.6, 1.2], [1.2, 2.1], 0.06, 0.03, GREY);
  louvres(b, service, [0, -0.5], [0.8, 0.5], 4, of('graphiteDeep'), LIFT);
  cooler(b, slide(rear, -1.4, 1.6), [1.3, 0.9], 0.18, RUST);
  cuboid(b, [0.1, 0, back - 0.12], [1.0, 1.0, 0.3], 0.04, GREY);
  parapet(b, [-right - 0.05, back - 0.05], [right + 0.05, front + 0.05], top, 0.22, 'rustDeep');
  roofUnit(b, [-1.9, top, -0.7], [1.3, 0.56, 1.0]);
  stack(b, [-0.6, top, -1.1], 0.18, 1.0);
  stack(b, [-0.1, top, -1.1], 0.18, 1.3);
  const shoulder: Point = [2.1, top + 0.2, 0.3];
  cuboid(b, [shoulder[0], top, shoulder[2]], [0.8, 0.26, 0.8], 0.06, DARK);
  barrel(b, [shoulder[0], top + 0.24, shoulder[2]], [shoulder[0], top + 0.62, shoulder[2]], [[0, 0.32, of('hazard')], [0.6, 0.32, of('hazard')], [1, 0.22, of('hazardDeep')]], { sides: 8, end: of('graphite') });
  hull(b, [ringAt(shoulder[0], top + 0.56, shoulder[2], 0.18), ringAt(shoulder[0] - 0.12, top + 1.5, shoulder[2] + 0.1, 0.14)], byFacing(AMBER));
  barrel(b, [shoulder[0] - 0.12, top + 1.52, shoulder[2] - 0.12], [shoulder[0] - 0.12, top + 1.52, shoulder[2] + 0.34], [[0, 0.22, of('graphiteLight')], [1, 0.22, of('graphiteLight')]], { sides: 8, start: of('graphite'), end: of('steel') });
  glint(b, south(shoulder[0] - 0.12, top + 1.52, shoulder[2] + 0.34), [0, 0], [0.18, 0.06], 'cyan');
  moving([shoulder[0] - 0.12, top + 1.52, shoulder[2] + 0.12], (part, time, seed) => {
    part.rotation.z = 0.3 + Math.sin(time * 0.7 + seed) * 0.22;
  }, (part) => {
    hull(part, [ringAt(0, 0.12, 0, 0.13), ringAt(0, 0.8, 0, 0.1)], byFacing(AMBER), [null, of('graphite')]);
    barrel(part, [0, 0.78, 0], [0, 0.94, 0], [[0, 0.15, of('graphiteLight')], [1, 0.12, of('graphite')]], { sides: 8, end: of('graphite') });
    for (const [x, z, lean] of [[-0.09, 0.06, 0.3], [0, 0.1, 0.0], [0.09, 0.06, -0.3], [0.13, -0.05, -0.8]] as const) pipe(part, [[x, 0.92, z], [x - lean * 0.16, 1.1, z + 0.06], [x - lean * 0.04, 1.26, z + 0.02]], { radius: [0.04, 0.036, 0.022], sides: 4, paint: of('steelLight'), caps: of('steelLight') });
  });
  moving([1.2, 0.98, front + 0.24], blink(13, 0, 0.6), (part) => {
    for (const [x, y] of [[-1.7, -0.02], [-1.62, 0.06], [-1.76, 0.1]] as const) decal(part, south(x, y, 0), [[-0.05, 0], [0, -0.02], [0.05, 0], [0, 0.02]], lit('cold'), 0);
  });
});

export const filterTower = prop((b, moving) => {
  slab(b, [-2.46, 0, -2.46], [2.46, 0.24, 2.46], 0.08, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('grating', 'steelLight', 0.5), edge: of('graphiteLight') });
  const shell = (y: number, half: number): Point[] => [...ringAt(0, y, 0, half, half * 0.586)];
  const band = (y0: number, y1: number, half: number, look: Finish): void => hull(b, [shell(y0, half), shell(y1, half)], byFacing(look), [of('graphiteDeep'), of('graphiteLight')]);
  const glow = (y: number, half: number, neon: Neon): void => hull(b, [shell(y, half), shell(y + 0.08, half)], () => lit(neon));
  band(0.24, 0.8, 1.98, DARK);
  glow(0.62, 2.0, 'amber');
  hull(b, [shell(0.8, 1.72), shell(5.4, 1.72)], byFacing({ face: skin('enamel', 'enamelDark', 0.6), top: of('graphite'), under: of('graphite'), side: skin('enamel', 'graphiteLight', 0.6) }));
  for (const y of [1.0, 4.9]) band(y, y + 0.3, 1.86, SOFT);
  glow(1.34, 1.78, 'red');
  glow(4.74, 1.78, 'red');
  for (let rib = 0; rib < 8; rib++) {
    const angle = (rib / 8) * Math.PI * 2 + Math.PI / 8;
    b.at({ x: Math.cos(angle) * 1.78, z: Math.sin(angle) * 1.78, yaw: -angle }, () => cuboid(b, [0, 0.8, 0], [0.22, 4.7, 0.26], 0.04, rib % 2 ? SOFT : DARK));
  }
  band(5.4, 5.9, 1.98, DARK);
  hull(b, [shell(5.9, 1.86), shell(6.3, 1.7), shell(6.7, 1.1)], byFacing(SOFT), [null, of('graphite')]);
  glow(5.62, 2.0, 'amber');
  barrel(b, [0, 6.7, 0], [0, 7.2, 0], [[0, 0.7, of('steel')], [0.3, 0.7, of('steel')], [0.32, 0.5, of('graphiteLight')], [1, 0.42, of('graphite')]], { sides: 10, end: of('graphiteDeep') });
  const face = south(0, 2.9, 1.72);
  const window = bolted(b, face, [0, 0], [1.26, 1.9], 0.22, 0.08, DARK);
  plate(b, window, [0, 0.16], [0.98, 1.24], 0.16, of('steel'));
  outlined(b, window, [0, 0.16], [1.02, 1.28], 0.17, 0.07, of('hazard'), LIFT * 2);
  for (const [x, y] of [[-0.4, 0.7], [0.4, 0.7], [-0.4, -0.38], [0.4, -0.38]] as const) plate(b, window, [x, y], [0.09, 0.09], 0.027, of('steelLight'), LIFT * 3);
  const print = slide(window, 0.02, 0.2, 0);
  decal(b, print, [[-0.13, -0.24], [0.1, -0.26], [0.17, -0.06], [0.12, 0.06], [-0.13, 0.08], [-0.18, -0.06]], of('sheen'), LIFT * 3);
  for (const [x, y, lean, long] of [[-0.12, 0.06, -0.05, 0.24], [-0.04, 0.08, -0.01, 0.29], [0.04, 0.07, 0.02, 0.28], [0.11, 0.05, 0.06, 0.22], [0.17, -0.1, 0.13, 0.12]] as const) decal(b, print, [[x - 0.028, y], [x + 0.028, y], [x + lean + 0.024, y + long], [x + lean - 0.024, y + long]], of('sheen'), LIFT * 3);
  for (const x of [-0.08, 0.05]) patch(b, print, [x, -0.38], [0.02, 0.26], of('sheen'), LIFT * 3);
  script(b, slide(window, 0, -0.68), 'SERVICE', { size: 0.13, lift: LIFT }, lit('amber'));
  for (const [panel, neon] of [[east(1.72, 3.2, 0), 'red'], [west(-1.72, 3.2, 0), 'amber'], [north(0, 3.2, -1.72), 'red']] as const) {
    const plaque = bolted(b, panel, [0, 0], [1.14, 1.14], 0.08, 0.04, ENAMEL);
    symbol(b, plaque, 'trefoil', { cell: 0.062, lift: LIFT }, of('graphiteDeep'));
    glint(b, slide(panel, 0, -0.86), [0, 0], [1.0, 0.09], neon);
    script(b, slide(panel, 0, 1.0), 'M-FILTER', { size: 0.17, lift: LIFT }, of('ink'));
  }
  run(b, [[1.3, 0.5, 1.7], [2.16, 0.5, 1.9], [2.16, 3.6, 1.9], [1.96, 5.7, 1.6], [0.9, 6.5, 0.8]], 0.17, 'crimson', 'graphiteLight');
  run(b, [[-1.3, 0.5, 1.7], [-2.16, 0.5, 1.9], [-2.16, 2.3, 1.9], [-2.16, 2.3, 0.2], [-1.6, 2.3, 0.2]], 0.15, 'steel', 'graphiteLight');
  run(b, [[-1.4, 0.4, -1.8], [-2.2, 0.4, -1.8], [-2.2, 6.0, -1.8], [-1.0, 6.4, -0.8]], 0.19, 'steel', 'hazard');
  barrel(b, [-2.16, 1.5, 1.92], [-2.16, 1.5, 2.1], [[0, 0.26, of('hazard')], [1, 0.26, of('hazard')]], { sides: 8, end: of('hazardDeep') });
  slab(b, [1.5, 3.9, -2.2], [2.4, 4.0, 1.2], 0.01, { front: of('hazardDeep'), back: of('hazardDeep'), side: of('hazardDeep'), top: skin('grating', 'steelLight', 1), bottom: of('graphiteDeep') });
  pipe(b, [[2.36, 4.5, -2.16], [2.36, 4.5, 1.16]], { radius: 0.03, sides: 4, paint: of('hazard') });
  for (const z of [-2.1, -1.0, 0.1, 1.12]) slab(b, [2.34, 4.0, z - 0.02], [2.38, 4.5, z + 0.02], 0, of('hazardDeep'));
  for (const rail of [-0.16, 0.16]) pipe(b, [[2.2, 0.24, -1.4 + rail], [2.2, 4.5, -1.4 + rail]], { radius: 0.026, sides: 4, paint: of('steelLight') });
  for (let rung = 0; rung < 13; rung++) slab(b, [2.18, 0.5 + rung * 0.29, -1.56], [2.22, 0.54 + rung * 0.29, -1.24], 0, of('steelLight'));
  const gauge = bolted(b, south(-1.18, 2.0, 1.36), [0, 0], [0.5, 0.5], 0.3, 0.05, SOFT);
  disc(b, gauge, 0.2, 10, of('ink'), LIFT);
  ribbon(b, gauge, [[0, 0], [-0.13, -0.08]], 0.026, of('crimson'), { lift: LIFT * 2 });
  cuboid(b, [1.2, 0.24, 1.9], [0.8, 0.7, 0.5], 0.06, DARK);
  screen(b, south(1.2, 0.64, 2.15), [0.56, 0.36], 'red', 4);
  aerial(b, [0.0, 7.18, 0.0], 0.9, 'red', 1);
  for (const [index, angle] of [0.6, 2.2, 3.9, 5.4].entries()) moving([Math.cos(angle) * 1.5, 6.34, Math.sin(angle) * 1.5], blink(2.2, index * 1.6), (part) => beacon(part, [0, 0, 0], 'red', 0.09));
  moving([0, 7.0, 0], spin(1.3), (part) => {
    for (let blade = 0; blade < 4; blade++) part.at({ yaw: (blade * Math.PI) / 2 }, () => slab(part, [0.06, -0.04, -0.06], [0.66, 0.0, 0.06], 0.01, of(blade % 2 ? 'hazard' : 'steelLight')));
  });
});

export const uplinkTower = prop((b, moving, variant) => {
  const dice = diceOf(variant * 13 + 1);
  slab(b, [-2.46, 0, -2.46], [2.46, 0.3, 2.46], 0.08, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('concrete', 'enamelDark', 1), edge: of('graphiteLight') });
  const levels = storeys(b, 3.3, 2.8, 3);
  const top = levels.at(-1)! + 2.9;
  const roof = top + 0.46;
  carcass(b, [-2.0, 0.3, -2.0], [2.0, top, 2.0], 0.16, skin('concrete', 'blue', 0.5), 'blueDeep');
  for (const [x, z] of [[-2.06, -2.06], [2.06, -2.06], [2.06, 2.06], [-2.06, 2.06]] as const) {
    cuboid(b, [x, 0.3, z], [0.5, top + 0.1, 0.5], 0.08, DARK);
    for (const y of levels) cuboid(b, [x, y - 0.12, z], [0.6, 0.24, 0.6], 0.04, STEEL);
  }
  const sides = [south(0, 0, 2.0), east(2.0, 0, 0), north(0, 0, -2.0), west(-2.0, 0, 0)];
  sides.forEach((panel, side) => {
    const front = side === 0;
    for (const y of levels) {
      const [x, wide, panes] = front ? [0.72, 1.9, 2] : [0, 3.3, 3];
      const [sill, tall] = [y + 0.85, 1.4];
      const ribbonAt = slide(panel, x, sill + tall / 2);
      patch(b, ribbonAt, [0, 0], [wide, tall], of('glass'), LIFT);
      for (let window = 0; window < panes; window++) {
        const [at, glow, scene] = [(window - (panes - 1) / 2) * (wide / panes), dice(0, 1), dice(0, 1)];
        if (glow < 0.62) patch(b, ribbonAt, [at, 0], [wide / panes - 0.1, tall - 0.12], lit(glow < 0.34 ? 'dimCyan' : glow < 0.5 ? 'dimWarm' : 'cyan'), LIFT * 2);
        if (glow < 0.62 && scene < 0.35) occupant(b, ribbonAt, at + dice(-0.16, 0.16), -tall / 2 + 0.06, LIFT * 3);
        else if (scene < 0.7) for (let slat = 0; slat < 4; slat++) patch(b, ribbonAt, [at, tall / 2 - 0.12 - slat * 0.13], [wide / panes - 0.1, 0.05], of('graphiteDeep'), LIFT * 3);
      }
      bolted(b, panel, [x, sill - 0.1], [wide + 0.1, 0.14], 0.1, 0.03, DARK);
      if (!front) louvres(b, panel, [0, y + 0.32], [1.6, 0.36], 3, of('graphiteDeep'), LIFT);
    }
    if (!front) glint(b, slide(panel, side === 1 ? 1.7 : -1.7, (top + 0.6) / 2), [0, 0], [0.09, top - 2], 'green');
  });
  const board = bolted(b, south(-1.02, 7.2, 2.0), [0, 0], [1.24, 8.0], 0.34, 0.07, DARK);
  outlined(b, board, [0, 0], [1.08, 7.8], 0.12, 0.05, lit('cyan'));
  script(b, board, 'MCORP', { size: 0.92, weight: 0.15, stacked: true, lift: LIFT }, lit('cold'));
  const notice = bolted(b, south(0.2, 1.8, 2.0), [0, 0], [2.9, 1.3], 0.26, 0.06, DARK);
  patch(b, notice, [0, 0], [2.5, 1.0], lit('night'), LIFT);
  script(b, slide(notice, -0.56, 0.33), 'ALERTS', { size: 0.2, lift: LIFT * 2 }, lit('amber'));
  for (let line = 0; line < 4; line++) {
    patch(b, notice, [-1.06, 0.08 - line * 0.16], [0.14, 0.08], lit(line === 0 ? 'red' : 'cyan'), LIFT * 2);
    patch(b, notice, [0.1 - (line % 2) * 0.12, 0.08 - line * 0.16], [2.0 - (line % 2) * 0.24, 0.1], of('graphiteDeep'), LIFT * 2);
    patch(b, notice, [1.12 - (line % 2) * 0.24, 0.08 - line * 0.16], [0.08, 0.1], lit('cold'), LIFT * 2);
  }
  slab(b, [-2.4, top - 0.1, -2.4], [2.4, roof, 2.4], 0.1, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep'), edge: of('graphiteLight') });
  for (const panel of [south(0, top + 0.18, 2.4), east(2.4, top + 0.18, 0), north(0, top + 0.18, -2.4), west(-2.4, top + 0.18, 0)]) glint(b, panel, [0, 0], [4.4, 0.08], 'cyan');
  for (const [x, z, yaw] of [[-1.7, 1.9, 0], [1.7, 1.9, 0], [1.9, -1.7, Math.PI / 2], [-1.9, -1.7, -Math.PI / 2]] as const) b.at({ x, y: roof + 0.3, z, yaw }, () => {
    cuboid(b, [0, -0.32, -0.12], [0.2, 0.34, 0.2], 0.02, STEEL);
    hull(b, [ringAt(0, 0, 0, 0.12), ringAt(0, 0, 0, 0.3)].map((ring, index) => ring.map(([rx, , rz]): Point => [rx, rz, index === 0 ? -0.14 : 0.36])), byFacing(AMBER), [of('graphite'), of('graphiteDeep')]);
  });
  cuboid(b, [0, roof, 0], [1.5, 0.7, 1.5], 0.1, SOFT);
  hull(b, [ringAt(0, roof + 0.7, 0, 0.5), ringAt(0, roof + 1.44, 0, 0.3)], byFacing(DARK), [null, of('graphiteLight')]);
  aerial(b, [0, roof + 1.44, 0], 2.2, 'red', 4);
  aerial(b, [1.6, roof, -0.4], 1.4, 'red', 2);
  roofUnit(b, [-1.5, roof, -0.4], [0.9, 0.5, 1.0]);
  run(b, [[2.24, 0.3, 1.0], [2.24, top - 0.2, 1.0]], 0.1, 'steel', 'graphiteLight');
  run(b, [[2.24, 0.3, 0.76], [2.24, top - 0.2, 0.76]], 0.06, 'hazard', 'graphiteLight');
  const door = bolted(b, north(0, 1.6, -2.0), [0, 0], [1.6, 2.6], 0.1, 0.05, GREY);
  outlined(b, door, [0, -0.08], doorway(b, 1.4, 2.36), 0, 0.03, of('graphiteDeep'));
  mark(b, slide(door, 0, 0.5), 'directorate', { size: 0.4, weight: 0.09, lift: LIFT }, lit('cyan'));
  moving([1.0, roof + 1.14, 0.9], (part, time, seed) => {
    part.rotation.y = Math.sin(time * 0.24 + seed) * 1.1;
  }, (part) => {
    cuboid(part, [0, -1.14, 0], [0.24, 0.9, 0.24], 0.04, STEEL);
    const dish = panelAt([0, 0.0, 0.12], [0, 0.42, 1]);
    hoop(part, dish, [0, 0.72], 0.1, 12, { face: of('enamelLight'), outer: of('enamelDeep'), back: of('enamelDark') });
    disc(part, dish, 0.3, 10, of('enamel'), 0.12);
    pipe(part, [[0, 0.04, 0.2], [0, 0.26, 0.66]], { radius: 0.03, sides: 4, paint: of('steel') });
    disc(part, panelAt([0, 0.27, 0.68], [0, 0.42, 1]), 0.07, 6, lit('red'), 0);
  });
});

export const meridianWorks = prop((b, moving) => {
  const [right, back, front, top] = [3.2, -2.36, 1.7, 4.5];
  slab(b, [-3.46, 0, -2.46], [3.46, 0.2, 2.46], 0.07, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('tread', 'enamelDeep', 0.7), edge: of('graphiteLight') });
  hatchTape(b, floor(0, 0.2, 2.24), [0, 0], [4.2, 0.3]);
  carcass(b, [-right, 0.2, back], [right, top, front], 0.16, skin('concrete', 'enamelDark', 0.5), 'graphite');
  for (const side of [-1, 1]) {
    hull(b, ([[0.2, 1.0, 1.3], [0.9, 0.94, 1.2], [4.0, 0.72, 0.9], [4.7, 0.72, 0.9]] as const).map(([y, half, deep]) => chamfered([side * 2.5, front + 0.1], [half * 1.5, deep * 1.2], 0.16).map(([x, z]): Point => [x, y, z])), byFacing(ENAMEL), [null, of('enamelLight')]);
    const pillar = south(side * 2.5, 2.4, front + 0.66);
    const strip = bolted(b, pillar, [0, 0], [0.62, 3.0], 0.12, 0.05, DARK);
    glint(b, strip, [0, 0], [0.24, 2.6], 'red');
    for (const y of [-0.9, 0, 0.9]) bolted(b, strip, [0, y], [0.5, 0.12], 0.05, 0.02, STEEL);
    hatchTape(b, south(side * 2.5, 4.36, front + 0.65), [0, 0], [0.94, 0.3]);
  }
  slab(b, [-1.8, 0.2, front - 0.02], [1.8, 3.1, front + 0.2], 0.04, { front: skin('corrugated', 'steel', 0.6), side: of('graphite') });
  const gate = south(0, 1.66, front + 0.2);
  for (const side of [-1, 1]) {
    const leaf = bolted(b, gate, [side * 0.87, 0], doorway(b, 1.66, 2.7), 0.1, 0.05, GREY);
    louvres(b, leaf, [0, 0.96], [1.2, 0.42], 4, of('graphiteDeep'), LIFT);
    hatchTape(b, leaf, [0, -1.12], [1.5, 0.28]);
    for (const y of [-0.62, 0.52]) bolted(b, leaf, [side * 0.5, y], [0.34, 0.26], 0.1, 0.03, STEEL);
  }
  const lock = bolted(b, gate, [0, -0.06], [1.6, 1.0], 0.22, 0.07, DARK);
  outlined(b, lock, [0, 0], [1.42, 0.82], 0.1, 0.045, lit('dimWarm'));
  script(b, lock, 'W1', { size: 0.6, weight: 0.11, lift: LIFT }, lit('amber'));
  slab(b, [-2.1, 3.1, front], [2.1, 4.42, front + 0.7], 0.08, { front: of('crimson'), side: of('crimson'), top: of('graphiteLight'), bottom: of('graphiteDeep'), edge: of('graphite') });
  const fascia = south(0, 3.8, front + 0.7);
  plate(b, fascia, [0, 0], [3.9, 0.98], 0.12, of('glass'));
  script(b, fascia, 'MCORP', { size: 0.62, weight: 0.105, lift: LIFT * 2 }, lit('cold'));
  glint(b, slide(fascia, 0, -0.56), [0, 0], [4.0, 0.07], 'red');
  for (const x of [-1.2, 0, 1.2]) patch(b, under(x, 3.1, front + 0.42), [0, 0], [0.8, 0.16], lit('red'), LIFT);
  readout(b, slide(gate, 1.5, 0.4, 0.08), [0, 0], [0.3, 0.36], 'red', 3);
  for (const way of [1, -1] as const) {
    const wall = way === 1 ? east(right, 0, -0.4) : west(-right, 0, -0.4);
    for (let rib = 0; rib < 3; rib++) {
      const at = bolted(b, wall, [way * (-1.2 + rib * 1.1), 2.3], [0.5, 3.9], 0.26, 0.08, DARK);
      glint(b, at, [0, -0.4], [0.34, 0.12], 'red');
      patch(b, at, [0, 0.7], [0.2, 1.2], of('graphiteLight'), LIFT);
    }
    script(b, slide(wall, way * -0.66, 0.5), 'NO ENTRY', { size: 0.15, lift: LIFT }, of('ink'));
  }
  const rear = north(0, 0, back);
  louvres(b, rear, [0, 3.0], [4.6, 1.4], 8, of('graphiteDeep'), LIFT);
  for (const x of [-2.2, -1.5, 1.5, 2.2]) run(b, [[x, 0.3, back - 0.06], [x, 4.3, back - 0.06]], 0.14, x < 0 ? 'crimson' : 'steel', 'graphiteLight');
  parapet(b, [-right - 0.06, back - 0.06], [right + 0.06, front + 0.06], top, 0.28, 'enamelDark');
  roofUnit(b, [0.6, top, -0.9], [1.7, 0.7, 1.3]);
  for (let rib = 0; rib < 4; rib++) cuboid(b, [-1.7 + rib * 0.42, top, -0.7], [0.22, 0.3, 2.2], 0.04, STEEL);
  tank(b, [2.4, top, -1.6], 0.42, 1.1, 'crimson', 'enamel');
  aerial(b, [-2.5, top, -1.6], 2.0, 'red', 3);
  run(b, [[-0.3, top + 0.4, -0.9], [-0.9, top + 0.4, -1.8], [-2.4, top + 0.4, -1.9], [-2.4, top, -1.9]], 0.12, 'steel', 'hazard');
  for (const side of [-1, 1] as const) {
    cuboid(b, [side * 2.5, 4.7, front + 0.1], [0.84, 0.2, 0.84], 0.05, DARK);
    moving([side * 2.5, 5.16, front + 0.1], (part, time, seed) => {
      part.rotation.y = Math.sin(time * 0.5 + seed + side) * 0.7;
    }, (part) => {
      barrel(part, [0, -0.28, 0], [0, -0.06, 0], [[0, 0.3, of('steel')], [1, 0.26, of('steelLight')]], { sides: 8 });
      cuboid(part, [0, -0.08, 0], [0.6, 0.46, 0.66], 0.08, ENAMEL);
      cuboid(part, [side * 0.38, -0.02, -0.02], [0.18, 0.3, 0.44], 0.03, DARK);
      for (const x of [-0.13, 0.13]) barrel(part, [x, 0.12, 0.3], [x, 0.12, 0.96], [[0, 0.07, of('graphite')], [0.7, 0.05, of('graphiteLight')], [0.72, 0.075, of('graphite')], [1, 0.075, of('graphite')]], { sides: 6, end: of('graphiteDeep') });
      glint(part, south(0, 0.27, 0.33), [0, 0], [0.32, 0.07], 'red', 0.012);
    });
    moving([side * 2.5, 4.92, front + 0.52], blink(3.2, side), (part) => beacon(part, [0, 0, 0], 'red', 0.08));
  }
});

const EYE_FRAME: Outline = [[-1.5, 0], [-1.06, -0.36], [-0.5, -0.62], [0, -0.7], [0.5, -0.62], [1.06, -0.36], [1.5, 0], [1.06, 0.36], [0.5, 0.62], [0, 0.7], [-0.5, 0.62], [-1.06, 0.36]];

export const sleepClinic = prop((b, moving, variant) => {
  const dice = diceOf(variant + 21);
  const [right, back, front, top] = [3.86, -2.36, 1.9, 3.7];
  slab(b, [-3.96, 0, -2.46], [3.96, 0.2, 2.46], 0.06, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('tiles', 'enamelDeep', 0.7), edge: of('graphiteLight') });
  carcass(b, [-right, 0.2, back], [right, top, front], 0.14, skin('enamel', 'enamel', 0.7), 'enamelLight');
  const face = south(0, 0, front);
  bolted(b, face, [0, 0.38], [7.76, 0.36], 0.12, 0.04, DARK);
  for (const side of [-1, 1]) {
    const bank = bolted(b, face, [side * 2.6, 1.92], [2.3, 2.6], 0.16, 0.06, DARK);
    for (let row = 0; row < 4; row++) {
      const y = 0.9 - row * 0.6;
      const lamp: Neon = row === 1 && side > 0 ? 'pink' : 'green';
      patch(b, bank, [0, y], [2.06, 0.5], lit('dimGreen'), LIFT);
      patch(b, bank, [0, y - 0.19], [2.06, 0.1], of('cream'), LIFT * 2);
      patch(b, bank, [-0.78, y - 0.1], [0.3, 0.1], of('ink'), LIFT * 2);
      if (!(row === 3 && side < 0)) {
        decal(b, bank, [[-0.68, y - 0.14], [0.8, y - 0.14], [0.76, y - 0.04], [0.2, y + 0.04], [-0.3, y], [-0.46, y - 0.06]], of('enamelDark'), LIFT * 3);
        decal(b, bank, chamfered([-0.78, y], [0.2, 0.17], 0.05), of('graphite'), LIFT * 3);
      }
      ribbon(b, bank, [[0.42, y + 0.14], [0.58, y + 0.14], [0.64, y + 0.21], [0.7, y + 0.08], [0.76, y + 0.14], [0.92, y + 0.14]], 0.02, lit(lamp), { lift: LIFT * 3 });
      patch(b, bank, [0, y + 0.275], [2.1, 0.05], of('graphite'), LIFT * 4);
    }
  }
  const porch = bolted(b, face, [0, 1.66], [2.6, 2.9], 0.44, 0.1, DARK);
  patch(b, porch, [0, -0.2], doorway(b, 2.1, 2.3), lit('dimViolet'), LIFT);
  for (const side of [-1, 1]) {
    patch(b, porch, [side * 0.54, -0.2], [0.98, 2.24], pane('tint', 0.32), LIFT * 3);
    outlined(b, porch, [side * 0.54, -0.2], [1.0, 2.24], 0, 0.06, of('enamel'), LIFT * 4);
    patch(b, porch, [side * 0.13, -0.24], [0.045, 0.6], of('ink'), LIFT * 5);
    cross(b, slide(porch, side * 0.54, 0.3), [0, 0], 0.34, lit('violet'), LIFT * 5);
    glint(b, slide(porch, side * 1.17, -0.2), [0, 0], [0.09, 2.3], 'violet');
  }
  const lintel = bolted(b, slide(porch, 0, 1.6), [0, 0], [2.9, 0.86], 0.24, 0.07, SOFT);
  plate(b, lintel, [0, 0], [2.7, 0.66], 0.08, of('glass'));
  script(b, lintel, 'C4', { x: -0.7, size: 0.46, weight: 0.08, lift: LIFT * 2 }, lit('cold'));
  script(b, lintel, '8H LOTS', { x: 0.52, size: 0.18, lift: LIFT * 2 }, lit('green'));
  glint(b, slide(lintel, 0, -0.4), [0, 0], [2.8, 0.06], 'red');
  slab(b, [-3.98, top - 0.22, back - 0.1], [3.98, top + 0.3, front + 0.34], 0.08, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphite'), bottom: of('graphiteDeep'), edge: of('graphiteLight') });
  glint(b, south(0, top + 0.02, front + 0.34), [0, 0], [7.7, 0.07], 'violet');
  for (const side of [-1, 1]) patch(b, under(side * 2.6, top - 0.22, front + 0.2), [0, 0], [2.0, 0.14], lit('green'), LIFT);
  for (const way of [1, -1] as const) {
    const wall = way === 1 ? east(right, 0, -0.2) : west(-right, 0, -0.2);
    for (const x of [-1.2, 0.2]) windowOf(b, wall, [way * x, 2.1], [1.1, 0.9], dice, dice(0, 1) < 0.6 ? 'dimGreen' : null);
    cooler(b, slide(wall, way * 1.4, 2.1), [0.9, 0.7], 0.14, ENAMEL);
    glint(b, slide(wall, 0, 1.2), [0, 0], [3.8, 0.06], 'dimViolet');
    run(b, [[way * (right + 0.06), 0.3, -2.0], [way * (right + 0.06), 3.4, -2.0]], 0.08, 'steel', 'graphiteLight');
  }
  const rear = north(0, 0, back);
  for (const x of [-2.6, -1.2]) windowOf(b, rear, [x, 2.1], [1.1, 0.9], dice);
  const linen = bolted(b, rear, [1.8, 1.4], [1.6, 2.2], 0.08, 0.05, GREY);
  script(b, slide(linen, 0, 0.5), 'LINEN', { size: 0.24, lift: LIFT }, of('ink'));
  const roof = top + 0.3;
  cuboid(b, [0, roof, -0.2], [3.2, 0.5, 1.6], 0.08, SOFT);
  for (const x of [-1.1, 1.1]) {
    cuboid(b, [x, roof + 0.4, 0.2], [0.16, 0.9, 0.16], 0.03, STEEL);
    pipe(b, [[x, roof + 1.2, 0.16], [x, roof + 0.1, -1.0]], { radius: 0.04, sides: 4, paint: of('steelLight') });
  }
  const eye = south(0, roof + 1.66, 0.3);
  decal(b, slide(eye, 0, 0, 0.1), EYE_FRAME.map(([x, y]): Pair => [x * 1.06, y * 1.1]), of('graphiteDeep'), 0);
  hull(b, [-0.06, 0.1].map((z) => EYE_FRAME.map(([x, y]): Point => [x * 1.08, roof + 1.66 + y * 1.14, 0.3 + z])), byFacing(DARK), [of('graphite'), of('graphiteDeep')]);
  ribbon(b, slide(eye, 0, 0, 0.11), EYE_FRAME, 0.1, lit('green'), { closed: true, lift: LIFT });
  decal(b, slide(eye, 0, 0, 0.11), EYE_FRAME.map(([x, y]): Pair => [x * 0.86, y * 0.8]), lit('night'), LIFT);
  const plaque = bolted(b, south(0, roof + 0.4, 0.62), [0, 0], [2.7, 0.62], 0.16, 0.05, DARK);
  script(b, plaque, 'SLEEP', { size: 0.42, weight: 0.075, lift: LIFT }, lit('violet'));
  roofUnit(b, [-2.7, roof, -0.7], [1.5, 0.6, 1.2], ENAMEL);
  roofUnit(b, [2.7, roof, -0.7], [1.5, 0.6, 1.2], ENAMEL);
  for (const side of [-1, 1]) run(b, [[side * 1.94, roof + 0.3, -0.7], [side * 1.6, roof + 0.3, -0.7]], 0.12, 'steel');
  aerial(b, [3.3, roof, -1.8], 1.4, 'red', 2);
  moving([0, roof + 1.66, 0.44], (part, time, seed) => {
    part.position.x += Math.sin(time * 0.45 + seed) * 0.52 + Math.sin(time * 1.31) * 0.05;
  }, (part) => {
    disc(part, south(0, 0, 0), 0.42, 14, lit('pink'), 0);
    disc(part, south(0, 0, 0), 0.24, 10, of('graphiteDeep'), LIFT);
    disc(part, south(0.09, 0.1, 0), 0.075, 6, lit('cold'), LIFT * 2);
  });
});

export const coinWash = prop((b, moving) => {
  const [right, back, front, top] = [2.36, -1.36, 0.94, 2.96];
  slab(b, [-2.46, 0, -1.46], [2.46, 0.16, 1.4], 0.05, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('tiles', 'enamelDeep', 0.8), edge: of('graphiteLight') });
  hatchTape(b, south(0, 0.09, 1.4), [0, 0], [4.6, 0.12]);
  carcass(b, [-right, 0.16, back], [right, top, front], 0.08, skin('enamel', 'teal', 0.8), 'tealDeep');
  const face = south(0, 0, front);
  const machines = bolted(b, face, [-1.04, 1.44], [2.5, 2.46], 0.16, 0.05, ENAMEL);
  const drums: readonly { readonly at: Pair; readonly radius: number }[] = [{ at: [-0.4, -0.06], radius: 0.8 }, { at: [0.84, -0.5], radius: 0.38 }];
  for (const { at: [x, y], radius } of drums) {
    const door = slide(machines, x, y);
    disc(b, door, radius, 16, of('graphiteDeep'), LIFT);
    hoop(b, door, [radius * 0.84, radius], 0.14, 16, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep') });
    hoop(b, slide(door, 0, 0, 0.14), [radius * 0.87, radius * 0.95], LIFT, 16, { face: lit('cyan') });
    cuboid(b, [door.centre[0] + radius * 0.98, door.centre[1] - 0.12, door.centre[2] + 0.08], [0.14, 0.24, 0.16], 0.02, DARK);
    for (let light = 0; light < 3; light++) glint(b, slide(machines, x - 0.24 + light * 0.18, y + radius + 0.12), [0, 0], [0.1, 0.05], light === 1 ? 'pink' : 'cyan');
  }
  const frame = bolted(b, face, [0.84, 1.42], [1.14, 2.54], 0.16, 0.05, DARK);
  const [wide, tall] = doorway(b, 0.94, 2.3);
  const entry = slide(frame, 0, -0.06);
  patch(b, entry, [0, 0], [wide, tall], lit('dimCyan'), LIFT);
  occupant(b, entry, 0.1, -0.24);
  for (const y of [-0.28, 0.92]) patch(b, entry, [0, y], [wide, 0.07], of('graphite'), LIFT * 3);
  patch(b, entry, [-0.34, -0.1], [0.05, 0.6], of('steelLight'), LIFT * 3);
  glint(b, frame, [0, 1.17], [0.9, 0.05], 'pink');
  const panel = bolted(b, face, [1.88, 1.4], [0.78, 1.7], 0.16, 0.05, DARK);
  screen(b, slide(panel, 0, 0.5), [0.56, 0.42], 'cyan', 5);
  for (let key = 0; key < 3; key++) patch(b, panel, [0, 0.12 - key * 0.13], [0.5, 0.07], lit(key === 1 ? 'pink' : 'dimCyan'), LIFT);
  const coin = bolted(b, panel, [0, -0.44], [0.4, 0.34], 0.06, 0.02, AMBER);
  patch(b, coin, [0, 0.03], [0.04, 0.2], of('graphiteDeep'), LIFT);
  slab(b, [-2.5, 2.76, front - 0.1], [2.5, 2.92, front + 0.62], 0.04, { front: of('rose'), side: of('rose'), back: of('graphite'), top: of('rose'), bottom: of('graphiteDeep'), edge: of('rose') });
  glint(b, south(0, 2.84, front + 0.62), [0, 0], [4.9, 0.09], 'pink');
  patch(b, under(0, 2.76, front + 0.36), [0, 0], [4.2, 0.14], lit('cold'), LIFT);
  for (const x of [-2.3, 2.3]) pipe(b, [[x, 2.38, front + 0.02], [x, 2.78, front + 0.54]], { radius: 0.03, sides: 4, paint: of('steelLight') });
  const board = bolted(b, south(0.1, 3.5, front - 0.06), [0, 0], [3.4, 0.98], 0.26, 0.06, DARK);
  plate(b, board, [0, 0], [3.24, 0.82], 0.1, of('glass'));
  outlined(b, board, [0, 0], [3.2, 0.78], 0.1, 0.04, lit('pink'), LIFT * 2);
  script(b, board, 'WASH', { size: 0.58, weight: 0.1, lift: LIFT * 2 }, lit('cold'));
  for (const x of [-1.2, 1.4]) cuboid(b, [x, top, front - 0.2], [0.12, 0.7, 0.12], 0.02, STEEL);
  for (const way of [1, -1] as const) {
    const wall = way === 1 ? east(right, 0, -0.2) : west(-right, 0, -0.2);
    louvres(b, wall, [way * -0.4, 1.5], [1.0, 0.9], 6, of('tealDeep'), LIFT);
    script(b, slide(wall, way * 0.56, 1.5), 'LICE', { size: 0.2, lift: LIFT }, of('ink'));
    ribbon(b, slide(wall, way * 0.56, 1.5), [[-0.36, -0.22], [0.36, 0.22]], 0.05, of('crimson'), { lift: LIFT * 2 });
    glint(b, slide(wall, 0, 2.7), [0, 0], [2.0, 0.05], 'pink');
  }
  const rear = north(0, 0, back);
  const hatch = bolted(b, rear, [1.4, 1.42], [1.1, 2.5], 0.05, 0.03, GREY);
  louvres(b, hatch, [0, -0.4], [0.6, 0.4], 4, of('graphiteDeep'), LIFT);
  for (const x of [-1.6, -0.9, -0.2]) run(b, [[x, 0.2, back - 0.06], [x, top - 0.2, back - 0.06]], 0.09, x < -1 ? 'steel' : 'rose', 'graphiteLight');
  parapet(b, [-right - 0.04, back - 0.04], [right + 0.04, front], top, 0.16, 'tealDeep');
  stack(b, [-1.9, top, -0.8], 0.17, 0.9);
  stack(b, [2.0, top, -0.9], 0.17, 0.7);
  roofUnit(b, [0.4, top, -0.7], [1.3, 0.4, 0.8], TEAL);
  const coat = slide(machines, -0.4, -0.02, 0.05);
  drums.forEach(({ at: [x, y], radius }, index) => {
    moving([machines.centre[0] + x, machines.centre[1] + y, machines.centre[2] + 0.03], spin(index === 0 ? -2.2 : 2.7, 'z'), (part) => {
      const load: readonly (readonly [Hue, number, number])[] = [['rose', 0.2, 0.32], ['hazard', 1.7, 0.26], ['cream', 2.9, 0.3], ['tealLight', 4.1, 0.24], ['plumLight', 5.2, 0.28]];
      load.slice(index).forEach(([hue, angle, size]) => {
        const [cx, cy] = [Math.cos(angle) * radius * 0.52, Math.sin(angle) * radius * 0.52];
        decal(part, south(0, 0, 0), Array.from({ length: 5 }, (_, corner): Pair => [cx + Math.cos(angle + corner * 1.2566) * size * radius * (corner % 2 ? 0.8 : 1.1), cy + Math.sin(angle + corner * 1.2566) * size * radius * (corner % 2 ? 1.1 : 0.8)]), of(hue), LIFT * (1 + (hue.length % 2)));
      });
      for (let fin = 0; fin < 3; fin++) part.at({ roll: (fin / 3) * Math.PI * 2 }, () => slab(part, [radius * 0.68, -0.03, 0], [radius * 0.84, 0.03, 0.05], 0, of('steel')));
    });
  });
  moving([coat.centre[0], coat.centre[1], coat.centre[2]], (part, time, seed) => {
    part.position.y += Math.sin(time * 0.9 + seed) * 0.03;
  }, (part) => {
    const shape: Outline = [[-0.2, -0.42], [0.2, -0.42], [0.18, 0.1], [0.34, -0.12], [0.42, -0.04], [0.22, 0.32], [0.08, 0.38], [-0.08, 0.38], [-0.22, 0.32], [-0.42, -0.04], [-0.34, -0.12], [-0.18, 0.1]];
    const front0 = south(0, 0, 0);
    decal(part, front0, [[-0.2, -0.42], [0.2, -0.42], [0.18, 0.1], [0.2, 0.32], [0.08, 0.38], [-0.08, 0.38], [-0.2, 0.32], [-0.18, 0.1]], of('navy'), 0);
    for (const way of [1, -1]) decal(part, front0, way === 1 ? [shape[2]!, shape[3]!, shape[4]!, shape[5]!] : [shape[8]!, shape[9]!, shape[10]!, shape[11]!], of('navy'), 0);
    ribbon(part, front0, [[0, -0.42], [0, 0.2], [0.09, 0.36]], 0.024, of('graphiteDeep'), { lift: LIFT });
    patch(part, front0, [-0.1, 0.12], [0.07, 0.05], lit('cyan'), LIFT);
  });
  for (const { at: [x, y], radius } of drums) disc(b, slide(machines, x, y, 0.1), radius * 0.85, 16, pane('tint', 0.24));
  steam(moving, [-1.9, top + 0.9, -0.8], 0.9, 0.15);
});

export const rationScanner = prop((b, moving) => {
  const plinth = (y0: number, y1: number, half: number, look: Finish): void => hull(b, [ringAt(0, y0, 0, half, half * 0.586), ringAt(0, y1, 0, half, half * 0.586)], byFacing(look), [null, of('graphiteLight')]);
  plinth(0, 0.18, 1.46, DARK);
  hull(b, [ringAt(0, 0.18, 0, 1.3, 0.76), ringAt(0, 0.25, 0, 1.3, 0.76)], () => lit('red'));
  plinth(0.18, 0.34, 1.2, SOFT);
  hatchTape(b, floor(0, 0.34, 0.92), [0, 0], [1.1, 0.2]);
  for (const side of [-1, 1]) {
    moulded(b, [[side * 1.16 - 0.2, 0.34], [side * 1.16 + 0.2, 0.34], [side * 1.12 + 0.2, 2.3], [side * 0.86 + 0.16, 2.76], [side * 0.86 - 0.16, 2.76], [side * 1.12 - 0.2, 2.3]], -0.5, 0.06, 0.05, DARK);
    const strip = south(side * 1.14, 1.3, 0.06);
    glint(b, strip, [0, 0], [0.12, 1.5], 'red');
    hatchTape(b, south(side * 1.12, 2.24, 0.06), [0, 0], [0.32, 0.2]);
    run(b, [[side * 1.3, 0.3, -0.36], [side * 1.36, 1.6, -0.4], [side * 1.0, 2.7, -0.4]], 0.05, side > 0 ? 'hazard' : 'crimson', 'graphiteLight');
  }
  slab(b, [-1.0, 2.62, -0.52], [1.0, 3.0, 0.1], 0.07, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep') });
  script(b, south(0, 2.81, 0.1), 'LOOK', { size: 0.2, weight: 0.036, lift: LIFT }, lit('red'));
  const eye = south(0, 1.84, -0.06);
  hoop(b, slide(eye, 0, 0, -0.3), [0.62, 0.84], 0.34, 16, { face: of('steelLight'), outer: of('graphiteLight'), inner: of('graphiteDeep'), back: of('graphite') });
  hoop(b, slide(eye, 0, 0, 0.04), [0.66, 0.79], LIFT, 16, { face: lit('red') });
  disc(b, slide(eye, 0, 0, -0.24), 0.68, 16, of('graphiteDeep'));
  hoop(b, slide(eye, 0, 0, -0.24), [0.5, 0.56], 0.03, 14, { face: lit('dimPink') });
  disc(b, slide(north(0, 1.84, -0.36), 0, 0), 0.78, 14, of('graphite'), LIFT);
  louvres(b, north(0, 1.84, -0.37), [0, 0], [0.8, 0.7], 5, of('graphiteDeep'), LIFT * 2);
  cuboid(b, [0, 0.34, 0.5], [1.0, 0.5, 0.5], 0.05, DARK);
  const desk = bolted(b, panelAt([0, 0.9, 0.56], [0, 1, 0.5]), [0, 0], [1.1, 0.5], 0.08, 0.04, SOFT);
  plate(b, desk, [-0.16, 0], [0.56, 0.34], 0.05, of('glass'));
  script(b, slide(desk, -0.16, 0), 'ID', { size: 0.2, weight: 0.036, lift: LIFT * 2 }, lit('cold'));
  patch(b, desk, [0.34, 0.06], [0.22, 0.05], of('graphiteDeep'), LIFT);
  glint(b, desk, [0.34, -0.08], [0.18, 0.08], 'red');
  script(b, south(0, 0.6, 0.75), 'BLOCK 12', { size: 0.11, lift: LIFT }, lit('amber'));
  for (const x of [-0.7, 0.7]) beacon(b, [x, 3.0, -0.2], 'red', 0.07);
  cable(b, [-0.7, 3.0, -0.4], [0.7, 3.0, -0.4], -0.14, 0.03);
  moving([0, 1.84, -0.2], (part, time, seed) => {
    part.position.x += Math.sin(time * 0.7 + seed) * 0.17;
    part.position.y += Math.sin(time * 0.43 + seed * 2) * 0.06;
    part.scale.y = Math.sin(time * 0.9 + seed) > 0.985 ? 0.12 : 1;
  }, (part) => {
    disc(part, south(0, 0, 0), 0.34, 14, lit('red'), 0);
    disc(part, south(0, 0, 0), 0.2, 12, of('graphiteDeep'), LIFT * 2);
    disc(part, south(0, 0, 0), 0.08, 8, lit('cold'), LIFT * 3);
    disc(part, south(-0.13, 0.14, 0), 0.05, 6, lit('cold'), LIFT * 3);
  });
  moving([0, 1.36, 0.3], (part, time, seed) => {
    part.position.y += Math.sin(time * 1.2 + seed) * 0.62;
  }, (part) => {
    glint(part, south(0, 0, 0), [0, 0], [1.72, 0.04], 'red', 0);
    glint(part, north(0, 0, 0), [0, 0], [1.72, 0.04], 'red', 0);
  });
});

export const WORKS = { medBay, rigShop, filterTower, uplinkTower, meridianWorks, sleepClinic, coinWash, rationScanner } as const satisfies Readonly<Record<string, PropDesign>>;
