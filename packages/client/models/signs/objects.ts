import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder, Paint } from '../kit/builder.ts';
import { barrel, curve, disc, hoop, hull, patch, pipe, sag, slab, slabLook, type Finish, type Outline } from '../kit/hardware.ts';
import { DARK, east, ENAMEL, floor, glint, GREY, LIFT, lit, of, outlined, pane, slide, SOFT, south, STEEL, west, WOOD, type Hue } from '../kit/scenery.ts';
import { mark, script } from '../kit/signage.ts';
import { backAt, ball, bracket, BRASS, frontAt, GOLD, hang, NIGHT, RED, rod, shaded, tinted, tube, wallFrame, type SignBuilds } from './kit.ts';

const LINEN: readonly Hue[] = ['cream', 'rose', 'tealLight', 'ochre', 'enamelLight', 'blueLight', 'scarletLight', 'straw'];
const PEGGED = 11;

function laundry(b: ModelBuilder, y: number, [x0, x1]: readonly [number, number], seed: number): void {
  const droop = 0.28;
  for (const x of [x0, x1]) rod(b, [x, y, 0.05], [x, y, 1.05], 0.045);
  pipe(b, sag([x0, y, 1], [x1, y, 1], droop, 14), { radius: 0.016, sides: 4, paint: of('cream') });
  for (let item = 0; item < PEGGED; item++) {
    const share = (item + 0.7) / (PEGGED + 0.4);
    const x = x0 + (x1 - x0) * share;
    const top = y - droop * 4 * share * (1 - share);
    const wide = [0.5, 0.34, 0.62][(item + seed) % 3]!;
    const tall = [0.62, 0.8, 0.95, 0.55][(item * 3 + seed) % 4]!;
    const cloth = of(LINEN[(item * 5 + seed) % LINEN.length]!);
    slab(b, [x - wide / 2, top - tall, 0.985], [x + wide / 2, top, 1.015], 0, cloth);
    if (item % 3 === 0) for (const way of [-1, 1]) slab(b, [x + way * wide * 0.5 - 0.1, top - 0.36, 0.985], [x + way * wide * 0.5 + 0.1, top - 0.04, 1.015], 0, cloth);
  }
}

function houseKey(b: ModelBuilder): void {
  const x = 4.35;
  bracket(b, x, 7.2, 1.5);
  hang(b, [x, 7.2, 1.42], [x, 6.72, 1.42]);
  hoop(b, south(x, 6.1, 1.32), [0.38, 0.66], 0.2, 14, { face: GOLD.face, outer: GOLD.top, inner: GOLD.under, back: GOLD.face });
  slab(b, [x - 0.12, 3.35, 1.32], [x + 0.12, 5.5, 1.52], 0.03, slabLook(GOLD));
  slab(b, [x - 0.2, 5.28, 1.28], [x + 0.2, 5.42, 1.56], 0.03, slabLook(GOLD));
  slab(b, [x + 0.1, 3.4, 1.34], [x + 0.62, 3.62, 1.5], 0.02, slabLook(GOLD));
  slab(b, [x + 0.1, 3.82, 1.34], [x + 0.5, 4.04, 1.5], 0.02, slabLook(GOLD));
  slab(b, [x + 0.42, 3.62, 1.34], [x + 0.62, 3.76, 1.5], 0, slabLook(GOLD));
}

function keyAndLaundry(b: ModelBuilder): void {
  houseKey(b);
  laundry(b, 5.75, [-5.2, 2.6], 3);
}

function lightBulb(b: ModelBuilder): void {
  const [y, z] = [10.42, -0.1];
  slab(b, [-1.2, y - 0.14, -0.9], [1.2, y + 0.1, 0.5], 0.05, slabLook(DARK));
  barrel(b, [0, y + 0.1, z], [0, y + 1.4, z], [0, 0.18, 0.2, 0.42, 0.44, 0.66, 0.68, 0.9, 0.92, 1].map((share, step) => [share, step % 4 < 2 ? 0.72 : 0.62, of(step % 4 < 2 ? 'steelLight' : 'steel')] as const), { sides: 14, end: of('graphite') });
  const globe = [[0, 0.62], [0.12, 0.8], [0.3, 1.35], [0.5, 1.72], [0.7, 1.66], [0.86, 1.2], [0.96, 0.6], [1, 0.03]] as const;
  barrel(b, [0, y + 1.4, z], [0, y + 5, z], globe.map(([share, radius]) => [share, radius, { ...pane('white', 0.16 + 0.3 * Math.abs(share - 0.5)), colour: tinted('#ffe2a8').colour }] as const), { sides: 16 });
  for (const way of [-0.5, 0.5]) rod(b, [way * 0.4, y + 1.4, z], [way * 1.5, y + 3.2, z], 0.045, of('steelLight'));
  const coil = Array.from({ length: 29 }, (_, step): Point => [-0.75 + (1.5 * step) / 28, y + 3.2 + (step % 4 === 1 ? 0.42 : step % 4 === 3 ? -0.42 : 0), z + (step % 2 ? 0 : 0.12)]);
  pipe(b, coil, { radius: 0.075, sides: 5, paint: lit('amber') });
  pipe(b, [[0.75, y + 0.2, z], [2.2, y, 0.3], [2.4, y - 0.6, 0.12], [2.4, 7.1, 0.1]], { radius: 0.05, sides: 5, paint: of('rubber') });
  slab(b, [2.05, 6.4, 0], [2.75, 7.3, 0.24], 0.04, slabLook(GOLD));
  slab(b, [2.32, 6.75, 0.24], [2.48, 7.1, 0.5], 0.03, slabLook(ENAMEL));
}

