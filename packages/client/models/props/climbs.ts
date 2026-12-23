import { STOREY_STEPS } from '@containment/shared';
import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder, Paint } from '../kit/builder.ts';
import { decal, louvres, patch, pipe, slab, slabLook } from '../kit/hardware.ts';
import { AMBER, bolted, chevronRow, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, north, of, pane, skin, SOFT, south, STEEL, under, west, type Neon, type Pair } from '../kit/scenery.ts';
import { prop, pump, type Moving, type PropDesign } from './kit.ts';
import { doorway } from './scale.ts';
import { mark, script } from '../kit/signage.ts';

const STOREY = STOREY_STEPS / 2;
const HALF = STOREY / 2;
const STEPS = 8;
const FRONT = 1.5;
const TURN = -0.5;
const BACK = -1.5;
const EDGE = 0.98;
const SPINE = 0.04;
const THICK = 0.2;
const RAIL = 0.95;
const FLAT = { flat: true } as const;

const flat = (paint: Paint): Paint => ({ ...paint, ...FLAT });

interface Flight {
  readonly x: Pair;
  readonly from: Pair;
  readonly to: Pair;
}

const upFlight = (base: number): Flight => ({ x: [-EDGE, -SPINE], from: [FRONT, base], to: [TURN, base + HALF] });
const overFlight = (base: number): Flight => ({ x: [SPINE, EDGE], from: [TURN, base + HALF], to: [FRONT, base + STOREY] });

function facingQuad(b: ModelBuilder, corners: readonly [Point, Point, Point, Point], outward: boolean, paint: Paint): void {
  const [p, q, r, s] = corners;
  if (outward) b.quad(p, q, r, s, flat(paint));
  else b.quad(q, p, s, r, flat(paint));
}

function treads(b: ModelBuilder, { x: [x0, x1], from: [z0, y0], to: [z1, y1] }: Flight, neon: Neon): void {
  const [run, rise] = [(z1 - z0) / STEPS, (y1 - y0) / STEPS];
  const uphill = run > 0;
  for (let step = 0; step < STEPS; step++) {
    const [z, y] = [z0 + run * step, y0 + rise * step];
    b.lined(of('graphite', FLAT), () => {
      facingQuad(b, [[x0, y, z], [x1, y, z], [x1, y + rise, z], [x0, y + rise, z]], !uphill, of('graphiteLight'));
      facingQuad(b, [[x0, y + rise, z], [x1, y + rise, z], [x1, y + rise, z + run], [x0, y + rise, z + run]], !uphill, step === STEPS - 1 || step === 0 ? of('hazard') : skin('tread', 'white'));
    });
    glint(b, uphill ? north((x0 + x1) / 2, y + rise - 0.03, z) : south((x0 + x1) / 2, y + rise - 0.03, z), [0, 0], [x1 - x0 - 0.16, 0.022], neon);
  }
}

function incline(b: ModelBuilder, x: number, [z0, y0]: Pair, [z1, y1]: Pair, half: number, paints: { readonly side: Paint; readonly top?: Paint; readonly bottom?: Paint }): void {
  const [a, c] = z0 < z1 ? [[z0, y0], [z1, y1]] as const : [[z1, y1], [z0, y0]] as const;
  const wide = 0.028;
  facingQuad(b, [[x + wide, a[1] - half, a[0]], [x + wide, c[1] - half, c[0]], [x + wide, c[1] + half, c[0]], [x + wide, a[1] + half, a[0]]], false, paints.side);
  facingQuad(b, [[x - wide, a[1] - half, a[0]], [x - wide, c[1] - half, c[0]], [x - wide, c[1] + half, c[0]], [x - wide, a[1] + half, a[0]]], true, paints.side);
  if (paints.top) b.quad([x - wide, c[1] + half, c[0]], [x + wide, c[1] + half, c[0]], [x + wide, a[1] + half, a[0]], [x - wide, a[1] + half, a[0]], flat(paints.top));
  if (paints.bottom) b.quad([x - wide, a[1] - half, a[0]], [x + wide, a[1] - half, a[0]], [x + wide, c[1] - half, c[0]], [x - wide, c[1] - half, c[0]], flat(paints.bottom));
}

