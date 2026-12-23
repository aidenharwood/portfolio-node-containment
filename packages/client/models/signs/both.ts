import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { barrel, curve, disc, hoop, hull, patch, pipe, slab, slabLook, type Outline } from '../kit/hardware.ts';
import { DARK, ENAMEL, floor, glint, GREY, LIFT, lit, of, pane, south, STEEL, WOOD, type Hue } from '../kit/scenery.ts';
import { ball, blade, bracket, circle, frontAt, GOLD, hang, NIGHT, RED, rod, roofFrame, shaded, tinted, tube, type SignBuilds } from './kit.ts';
import { pawnBalls, pillow } from './objects.ts';

const LETTER_Z: Outline = [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5]];

function sleepingPillow(b: ModelBuilder): void {
  const x = -1;
  for (const way of [-1, 1]) {
    slab(b, [x + way * 1.1 - 0.08, 3.12, 0], [x + way * 1.1 + 0.08, 3.28, 1.5], 0.02, slabLook(DARK));
    rod(b, [x + way * 1.1, 3.9, 0.05], [x + way * 1.1, 3.28, 1.3], 0.04);
  }
  pillow(b, [x, 4.35, 0.85], [2, 1.15, 0.95]);
  for (const [zx, zy, size] of [[1.75, 5.2, 0.72], [2.55, 6.35, 1], [3.55, 7.85, 1.35]] as const) {
    tube(b, [zx, zy, 0.5], LETTER_Z.map(([u, v]) => [u * size, v * size] as const), 'violet', { weight: 0.1 + size * 0.05 });
    slab(b, [zx - 0.05, zy - 0.05, 0], [zx + 0.05, zy + 0.05, 0.5], 0, slabLook(STEEL));
  }
}

function eel(b: ModelBuilder, x: number, top: number, long: number, lean: number): void {
  const smoked = { face: tinted('#a8622a'), top: tinted('#d38a3e'), under: tinted('#5a3216'), side: tinted('#7c4520') };
  const girth = [[0, 0.1], [0.06, 0.2], [0.14, 0.24], [0.4, 0.25], [0.7, 0.17], [0.9, 0.08], [1, 0.02]] as const;
  const rings = girth.map(([share, radius]) => Array.from({ length: 8 }, (_, step): Point => {
    const turn = (step / 8) * Math.PI * 2;
    return [x + Math.sin(share * 4.2) * lean + Math.cos(turn) * radius, top - share * long, 0.95 + Math.sin(turn) * radius * 0.8];
  }));
  hull(b, rings, (facing) => (facing[2] > 0.5 ? smoked.top : facing[2] < -0.5 ? smoked.under : smoked.face), [smoked.face, smoked.under]);
  patch(b, south(x + 0.06, top - 0.28, 1.16), [0, 0], [0.07, 0.07], of('graphiteDeep'), LIFT);
}

const FLAME: Outline = [[-0.36, 0], [-0.42, 0.4], [-0.16, 0.72], [-0.12, 1.12], [0.16, 0.76], [0.26, 0.5], [0.42, 0.34], [0.34, 0]];

function smokedEels(b: ModelBuilder): void {
  for (const x of [0.45, 3.65]) slab(b, [x - 0.06, 6.52, 0], [x + 0.06, 6.66, 1.05], 0, slabLook(DARK));
  rod(b, [0.3, 6.6, 0.95], [3.8, 6.6, 0.95], 0.06);
  for (const [x, long, lean] of [[0.85, 1.75, 0.08], [1.65, 1.95, -0.09], [2.45, 1.65, 0.1], [3.25, 1.85, -0.07]] as const) {
    hang(b, [x, 6.6, 0.95], [x, 6.24, 0.95]);
    eel(b, x, 6.32, long, lean);
  }
  slab(b, [0.3, 3.05, 0.1], [3.8, 3.22, 1.5], 0.03, slabLook(DARK));
  for (const [place, x] of [0.95, 2.05, 3.15].entries()) {
    const size = 0.9 + (place % 2) * 0.16;
    tube(b, [x, 3.24, 0.98], FLAME.map(([u, v]) => [u * size, v * size] as const), 'orange', { closed: true, weight: 0.11 });
    tube(b, [x, 3.28, 1.06], FLAME.map(([u, v]) => [u * size * 0.45, v * size * 0.5] as const), 'amber', { closed: true, weight: 0.08 });
  }
}