export function pawnBalls(b: ModelBuilder): void {
  const y = 6.1;
  bracket(b, -0.6, y, 2);
  rod(b, [-1.5, y - 0.1, 1.6], [0.3, y - 0.1, 1.6], 0.05, of('graphite'));
  for (const [x, drop] of [[-1.42, 0.55], [0.22, 0.55], [-0.6, 1.35]] as const) {
    hang(b, [x, y - 0.1, 1.6], [x, y - drop, 1.6]);
    ball(b, [x, y - drop - 0.52, 1.6], 0.54, shaded(GOLD));
  }
}

const TENANTS = 12;

function doorbells(b: ModelBuilder): void {
  const [x0, x1] = [-7, -4.96];
  const middle = (x0 + x1) / 2;
  for (const y of [4, 9.6]) slab(b, [middle - 0.1, y, 0], [middle + 0.1, y + 0.16, 0.6], 0, slabLook(DARK));
  slab(b, [x0, 3.5, 0.5], [x1, 11.1, 0.74], 0.08, slabLook(GOLD));
  const face = south(middle, 7.3, 0.74);
  outlined(b, face, [0, 0], [1.84, 7.3], 0.12, 0.05, of('barkDeep'));
  for (let flat = 0; flat < TENANTS; flat++) {
    const at = slide(face, flat % 2 ? 0.45 : -0.45, 2.95 - Math.floor(flat / 2) * 0.98);
    disc(b, slide(at, 0, 0.12), 0.29, 12, of('barkDeep'), LIFT);
    disc(b, slide(at, 0, 0.12), 0.21, 12, lit('warm'), LIFT * 2);
    patch(b, at, [0, -0.32], [0.66, 0.15], of('cream'), LIFT);
    for (let stroke = 0; stroke < 3; stroke++) patch(b, at, [-0.2 + stroke * 0.17, -0.32], [0.1 + ((flat * 7 + stroke * 5) % 3) * 0.02, 0.04], of('graphite'), LIFT * 2);
  }
  slab(b, [middle - 0.36, 3.72, 0.74], [middle + 0.6, 4.5, 0.86], 0.03, slabLook(DARK));
  disc(b, south(middle + 0.12, 4.14, 0.86), 0.27, 12, lit('red'), LIFT);
  pipe(b, curve([[middle + 0.6, 4.2, 0.8], [middle + 1.05, 4, 0.86], [middle + 1.35, 4.6, 0.5], [middle + 1.5, 5.6, 0.12]], 8), { radius: 0.035, sides: 5, paint: of('scarletLight') });
}

const FINGERS: readonly (readonly [x: number, y: number, bones: readonly number[], lean: number, wide: number])[] = [
  [-0.76, 2.87, [0.62, 0.5, 0.4], -0.12, 0.36],
  [-0.26, 2.9, [0.74, 0.6, 0.46], -0.03, 0.38],
  [0.26, 2.9, [0.68, 0.56, 0.42], 0.05, 0.38],
  [0.76, 2.85, [0.52, 0.42, 0.34], 0.15, 0.34],
  [-1.05, 1.5, [0.62, 0.52], -0.85, 0.42],
];