function banister(b: ModelBuilder, x: number, { from: [z0, y0], to: [z1, y1] }: Flight, neon: Neon): void {
  const at = (height: number): readonly [Pair, Pair] => [[z0, y0 + height], [z1, y1 + height]];
  incline(b, x, ...at(RAIL), 0.035, { side: of('steelLight'), top: of('white'), bottom: of('steel') });
  incline(b, x, ...at(RAIL - 0.07), 0.014, { side: lit(neon) });
  incline(b, x, ...at(0.12), 0.09, { side: of('graphiteLight'), top: of('steel') });
  for (const [side, outward] of [[0.01, false], [-0.01, true]] as const) {
    const [[za, ya], [zb, yb]] = z0 < z1 ? [[z0, y0], [z1, y1]] as const : [[z1, y1], [z0, y0]] as const;
    facingQuad(b, [[x + side, ya + 0.2, za], [x + side, yb + 0.2, zb], [x + side, yb + RAIL - 0.09, zb], [x + side, ya + RAIL - 0.09, za]], outward, pane('tint', 0.24));
  }
  for (const [z, y] of [[z0, y0], [z1, y1]] as const) slab(b, [x - 0.035, y, z - 0.035], [x + 0.035, y + RAIL + 0.03, z + 0.035], 0, slabLook(DARK, { bottom: null }));
}

function levelRail(b: ModelBuilder, from: Pair, to: Pair, y: number, neon: Neon): void {
  const along = Math.hypot(to[0] - from[0], to[1] - from[1]);
  b.at({ x: (from[0] + to[0]) / 2, y, z: (from[1] + to[1]) / 2, yaw: from[1] === to[1] ? 0 : Math.PI / 2 }, () => {
    const half = along / 2;
    slab(b, [-half, RAIL - 0.035, -0.03], [half, RAIL + 0.035, 0.03], 0, slabLook(STEEL));
    slab(b, [-half, 0, -0.03], [half, 0.12, 0.03], 0, slabLook(DARK, { bottom: null }));
    for (const x of [-half, half]) slab(b, [x - 0.035, 0, -0.035], [x + 0.035, RAIL + 0.03, 0.035], 0, slabLook(DARK, { bottom: null }));
    for (const face of [south(0, 0, 0.004), north(0, 0, -0.004)]) {
      patch(b, face, [0, 0.52], [along, 0.78], pane('tint', 0.24));
      glint(b, face, [0, RAIL - 0.055], [along, 0.026], neon, 0.03);
    }
  });
}

function underside(b: ModelBuilder, { x: [x0, x1], from: [z0, y0], to: [z1, y1] }: Flight, paint: Paint): void {
  const [low, high] = z0 < z1 ? [[z0, y0 - THICK], [z1, y1 - THICK]] as const : [[z1, y1 - THICK], [z0, y0 - THICK]] as const;
  b.quad([x0, low[1], low[0]], [x1, low[1], low[0]], [x1, high[1], high[0]], [x0, high[1], high[0]], flat(paint));
}

function landing(b: ModelBuilder, y: number, x: Pair = [-1, 1]): void {
  slab(b, [x[0], y - THICK, BACK], [x[1], y, TURN], 0, { front: of('steel'), back: of('graphite'), side: of('graphite'), top: skin('tread', 'enamelLight'), bottom: of('graphite') });
}

function flightUp(b: ModelBuilder, base: number, neon: Neon): void {
  const [first, second] = [upFlight(base), overFlight(base)];
  treads(b, first, neon);
  treads(b, second, neon);
  underside(b, second, of('graphiteLight'));
  landing(b, base + HALF);
  b.quad([-SPINE, base, FRONT], [-SPINE, base, TURN], [-SPINE, base + HALF, TURN], [-SPINE, base + HALF, TURN], flat(of('graphite')));
  b.quad([-EDGE, base, TURN], [-EDGE, base, FRONT], [-EDGE, base + HALF, TURN], [-EDGE, base + HALF, TURN], flat(of('enamelDark')));
  b.quad([-SPINE, base, TURN], [-EDGE, base, TURN], [-EDGE, base + HALF - THICK, TURN], [-SPINE, base + HALF - THICK, TURN], flat(of('graphite')));
  banister(b, -EDGE, first, neon);
  banister(b, 0, first, neon);
  banister(b, EDGE, second, neon);
  incline(b, SPINE, [TURN, base + HALF + 0.02], [FRONT, base + STOREY + 0.02], 0.14, { side: of('graphiteLight'), top: of('steel'), bottom: of('graphite') });
  incline(b, EDGE, [TURN, base + HALF - 0.06], [FRONT, base + STOREY - 0.06], 0.14, { side: of('graphiteLight'), bottom: of('graphite') });
  levelRail(b, [-EDGE, BACK + 0.04], [EDGE, BACK + 0.04], base + HALF, neon);
}

