import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, byFacing, chamfered, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, symbol, type Finish, type Outline } from '../kit/hardware.ts';
import { bolted, cable, cooler, cross, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, of, outlined, pane, ringAt, run, screen, skin, slide, SOFT, south, STEEL, under, west, type Neon, type Pair } from '../kit/scenery.ts';
import { script } from '../kit/signage.ts';
import { carcass, windowOf } from './housing.ts';
import { blink, both, diceOf, drift, prop, spin, wink, type PropDesign } from './kit.ts';
import { aerial, beacon, plate, roofUnit } from './parts.ts';
import { doorway } from './scale.ts';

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
  moving([0, roof + 1.66, 0.44], both(drift('x', 0.52, 0.45), drift('x', 0.05, 1.31)), (part) => {
    disc(part, south(0, 0, 0), 0.42, 14, lit('pink'), 0);
    disc(part, south(0, 0, 0), 0.24, 10, of('graphiteDeep'), LIFT);
    disc(part, south(0.09, 0.1, 0), 0.075, 6, lit('cold'), LIFT * 2);
  });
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
  moving([0, 1.84, -0.2], both(drift('x', 0.17, 0.7), drift('y', 0.06, 0.43), wink(0.9, 0.985, 0.12)), (part) => {
    disc(part, south(0, 0, 0), 0.34, 14, lit('red'), 0);
    disc(part, south(0, 0, 0), 0.2, 12, of('graphiteDeep'), LIFT * 2);
    disc(part, south(0, 0, 0), 0.08, 8, lit('cold'), LIFT * 3);
    disc(part, south(-0.13, 0.14, 0), 0.05, 6, lit('cold'), LIFT * 3);
  });
  moving([0, 1.36, 0.3], drift('y', 0.62, 1.2), (part) => {
    glint(part, south(0, 0, 0), [0, 0], [1.72, 0.04], 'red', 0);
    glint(part, north(0, 0, 0), [0, 0], [1.72, 0.04], 'red', 0);
  });
});

export const WORKS = { filterTower, sleepClinic, rationScanner } as const satisfies Readonly<Record<string, PropDesign>>;