function steelHand(b: ModelBuilder): void {
  const [x, y, z] = [0.5, 6.05, -0.8];
  slab(b, [x - 1, y, z - 0.6], [x + 1, y + 0.35, z + 0.6], 0.05, slabLook(DARK));
  slab(b, [x - 0.62, y + 0.35, z - 0.36], [x + 0.62, y + 1.05, z + 0.36], 0.08, slabLook(STEEL));
  for (const panel of [frontAt([x, y + 0.7, z + 0.36]), backAt([x, y + 0.7, z - 0.36])]) glint(b, panel, [0, 0], [1, 0.1], 'cyan');
  slab(b, [x - 0.98, y + 1.05, z - 0.34], [x + 0.98, y + 2.85, z + 0.34], 0.14, slabLook(ENAMEL));
  const palm = south(x, y + 1.95, z + 0.34);
  patch(b, palm, [0, 0], [1.3, 1.2], of('graphite'), LIFT);
  disc(b, palm, 0.36, 12, lit('cyan'), LIFT * 2);
  disc(b, palm, 0.2, 12, of('graphiteDeep'), LIFT * 3);
  for (const [root, base, bones, lean, wide] of FINGERS) {
    let [cx, cy] = [x + root, y + base];
    bones.forEach((long, bone) => {
      barrel(b, [cx, cy, z - wide * 0.58], [cx, cy, z + wide * 0.58], [[0, wide * 0.44, of('steel')], [1, wide * 0.44, of('steel')]], { sides: 10, start: of('graphite'), end: of('graphite') });
      disc(b, south(cx, cy, z + wide * 0.58), wide * 0.2, 8, lit('cyan'), LIFT);
      b.at({ x: cx, y: cy, z, roll: -lean }, () => slab(b, [-wide / 2, 0.08, -wide / 2], [wide / 2, long - 0.06, wide / 2], 0.05, slabLook(bone === bones.length - 1 ? SOFT : ENAMEL)));
      [cx, cy] = [cx + Math.sin(lean) * long, cy + Math.cos(lean) * long];
    });
  }
}

function greatBolt(b: ModelBuilder): void {
  const [x, z] = [-2.85, 1.05];
  for (const y of [5.7, 7.5]) {
    slab(b, [x - 0.3, y - 0.12, 0], [x + 0.3, y + 0.12, z - 0.4], 0.02, slabLook(DARK));
    hoop(b, floor(x, y - 0.1, z), [0.5, 0.62], 0.2, 14, { face: of('steel'), outer: of('graphiteLight'), inner: of('graphiteDeep'), back: of('graphiteDeep') });
  }
  const [thin, ridges] = [0.42, 11];
  const cut = Array.from({ length: ridges * 2 + 1 }, (_, step) => [step / (ridges * 2), step % 2 ? 0.52 : thin, step % 2 ? STEEL.top : STEEL.face] as const);
  barrel(b, [x, 3.3, z], [x, 5.5, z], cut, { sides: 12, start: of('steelLight') });
  barrel(b, [x, 5.5, z], [x, 7.8, z], [[0, 0.5, STEEL.top], [1, 0.5, STEEL.top]], { sides: 12 });
  barrel(b, [x, 7.8, z], [x, 8.7, z], [[0, 0.98, STEEL.face], [0.82, 0.98, STEEL.top], [1, 0.8, STEEL.top]], { sides: 6, start: STEEL.under, end: STEEL.top, flat: true });
  barrel(b, [x, 4.05, z], [x, 4.8, z], [[0, 0.8, GOLD.under], [0.14, 0.95, GOLD.face], [0.86, 0.95, GOLD.top], [1, 0.8, GOLD.top]], { sides: 6, start: GOLD.under, end: GOLD.top, flat: true });
}

function divingHelmet(b: ModelBuilder): void {
  const [x, y, z] = [2.2, 5.05, 1.35];
  slab(b, [x - 1.45, 3.2, 0], [x + 1.45, 3.36, 2.75], 0.03, slabLook(DARK));
  glint(b, south(x, 3.28, 2.75), [0, 0], [2.7, 0.05], 'cyan');
  barrel(b, [x, 3.36, z], [x, 4.1, z], [[0, 1.38, BRASS.under], [0.25, 1.38, BRASS.face], [0.4, 1.2, BRASS.top], [1, 1, BRASS.face]], { sides: 16 });
  for (let stud = 0; stud < 8; stud++) {
    const turn = (stud / 8) * Math.PI * 2;
    ball(b, [x + Math.cos(turn) * 1.24, 3.66, z + Math.sin(turn) * 1.24], 0.09, shaded(GOLD), 6);
  }
  ball(b, [x, y, z], 1.24, shaded(BRASS), 16);
  const port = (panel: ReturnType<typeof south>, radius: number): void => {
    hoop(b, panel, [radius * 0.72, radius], 0.24, 14, { face: BRASS.top, outer: BRASS.face, inner: BRASS.under, back: BRASS.under });
    disc(b, panel, radius * 0.76, 14, lit('cyan'), 0.1);
    for (const at of [-0.3, 0.3]) patch(b, panel, [at * radius, 0], [0.07, radius * 1.36], BRASS.under, 0.2);
    patch(b, panel, [0, 0], [radius * 1.44, 0.07], BRASS.under, 0.2);
  };
  port(south(x, y, z + 1.04), 0.74);
  port(east(x + 1.08, y, z), 0.5);
  port(west(x - 1.08, y, z), 0.5);
  pipe(b, curve([[x - 0.3, y + 1.15, z - 0.2], [x - 0.8, y + 1.7, z - 0.5], [x - 1.5, y + 1.5, z - 1], [x - 1.7, y + 0.8, 0.05]], 10), { radius: 0.1, sides: 7, paint: of('rubber') });
}

const STEMS: readonly number[] = [0, 1, 2, 3, 4];