const upSign = (b: ModelBuilder, moving: Moving, x: number): void => {
  slab(b, [x - 0.17, 1.2, FRONT - 0.1], [x + 0.17, 1.72, FRONT - 0.03], 0.03, slabLook(ENAMEL));
  patch(b, south(x, 1.46, FRONT - 0.03), [0, 0], [0.27, 0.43], of('graphiteDeep'), LIFT);
  moving([x, 1.46, FRONT - 0.01], pump('y', 0.05, 1.4), (part) => {
    mark(part, { ...south(0, 0, 0), right: [0, 1, 0], up: [-1, 0, 0] }, 'arrow', { size: 0.24, weight: 0.05, lift: LIFT }, lit('cyan'));
  });
};

function nook(b: ModelBuilder): void {
  const wall = south((SPINE + EDGE) / 2, 0.66, TURN + 0.01);
  b.quad([SPINE, 0, TURN], [EDGE, 0, TURN], [EDGE, HALF - THICK, TURN], [SPINE, HALF - THICK, TURN], flat(of('graphite')));
  b.quad([SPINE, 0, FRONT], [EDGE, 0, FRONT], [EDGE, 0, TURN], [SPINE, 0, TURN], flat(of('graphiteDeep')));
  const box = bolted(b, wall, [-0.12, 0.08], [0.5, 0.62], 0.1, 0.03, GREY);
  hatchTape(b, box, [0, -0.2], [0.42, 0.1]);
  mark(b, box, 'bolt', { y: 0.08, size: 0.2, weight: 0.04, lift: LIFT }, of('hazard'));
  louvres(b, wall, [0.32, 0.1], [0.18, 0.5], 4, of('graphiteDeep'), LIFT);
  pipe(b, [[EDGE - 0.08, 0, TURN + 0.1], [EDGE - 0.08, 1.24, TURN + 0.1]], { radius: 0.05, sides: 5, paint: of('steel') });
  slab(b, [0.2, 0, 0.1], [0.72, 0.42, 0.66], 0.04, slabLook(AMBER, { bottom: null }));
  patch(b, south(0.46, 0.21, 0.66), [0, 0], [0.34, 0.2], of('graphiteDeep'), LIFT);
  slab(b, [0.3, 0.42, 0.18], [0.66, 0.72, 0.54], 0.03, slabLook(ENAMEL, { bottom: null }));
}

function shaft(b: ModelBuilder, [x0, x1]: Pair, front: number): void {
  const [top, low, dim, deep] = [-0.24, -STOREY, flat(of('steel')), flat(of('graphite'))];
  const wall = (p: Point, q: Point): void => {
    b.quad([p[0], low, p[2]], [q[0], low, q[2]], [q[0], top, q[2]], [p[0], top, p[2]], deep);
    b.quad([p[0], top, p[2]], [q[0], top, q[2]], [q[0], 0, q[2]], [p[0], 0, p[2]], dim);
  };
  wall([x0, 0, front], [x0, 0, BACK]);
  wall([x0, 0, BACK], [x1, 0, BACK]);
  wall([x1, 0, BACK], [x1, 0, front]);
  wall([x1, 0, front], [x0, 0, front]);
}

function flightDown(b: ModelBuilder): void {
  const [lower, upper] = [upFlight(-STOREY), overFlight(-STOREY)];
  treads(b, upper, 'amber');
  treads(b, lower, 'amber');
  landing(b, -HALF);
  const lamp = south(0.5, -0.62, BACK + 0.02);
  patch(b, lamp, [0, 0], [0.7, 0.16], of('graphiteLight'), LIFT);
  glint(b, lamp, [0, 0], [0.6, 0.05], 'warm', LIFT * 2);
  chevronRow(b, south(-0.5, -0.8, BACK + 0.02), [0, 0], 3, [0.16, 0.24], of('hazard'));
  hatchTape(b, floor(0.51, 0.004, FRONT - 0.05), [0, 0], [0.92, 0.09]);
}

const sheathe = (b: ModelBuilder): void => {
  b.quad([-1, 0.002, FRONT], [0, 0.002, FRONT], [0, 0.002, TURN], [-1, 0.002, TURN], flat(of('graphite')));
  b.quad([0, -STOREY, FRONT], [0, -STOREY, TURN], [0, 0, TURN], [0, 0, FRONT], flat(of('graphiteDeep')));
  b.quad([0, -THICK, TURN], [-1, -THICK, TURN], [-1, 0, TURN], [0, 0, TURN], flat(of('steel')));
};

