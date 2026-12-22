import type { ModelBuilder, Paint } from '../kit/builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, byFacing, chamfered, decal, disc, hoop, hull, louvres, patch, pipe, slab, type Finish, type Outline, type Panel } from '../kit/hardware.ts';
import { BLUE, bolted, cuboid, DARK, floor, glint, GREY, LIFT, lit, moulded, of, outlined, pane, PLUM, quarter, ringAt, screen, skin, SOFT, south, STEEL, type Hue, type Neon, type Pair } from '../kit/scenery.ts';
import { rise, type Moving } from './kit.ts';

export function beacon(b: ModelBuilder, [x, y, z]: Point, neon: Neon, radius = 0.06): void {
  barrel(b, [x, y, z], [x, y + radius * 2.6, z], [[0, radius * 1.4, of('graphite')], [0.24, radius, lit(neon)], [0.78, radius, lit(neon)], [1, radius * 0.5, lit(neon)]], { sides: 6, end: lit(neon) });
}

export function aerial(b: ModelBuilder, [x, y, z]: Point, tall: number, neon: Neon = 'red', arms = 2): void {
  cuboid(b, [x, y, z], [0.18, 0.1, 0.18], 0.02, DARK);
  pipe(b, [[x, y + 0.08, z], [x, y + tall * 0.6, z], [x, y + tall, z]], { radius: [0.032, 0.022, 0.012], sides: 4, paint: of('steel') });
  for (let arm = 0; arm < arms; arm++) {
    const reach = 0.24 - arm * 0.06;
    slab(b, [x - reach, y + tall * (0.52 + arm * 0.17), z - 0.012], [x + reach, y + tall * (0.52 + arm * 0.17) + 0.024, z + 0.012], 0, of('steelLight'));
  }
  beacon(b, [x, y + tall - 0.02, z], neon, 0.036);
}

export function roofUnit(b: ModelBuilder, [x, y, z]: Point, [wide, tall, deep]: Point, look: Finish = SOFT): void {
  cuboid(b, [x, y, z], [wide, tall, deep], 0.04, look);
  const radius = Math.min(wide, deep) * 0.36;
  const crown = floor(x, y + tall, z);
  hoop(b, crown, [radius * 0.82, radius], 0.05, 10, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep') });
  disc(b, crown, radius * 0.84, 10, of('graphiteDeep'), LIFT);
  for (let blade = 0; blade < 3; blade++) {
    const angle = (blade / 3) * Math.PI * 2 + x;
    const at = (reach: number, swing: number): Pair => [Math.cos(angle + swing) * reach * radius, Math.sin(angle + swing) * reach * radius];
    decal(b, crown, [at(0.14, -0.7), at(0.76, -0.3), at(0.76, 0.3), at(0.14, 0.7)], of('graphiteLight'), LIFT * 2);
  }
  louvres(b, south(x, y + tall * 0.5, z + deep / 2), [0, 0], [wide * 0.74, tall * 0.6], 4, of('graphiteDeep'), LIFT);
}

export function tank(b: ModelBuilder, [x, y, z]: Point, radius: number, tall: number, band: Hue = 'hazard', body: Hue = 'enamelDeep'): void {
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) cuboid(b, [x + dx * radius * 0.66, y, z + dz * radius * 0.66], [0.06, tall * 0.24, 0.06], 0.01, STEEL);
  barrel(b, [x, y + tall * 0.2, z], [x, y + tall, z], [[0, radius, of(body)], [0.24, radius, of(band)], [0.34, radius, of(body)], [0.9, radius, of('enamel')], [1, radius * 0.55, of('enamel')]], { sides: 10, start: of('graphite'), end: of('enamelLight') });
}

export function stack(b: ModelBuilder, [x, y, z]: Point, radius: number, tall: number, look: Hue = 'steel'): void {
  barrel(b, [x, y, z], [x, y + tall, z], [[0, radius * 1.3, of('graphite')], [0.14, radius, of(look)], [0.74, radius, of(look)], [0.76, radius * 1.18, of('graphiteLight')], [1, radius * 1.18, of('graphiteLight')]], { sides: 8, end: of('graphiteDeep'), flat: true });
}