function valveWheel(b: ModelBuilder): void {
  const at: Point = [0, 7.5, 0.95];
  barrel(b, [0, 7.5, 0], [0, 7.5, 1.35], [[0, 0.5, GREY.face], [0.18, 0.5, GREY.face], [0.2, 0.22, BRASS.face], [0.72, 0.22, BRASS.face], [0.74, 0.4, RED.face], [1, 0.34, RED.top]], { sides: 12, end: RED.top });
  hoop(b, frontAt(at), [1.38, 1.7], 0.3, 22, { face: RED.face, outer: RED.top, inner: RED.under, back: RED.under });
  for (const stem of STEMS) b.at({ x: 0, y: at[1], z: 1.1, roll: (stem / STEMS.length) * Math.PI * 2 }, () => slab(b, [-0.1, 0.3, -0.08], [0.1, 1.42, 0.08], 0.02, slabLook(RED)));
  for (const way of [-1, 1]) {
    pipe(b, [[way * 0.4, 6.1, 0.24], [way * 3.9, 6.1, 0.24]], { radius: 0.17, sides: 8, paint: of('rustLight') });
    for (const x of [1.6, 3.2]) barrel(b, [way * x, 6.1, 0.24], [way * (x + 0.2), 6.1, 0.24], [[0, 0.25, of('steel')], [1, 0.25, of('steel')]], { sides: 8, start: of('steel'), end: of('steel') });
  }
}

function pressureGauge(b: ModelBuilder): void {
  const face = frontAt([0, 10.3, 0.5]);
  rod(b, [0, 8.9, 0.3], [0, 9.6, 0.3], 0.14, BRASS.face);
  barrel(b, [0, 10.3, 0], [0, 10.3, 0.5], [[0, 0.92, BRASS.under], [1, 0.92, BRASS.face]], { sides: 18, end: BRASS.face });
  hoop(b, face, [0.74, 0.92], 0.1, 18, { face: BRASS.top, outer: BRASS.face, inner: BRASS.under });
  disc(b, face, 0.76, 18, lit('warm'), LIFT);
  for (let tick = 0; tick < 9; tick++) {
    const turn = Math.PI * (1.25 - (tick / 8) * 1.5);
    patch(b, face, [Math.cos(turn) * 0.6, Math.sin(turn) * 0.6], [0.09, 0.09], tick > 6 ? of('scarlet') : of('graphiteDeep'), LIFT * 2);
  }
  b.at({ x: 0, y: 10.3, z: 0.53, roll: -0.95 }, () => patch(b, frontAt([0, 0, 0]), [0, 0.24], [0.07, 0.62], of('scarlet'), LIFT * 2));
}

function capsule(b: ModelBuilder): void {
  const [low, high]: readonly Point[] = [[-3.05, 5.05, 1.05], [-1.95, 7.35, 1.05]] as const;
  const between = (share: number): Point => [low![0] + (high![0] - low![0]) * share, low![1] + (high![1] - low![1]) * share, 1.05];
  const dome = [[0, 0.03], [0.04, 0.3], [0.11, 0.48], [0.22, 0.58]] as const;
  barrel(b, low!, between(0.5), [...dome.map(([share, radius]) => [share * 2, radius, RED.face] as const), [1, 0.58, RED.top]], { sides: 16 });
  barrel(b, high!, between(0.5), [...dome.map(([share, radius]) => [share * 2, radius, ENAMEL.top] as const), [1, 0.58, ENAMEL.face]], { sides: 16 });
  barrel(b, between(0.47), between(0.53), [[0, 0.63, lit('pink')], [1, 0.63, lit('pink')]], { sides: 16, start: lit('pink'), end: lit('pink') });
  for (const share of [0.24, 0.76]) {
    const [x, y] = between(share);
    slab(b, [x - 0.12, y - 0.12, 0], [x + 0.12, y + 0.12, 0.6], 0.02, slabLook(DARK));
  }
}