const stairsUp = prop((b, moving) => {
  flightUp(b, 0, 'cyan');
  b.quad([-1, 0, BACK], [-1, 0, TURN], [-1, HALF - THICK, TURN], [-1, HALF - THICK, BACK], flat(of('enamelDark')));
  b.quad([1, 0, TURN], [1, 0, BACK], [1, HALF - THICK, BACK], [1, HALF - THICK, TURN], flat(of('enamelDark')));
  for (const side of [-1, 1]) louvres(b, side < 0 ? west(-1, 0.6, -1) : east(1, 0.6, -1), [0, 0], [0.6, 0.5], 4, of('graphiteDeep'), LIFT);
  b.quad([1, 0, BACK], [-1, 0, BACK], [-1, HALF - THICK, BACK], [1, HALF - THICK, BACK], flat(of('graphite')));
  nook(b);
  upSign(b, moving, 0);
});

const stairs = prop((b, moving) => {
  shaft(b, [-1, 1], FRONT);
  flightDown(b);
  sheathe(b);
  flightUp(b, 0, 'cyan');
  upSign(b, moving, 0);
});

const stairsDown = prop((b) => {
  shaft(b, [-1, 1], FRONT);
  flightDown(b);
  levelRail(b, [-0.97, FRONT - 0.04], [-0.02, FRONT - 0.04], 0, 'amber');
  levelRail(b, [-0.97, BACK + 0.04], [0.97, BACK + 0.04], 0, 'amber');
  for (const x of [-0.97, 0.97]) levelRail(b, [x, BACK + 0.04], [x, FRONT - 0.04], 0, 'amber');
  banister(b, 0, overFlight(-STOREY), 'amber');
});

const HATCH = 0.4;

function hatchway(b: ModelBuilder, y: number, neon: Neon): void {
  for (const [min, max] of [[[-0.5, -0.5], [0.5, -HATCH]], [[-0.5, HATCH], [0.5, 0.5]], [[-0.5, -HATCH], [-HATCH, HATCH]], [[HATCH, -HATCH], [0.5, HATCH]]] as const) {
    slab(b, [min[0], y - 0.1, min[1]], [max[0], y + 0.02, max[1]], 0, slabLook(STEEL));
  }
  for (const side of [-1, 1]) {
    glint(b, floor(side * 0.45, y + 0.02, 0), [0, 0], [0.04, 0.72], neon);
    hatchTape(b, floor(0, y + 0.02, side * 0.45), [0, 0], [0.8, 0.07]);
  }
}

function ladderRun(b: ModelBuilder, from: number, to: number, neon: Neon): void {
  const z = -0.33;
  for (const x of [-0.24, 0.24]) {
    slab(b, [x - 0.03, from, z - 0.035], [x + 0.03, to, z + 0.035], 0, slabLook(SOFT, { bottom: null }));
    glint(b, south(x, (from + to) / 2, z + 0.035), [0, 0], [0.018, to - from], neon);
  }
  for (let y = from + 0.26; y < to - 0.05; y += 0.3) slab(b, [-0.22, y, z - 0.018], [0.22, y + 0.036, z + 0.018], 0, slabLook(STEEL, { side: null }));
}

const ladderWell = (b: ModelBuilder): void => {
  hatchway(b, 0, 'amber');
  for (const [p, q] of [[[-HATCH, HATCH], [-HATCH, -HATCH]], [[-HATCH, -HATCH], [HATCH, -HATCH]], [[HATCH, -HATCH], [HATCH, HATCH]], [[HATCH, HATCH], [-HATCH, HATCH]]] as const) {
    b.quad([p[0], -STOREY, p[1]], [q[0], -STOREY, q[1]], [q[0], -0.1, q[1]], [p[0], -0.1, p[1]], flat(of('graphiteDeep')));
  }
};

const ladderUp = prop((b) => {
  slab(b, [-0.36, 0, -0.5], [0.36, 0.1, 0.1], 0.02, slabLook(DARK, { bottom: null }));
  ladderRun(b, 0.1, STOREY, 'cyan');
  for (const y of [0.9, 1.9, 2.7]) slab(b, [-0.3, y, -0.5], [0.3, y + 0.06, -0.36], 0, slabLook(DARK));
  hatchway(b, STOREY - 0.02, 'cyan');
});

const ladder = prop((b) => {
  ladderWell(b);
  ladderRun(b, -STOREY, STOREY, 'cyan');
  hatchway(b, STOREY - 0.02, 'cyan');
});

const ladderDown = prop((b) => {
  ladderWell(b);
  ladderRun(b, -STOREY, 1.05, 'amber');
  for (const x of [-0.44, 0.44]) {
    pipe(b, [[x, 0, -0.42], [x, 1, -0.42], [x, 1, 0.3], [x, 0, 0.3]], { radius: 0.025, sides: 4, paint: of('hazard') });
    pipe(b, [[x, 0.52, -0.42], [x, 0.52, 0.3]], { radius: 0.016, sides: 4, paint: of('steelLight') });
  }
});