function spanner(b: ModelBuilder): void {
  const [x, y, z, lean] = [0.1, 4.95, 0.75, -0.72];
  b.at({ x, y, z, roll: lean }, () => {
    slab(b, [-0.27, -1.9, -0.13], [0.27, 1.35, 0.13], 0.06, slabLook(RED));
    patch(b, frontAt([0, -0.3, 0.13]), [0, 0], [0.2, 2.3], RED.under, LIFT);
    const jaw = { face: of('steelLight'), outer: of('steel'), inner: of('graphite'), back: of('graphite') };
    hoop(b, frontAt([0, 1.95, -0.16]), [0.46, 0.88], 0.32, 12, jaw, [0.36, 1.14]);
    hoop(b, frontAt([0, -2.15, -0.16]), [0.24, 0.52], 0.32, 12, jaw);
    hoop(b, frontAt([0, 2.05, -0.12]), [0.2, 0.46], 0.24, 6, { face: GOLD.face, outer: GOLD.top, inner: GOLD.under, back: GOLD.under });
    for (const at of [-1.2, 0.9]) slab(b, [-0.09, at - 0.09, -z], [0.09, at + 0.09, -0.12], 0, slabLook(DARK));
  });
  const tip: Point = [x + Math.sin(-lean) * 2.6, y + Math.cos(lean) * 2.6, z];
  for (const [turn, near, far] of [[0.02, 0.55, 1.15], [0.1, 0.6, 1.5], [0.18, 0.55, 1.2], [0.27, 0.6, 1.4], [0.35, 0.55, 1.05]] as const) {
    const [cos, sin] = [Math.cos(turn * Math.PI * 2), Math.sin(turn * Math.PI * 2)];
    tube(b, tip, [[cos * near, sin * near], [cos * far, sin * far]], 'amber', { weight: 0.09, twoSided: true });
  }
}

const COAT: Outline = [[-0.8, -1.4], [-0.8, 0.3], [-1.25, -0.55], [-1.62, -0.36], [-0.95, 1], [-0.34, 1.25], [0, 0.55], [0.34, 1.25], [0.95, 1], [1.62, -0.36], [1.25, -0.55], [0.8, 0.3], [0.8, -1.4]];

function stitchedCoat(b: ModelBuilder): void {
  const spool: Point = [-3.25, 6.05, -1.1];
  barrel(b, spool, [spool[0], spool[1] + 2.1, spool[2]], [[0, 0.86, WOOD.face], [0.12, 0.86, WOOD.face], [0.125, 0.62, of('rose')], [0.3, 0.74, lit('pink')], [0.5, 0.77, of('rose')], [0.7, 0.74, lit('pink')], [0.875, 0.62, of('rose')], [0.88, 0.86, WOOD.top], [1, 0.86, WOOD.top]], { sides: 16, end: WOOD.top });
  const at: Point = [-0.35, 7.9, 0];
  roofFrame(b, [-1.95, 6.08, 1.25, 9.3], 0, 2);
  tube(b, at, COAT, 'pink', { closed: true, weight: 0.13, twoSided: true });
  for (const y of [-0.95, -0.45, 0.05]) tube(b, at, circle(0.18, y, 0.08, 8), 'amber', { closed: true, weight: 0.08, twoSided: true });
  const [tip, eye]: readonly [Point, Point] = [[1.35, 2.95, 0.62], [3.7, 8.5, 0.5]];
  barrel(b, tip, eye, [[0, 0.01, of('steelLight')], [0.12, 0.09, of('steelLight')], [0.8, 0.14, of('enamelLight')], [0.9, 0.2, of('enamelLight')], [1, 0.1, of('enamelLight')]], { sides: 8, end: of('steelLight') });
  const hole: Point = [tip[0] + (eye[0] - tip[0]) * 0.9, tip[1] + (eye[1] - tip[1]) * 0.9, tip[2] + (eye[2] - tip[2]) * 0.9];
  b.at({ x: hole[0], y: hole[1], z: hole[2] + 0.16, roll: -0.4 }, () => slab(b, [-0.055, -0.26, -0.01], [0.055, 0.26, 0.05], 0, of('graphiteDeep')));
  const thread = (path: readonly Point[], steps: number): void => pipe(b, curve(path, steps), { radius: 0.05, sides: 4, paint: lit('pink') });
  thread([[-2.7, 7, -0.7], [-2.1, 6.5, 0], [-1.5, 6.4, 0.05], [-1.15, 6.5, 0.05]], 10);
  thread([[0.45, 6.5, 0.05], [1.4, 6.55, 0.1], [2.5, 7.5, 0.4], [3.2, 8.7, 0.6], hole], 18);
  thread([hole, [4.1, 7.2, 0.8], [3.5, 5.6, 0.5], [3.8, 4.2, 0.4], [4.1, 3.02, 0.2]], 16);
  for (let x = 3.8; x > -4.2; x -= 0.95) pipe(b, [[x, 2.98, 0.02], [x - 0.08, 3.02, 0.13], [x - 0.52, 3.02, 0.13], [x - 0.6, 2.98, 0.02]], { radius: 0.05, sides: 4, paint: lit('pink') });
}