function rubberStamp(b: ModelBuilder): void {
  const [x, z] = [5.85, 1.1];
  const lacquer: Finish = { face: tinted('#8f3a24'), top: tinted('#c25c3c'), under: tinted('#4a1c12'), side: tinted('#6a2a1a') };
  slab(b, [x - 0.92, 3.02, z - 0.7], [x + 0.92, 3.2, z + 0.7], 0, slabLook({ face: lit('red'), top: of('crimson'), under: lit('red'), side: lit('red') }));
  slab(b, [x - 0.98, 3.2, z - 0.76], [x + 0.98, 3.7, z + 0.76], 0.06, slabLook(lacquer));
  mark(b, south(x, 3.45, z + 0.76), 'mcorp', { size: 0.3, weight: 0.06, lift: LIFT }, GOLD.top);
  barrel(b, [x, 3.7, z], [x, 4.7, z], [[0, 0.5, lacquer.face], [0.2, 0.3, lacquer.top], [0.7, 0.26, lacquer.face], [1, 0.42, lacquer.top]], { sides: 14 });
  ball(b, [x, 5.06, z], 0.56, shaded(lacquer), 14);
  slab(b, [x - 0.14, 4.1, 0], [x + 0.14, 4.4, z - 0.2], 0.02, slabLook(DARK));
  hoop(b, floor(x, 4.12, z), [0.28, 0.42], 0.26, 12, { face: of('steel'), outer: of('steelLight'), inner: of('graphiteDeep'), back: of('graphiteDeep') });
  slab(b, [-6.9, 3.35, 0.1], [-4.95, 5.55, 0.2], 0.04, slabLook(ENAMEL));
  const card = south(-5.92, 4.45, 0.2);
  for (const row of [0.82, 0.62]) patch(b, card, [-0.2, row], [1.2, 0.06], of('graphite'), LIFT);
  for (const [word, y, roll, wide] of [['ARRIVED', 0.12, 0.13, 1.66], ['HOME', -0.62, -0.1, 1.16]] as const) {
    b.at({ x: -5.92, y: 4.45 + y, z: 0.2, roll }, () => {
      const print = frontAt([0, 0, 0]);
      outlined(b, print, [0, 0], [wide, 0.46], 0.04, 0.05, of('scarletLight'), LIFT * 2);
      script(b, print, word, { size: 0.25, weight: 0.055, lift: LIFT * 2 }, of('scarletLight'));
    });
  }
}

function padlock(b: ModelBuilder): void {
  const [y, z] = [6.5, -1];
  for (const x of [-1.15, 1.15]) slab(b, [x - 0.2, 6.05, z - 0.4], [x + 0.2, y + 0.1, z + 0.4], 0.02, slabLook(DARK));
  slab(b, [-1.6, y, z - 0.5], [1.6, y + 2.6, z + 0.5], 0.16, slabLook(GOLD));
  hoop(b, frontAt([0, y + 2.6, z - 0.22]), [0.72, 1.08], 0.44, 12, { face: of('steelLight'), outer: of('enamel'), inner: of('steel'), back: of('steelLight') }, [0, 0.5]);
  for (const panel of [frontAt([0, y + 1.3, z + 0.5]), backAt([0, y + 1.3, z - 0.5])]) {
    outlined(b, panel, [0, 0], [2.7, 2.1], 0.3, 0.07, GOLD.under);
    disc(b, slide(panel, 0, 0.24), 0.52, 16, lit('amber'), LIFT);
    disc(b, slide(panel, 0, 0.24), 0.42, 16, NIGHT, LIFT * 2);
    glint(b, panel, [0, -0.34], [0.36, 0.86], 'amber', LIFT);
    patch(b, panel, [0, -0.3], [0.2, 0.78], NIGHT, LIFT * 2);
  }
}

const TASKS: readonly (readonly [y: number, done: boolean])[] = [[5.6, true], [4.8, true], [4, false]];

function workOrder(b: ModelBuilder): void {
  slab(b, [-1.42, 3.3, 0.06], [1.42, 6.72, 0.24], 0.06, slabLook(WOOD));
  slab(b, [-1.2, 3.46, 0.24], [1.2, 6.3, 0.28], 0, slabLook({ face: of('cream'), top: of('cream'), under: of('bone'), side: of('bone') }));
  slab(b, [-0.62, 6.16, 0.24], [0.62, 6.56, 0.46], 0.05, slabLook(STEEL));
  slab(b, [-0.3, 6.5, 0.2], [0.3, 6.92, 0.38], 0.05, slabLook(STEEL));
  for (const [y, done] of TASKS) {
    const row = south(0, y, 0.28);
    outlined(b, row, [-0.78, 0], [0.46, 0.46], 0.04, 0.05, of(done ? 'graphite' : 'scarletLight'));
    if (done) tube(b, [-0.78, y, 0.3], [[-0.2, 0.02], [-0.04, -0.16], [0.34, 0.34]], 'green', { weight: 0.11 });
    for (const [line, wide] of [[0.1, 1.2], [-0.1, 0.86]] as const) patch(b, row, [-0.34 + wide / 2, line], [wide, 0.08], of('graphiteLight'), LIFT);
  }
  tube(b, [-0.78, 4, 0.3], [[-0.23, -0.23], [-0.23, 0.23], [0.23, 0.23], [0.23, -0.23]], 'red', { closed: true, weight: 0.06 });
  b.at({ x: 1.86, y: 4.9, z: 0.34, roll: 0.12 }, () => {
    barrel(b, [0, -1.1, 0], [0, 1.1, 0], [[0, 0.02, of('graphiteDeep')], [0.06, 0.07, of('cream')], [0.16, 0.16, of('hazard')], [0.88, 0.16, of('steelLight')], [0.93, 0.17, of('rose')], [1, 0.16, of('rose')]], { sides: 6, end: of('rose') });
  });
  pipe(b, curve([[1.74, 6, 0.34], [1.66, 6.5, 0.4], [1, 6.7, 0.36], [0.5, 6.5, 0.4]], 8), { radius: 0.02, sides: 4, paint: of('cream') });
}