const liftCabin = prop((b, moving) => {
  slab(b, [-0.98, 0, -0.98], [0.98, 0.12, 0.98], 0.03, slabLook(DARK, { bottom: null, top: skin('tread', 'enamelDark') }));
  slab(b, [-0.98, 0.12, -0.98], [0.98, 2.7, -0.9], 0, slabLook(SOFT));
  for (const side of [-1, 1]) {
    const face = side < 0 ? west(-0.96, 1.4, 0) : east(0.96, 1.4, 0);
    slab(b, [Math.min(side * 0.98, side * 0.9), 0.12, -0.98], [Math.max(side * 0.98, side * 0.9), 0.62, 0.86], 0, slabLook(GREY));
    for (const back of [face, { ...face, out: [-face.out[0], 0, 0] as Point, right: [0, 0, side] as Point }]) patch(b, back, [0, 0.2], [1.7, 1.9], pane('tint', 0.3));
    slab(b, [side * 0.94 - 0.06, 0.12, 0.74], [side * 0.94 + 0.06, 2.7, 0.98], 0.03, slabLook(ENAMEL));
    slab(b, [side * 0.94 - 0.05, 0.62, -0.06], [side * 0.94 + 0.05, 2.7, 0.06], 0, slabLook(DARK));
    glint(b, south(side * 0.94, 1.4, 0.98), [0, 0], [0.03, 2.2], 'cyan');
    b.at({ x: side * 0.45, z: 0.86 }, () => {
      const [wide, tall] = [0.86, 2.28];
      for (const pane0 of [south(0, 1.26, 0.02), north(0, 1.26, -0.02)]) patch(b, pane0, [0, 0.16], [wide - 0.1, tall - 0.6], pane('tint', 0.34));
      slab(b, [-wide / 2, 0.12, -0.025], [wide / 2, 0.44, 0.025], 0, slabLook(STEEL));
      slab(b, [-wide / 2, 0.12 + tall - 0.14, -0.025], [wide / 2, 0.12 + tall, 0.025], 0, slabLook(STEEL));
      for (const x of [-wide / 2 + 0.03, wide / 2 - 0.03]) slab(b, [x - 0.03, 0.12, -0.025], [x + 0.03, 0.12 + tall, 0.025], 0, slabLook(STEEL));
      hatchTape(b, south(0, 0.28, 0.025), [0, 0], [wide - 0.08, 0.12]);
    });
  }
  doorway(b, 1.72, 2.28);
  slab(b, [-1, 2.4, -1], [1, 2.92, 1], 0.05, slabLook(DARK));
  patch(b, under(0, 2.4, -0.1), [0, 0], [1.2, 1.1], lit('cold'), LIFT);
  const back = south(0, 1.4, -0.9);
  patch(b, back, [0, 0], [1.6, 2.2], of('enamelDeep'), LIFT);
  for (const y of [-0.55, 0.05]) patch(b, back, [0, y], [1.6, 0.03], of('graphite'), LIFT * 2);
  slab(b, [-0.7, 1.02, -0.88], [0.7, 1.08, -0.8], 0, slabLook(STEEL));
  const buttons = bolted(b, back, [0.56, 0.1], [0.24, 0.56], 0.05, 0.02, DARK);
  for (let row = 0; row < 3; row++) glint(b, buttons, [0, 0.16 - row * 0.15], [0.07, 0.07], row === 1 ? 'amber' : 'cyan');
  const sign = bolted(b, south(0, 2.67, 1), [0, 0], [1.24, 0.34], 0.05, 0.03, DARK);
  script(b, sign, 'LIFT', { x: -0.16, size: 0.2, weight: 0.036, lift: LIFT }, lit('amber'));
  moving([0.42, 2.67, 1.06], pump('y', 0.04, 1.5), (part) => {
    for (const y of [-0.05, 0.05]) decal(part, south(0, 0, 0), [[-0.08, y - 0.03], [0, y + 0.04], [0.08, y - 0.03], [0.08, y + 0.005], [0, y + 0.075], [-0.08, y + 0.005]].slice(0, 3) as [number, number][], lit('cyan'), LIFT);
  });
  slab(b, [-0.6, 2.92, -0.6], [0.6, 3, 0.6], 0, slabLook(SOFT, { bottom: null }));
});

export const CLIMBS = { stairsUp, stairs, stairsDown, ladderUp, ladder, ladderDown, liftCabin } as const satisfies Readonly<Record<string, PropDesign>>;
