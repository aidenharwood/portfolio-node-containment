import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, disc, hoop, louvres, panelAt, patch, pipe, plate, spot } from '../../kit/hardware.ts';
import { block, cladLook, FRAME, METAL, mount, PALE, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import type { Frame, Row } from '../frame.ts';
import { fin, GOLD, rivets, shard, spike } from '../ornament.ts';
import { AHEAD, gearPaint, headFit, headLine, loop, shell, sweptBack, type GearTone, type Shade } from '../plating.ts';
import { lensAt, muzzle } from '../skirmisher/hoods.ts';

type Place = (x: number, y: number, z: number) => Point;

const onFace = (build: (b: ModelBuilder, body: Frame, at: Place) => void) => (b: ModelBuilder, body: Frame): void => {
  b.part(JOINT.head, () => build(b, body, (x, y, z) => sweptBack(headFit(body)([x, y, z]))));
};

function strapped(b: ModelBuilder, at: Place, y: number, tone: GearTone, radius = 1.2): void {
  const loopAround: readonly Point[] = [[9, y + 1, 16], [14.6, y, 6], [16, y, -5], [11, y - 1, -16], [0, y - 1, -20], [-11, y - 1, -16], [-16, y, -5], [-14.6, y, 6], [-9, y + 1, 16]];
  pipe(b, loopAround.map(([x, up, z]) => at(x, up, z)), { radius, sides: 4, paint: gearPaint(tone, { flat: true }) });
}

function wrap(b: ModelBuilder, body: Frame, y: number, tall: number, depth: number, shades: readonly [Shade, Shade, Shade]): void {
  const line = (level: number, push: number): Row => headLine(body, [[0, level, 17 + push], [8, level, 14.4 + push], [14, level + 0.6, 6 + push * 0.4], [16, level + 1, -3]]);
  b.mirror(() => shell(b, [loop(line(y - 2, 0.4), shades[0]), loop(line(y, depth), shades[1]), loop(line(y + tall, depth), shades[2]), loop(line(y + tall + 2, 0.4))], { flat: true }));
}

const canMask = onFace((b, body, at) => {
  muzzle(b, body, ['strap', 'strap', 'rubber'], ['rubber', 'strap', 'strap']);
  strapped(b, at, 200, 'strap', 1.4);
  barrel(b, at(0, 198, 18), at(0, 193, 31), turned([[0, 5, 'steel'], [0.12, 6.4, 'steelLight'], [0.24, 6, 'main'], [0.8, 6, 'steelLight'], [1, 6.4, 'steelLight']]), { sides: 8, end: gearPaint('graphiteDeep'), flat: true });
  rivets(b, panelAt(at(0, 205, 21), AHEAD), [[-5, 0], [5, 0]], 2);
});

const twinFilter = onFace((b, body, at) => {
  muzzle(b, body, ['main', 'main', 'graphite'], ['light', 'light', 'graphite'], 1);
  strapped(b, at, 201, 'graphite', 1.6);
  b.mirror(() => barrel(b, at(6, 198, 17), at(13, 193, 27), turned([[0, 4.4, 'graphite'], [0.3, 6.4, 'hazard'], [0.5, 6.4, 'graphiteLight'], [1, 6, 'graphiteLight']]), { sides: 8, end: gearPaint('glow'), flat: true }));
  louvres(b, panelAt(at(0, 198, 21), AHEAD), [0, 0], [6, 6], 2, gearPaint('graphiteDeep'), 0.8);
});

const fieldMask = onFace((b, body, at) => {
  muzzle(b, body, ['graphite', 'main', 'graphiteDeep'], ['light', 'main', 'graphite'], 1);
  strapped(b, at, 201, 'graphiteDeep', 1.4);
  const mask = mount(b, panelAt(at(0, 198, 19), AHEAD), [0, 0], [11, 10], 5, 1.6, FRAME);
  patch(b, mask, [0, 1], [7, 2.4], gearPaint('glow'), 0.6);
  b.mirror(() => barrel(b, at(9, 197, 14), at(17, 197, 15), turned([[0, 4, 'graphiteLight'], [0.7, 4.6, 'light'], [1, 3.6, 'light']]), { sides: 6, end: gearPaint('steel'), flat: true }));
});

const jawGuard = onFace((b, body, at) => {
  muzzle(b, body, ['light', 'light', 'main'], ['graphiteDeep', 'graphiteDeep', 'main'], 2);
  b.mirror(() => {
    for (const [x, z] of [[2, 23], [5.4, 21], [9, 17]] as const) spike(b, at(x, 202, z), at(x, 195.6, z + 2), 1.8, ['edge', 'edge']);
    fin(b, [at(12, 200, 9), at(13, 193, 7), at(24, 200, -16), at(22, 208, -14)], 2, PALE, 'glow');
  });
  patch(b, panelAt(at(0, 205, 23), AHEAD), [0, 0], [9, 1.6], gearPaint('glow'), 0.8);
});

const oniJaw = onFace((b, body, at) => {
  muzzle(b, body, ['main', 'main', 'deep'], ['light', 'main', 'deep'], 2);
  const jaw = panelAt(at(0, 197, 22), AHEAD);
  plate(b, { outline: [[-7, 3], [7, 3], [5.6, -4], [-5.6, -4]].map(([x, y]) => spot(jaw, x!, y!)), lift: [0, 0, 2.4], bevel: 0.8 }, cladLook({ face: 'graphiteDeep', top: 'dark', under: 'dark', side: 'dark' }));
  patch(b, jaw, [0, -0.4], [9, 2.4], gearPaint('glow'), 3);
  b.mirror(() => {
    spike(b, at(4.6, 194, 24), at(6.4, 205, 28), 2, ['bone', 'bone']);
    spike(b, at(1.6, 200, 24), at(1.6, 195.6, 25), 1.4, ['bone', 'bone']);
    spike(b, at(12, 201, 10), at(24, 209, 4), 2.6, ['dark', 'edge']);
  });
});

const crystalJaw = onFace((b, body, at) => {
  muzzle(b, body, ['gold', 'gold', 'goldLight'], ['light', 'main', 'gold'], 1);
  const gem = panelAt(at(0, 198, 21), AHEAD);
  plate(b, { outline: [[-5, 0], [0, -6], [5, 0], [0, 6]].map(([x, y]) => spot(gem, x!, y!)), lift: [0, 0, 5], bevel: 3 }, cladLook({ face: 'glow', top: 'glowLight', under: 'glowDeep', side: 'glowDeep' }));
  b.mirror(() => {
    shard(b, at(9, 197, 15), at(20, 190, 22), 2.8);
    shard(b, at(12, 202, 9), at(27, 201, 12), 2.8);
    shard(b, at(13, 205, 3), at(28, 213, -2), 2.6);
  });
});

const tapedGoggles = onFace((b, _body, at) => {
  strapped(b, at, 211, 'strap', 1.8);
  lensAt(b, at(6, 211, 13), at(6.2, 211, 21), 5.8, 'rust');
  lensAt(b, at(-6, 211, 13), at(-6.2, 211, 20), 5.2, 'steelLight', 6);
  block(b, at(-2, 210, 17), at(2, 213, 20), 0, { face: 'strap', top: 'cloth', under: 'strap', side: 'strap' });
});

const wrapVisor = onFace((b, body, at) => {
  wrap(b, body, 209, 5, 4, ['ink', 'glow', 'main']);
  b.mirror(() => mount(b, panelAt(at(15.6, 212, -3), [1, 0, 0]), [0, 0], [9, 9], 3, 1.2, { face: 'main', top: 'light', under: 'deep', side: 'dark' }));
});

const targetVisor = onFace((b, body, at) => {
  strapped(b, at, 212, 'graphiteDeep');
  wrap(b, body, 208.6, 6, 3, ['graphite', 'glass', 'main']);
  lensAt(b, at(-6, 212, 18), at(-6.2, 212, 25), 5, 'graphiteLight');
  patch(b, panelAt(at(6, 211.4, 19.4), AHEAD), [0, 0], [7, 1.4], gearPaint('glow'), 1);
  block(b, at(9, 217, 8), at(14, 221, 16), 0.8, FRAME);
});

const vVisor = onFace((b, body, at) => {
  wrap(b, body, 208, 7, 3, ['graphite', 'glass', 'light']);
  b.mirror(() => {
    plate(b, { outline: headLine(body, [[0.6, 207, 21], [9, 211, 18], [15.6, 217, 8], [9, 215, 18], [0.6, 210.6, 21]]), lift: [0.5, 0, 1.6] }, { face: gearPaint('glow'), side: gearPaint('glow') });
    fin(b, [at(15, 209, 3), at(16, 218, 1), at(24, 228, -26), at(20, 216, -14)], 1.8, PALE, 'glow');
  });
});

const huntersEyes = onFace((b, body, at) => {
  wrap(b, body, 206, 11, 3.4, ['main', 'main', 'light']);
  const face = panelAt(at(0, 211, 20.6), AHEAD);
  for (const side of [1, -1]) {
    plate(b, { outline: [[2, -1], [9, 2.4], [10, 5.6], [3, 2]].map(([x, y]) => spot(face, side * x!, y!, -x! * 0.34)), lift: [0, 0, 1.4] }, { face: gearPaint('glow'), side: gearPaint('glow') });
  }
  b.mirror(() => {
    fin(b, [at(13, 218, 10), at(15, 209, 6), at(28, 224, -10), at(24, 230, -4)], 2, METAL, 'glow');
    spike(b, at(4, 218, 18), at(6, 231, 24), 1.8, ['dark', 'edge']);
  });
});

const starVisor = onFace((b, body, at) => {
  wrap(b, body, 208, 7, 4, ['gold', 'glass', 'goldLight']);
  b.mirror(() => {
    disc(b, panelAt(at(6, 211.6, 19.6), AHEAD), 2.6, 4, gearPaint('glowLight', { priority: 1 }), 1.2);
    for (const [x, y, z, tx, ty, tz] of [[8, 217, 17, 14, 230, 21], [13, 216, 10, 25, 226, 10], [15, 212, 3, 30, 214, -4]] as const) shard(b, at(x, y, z), at(tx, ty, tz), 2.6);
  });
  shard(b, at(0, 217, 20), at(0, 234, 25), 3);
});

const magnifier = onFace((b, _body, at) => {
  strapped(b, at, 217, 'copper', 1);
  const glass = panelAt(at(6.4, 211, 21), AHEAD);
  hoop(b, glass, [4.6, 6.4], 1.8, 10, { face: gearPaint('copper'), back: gearPaint('copper'), outer: gearPaint('copper'), inner: gearPaint('copper') });
  disc(b, glass, 4.7, 10, gearPaint('glow'), 0.8);
  disc(b, panelAt(at(6.4, 211, 21), [0, 0, -1]), 4.7, 10, gearPaint('glowDeep'), -0.4);
  pipe(b, [at(8, 218, 16), at(8, 220, 21), at(7, 217.4, 22)], { radius: 0.9, sides: 4, paint: gearPaint('copper') });
});

const roundSpecs = onFace((b, _body, at) => {
  strapped(b, at, 211, 'ink', 1);
  for (const side of [1, -1]) {
    const glass = panelAt(at(side * 6.4, 211, 17.6), [side * 0.2, 0, 1]);
    barrel(b, glass.centre, spot(glass, 0, 0, 2.6), turned([[0, 6.4, 'ink'], [1, 6.4, 'coat']]), { sides: 10, start: gearPaint('ink'), end: gearPaint('ink'), flat: true });
    disc(b, glass, 4.6, 10, gearPaint('glow'), 3.2);
  }
  block(b, at(-2, 210.4, 18), at(2, 212.4, 20), 0, { face: 'ink', top: 'ink', under: 'steel', side: 'steel' });
});

const tripleLoupe = onFace((b, _body, at) => {
  strapped(b, at, 214, 'graphiteDeep');
  lensAt(b, at(6.4, 211.6, 14), at(6.6, 211.6, 23), 5.4, 'main');
  lensAt(b, at(14, 216, 11), at(16, 217, 18), 3.4, 'steelLight', 6);
  lensAt(b, at(12, 222, 11), at(13, 224, 17), 2.8, 'light', 6);
  patch(b, panelAt(at(-6.4, 211.4, 16.8), AHEAD), [0, 0], [9, 2], gearPaint('glow'), 1.6);
});

const lureLens = onFace((b, body, at) => {
  wrap(b, body, 214, 4, 3, ['graphiteDeep', 'light', 'main']);
  for (const [x, y] of [[-6, 208.6], [6, 208.6]] as const) lensAt(b, at(x, y, 14), at(x * 1.04, y, 21), 4, 'light', 6);
  pipe(b, [at(0, 218, 19), at(0, 236, 24), at(0, 240, 36), at(0, 231, 43)], { radius: [1.8, 1.4, 1, 0.8], sides: 4, paint: gearPaint('main', { flat: true }) });
  barrel(b, at(0, 234, 43), at(0, 225, 43), turned([[0, 1.4, 'glow'], [0.4, 4.4, 'glowLight'], [1, 1.6, 'glow']]), { sides: 7, start: gearPaint('glow'), end: gearPaint('glow'), flat: true });
});

const thirdEye = onFace((b, body, at) => {
  wrap(b, body, 207.6, 6.4, 3, ['gold', 'graphiteDeep', 'gold']);
  const brow = panelAt(at(0, 222, 19.6), [0, 0.2, 1]);
  plate(b, { outline: [[-9, 0], [0, -6], [9, 0], [0, 7]].map(([x, y]) => spot(brow, x!, y!)), lift: [0, 0.4, 2.4], bevel: 1 }, cladLook(GOLD));
  disc(b, brow, 3.4, 8, gearPaint('glow', { priority: 1 }), 3.2);
  disc(b, brow, 1.4, 4, gearPaint('graphiteDeep', { priority: 2 }), 3.8);
  b.mirror(() => patch(b, panelAt(at(6, 211, 18.4), AHEAD), [0, 0], [6, 1.2], gearPaint('glow'), 1.4));
});

const orrery = onFace((b, _body, at) => {
  const centre = at(0, 212, 0);
  hoop(b, panelAt(centre, [0.1, 1, 0.1], [0, 0, 1]), [24, 26.4], 2, 12, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  for (const [turn, size] of [[0, 5], [0.09, 3.4], [-0.09, 3.4], [0.3, 3.6], [0.62, 4]] as const) {
    const [x, z] = [Math.sin(turn * Math.PI * 2) * 25, Math.cos(turn * Math.PI * 2) * 25];
    barrel(b, at(x, 212 - size - z * 0.1, z), at(x, 214 + size - z * 0.1, z), turned([[0, 1, 'glowDeep'], [0.5, size, 'glow'], [1, 1, 'glowLight']]), { sides: 5, start: gearPaint('glowDeep'), end: gearPaint('glowLight'), flat: true });
  }
});

export const RESPIRATORS: Tiered = { scrap: canMask, ferro: twinFilter, plasteel: fieldMask, duralloy: jawGuard, sinter: oniJaw, vaultGlass: crystalJaw };
export const VISORS: Tiered = { scrap: tapedGoggles, ferro: wrapVisor, plasteel: targetVisor, duralloy: vVisor, sinter: huntersEyes, vaultGlass: starVisor };
export const LENSES: Tiered = { scrap: magnifier, ferro: roundSpecs, plasteel: tripleLoupe, duralloy: lureLens, sinter: thirdEye, vaultGlass: orrery };