export function payPad(b: ModelBuilder, panel: Panel, at: Pair, size: Pair = [0.24, 0.3]): void {
  const pad = bolted(b, panel, at, size, 0.08, 0.02, DARK);
  glint(b, pad, [0, size[1] * 0.14], [size[0] * 0.68, size[1] * 0.42], 'green');
  patch(b, pad, [0, -size[1] * 0.26], [size[0] * 0.6, size[1] * 0.1], of('ink'), LIFT);
}

export function readout(b: ModelBuilder, panel: Panel, at: Pair, size: Pair, neon: Neon, seed: number): Panel {
  const frame = bolted(b, panel, at, [size[0] + 0.06, size[1] + 0.06], 0.05, 0.02, DARK);
  screen(b, frame, size, neon, seed);
  return frame;
}

export function lampPost(b: ModelBuilder, height: number, radius = 0.1): void {
  cuboid(b, [0, 0, 0], [radius * 5, 0.13, radius * 5], 0.045, DARK);
  hull(b, [ringAt(0, 0.13, 0, radius * 1.7), ringAt(0, 0.46, 0, radius * 1.35)], byFacing({ face: of('hazard'), top: of('hazard'), under: of('hazardDeep'), side: of('graphiteDeep') }));
  hull(b, [ringAt(0, 0.46, 0, radius), ringAt(0, height, 0, radius * 0.74)], byFacing(SOFT), [null, of('steel')]);
}

export function steam(moving: Moving, at: Point, reach = 0.9, size = 0.16): void {
  for (const [index, [dx, dz]] of [[0, 0], [0.07, 0.03], [-0.06, 0.05]].entries()) {
    moving([at[0] + dx!, at[1], at[2] + dz!], rise(reach, 0.42, index / 3), (b) => {
      const puff = pane('ink', 0.16);
      hull(b, [ringAt(0, -size * 0.6, 0, size * 0.55), ringAt(0, 0, 0, size), ringAt(0, size * 0.7, 0, size * 0.5)], () => puff, [puff, puff]);
    });
  }
}

export function boots(b: ModelBuilder, [x, y, z]: Point, hue: Hue = 'graphiteDeep'): void {
  for (const side of [-1, 1]) {
    slab(b, [x + side * 0.07 - 0.045, y, z - 0.09], [x + side * 0.07 + 0.045, y + 0.06, z + 0.11], 0.01, of(hue));
    slab(b, [x + side * 0.07 - 0.04, y + 0.05, z - 0.09], [x + side * 0.07 + 0.04, y + 0.2, z + 0.01], 0.01, of(hue));
  }
}

export function paper(b: ModelBuilder, panel: Panel, at: Pair, [wide, tall]: Pair, lines = 3, ink: Hue = 'graphite'): void {
  patch(b, panel, at, [wide, tall], of('cream'), LIFT);
  for (let line = 0; line < lines; line++) patch(b, panel, [at[0] - wide * 0.06, at[1] + tall * (0.3 - (line * 0.6) / Math.max(1, lines - 1))], [wide * (0.72 - (line % 2) * 0.2), tall * 0.07], of(ink), LIFT * 2);
}

export const plate = (b: ModelBuilder, panel: Panel, at: Pair, size: Pair, cut: number, paint: Paint, lift = LIFT): void => decal(b, panel, chamfered(at, size, cut), paint, lift);

export interface LatticeLook {
  readonly foot: number;
  readonly head: number;
  readonly base: number;
  readonly top: number;
  readonly bays: number;
  readonly leg?: number;
  readonly tone?: Hue;
  readonly brace?: Hue;
}

export function lattice(b: ModelBuilder, { foot, head, base, top, bays, leg = 0.06, tone = 'steel', brace = 'steelLight' }: LatticeLook): void {
  const reach = (y: number): number => foot + ((head - foot) * (y - base)) / (top - base);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) pipe(b, [[x * foot, base, z * foot], [x * head, top, z * head]], { radius: leg, sides: 4, paint: of(tone) });
  for (let bay = 0; bay < bays; bay++) {
    const [low, high] = [base + ((top - base) * bay) / bays, base + ((top - base) * (bay + 1)) / bays];
    const [near, far] = [reach(low), reach(high)];
    for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
      const point = (along: number, y: number, out: number): Point => [x * out + z * along, y, z * out + x * along];
      pipe(b, [point(-near, low, near), point(far, high, far)], { radius: leg * 0.42, sides: 3, paint: of(brace) });
      if (bay % 2 === 0) pipe(b, [point(near, low, near), point(-far, high, far)], { radius: leg * 0.42, sides: 3, paint: of(brace) });
      pipe(b, [point(-far, high, far), point(far, high, far)], { radius: leg * 0.5, sides: 3, paint: of(tone) });
    }
  }
}

