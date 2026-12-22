import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, byFacing, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, symbol, type Finish } from '../kit/hardware.ts';
import { bolted, cable, cuboid, DARK, east, ENAMEL, floor, glint, hatchTape, LIFT, lit, moulded, north, of, outlined, ringAt, run, screen, skin, slide, SOFT, south, west, type Neon } from '../kit/scenery.ts';
import { script } from '../kit/signage.ts';
import { blink, both, drift, prop, spin, wink, type PropDesign } from './kit.ts';
import { aerial, beacon, plate } from './parts.ts';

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

export const WORKS = { filterTower, rationScanner } as const satisfies Readonly<Record<string, PropDesign>>;