function tollCoin(b: ModelBuilder): void {
  const [x, y, z] = [-0.8, 7.75, -1.5];
  slab(b, [x - 2, 6.05, z - 0.75], [x + 2, 6.75, z + 0.75], 0.06, slabLook(DARK));
  slab(b, [x - 1.6, 6.75, z - 0.3], [x + 1.6, 6.84, z + 0.3], 0, slabLook({ face: lit('amber'), top: lit('amber'), under: of('graphite'), side: lit('amber') }));
  for (const panel of [frontAt([x, 6.4, z + 0.75]), backAt([x, 6.4, z - 0.75])]) glint(b, panel, [0, 0], [3.4, 0.08], 'amber');
  barrel(b, [x, y, z - 0.13], [x, y, z + 0.13], [[0, 1.5, GOLD.top], [1, 1.5, GOLD.top]], { sides: 26, start: GOLD.face, end: GOLD.face });
  for (const panel of [frontAt([x, y, z + 0.13]), backAt([x, y, z - 0.13])]) {
    hoop(b, panel, [1.28, 1.5], 0.06, 26, { face: GOLD.top, inner: GOLD.under });
    mark(b, slide(panel, 0, 0.12), 'mcorp', { size: 1.1, weight: 0.22, lift: LIFT * 2 }, GOLD.under);
  }
}

const ICE = { x: 2.4, y: 6.18, z: -1.35, half: [1.45, 1.15, 1] } as const;

function iceBlock(b: ModelBuilder): void {
  const { x, y, z, half: [wide, tall, deep] } = ICE;
  slab(b, [x - 1.7, 6.05, z - 1.2], [x + 1.7, y, z + 1.2], 0.04, slabLook(DARK));
  slab(b, [x - wide, y, z - deep], [x + wide, y + tall * 2, z + deep], 0.16, pane('tint', 0.34));
  slab(b, [x - wide * 0.86, y + 0.12, z - deep * 0.8], [x + wide * 0.86, y + tall * 1.86, z + deep * 0.8], 0.1, pane('shardLight', 0.24));
  for (const side of [-1, 1]) for (const level of [0, 1]) {
    rod(b, [x - wide + 0.1, y + level * tall * 2, z + side * deep], [x + wide - 0.1, y + level * tall * 2, z + side * deep], 0.04, lit('cyan'));
    rod(b, [x + side * wide, y + level * tall * 2, z - deep + 0.1], [x + side * wide, y + level * tall * 2, z + deep - 0.1], 0.04, lit('cyan'));
  }
  pipe(b, curve([[x - 1, y + 0.6, z - 0.1], [x - 0.5, y + 1.5, z + 0.2], [x + 0.1, y + 0.8, z], [x + 0.6, y + 1.6, z + 0.2], [x + 1.05, y + 1.25, z + 0.3]], 14), { radius: 0.19, sides: 8, paint: of('leaf') });
  ball(b, [x + 1.05, y + 1.27, z + 0.32], 0.27, shaded({ face: of('leaf'), top: of('leafLight'), under: of('straw'), side: of('leaf') }), 8);
  disc(b, south(x + 1.12, y + 1.34, z + 0.6), 0.07, 8, lit('cold'), LIFT);
  for (let drip = 0; drip < 21; drip++) {
    const long = 0.28 + ((drip * 7) % 5) * 0.16;
    const at = -4.7 + drip * 0.47;
    barrel(b, [at, 5.98 - long, 0.13], [at, 6.02, 0.13], [[0, 0.01, of('shardLight')], [1, 0.09, of('shardLight')]], { sides: 5, end: of('shardLight') });
  }
}

function fieldGlasses(b: ModelBuilder): void {
  const [x, y] = [0.4, 8.55];
  const hide: Finish = { face: of('graphiteLight'), top: of('steel'), under: of('graphiteDeep'), side: of('graphite') };
  for (const way of [-1, 1]) {
    const at = x + way * 0.58;
    barrel(b, [at, y + 0.28, -1.65], [at, y - 0.18, 0.75], [[0, 0.3, BRASS.face], [0.12, 0.3, hide.face], [0.45, 0.36, hide.face], [0.55, 0.52, hide.top], [0.92, 0.56, BRASS.face], [1, 0.56, BRASS.top]], { sides: 16, start: of('graphiteDeep'), end: BRASS.under });
    const lens = { centre: [at, y - 0.18, 0.75] as Point, right: [1, 0, 0] as Point, up: [0, 0.982, 0.188] as Point, out: [0, -0.188, 0.982] as Point };
    disc(b, lens, 0.44, 16, lit('red'), LIFT);
    disc(b, lens, 0.24, 12, lit('orange'), LIFT * 2);
  }
  slab(b, [x - 0.34, y - 0.12, -0.8], [x + 0.34, y + 0.14, -0.2], 0.04, slabLook(BRASS));
  slab(b, [x - 0.3, y - 0.5, -0.75], [x + 0.3, y - 0.1, -0.2], 0.04, slabLook(DARK));
  for (const foot of [[x, 7.3, 0.2], [x - 1, 6.05, -1.6], [x + 1, 6.05, -1.6]] as const) rod(b, [x, y - 0.4, -0.48], foot, 0.06, of('steel'));
}