function noodleBowl(b: ModelBuilder): void {
  const z = 1.7;
  slab(b, [-1.15, 3.1, 0], [1.15, 3.24, 2.6], 0.03, slabLook(DARK));
  glint(b, south(0, 3.17, 2.6), [0, 0], [2.1, 0.05], 'amber');
  const china = [[0, 0.62, ENAMEL.face], [0.1, 0.62, ENAMEL.face], [0.12, 0.8, RED.under], [0.4, 1.24, RED.face], [0.72, 1.5, ENAMEL.top], [0.86, 1.58, RED.face], [1, 1.62, RED.top]] as const;
  barrel(b, [0, 3.24, z], [0, 4.7, z], china, { sides: 20 });
  hoop(b, floor(0, 4.66, z), [1.48, 1.62], 0.06, 20, { face: RED.top, inner: RED.under });
  disc(b, floor(0, 4.56, z), 1.52, 20, tinted('#c9772a'), LIFT);
  for (const [x, dz, hue] of [[-0.85, 0.5, 'leafLight'], [0.9, 0.45, 'cream'], [0.15, 0.95, 'rose'], [-0.75, -0.55, 'cream'], [0.8, -0.6, 'leaf']] as const satisfies readonly (readonly [number, number, Hue])[]) disc(b, floor(x, 4.6, z + dz), 0.36, 10, of(hue), LIFT);
  for (let strand = 0; strand < 7; strand++) {
    const lean = -0.36 + strand * 0.12;
    pipe(b, curve([[lean * 1.7, 4.6, z + 0.25 - Math.abs(lean)], [lean * 1.2 - 0.06, 5.2, z + 0.1], [0.02 + lean, 5.72, z], [0.12 + lean, 5.84, z - 0.12], [0.2 + lean, 5.2, z - 0.2]], 7), { radius: 0.06, sides: 4, paint: of('straw') });
  }
  for (const lift of [0, 0.2]) barrel(b, [-0.2 + lift, 5.5 + lift * 0.3, z - 0.1], [0.62 + lift * 2.6, 7.05 + lift, z + 2.1], [[0, 0.05, of('barkDeep')], [0.4, 0.07, RED.face], [1, 0.11, RED.top]], { sides: 7, start: of('barkDeep'), end: GOLD.top });
  for (const [x, neon] of [[-1.75, 'cold'], [-1.2, 'cyan']] as const) tube(b, [x - 0.35, 3.75, z - 0.4], [[0, 0], [0.22, 0.4], [-0.1, 0.85], [0.18, 1.3], [-0.02, 1.7]], neon, { weight: 0.09, twoSided: true });
}

