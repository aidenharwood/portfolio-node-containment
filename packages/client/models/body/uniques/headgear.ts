import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, curve, disc, hoop, louvres, panelAt, patch, pipe, plate, spot, stencil } from '../../kit/hardware.ts';
import { block, cladLook, mount, SHELL, turned } from '../cladding.ts';
import type { Build } from '../forms.ts';
import type { Frame, Row } from '../frame.ts';
import { GOLD, horn, rivets, spike } from '../ornament.ts';
import { AHEAD, gearPaint, headFit, sweptBack } from '../plating.ts';
import { cap } from '../streetwear.ts';

type Place = (x: number, y: number, z: number) => Point;

const inHead = (build: (b: ModelBuilder, at: Place, body: Frame) => void): Build => (b, body) => {
  b.part(JOINT.head, () => build(b, (x, y, z) => sweptBack(headFit(body)([x, y, z])), body));
};

const trafficCone = inHead((b, at) => {
  plate(b, { outline: [[-22, 215, 20], [22, 215, 20], [22, 213, -24], [-22, 213, -24]].map(([x, y, z]) => at(x!, y!, z!)), lift: [0, 4, 0], bevel: 1.4 }, cladLook({ face: 'main', top: 'light', under: 'deep', side: 'deep' }));
  barrel(b, [0, 217, -2], [0, 249, -5], turned([[0, 18, 'main'], [0.24, 14.6, 'ink'], [0.44, 11.6, 'main'], [0.6, 9.2, 'ink'], [0.76, 6.8, 'main'], [1, 3.4, 'main']]), { sides: 10, end: gearPaint('graphiteDeep') });
  patch(b, panelAt([5, 222, 13], [0.3, 0.4, 1]), [0, 0], [5, 3], gearPaint('graphiteDeep', { priority: 2 }), 1.6);
});

const featherCap: Build = (b, body) => {
  cap(b, body);
  inHead((_, at) => {
    for (const [lean, tall] of [[0, 26], [6, 20]] as const) {
      const spine = curve([[14, 219, -2], [16, 219 + tall * 0.5, -5 - lean], [14, 219 + tall, -13 - lean]], 2).map(([x, y, z]) => at(x, y, z));
      const wide = [1, 2.6, 3.2, 2.6, 0.4];
      b.newSurface();
      b.sheet({ rows: spine.map(([x, y, z], index): Row => [[x, y, z - (wide[index] ?? 0.4)], [x + 0.6, y, z], [x, y, z + (wide[index] ?? 0.4)]]), paint: (band) => ({ ...gearPaint(band >= spine.length - 3 ? 'clothLight' : 'light'), flat: true }), lining: gearPaint('main', { flat: true }) });
      b.newSurface();
    }
  })(b, body);
};

const signalBeak = inHead((b, at) => {
  barrel(b, at(0, 214, -20), at(0, 210, 17), turned([[0, 7, 'clothDeep'], [0.2, 15.6, 'cloth'], [0.6, 17, 'clothLight'], [0.9, 15.4, 'cloth'], [1, 13, 'cloth']]), { sides: 9, start: gearPaint('clothDeep'), end: gearPaint('main'), flat: true });
  const beak: readonly Point[] = [at(0, 210, 15), at(0, 208, 32), at(0, 200, 48), at(0, 187, 57)];
  pipe(b, beak, { radius: [9.4, 7, 4, 0.5], sides: 6, paint: (segment) => gearPaint(segment === 0 ? 'main' : segment === 1 ? 'light' : 'edge', { flat: true }) });
  for (const side of [1, -1]) {
    barrel(b, at(side * 8, 216, 12), at(side * 12, 217, 19), turned([[0, 6.4, 'copper'], [0.6, 6.4, 'copper'], [1, 5, 'goldLight']]), { sides: 8, end: gearPaint('glow'), flat: true });
    rivets(b, panelAt(at(side * 7.4, 208, 27), [side, 0.2, 0.2]), [[0, 0], [5, -2], [-5, 1]], 1.8);
    for (const [lift, back] of [[30, 26], [22, 32], [12, 34]] as const) spike(b, at(side * 5, 222, -10), at(side * (9 + lift * 0.2), 222 + lift, -12 - back), 3.4, ['cloth', lift === 22 ? 'main' : 'clothLight'], 3);
  }
  pipe(b, [at(0, 228, 0), at(0, 246, -4), at(3, 258, -5)], { radius: [1, 0.8, 0.8], sides: 3, paint: gearPaint('steelLight') });
});