const OCCUPANT: Outline = [[-0.24, 0], [0.24, 0], [0.23, 0.42], [0.09, 0.56], [0.11, 0.66], [0.06, 0.82], [-0.06, 0.82], [-0.11, 0.66], [-0.09, 0.56], [-0.23, 0.42]];

export const occupant = (b: ModelBuilder, panel: Panel, x: number, sill: number, lift = LIFT * 2): void => decal(b, panel, OCCUPANT.map(([u, v]): Pair => [x + u, sill + v]), of('graphiteDeep'), lift);

const RAIL = 0.95;

export function railing(b: ModelBuilder, [x0, x1]: Pair, y: number, z: number, look: Hue = 'hazard'): void {
  pipe(b, [[x0, y + RAIL, z], [x1, y + RAIL, z]], { radius: 0.024, sides: 4, paint: of(look) });
  pipe(b, [[x0, y + RAIL * 0.52, z], [x1, y + RAIL * 0.52, z]], { radius: 0.014, sides: 3, paint: of('steelLight') });
  const posts = Math.max(1, Math.round((x1 - x0) / 1.2));
  for (let post = 0; post <= posts; post++) {
    const x = x0 + ((x1 - x0) * post) / posts;
    slab(b, [x - 0.02, y, z - 0.02], [x + 0.02, y + RAIL, z + 0.02], 0, of('steel'));
  }
}

export function rungs(b: ModelBuilder, x: number, z: number, [from, to]: Pair, look: Hue = 'steelLight'): void {
  for (const side of [-1, 1]) slab(b, [x + side * 0.18 - 0.02, from, z - 0.02], [x + side * 0.18 + 0.02, to, z + 0.02], 0, of(look));
  for (let y = from + 0.24; y < to - 0.06; y += 0.28) slab(b, [x - 0.16, y, z - 0.014], [x + 0.16, y + 0.03, z + 0.014], 0, of('steelLight'));
}

export function pod(b: ModelBuilder, [x, y]: Pair, z: number, glow: Neon | null, seed: number): void {
  moulded(b, chamfered([x, y], [1.06, 1.06], 0.2), z, z + 0.34, 0.07, seed % 3 === 0 ? PLUM : seed % 3 === 1 ? GREY : BLUE);
  const face = south(x, y, z + 0.34);
  decal(b, face, chamfered([0, 0.05], [0.76, 0.62], 0.15), glow ? lit(glow) : of('glass'), LIFT);
  if (glow) {
    const bright: Neon = glow === 'dimWarm' ? 'warm' : glow === 'dimCyan' ? 'cyan' : 'pink';
    if (seed % 2 === 0) for (let slat = 0; slat < 3; slat++) patch(b, face, [0, 0.26 - slat * 0.1], [0.66 - (slat === 0 ? 0.16 : 0), 0.05], of('graphiteDeep'), LIFT * 2);
    else decal(b, face, [[-0.2, -0.2], [0.02, -0.2], [0.0, 0.02], [-0.05, 0.12], [-0.13, 0.12], [-0.18, 0.02]], of('graphiteDeep'), LIFT * 2);
    glint(b, face, [0.24, -0.14], [0.12, 0.06], bright, LIFT * 2);
  } else patch(b, face, [-0.14, 0.12], [0.2, 0.04], of('sheen'), LIFT * 2);
  outlined(b, face, [0, 0.05], [0.8, 0.66], 0.165, 0.05, of('graphiteDeep'), LIFT * 3);
  patch(b, face, [0, -0.4], [0.42, 0.045], of('graphiteDeep'), LIFT);
}

export function roller(b: ModelBuilder, panel: Panel, [wide, tall]: Pair, hue: Parameters<typeof skin>[1]): void {
  patch(b, quarter(panel), [0, 0], [tall, wide], skin('corrugated', hue, 1), LIFT);
  patch(b, panel, [0, -tall / 2 + 0.05], [wide, 0.1], of('graphiteDeep'), LIFT * 2);
}