function washDrum(b: ModelBuilder): void {
  const z = -0.35;
  slab(b, [-1.95, 6.05, z - 1.9], [1.35, 9.5, z], 0.12, slabLook(ENAMEL));
  slab(b, [-1.75, 8.86, z], [1.15, 9.3, z + 0.06], 0.02, slabLook(GREY));
  for (const x of [-1.35, -0.9]) disc(b, south(x, 9.08, z + 0.06), 0.14, 10, of('enamelLight'), LIFT);
  glint(b, south(0.55, 9.08, z + 0.06), [0, 0], [0.8, 0.18], 'pink');
  const door = frontAt([-0.3, 7.42, z]);
  disc(b, door, 1.1, 22, NIGHT, LIFT);
  patch(b, door, [0, -0.62], [1.5, 0.5], lit('dimCyan'), LIFT * 2);
  for (const [x, y, size, hue] of [[-0.5, -0.35, 0.42, 'rose'], [0.15, -0.5, 0.46, 'ochre'], [0.6, -0.2, 0.36, 'tealLight'], [0.1, 0.1, 0.34, 'cream']] as const) b.at({ x: -0.3 + x, y: 7.42 + y, z: z + 0.02, roll: x * 0.8, scale: [1.35, 0.72, 0.8] }, () => ball(b, [0, 0, 0], size, shaded({ face: of(hue), top: of(hue), under: of('plum'), side: of(hue) }), 8));
  disc(b, door, 1.06, 22, pane('tint', 0.22), 0.3);
  hoop(b, door, [1.04, 1.34], 0.34, 22, { face: of('steelLight'), outer: of('steel'), inner: of('graphite') });
  hoop(b, door, [1.08, 1.16], 0.37, 22, { face: lit('cyan') });
  roofFrame(b, [1.7, 6.08, 4, 10.4], 0, 1);
  for (const [x, y, size, neon] of [[1.75, 8.7, 0.3, 'cyan'], [2.55, 9.3, 0.46, 'pink'], [3.5, 8.8, 0.34, 'cyan'], [3.2, 10.2, 0.6, 'cyan'], [2, 10.35, 0.26, 'pink'], [2.7, 7.9, 0.24, 'cold']] as const) {
    tube(b, [x, y, 0], circle(0, 0, size, 14), neon, { closed: true, weight: 0.09, twoSided: true });
    tube(b, [x, y, 0], circle(0, 0, size * 0.62, 3, 0.3, 0.44), 'cold', { weight: 0.06, twoSided: true });
  }
}

const SEGMENTS = 8;

function lifebuoy(b: ModelBuilder): void {
  const at: Point = [3.3, 5.05, 0.3];
  for (let part = 0; part < SEGMENTS; part++) {
    const { face, top, under } = part % 2 ? RED : ENAMEL;
    hoop(b, frontAt(at), [0.6, 1.14], 0.36, 3, { face, outer: top, inner: under, back: under }, [part / SEGMENTS, (part + 1) / SEGMENTS]);
  }
  const rope = Array.from({ length: 33 }, (_, step): Point => {
    const turn = (step / 32) * Math.PI * 2;
    const reach = 1.17 + Math.abs(Math.sin(turn * 2)) * 0.16;
    return [at[0] + Math.cos(turn) * reach, at[1] + Math.sin(turn) * reach, 0.48];
  });
  pipe(b, rope, { radius: 0.04, sides: 5, paint: of('straw') });
  bracket(b, at[0], 6.55, 0.6);
  for (const way of [-1, 1]) slab(b, [at[0] + way * 0.85 - 0.06, at[1] - 0.06, 0], [at[0] + way * 0.85 + 0.06, at[1] + 0.06, 0.32], 0, slabLook(DARK));
  for (const [y, neon] of [[3.62, 'cyan'], [3.3, 'dimCyan']] as const) tube(b, [3.3, y, 0.3], Array.from({ length: 13 }, (_, step) => [-1.15 + step * 0.19, Math.sin(step * 1.05) * 0.13] as const), neon, { weight: 0.09 });
}

export const PAIRED_SIGNS = {
  'pawn-balls': { 1: pawnBalls, 2: (b) => blade(b, 3.05, [3.5, 8.6], 'amber', 'dimWarm', { word: 'CASH' }) },
  'pillow': { 1: sleepingPillow },
  'smoked-eels': { 1: smokedEels },
  'spanner': { 1: spanner },
  'stitched-coat': { 1: stitchedCoat },
  'noodle-bowl': { 1: noodleBowl },
  'wash-drum': { 1: washDrum },
  'lifebuoy': { 1: lifebuoy },
} as const satisfies SignBuilds;