const crtHead = inHead((b, at) => {
  const box = (low: Point, high: Point, bevel: number, cladding: typeof SHELL): void => block(b, at(...low), at(...high), bevel, cladding);
  box([-21, 194, -8], [21, 234, 18], 3, { face: 'main', top: 'light', under: 'deep', side: 'deep' });
  box([-14, 199, -25], [14, 229, -7], 4, { face: 'deep', top: 'main', under: 'dark', side: 'dark' });
  const screen = panelAt(at(-3, 215, 18), AHEAD);
  mount(b, screen, [0, 0], [31, 31], 1.6, 0.8, { face: 'glass', top: 'graphiteDeep', under: 'graphiteDeep', side: 'graphiteDeep' });
  patch(b, screen, [0, 0], [27, 27], gearPaint('glowDeep'), 2.2);
  for (const side of [1, -1]) patch(b, screen, [side * 7, 5], [4, 7], gearPaint('glowLight', { priority: 2 }), 2.8);
  for (const [x, y, wide] of [[-8, -4, 3], [-5.4, -7, 3], [0, -8.4, 8], [5.4, -7, 3], [8, -4, 3]] as const) patch(b, screen, [x, y], [wide, 2.8], gearPaint('glowLight', { priority: 2 }), 2.8);
  for (const y of [225, 216]) barrel(b, at(17, y, 17), at(17, y, 21), turned([[0, 2.6, 'steelLight'], [1, 2.2, 'steel']]), { sides: 6, end: gearPaint('steelLight') });
  louvres(b, panelAt(at(17, 204, 18), AHEAD), [0, 0], [5, 9], 3, gearPaint('graphiteDeep'), 0.8);
  for (const side of [1, -1]) {
    pipe(b, [at(side * 2, 234, -2), at(side * 20, 262, -6)], { radius: 0.9, sides: 4, paint: gearPaint('steelLight') });
    barrel(b, at(side * 19, 260, -6), at(side * 22, 265, -6), turned([[0, 2, 'steelLight'], [1, 2, 'steelLight']]), { sides: 5, start: gearPaint('steelLight'), end: gearPaint('steelLight') });
  }
  for (const side of [1, -1]) patch(b, panelAt(at(side * 21, 214, 5), [side, 0, 0]), [0, 0], [14, 20], gearPaint('hazard'), 0.6);
});

const diversBell = inHead((b, at) => {
  barrel(b, at(0, 188, -2), at(0, 242, -2), turned([[0, 21, 'gold'], [0.1, 23, 'goldLight'], [0.16, 18, 'gold'], [0.3, 23, 'gold'], [0.58, 24, 'goldLight'], [0.8, 18, 'goldLight'], [0.94, 9, 'gold'], [1, 5, 'gold']]), { sides: 10, end: gearPaint('goldLight'), flat: true });
  for (const [out, centre, size] of [[[0, 0, 1], [0, 214, 20], 11], [[1, 0, 0.1], [20, 214, 0], 7], [[-1, 0, 0.1], [-20, 214, 0], 7]] as const) {
    const port = panelAt(at(centre[0], centre[1], centre[2]), out);
    hoop(b, port, [size - 1, size + 3], 5, 10, { face: gearPaint('goldLight'), outer: gearPaint('gold'), inner: gearPaint('gold') });
    disc(b, port, size, 10, gearPaint('glass'), 1.6);
    disc(b, port, size * 0.46, 6, gearPaint('glow', { priority: 1 }), 2.2);
    for (const x of [-size * 0.5, size * 0.5]) pipe(b, [spot(port, x, -size, 5), spot(port, x, size, 5)], { radius: 1, sides: 4, paint: gearPaint('gold') });
    rivets(b, port, [[size + 1, 0], [-size - 1, 0], [0, size + 1], [0, -size - 1]], 2.2, 5.6, 'gold');
  }
  pipe(b, [at(-8, 238, -8), at(-14, 250, -14), at(-18, 244, -26), at(-16, 222, -34), at(-12, 196, -30)], { radius: 3, sides: 6, paint: (segment) => gearPaint(segment % 2 ? 'rubber' : 'graphite') });
  for (let step = 0; step < 8; step++) {
    const turn = (step / 8) * Math.PI * 2 + 0.4;
    block(b, at(Math.cos(turn) * 22 - 1.6, 189, Math.sin(turn) * 22 - 3.6), at(Math.cos(turn) * 22 + 1.6, 193, Math.sin(turn) * 22 - 0.4), 0, GOLD);
  }
});