const SOCK = { x: -2.95, z: 0.85, half: 0.48, deep: 0.16 } as const;

function lostSock(b: ModelBuilder): void {
  const { x, z, half, deep } = SOCK;
  bracket(b, x, 7.05, 1);
  for (const [lean, way] of [[0.1, 1], [-0.1, -1]] as const) b.at({ x, y: 6.5, z: z + way * 0.12, pitch: lean }, () => slab(b, [-0.16, -0.75, -0.07], [0.16, 0.62, 0.07], 0.03, slabLook({ ...WOOD, face: of('straw'), top: of('cream') })));
  rod(b, [x - 0.24, 6.62, z], [x + 0.24, 6.62, z], 0.07, of('steelLight'));
  const band = (from: Point, to: Point, hue: Hue): void => slab(b, from, to, 0.04, of(hue));
  for (let stripe = 0; stripe < 6; stripe++) band([x - half, 4.12 + stripe * 0.34, z - deep], [x + half, 4.46 + stripe * 0.34, z + deep], stripe % 2 ? 'cream' : 'rose');
  band([x - half - 0.06, 6.16, z - deep - 0.03], [x + half + 0.06, 6.4, z + deep + 0.03], 'tealLight');
  band([x - half, 3.24, z - deep], [x + half * 0.3, 4.12, z + deep], 'tealLight');
  for (let stripe = 0; stripe < 3; stripe++) band([x + half * 0.3 + stripe * 0.34, 3.24, z - deep], [x + half * 0.3 + (stripe + 1) * 0.34, 4.12 - stripe * 0.04, z + deep], stripe % 2 ? 'cream' : 'rose');
  band([x + half * 0.3 + 1.02, 3.28, z - deep], [x + half * 0.3 + 1.42, 3.94, z + deep], 'tealLight');
}

function testCard(b: ModelBuilder): void {
  const z = -3.94;
  const bars = ['#8f98a0', '#9a7a1c', '#1c7f93', '#1f8a4a', '#8c2a72', '#9a2430', '#2f3a9c'].map((hex): Paint => ({ ...tinted(hex), glow: true }));
  for (const x of [-1.6, 1.6]) slab(b, [x - 0.08, 6, z - 0.08], [x + 0.08, 8.2, z + 0.08], 0, slabLook(STEEL));
  slab(b, [-1.95, 8.1, z - 0.6], [1.95, 10.9, z + 0.6], 0.1, slabLook(SOFT));
  slab(b, [2.05, 8.1, z - 0.45], [3.75, 9.5, z + 0.45], 0.08, slabLook(RED));
  slab(b, [1.8, 7.96, z - 0.3], [3.9, 8.1, z + 0.3], 0, slabLook(STEEL));
  for (const [large, small, way] of [[frontAt([0, 9.55, z + 0.6]), frontAt([2.9, 8.8, z + 0.45]), 1], [backAt([0, 9.55, z - 0.6]), backAt([2.9, 8.8, z - 0.45]), -1]] as const) {
    patch(b, large, [0, 0], [3.5, 2.36], NIGHT, LIFT);
    bars.forEach((neon, bar) => {
      patch(b, large, [-1.44 + bar * 0.48, 0.3], [0.48, 1.6], neon, LIFT * 2);
      if (bar % 2 === 0) patch(b, large, [-1.44 + bar * 0.48, -0.66], [0.48, 0.24], bars[6 - bar]!, LIFT * 2);
    });
    patch(b, large, [-0.9, -0.96], [1.4, 0.28], bars[0]!, LIFT * 2);
    patch(b, small, [0, 0], [1.4, 1.1], NIGHT, LIFT);
    for (let speck = 0; speck < 26; speck++) glint(b, small, [-0.58 + ((speck * 37) % 10) * 0.13, -0.42 + ((speck * 23) % 7) * 0.14], [0.12, 0.06], speck % 3 ? 'cold' : 'dimCyan', LIFT * 2);
    rod(b, [way * 0.2, 10.9, z], [way * 1.1, 12, z], 0.035, of('steelLight'));
  }
}

