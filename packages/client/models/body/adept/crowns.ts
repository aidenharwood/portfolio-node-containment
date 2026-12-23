import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, curve, disc, hoop, panelAt, patch, pipe, plate, spot } from '../../kit/hardware.ts';
import { cladLook, FRAME, hose, mount, OUTWARD, PALE, prism, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import type { Frame, Row } from '../frame.ts';
import { CRYSTAL, fin, GOLD, shard, SOLID_CRYSTAL, spike } from '../ornament.ts';
import { AHEAD, BEHIND, gearPaint, headFit, headLine, loop, shell, sweptBack, type GearTone, type Shade } from '../plating.ts';

type Place = (x: number, y: number, z: number) => Point;

const inHead = (build: (b: ModelBuilder, body: Frame, at: Place) => void) => (b: ModelBuilder, body: Frame): void => {
  b.part(JOINT.head, () => build(b, body, (x, y, z) => sweptBack(headFit(body)([x, y, z]))));
};

const DOME: readonly Row[] = [
  [[0, 218, 18], [7, 218, 16], [13, 216, 9], [15, 208, -1], [12, 203, -13], [0, 201, -17]],
  [[0, 221, 18], [7, 221, 16], [13, 219, 9], [15, 214, -1], [13, 211, -14], [0, 210, -19]],
  [[0, 229, 13], [6, 229, 11], [11, 227, 6], [13, 225, -2], [10, 224, -13], [0, 224, -17]],
  [[0, 234, 3], [4, 234, 2], [7, 233, 0], [8, 232, -4], [6, 231, -9], [0, 231, -11]],
  [[0, 235, -3], [0, 235, -3], [0, 235, -3], [0, 235, -3], [0, 235, -3], [0, 235, -3]],
];

const cap = (b: ModelBuilder, body: Frame, shades: readonly [Shade, Shade, Shade, Shade], rise = 0): void => {
  b.mirror(() => shell(b, DOME.map((row, index) => loop(headLine(body, row.map(([x, y, z]): Point => [x, y + (rise * index) / 4, z])), shades[index] ?? null)), { flat: true }));
};

function veil(b: ModelBuilder, body: Frame, shades: readonly [Shade, Shade, Shade]): void {
  b.mirror(() => shell(b, [
    loop(headLine(body, [[0, 189, 11], [5, 189, 10], [10, 192, 6], [13, 196, -3]]), 'graphiteDeep'),
    loop(headLine(body, [[0, 190, 21], [5, 193, 18], [12, 198, 8], [14, 200, -3]]), shades[0]),
    loop(headLine(body, [[0, 206, 23], [8, 208, 18], [14, 210, 9], [15.4, 210, -3]]), shades[1]),
    loop(headLine(body, [[0, 217, 21], [8, 218, 18], [14, 217, 10], [15.4, 215, -3]]), shades[2]),
    loop(headLine(body, [[0, 225, 15], [6, 225, 13], [11, 223, 7], [12, 222, -3]])),
  ], { flat: true }));
}

const foil = inHead((b, body, at) => {
  cap(b, body, [['steelLight', 'steel', 'steelLight', 'steel', 'steelLight'], ['steelLight', 'ink', 'steelLight', 'steel', 'steelLight'], ['steel', 'steelLight', 'ink', 'steelLight', 'steel'], ['ink', 'steelLight', 'steel', 'steelLight', 'ink']], 5);
  pipe(b, [[0, 218, 20], [9, 217, 17], [15, 213, 7], [17, 209, -4], [11, 205, -17], [0, 204, -21], [-11, 205, -17], [-17, 209, -4], [-15, 213, 7], [-9, 217, 17], [0, 218, 20]].map(([x, y, z]) => at(x!, y!, z!)), { radius: 1.8, sides: 4, paint: gearPaint('strap', { flat: true }), caps: null });
  b.mirror((side) => {
    pipe(b, [at(8, 232, 2), at(15, 244, 2), at(12, 252, 0), at(24, 262 + side * 4, -2)], { radius: 0.9, sides: 4, paint: gearPaint('steelLight') });
    barrel(b, at(22, 258 + side * 4, -2), at(27, 266 + side * 4, -2), turned([[0, 2, 'steelLight'], [0.5, 4, 'ink'], [1, 2, 'steelLight']]), { sides: 5, start: gearPaint('steelLight'), end: gearPaint('steelLight'), flat: true });
    barrel(b, at(14, 211, 0), at(22, 211, 0), turned([[0, 5, 'copper'], [0.25, 6.4, 'copper'], [0.5, 5, 'copper'], [0.75, 6.4, 'copper'], [1, 4.4, 'steel']]), { sides: 7, end: gearPaint(side === 1 ? 'glow' : 'steel'), flat: true });
  });
  hose(b, curve([at(18, 209, -4), at(20, 199, -10), at(9, 194, -20), at(-9, 196, -20), at(-18, 206, -6)], 2), 1.2, undefined, ['hazard', 'signal']);
});

const damper = inHead((b, body, at) => {
  cap(b, body, ['main', ['light', 'light', 'main', 'main', 'deep'], ['light', 'light', 'main', 'main', 'main'], 'light']);
  const ring = panelAt(at(0, 219, -1), [0, 1, 0.16], [0, 0, 1]);
  hoop(b, ring, [22, 27], 5, 14, { face: gearPaint('ink'), back: gearPaint('steel'), outer: gearPaint('coat'), inner: gearPaint('steelLight') });
  hoop(b, { ...ring, centre: spot(ring, 0, 0, 1.6) }, [27.2, 28], 1.8, 14, { face: gearPaint('glow'), back: gearPaint('glow'), outer: gearPaint('glow'), inner: gearPaint('glow') });
  b.mirror(() => {
    prism(b, [[[12, 215, 3], [12, 215, -5], [12, 221, -5], [12, 221, 3]], [[23, 216, 3], [23, 216, -5], [23, 221, -5], [23, 221, 3]]].map((row) => row.map(([x, y, z]) => at(x!, y!, z!))), () => 'graphiteLight', [null, 'steel']);
    const pod = mount(b, panelAt(at(14, 207, -2), OUTWARD), [0, 0], [13, 15], 6, 2, { face: 'coat', top: 'coatLight', under: 'coatDeep', side: 'coatDeep' });
    disc(b, pod, 4, 8, gearPaint('glow'), 0.6);
  });
  patch(b, panelAt(at(0, 224, 16.6), [0, 0.4, 1]), [0, 0], [7, 3], gearPaint('glow'), 1.4);
});

const NODES: readonly Point[] = [[9, 227, 7], [13, 220, -4], [8, 229, -8]];

function neural(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  const point = (at: Point): Point => line([at])[0]!;
  b.part(JOINT.head, () => {
    cap(b, body, ['graphiteLight', ['graphite', 'graphite', 'graphite', 'graphite', 'graphiteDeep'], 'graphite', 'graphiteLight']);
    b.mirror((side) => {
      for (const [x, y, z] of NODES) {
        const out: Point = [x, (y - 214) * 1.1, z + 2];
        const at = point([x, y, z]);
        const size = Math.hypot(...out);
        barrel(b, at, [at[0] + (out[0] / size) * 3.6, at[1] + (out[1] / size) * 3.6, at[2] + (out[2] / size) * 3.6], turned([[0, 3.2, 'steel'], [1, 2.4, 'steel']]), { sides: 5, end: gearPaint('glow'), flat: true });
      }
      const pod = mount(b, panelAt(point([13, 208, -2]), OUTWARD), [0, 0], [10, 13], 4.6, 1.2, side === 1 ? PALE : FRAME);
      patch(b, pod, [0, 3], [5, 2], gearPaint('glow'), 0.6);
    });
    const front = mount(b, panelAt(point([0, 224, 15]), [0, 0.35, 1]), [0, 0], [9, 7], 3.4, 1, PALE);
    patch(b, front, [0, 0], [5, 2.6], gearPaint('glow'), 0.6);
    plate(b, { outline: line([[1, 209, 20], [12, 210, 14], [13, 216, 14], [1, 216, 20]]), lift: [0.5, 0, 0.8], bevel: 0 }, { face: gearPaint('glow'), side: gearPaint('graphiteDeep') });
    prism(b, [line([[13, 211, 13], [14.4, 211, 13], [14.4, 215, 13], [13, 215, 13]]), line([[15, 209, 1], [16.4, 209, 1], [16.4, 213, 1], [15, 213, 1]])], () => 'graphiteDeep');
    prism(b, [line([[-13, 204, 6], [-15, 204, 6], [-15, 202, 6], [-13, 202, 6]]), line([[-5, 199, 20], [-6, 198, 20], [-6, 197, 20], [-5, 197, 20]])], () => 'graphiteDeep', [null, 'steel']);
  });
  const braid = (x: number, tone: GearTone): void => hose(b, curve([point([x, 226, -14]), point([x * 1.3, 214, -24]), [x * 1.4, 196, -26], [x, 178, -20]], 2), 1.8, [JOINT.head, JOINT.head, JOINT.head, JOINT.head, JOINT.chest, JOINT.chest, JOINT.chest], [tone, 'graphiteDeep']);
  braid(-5, 'hazard');
  braid(0, 'graphiteLight');
  braid(5, 'signal');
}

const leviathan = inHead((b, body, at) => {
  cap(b, body, ['graphiteDeep', ['light', 'light', 'main', 'main', 'deep'], 'main', 'light'], 4);
  for (const [lean, tall, back] of [[0, 34, -14], [0.42, 31, -16], [-0.42, 31, -16], [0.86, 26, -18], [-0.86, 26, -18], [1.3, 21, -18], [-1.3, 21, -18]] as const) {
    const [out, up] = [Math.sin(lean), Math.cos(lean)];
    const root = at(out * 11, 222 + up * 9, -9);
    const tip = at(out * (11 + tall), 222 + up * (9 + tall), back - 8);
    fin(b, [[root[0] - up * 4, root[1] + out * 4, root[2]], [root[0] + up * 4, root[1] - out * 4, root[2]], [tip[0] + up * 1.4, tip[1] - out * 1.4, tip[2]], [tip[0] - up * 1.4, tip[1] + out * 1.4, tip[2]]], 2, Math.abs(lean) === 0.42 ? PALE : { face: 'main', top: 'light', under: 'deep', side: 'dark' }, 'glow');
  }
  for (const [x, foot] of [[-9, 196], [-5.4, 191], [-1.8, 188], [1.8, 188], [5.4, 191], [9, 196]] as const) prism(b, [[[x - 1.4, 218, 20 - Math.abs(x) * 0.36], [x + 1.4, 218, 20 - Math.abs(x) * 0.36], [x + 1.4, 218, 18.6 - Math.abs(x) * 0.36], [x - 1.4, 218, 18.6 - Math.abs(x) * 0.36]], [[x - 1, foot, 24 - Math.abs(x) * 0.4], [x + 1, foot, 24 - Math.abs(x) * 0.4], [x + 1, foot, 22.6 - Math.abs(x) * 0.4], [x - 1, foot, 22.6 - Math.abs(x) * 0.4]]].map((row) => row.map(([u, v, w]) => at(u!, v!, w!))), () => (Math.abs(x) > 8 ? 'glowDeep' : Math.abs(x) < 3 ? 'glowLight' : 'glow'), ['glowDeep', 'glowLight']);
  b.mirror(() => {
    barrel(b, at(14, 209, -2), at(20, 209, -3), turned([[0, 6.4, 'graphite'], [0.5, 6.4, 'light'], [1, 4, 'light']]), { sides: 7, end: gearPaint('glow'), flat: true });
    fin(b, [at(17, 214, -2), at(17, 202, -3), at(30, 198, -22), at(28, 212, -20)], 2, PALE, 'glow');
  });
});

const thorns = inHead((b, body, at) => {
  cap(b, body, ['graphiteDeep', 'graphite', 'graphite', 'graphiteLight'], 1);
  veil(b, body, [['main', 'deep', 'graphite'], ['main', 'main', 'graphite'], ['light', 'main', 'graphite']]);
  const face = panelAt(at(0, 208, 23), AHEAD);
  plate(b, { outline: [[0, -9], [3.4, 1], [0, 11], [-3.4, 1]].map(([x, y]) => spot(face, x!, y!)), lift: [0, 0, 2], bevel: 0.6 }, { face: gearPaint('graphiteDeep'), side: gearPaint('gold'), bevel: gearPaint('goldLight') });
  plate(b, { outline: [[0, -6], [1.8, 1], [0, 8], [-1.8, 1]].map(([x, y]) => spot(face, x!, y!, 2)), lift: [0, 0, 1.4] }, { face: gearPaint('glowLight'), side: gearPaint('glow') });
  const ring: readonly Point[] = Array.from({ length: 13 }, (_, step) => {
    const turn = (step / 12) * Math.PI * 2;
    return at(Math.sin(turn) * 17.4, 222 - Math.cos(turn) * -2.6, Math.cos(turn) * 19.4 - 1);
  });
  pipe(b, ring, { radius: 2, sides: 4, paint: (segment) => gearPaint(segment % 2 ? 'dark' : 'graphiteLight', { flat: true }), caps: null });
  for (let step = 0; step < 11; step++) {
    const turn = ((step + 0.5) / 11) * Math.PI * 2;
    const [x, z] = [Math.sin(turn), Math.cos(turn)];
    const tall = step % 2 ? 14 : 25;
    spike(b, at(x * 17, 223, z * 19 - 1), at(x * (22 + tall * 0.3), 224 + tall, z * (24 + tall * 0.3) - 1), 2.6, step % 2 ? ['dark', 'edge'] : ['gold', 'glow'], 4);
  }
  b.mirror((side) => {
    pipe(b, [at(15, 218, 12), at(18, 208, 13), at(17, 196, 14)], { radius: 0.9, sides: 4, paint: gearPaint('gold') });
    patch(b, panelAt(at(17, 191, 14.6), AHEAD), [0, 0], [6, 11], gearPaint('ink'), 0.4);
    patch(b, panelAt(at(17, 191, 14.2), BEHIND), [0, 0], [6, 11], gearPaint('ink'), 0);
    patch(b, panelAt(at(17, 191, 14.6), AHEAD), [0, side], [2, 7], gearPaint('glow'), 1.2);
  });
});

const singularity = inHead((b, body, at) => {
  cap(b, body, ['glass', 'glass', 'sheen', 'glass'], 1);
  veil(b, body, ['glass', 'glass', ['sheen', 'glass', 'glass']]);
  const face = panelAt(at(0, 210, 24), AHEAD);
  hoop(b, face, [5.4, 7.6], 1.4, 12, { face: gearPaint('glowLight'), back: gearPaint('glow'), outer: gearPaint('glow'), inner: gearPaint('glowDeep') });
  disc(b, face, 2.4, 6, gearPaint('glowLight'), 1);
  const centre = at(0, 214, -2);
  for (const [radius, wide, out, tone] of [[31, 3, [0.24, 0.92, -0.42], 'gold'], [35, 2.4, [-0.2, 0.84, 0.52], 'light']] as const) {
    const orbit = panelAt(centre, out, [0, 0, 1]);
    for (const from of [0.04, 0.37, 0.7]) hoop(b, orbit, [radius, radius + wide], 2, 4, { face: gearPaint(tone), back: gearPaint(tone), outer: gearPaint(tone === 'gold' ? 'goldLight' : 'edge'), inner: gearPaint(tone) }, [from, from + 0.27]);
  }
  shard(b, at(0, 239, -3), at(0, 288, -5), 6, SOLID_CRYSTAL, 5);
  shard(b, at(0, 246, 3), at(0, 236, 3), 3);
  b.mirror(() => {
    shard(b, at(9, 238, -4), at(17, 270, -8), 4.4, CRYSTAL);
    shard(b, at(15, 232, -8), at(31, 254, -14), 3.8, SOLID_CRYSTAL);
    plate(b, { outline: headLine(body, [[9, 224, 15], [15.6, 216, 5], [14, 198, 7], [12, 208, 14]]), lift: [1.4, 0, 0.8], bevel: 0.6 }, cladLook(GOLD));
  });
});

export const CROWNS: Tiered = { scrap: foil, ferro: damper, plasteel: neural, duralloy: leviathan, sinter: thorns, vaultGlass: singularity };