const rebarCrown = inHead((b, at) => {
  for (const y of [216, 221]) pipe(b, Array.from({ length: 11 }, (_, step) => at(Math.sin((step / 10) * Math.PI * 2) * 17, y, Math.cos((step / 10) * Math.PI * 2) * 19 - 1)), { radius: 1.8, sides: 4, paint: (segment) => gearPaint(segment % 3 === 0 ? 'main' : 'rust', { flat: true }), caps: null });
  for (const side of [1, -1]) {
    const beam: readonly Point[] = [at(side * 13, 220, 0), at(side * 26, 234, -2), at(side * 33, 254, -4), at(side * 30, 278, -8)];
    pipe(b, beam, { radius: [2.6, 2.4, 2, 1.2], sides: 5, paint: (segment) => gearPaint(segment % 2 ? 'main' : 'rust', { flat: true }) });
    for (const [from, to] of [[[24, 232, -2], [40, 240, 8]], [[31, 246, -3], [48, 254, 2]], [[33, 256, -4], [22, 268, 4]], [[32, 266, -6], [44, 280, -8]]] as const) pipe(b, [at(side * from[0], from[1], from[2]), at(side * to[0], to[1], to[2])], { radius: [1.8, 1], sides: 4, paint: gearPaint('main', { flat: true }) });
    for (const [x, y] of [[29, 242], [32, 258]] as const) barrel(b, at(side * x, y - 2, -3), at(side * x, y + 2, -3), turned([[0, 3.6, 'steelLight'], [1, 3.6, 'steelLight']]), { sides: 5, start: gearPaint('steelLight'), end: gearPaint('steelLight') });
  }
  block(b, at(-7, 212, 16), at(7, 226, 22), 1.4, { face: 'coatDeep', top: 'coat', under: 'steel', side: 'steel' });
  patch(b, panelAt(at(0, 219, 22), AHEAD), [0, 0], [7, 3], gearPaint('glow'), 0.8);
});

const noVacancy = inHead((b, at) => {
  barrel(b, at(0, 219, -1), at(0, 224, -1), turned([[0, 27, 'graphiteDeep'], [0.5, 28, 'cloth'], [1, 26, 'cloth']]), { sides: 12, start: gearPaint('clothDeep'), end: gearPaint('cloth'), flat: true });
  barrel(b, [0, 222, -1], [-1, 249, -3], turned([[0, 16.6, 'main'], [0.2, 16.6, 'main'], [0.21, 16, 'cloth'], [0.86, 18.6, 'clothLight'], [1, 18, 'clothLight']]), { sides: 11, end: gearPaint('clothDeep'), flat: true });
  const sign = panelAt([0, 236, 19], [0, 0, 1]);
  mount(b, sign, [0, 0], [38, 18], 3, 1, { face: 'graphiteDeep', top: 'gold', under: 'gold', side: 'gold' });
  stencil(b, sign, 'NO', { cell: 1.5, x: 0, y: 4.6, lift: 3.8 }, gearPaint('signal'));
  stencil(b, sign, 'ROOMS', { cell: 1.4, x: 0, y: -4, lift: 3.8 }, gearPaint('glow'));
  for (const side of [1, -1]) horn(b, [at(side * 14, 226, 4), at(side * 24, 236, 4), at(side * 28, 252, 0), at(side * 23, 264, -4)], 3.4, ['gold', 'goldLight']);
});

const redaction = inHead((b, at) => {
  block(b, at(-25, 206, 20), at(25, 217, 24), 0, { face: 'graphiteDeep', top: 'graphiteDeep', under: 'graphiteDeep', side: 'graphiteDeep' });
  for (const [y, from, to] of [[219.4, -19, 30], [203.4, -31, 12]] as const) block(b, at(from, y, 21), at(to, y + 1.6, 22.6), 0, { face: 'signal', top: 'signal', under: 'signal', side: 'signal' });
  patch(b, panelAt(at(0, 211.4, 24), AHEAD), [15, 0], [14, 2], gearPaint('glow'), 0.8);
});

export const UNIQUE_HEADGEAR = {
  'traffic-cone': { slot: 'head', hides: ['hair'], build: trafficCone },
  'feather-cap': { slot: 'head', hides: [], build: featherCap },
  'signal-beak': { slot: 'head', hides: ['head', 'hair', 'jaw'], build: signalBeak },
  'please-stand-by': { slot: 'head', hides: ['head', 'hair', 'jaw'], build: crtHead },
  'divers-bell': { slot: 'head', hides: ['head', 'hair', 'jaw'], build: diversBell },
  'rebar-crown': { slot: 'head', hides: [], build: rebarCrown },
  'no-vacancy': { slot: 'head', hides: [], build: noVacancy },
  'the-redaction': { slot: 'eyes', hides: [], build: redaction },
} as const;