function setting(b: ModelBuilder): void {
  const y = 5.7;
  barrel(b, [0, y, 0.3], [0, y, 0.5], [[0, 1.2, ENAMEL.under], [1, 1.55, ENAMEL.face]], { sides: 24, start: ENAMEL.under, end: ENAMEL.top });
  const plate = frontAt([0, y, 0.5]);
  hoop(b, plate, [1.36, 1.46], 0.05, 24, { face: lit('warm'), outer: lit('warm'), inner: lit('warm') });
  hoop(b, plate, [0.92, 0.98], LIFT, 24, { face: of('enamelDeep') });
  for (const at of [-1, 1]) slab(b, [at * 0.6 - 0.08, y - 0.1, 0], [at * 0.6 + 0.08, y + 0.1, 0.34], 0, slabLook(DARK));
  for (const at of [-2.15, 2.15]) slab(b, [at - 0.08, y - 0.7, 0], [at + 0.08, y - 0.54, 0.34], 0, slabLook(DARK));
  const silver = slabLook({ face: of('enamelLight'), top: of('ink'), under: of('steel'), side: of('steelLight') });
  slab(b, [-2.25, y - 1.6, 0.32], [-2.05, y + 0.45, 0.44], 0.03, silver);
  slab(b, [-2.48, y + 0.45, 0.32], [-1.82, y + 0.75, 0.44], 0.03, silver);
  for (const tine of [-2.41, -2.15, -1.89]) slab(b, [tine - 0.07, y + 0.75, 0.32], [tine + 0.07, y + 1.6, 0.44], 0.02, silver);
  slab(b, [2.04, y - 1.6, 0.32], [2.26, y - 0.1, 0.44], 0.03, silver);
  slab(b, [2, y - 0.1, 0.34], [2.42, y + 1.45, 0.42], 0.05, silver);
}

const FORK: Outline = [[-0.26, 0.95], [-0.26, 0.42], [0.26, 0.42], [0.26, 0.95]];
const KNIFE: Outline = [[0, -1], [0, 0.95], [0.24, 0.72], [0.26, 0.1], [0, 0]];

function placeSetting(b: ModelBuilder): void {
  b.at({ x: 6.94, z: -4.94, yaw: Math.PI / 2 }, () => setting(b));
  wallFrame(b, [-1.55, 3.35, 0.55, 5.55], 0.45, 1);
  for (const [x, paths, neon] of [[-0.95, [FORK, [[0, 0.95], [0, -1]]], 'amber'], [-0.15, [KNIFE], 'cold']] as const) for (const path of paths) tube(b, [x, 4.45, 0.45], path, neon, { weight: 0.1 });
}

const PLUMP = [[0, 0.5], [0.12, 0.8], [0.32, 0.96], [0.5, 1], [0.68, 0.96], [0.88, 0.8], [1, 0.5]] as const;

export function pillow(b: ModelBuilder, [x, y, z]: Point, [wide, tall, deep]: Point): void {
  const corner = (step: number, swell: number): Point => {
    const turn = (step / 24) * Math.PI * 2;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const pinch = 1 - 0.16 * Math.abs(Math.cos(turn * 2)) ** 0.7;
    const square = 1 / Math.max(Math.abs(cos), Math.abs(sin));
    return [cos * square * pinch * swell * wide, sin * square * pinch * swell * tall, 0];
  };
  const rings = PLUMP.map(([share, swell]) => Array.from({ length: 24 }, (_, step): Point => {
    const [u, v] = corner(step, swell);
    return [x + u, y + v, z + deep * (share - 0.5)];
  }));
  hull(b, rings, (facing) => (facing[1] > 0.45 ? of('enamelLight') : facing[1] < -0.4 ? of('bone') : of('cream')), [of('bone'), of('enamelLight')]);
  const seam = Array.from({ length: 25 }, (_, step): Point => {
    const [u, v] = corner(step % 24, 1.02);
    return [x + u, y + v, z];
  });
  pipe(b, seam, { radius: 0.06, sides: 5, paint: lit('pink') });
  for (const at of [-0.45, 0, 0.45]) patch(b, frontAt([x + at * wide, y, z + deep / 2]), [0, 0], [0.09, tall * 0.94], of('rose'), LIFT);
}

export const OBJECT_SIGNS = {
  'house-key': { 1: keyAndLaundry, 2: (b) => laundry(b, 8.75, [-5.2, 5.2], 0) },
  'light-bulb': { 3: lightBulb },
  'doorbells': { 2: doorbells },
  'steel-hand': { 1: steelHand },
  'great-bolt': { 1: greatBolt },
  'diving-helmet': { 1: divingHelmet },
  'valve-wheel': { 2: valveWheel, 3: pressureGauge },
  'capsule': { 1: capsule },
  'rubber-stamp': { 1: rubberStamp },
  'padlock': { 1: padlock },
  'work-order': { 1: workOrder },
  'toll-coin': { 1: tollCoin },
  'ice-block': { 1: iceBlock },
  'field-glasses': { 2: fieldGlasses },
  'lost-sock': { 1: lostSock },
  'test-card': { 1: testCard },
  'place-setting': { 1: placeSetting },
} as const satisfies SignBuilds;
