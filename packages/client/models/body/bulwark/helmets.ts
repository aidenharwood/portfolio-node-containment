import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, curve, hoop, louvres, panelAt, patch, pipe, plate, spot } from '../../kit/hardware.ts';
import { block, boxRing, BRIGHT, cladLook, FRAME, hose, METAL, mount, prism, SHELL, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import type { Frame, Row } from '../frame.ts';
import { fin, GOLD, horn, rivets, shard, spike } from '../ornament.ts';
import { AHEAD, BEHIND, gearPaint, headFit, headLine, loop, mix, shell, sweptBack, type Shade } from '../plating.ts';

type Layer = readonly [row: Row, shade: Shade];

export function skull(b: ModelBuilder, body: Frame, layers: readonly Layer[], cap: Parameters<typeof gearPaint>[0]): void {
  const rows = layers.map(([row]) => headLine(body, row));
  const top = rows.at(-1)!;
  b.mirror(() => {
    shell(b, rows.map((row, index) => loop(row, layers[index]![1])), { flat: true });
    b.facet([...top, top[0]!], [0, 1, 0], gearPaint(cap, { flat: true }));
  });
}

const fitted = (body: Frame) => (x: number, y: number, z: number): Point => sweptBack(headFit(body)([x, y, z]));

function bucket(b: ModelBuilder, body: Frame): void {
  const at = fitted(body);
  b.part(JOINT.head, () => {
    skull(b, body, [
      [[[0, 191, 15], [8, 191, 14], [14, 192, 7], [15, 193, -4], [11, 193, -14], [0, 193, -17]], 'rust'],
      [[[0, 204, 18], [9, 204, 17], [15, 204, 8], [16, 204, -4], [12, 204, -15], [0, 204, -18]], ['deep', 'deep', 'main', 'deep', 'main']],
      [[[0, 224, 18], [9, 224, 17], [15, 224, 8], [16, 224, -4], [12, 224, -15], [0, 224, -18]], 'rust'],
      [[[0, 229, 19], [10, 229, 18], [16, 229, 8], [17, 229, -4], [13, 229, -16], [0, 229, -19]], 'light'],
      [[[0, 234, 14], [7, 234, 13], [12, 234, 6], [13, 234, -4], [10, 234, -12], [0, 234, -14]], null],
    ], 'deep');
    const mask = panelAt(at(0, 209, 17), AHEAD);
    plate(b, { outline: ([[-11, 195, 17], [12, 196, 17], [13, 222, 17], [-12, 221, 17]] as const).map(([x, y, z]) => at(x, y, z)), lift: [0, 0, 4], bevel: 1 }, cladLook(SHELL));
    patch(b, mask, [-5.4, 4], [9, 4], gearPaint('glass'), 4.6);
    patch(b, mask, [-5.4, 4], [6, 1.4], gearPaint('glow'), 5);
    barrel(b, spot(mask, 6, 4, 3.4), spot(mask, 6, 4, 9), turned([[0, 5.6, 'steel'], [0.6, 5.6, 'steelLight'], [1, 4.4, 'steelLight']]), { sides: 8, end: gearPaint('glow'), flat: true });
    rivets(b, mask, [[-9.4, 10], [10, 10.4], [-9, -11.4], [9.6, -11]], 2, 4.8);
    patch(b, mask, [0, -6], [24, 3], gearPaint('strap'), 4.9);
    barrel(b, at(6, 199, 19), at(11, 196, 29), turned([[0, 4.6, 'steel'], [0.8, 4.6, 'rust'], [1, 3.8, 'steel']]), { sides: 7, end: gearPaint('graphiteDeep'), flat: true });
    pipe(b, [at(15, 214, -4), at(18, 222, -5), at(17, 236, -7), at(21, 246, -8)], { radius: 0.9, sides: 3, paint: gearPaint('steelLight') });
    block(b, at(-20, 210, -8), at(-15, 221, 2), 0, FRAME);
  });
}

function riot(b: ModelBuilder, body: Frame): void {
  const at = fitted(body);
  b.part(JOINT.head, () => {
    skull(b, body, [
      [[[0, 190, 12], [7, 190, 11], [13, 191, 5], [16, 191, -5], [12, 190, -16], [0, 190, -20]], 'graphiteDeep'],
      [[[0, 197, 17], [8, 197, 15], [14, 197, 7], [16, 199, -5], [13, 198, -17], [0, 198, -21]], ['graphite', 'graphite', 'graphite', 'main', 'main']],
      [[[0, 220, 19], [9, 220, 17], [16, 220, 7], [17, 219, -5], [13, 218, -17], [0, 218, -20]], 'main'],
      [[[0, 230, 17], [8, 230, 15], [14, 229, 6], [15, 229, -6], [11, 228, -15], [0, 228, -17]], 'light'],
      [[[0, 238, 8], [5, 238, 7], [8, 237, 3], [9, 237, -5], [6, 236, -10], [0, 236, -11]], null],
    ], 'light');
    b.mirror(() => {
      shell(b, [
        loop(headLine(body, [[0, 194, 19], [9, 194, 17], [16, 196, 8], [17, 199, -1]]), 'steel'),
        loop(headLine(body, [[0, 197, 24], [11, 197, 21], [18, 198, 9], [19, 200, -1]]), 'glass'),
        loop(headLine(body, [[0, 209, 26], [11, 209, 23], [19, 209, 10], [19, 209, -1]]), ['sheen', 'glass', 'glass']),
        loop(headLine(body, [[0, 219, 25], [11, 219, 22], [19, 219, 9], [19, 218, -1]]), 'glow'),
        loop(headLine(body, [[0, 221, 24], [11, 221, 21], [19, 221, 9], [19, 220, -1]]), 'steelLight'),
        loop(headLine(body, [[0, 224, 21], [10, 224, 18], [16, 223, 7], [17, 222, -1]]), null),
      ], { flat: true });
      barrel(b, at(16, 211, -4), at(23, 211, -4), turned([[0, 7.4, 'dark'], [0.6, 7.4, 'main'], [1, 5, 'light']]), { sides: 8, end: gearPaint('steelLight'), flat: true });
      plate(b, { outline: headLine(body, [[15, 201, -4], [15, 189, -2], [15, 186, -14], [15, 200, -16]]), lift: [3.4, 0, 0], bevel: 1.2 }, cladLook(SHELL));
    });
    const ridge = [at(0, 226, 19), at(0, 238, 9), at(0, 239, -6), at(0, 230, -18)];
    for (let step = 0; step < 3; step++) plate(b, { outline: [[-3.4, ridge[step]!], [3.4, ridge[step]!], [3.4, ridge[step + 1]!], [-3.4, ridge[step + 1]!]].map(([x, point]) => [x as number, (point as Point)[1], (point as Point)[2]] as Point), lift: step === 0 ? [0, 1.6, 2] : step === 1 ? [0, 3, 0] : [0, 2, -2.4], bevel: 0.8 }, cladLook(step === 1 ? { ...SHELL, face: 'hazard', top: 'hazard' } : FRAME));
    const chin = mount(b, panelAt(at(0, 193, 17), AHEAD), [0, 0], [16, 9], 7, 1.6, FRAME);
    louvres(b, chin, [0, 0], [10, 5], 2, gearPaint('steelLight'), 0.6);
  });
}

function sealed(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  const point = (at: Point): Point => line([at])[0]!;
  const crown: readonly Row[] = [
    line([[0, 223, 20], [9, 223, 18], [15, 222, 8], [16, 221, -5], [12, 220, -16], [0, 220, -19]]),
    line([[0, 226, 23], [10, 226, 20], [16, 225, 8], [17, 224, -5], [13, 223, -17], [0, 223, -20]]),
    line([[0, 235, 18], [8, 235, 16], [14, 234, 6], [15, 234, -6], [11, 233, -16], [0, 233, -18]]),
    line([[0, 239, 10], [6, 239, 9], [9, 239, 3], [10, 239, -5], [7, 238, -11], [0, 238, -12]]),
  ];
  b.part(JOINT.head, () => {
    b.mirror((side) => {
      shell(b, [
        loop(line([[0, 191, 12], [6, 191, 11], [11, 193, 5], [13, 194, -4], [9, 194, -12], [0, 194, -14]]), 'graphiteDeep'),
        loop(line([[0, 194, 19], [8, 194, 17], [14, 196, 7], [15, 197, -5], [11, 197, -15], [0, 197, -18]]), ['graphite', 'graphite', 'main', 'main', 'main']),
        loop(line([[0, 205, 20], [9, 205, 18], [15, 206, 8], [16, 206, -5], [12, 206, -16], [0, 206, -19]]), [null, null, 'main', 'main', 'main']),
        loop(crown[0]!, ['edge', 'edge', 'light', 'light', 'light']),
        loop(crown[1]!, 'main'),
        loop(crown[2]!, 'light'),
        loop(crown[3]!),
      ], { flat: true });
      b.facet([...crown[3]!, crown[3]![0]!], [0, 1, 0], gearPaint('edge', { flat: true }));
      shell(b, [
        loop(line([[0, 205, 20], [9, 205, 18], [15, 206, 8], [16, 209, 0]]), 'graphiteDeep'),
        loop(line([[0, 207, 24], [10, 207, 21], [17, 208, 9], [18, 210, 0]]), 'glass'),
        loop(line([[0, 211, 25], [11, 211, 22], [18, 212, 9], [18, 212, 0]]), 'glow'),
        loop(line([[0, 216, 25], [11, 216, 22], [18, 216, 9], [18, 215, 0]]), ['sheen', 'glass', 'glass']),
        loop(line([[0, 223, 21], [9, 223, 19], [16, 222, 9], [17, 219, 0]])),
      ], { flat: true });
      const ridge = [...crown.slice(1).map((row) => mix(row[0]!, row[1]!, 3.4 / row[1]![0])), ...[...crown].reverse().map((row) => mix(row[5]!, row[4]!, 3.4 / row[4]![0]))].map(([x, y, z]): Point => [x, 212 + (y - 212) * 1.03, -2 + (z + 2) * 1.04]);
      b.newSurface();
      for (let step = 0; step + 1 < ridge.length; step++) {
        const [from, to] = [ridge[step]!, ridge[step + 1]!];
        b.facet([[0, from[1], from[2]], from, to, [0, to[1], to[2]]], [0, (from[1] + to[1]) / 2 - 212, (from[2] + to[2]) / 2 + 2], gearPaint('graphiteDeep', { flat: true, priority: 1 }));
      }
      b.newSurface();
      barrel(b, point([8, 200, 14]), point([14, 197, 23]), turned([[0, 5.4, 'graphiteLight'], [0.7, 5.4, 'hazard'], [1, 5, 'hazard']]), { sides: 6, end: gearPaint('graphiteDeep') });
      barrel(b, point([15, 213, -6]), point([21, 213, -6]), turned([[0, 7, 'graphite'], [0.6, 7, 'graphiteLight'], [1, 4.6, 'graphiteLight']]), { sides: 6, upward: [0, 1, 0], end: gearPaint(side === 1 ? 'glow' : 'steel'), flat: true });
    });
    const mask = mount(b, panelAt(point([0, 199.5, 17]), AHEAD), [0, 0], [14, 11], 10, 2, FRAME);
    louvres(b, mask, [0, 0], [8, 7], 2, gearPaint('graphiteDeep'), 0.6);
    const lamp = mount(b, panelAt(point([10, 229, 15]), AHEAD), [0, 0], [8, 6], 8, 0, FRAME);
    patch(b, lamp, [0, 0], [5, 3], gearPaint('ink', { glow: true }), 0.6);
    prism(b, [boxRing(...point([19, 216, -8]), 1, 1, 0), boxRing(...point([20, 247, -10]), 1, 1, 0)].map((ring) => [ring[0]!, ring[1]!, ring[4]!, ring[5]!]), () => 'graphiteDeep', [null, 'signal']);
    mount(b, panelAt(point([0, 204, -17]), BEHIND), [0, 0], [12, 12], 8, 1.6, FRAME);
  });
  hose(b, curve([point([-12, 196, 18]), [-19, 188, 21], [-19, 176, 25], [-13, 163, 25]], 2), 2.4, [JOINT.head, JOINT.head, JOINT.chest, JOINT.chest, JOINT.chest, JOINT.chest, JOINT.chest]);
}

function shark(b: ModelBuilder, body: Frame): void {
  const at = fitted(body);
  b.part(JOINT.head, () => {
    skull(b, body, [
      [[[0, 191, 12], [5, 191, 11], [11, 192, 5], [13, 194, -4], [10, 196, -15], [0, 197, -19]], 'graphiteDeep'],
      [[[0, 192, 24], [5, 194, 20], [13, 197, 9], [15, 200, -4], [12, 203, -19], [0, 204, -25]], ['main', 'main', 'light', 'main', 'deep']],
      [[[0, 206, 23], [9, 210, 18], [15, 213, 8], [17, 214, -5], [13, 215, -21], [0, 216, -29]], ['graphiteDeep', 'graphiteDeep', 'light', 'main', 'deep']],
      [[[0, 214, 23], [9, 219, 18], [15, 222, 7], [16, 224, -6], [12, 226, -22], [0, 228, -31]], ['light', 'edge', 'light', 'main', 'main']],
      [[[0, 231, 15], [6, 232, 12], [11, 232, 4], [12, 233, -7], [8, 233, -20], [0, 234, -26]], 'light'],
      [[[0, 237, 3], [3, 237, 2], [5, 237, -1], [5, 238, -7], [3, 238, -15], [0, 238, -18]], null],
    ], 'edge');
    b.mirror(() => {
      plate(b, { outline: headLine(body, [[0.6, 205, 23.4], [10, 209, 18.6], [16.4, 215, 8], [10, 215.6, 18.4], [0.6, 210, 23.4]]), lift: [0.6, 0, 1.6] }, { face: gearPaint('glow'), side: gearPaint('glow') });
      fin(b, [at(15, 203, 4), at(17, 218, -4), at(26, 229, -38), at(19, 208, -20)], 2, METAL, 'edge');
      fin(b, [at(11, 195, 12), at(14, 201, 6), at(23, 196, -20), at(14, 192, -2)], 2, BRIGHT, 'glow');
      for (const y of [197, 200.6]) patch(b, panelAt(at(8, y, 18), [0.75, 0, 1]), [0, 0], [6, 1.6], gearPaint('graphiteDeep'), 1.4);
    });
    fin(b, [at(0, 232, 14), at(0, 232, -24), at(0, 264, -46), at(0, 251, -8)], 3, SHELL, 'glow');
  });
}

function oni(b: ModelBuilder, body: Frame): void {
  const at = fitted(body);
  b.part(JOINT.head, () => {
    skull(b, body, [
      [[[0, 190, 13], [6, 190, 12], [11, 192, 6], [13, 194, -4], [10, 194, -13], [0, 194, -16]], 'graphiteDeep'],
      [[[0, 191, 21], [7, 193, 18], [13, 197, 9], [15, 199, -4], [12, 199, -15], [0, 199, -18]], ['clothDeep', 'cloth', 'graphiteDeep', 'graphite', 'graphite']],
      [[[0, 207, 21], [9, 208, 18], [15, 210, 8], [16, 211, -5], [12, 211, -16], [0, 211, -19]], ['graphiteDeep', 'graphiteDeep', 'graphiteDeep', 'graphite', 'graphite']],
      [[[0, 217, 21], [10, 219, 18], [16, 219, 8], [17, 219, -5], [13, 219, -17], [0, 219, -20]], ['light', 'main', 'light', 'main', 'light']],
      [[[0, 231, 15], [7, 231, 13], [12, 230, 5], [13, 230, -6], [10, 230, -14], [0, 230, -16]], ['edge', 'light', 'edge', 'light', 'edge']],
      [[[0, 238, 3], [3, 238, 2], [5, 238, 0], [5, 238, -4], [3, 238, -7], [0, 238, -8]], null],
    ], 'edge');
    b.mirror(() => {
      for (const [level, flare] of [[214, 0], [206, 5], [198, 10]] as const) {
        shell(b, [
          loop(headLine(body, [[15, level, 9 - flare * 0.2], [18, level, -5], [14, level, -18], [0, level, -22]]), 'dark'),
          loop(headLine(body, [[20 + flare, level - 9, 8 - flare * 0.2], [23 + flare, level - 9, -7], [17 + flare * 0.7, level - 9, -23 - flare * 0.6], [0, level - 9, -28 - flare * 0.8]]), 'main'),
          loop(headLine(body, [[19 + flare, level - 7, 8 - flare * 0.2], [22 + flare, level - 7, -7], [16 + flare * 0.7, level - 7, -22 - flare * 0.6], [0, level - 7, -27 - flare * 0.8]]), level === 214 ? 'light' : 'main'),
          loop(headLine(body, [[15, level + 2, 9], [18, level + 2, -5], [14, level + 2, -18], [0, level + 2, -22]]), null),
        ], { flat: true, lining: 'clothDeep' });
      }
      plate(b, { outline: headLine(body, [[2, 209, 21.4], [11, 214, 18], [11.6, 211, 17.6], [3, 206.4, 21.4]]), lift: [0.4, 0, 1.4] }, { face: gearPaint('glow'), side: gearPaint('glow') });
      horn(b, [at(7, 224, 16), at(19, 232, 21), at(27, 249, 17), at(23, 272, 9)], 4.4, ['gold', 'goldLight'], 5);
      spike(b, at(5, 199, 20), at(6, 206.4, 24), 1.8, ['bone', 'bone']);
      spike(b, at(8.4, 194, 17), at(10.4, 187, 22), 2, ['bone', 'bone']);
    });
    const crest = panelAt(at(0, 224, 18.6), [0, 0.3, 1]);
    hoop(b, crest, [2.4, 5.6], 2.6, 8, { face: gearPaint('goldLight'), outer: gearPaint('gold'), inner: gearPaint('glow') });
    patch(b, crest, [0, 0], [3, 3], gearPaint('glow'), 1.6);
    const maw = mount(b, panelAt(at(0, 196, 19), AHEAD), [0, 0], [13, 7], 4.4, 1.4, { face: 'cloth', top: 'clothLight', under: 'clothDeep', side: 'clothDeep' });
    louvres(b, maw, [0, 0], [9, 4], 2, gearPaint('glow'), 0.6);
  });
}

function archon(b: ModelBuilder, body: Frame): void {
  const at = fitted(body);
  b.part(JOINT.head, () => {
    skull(b, body, [
      [[[0, 189, 12], [4, 189, 11], [10, 191, 5], [12, 193, -4], [9, 194, -13], [0, 194, -16]], 'graphiteDeep'],
      [[[0, 190, 20], [5, 194, 17], [13, 200, 8], [15, 203, -4], [12, 203, -16], [0, 203, -20]], ['glass', 'glass', 'main', 'deep', 'main']],
      [[[0, 211, 23], [9, 213, 18], [15, 215, 8], [16, 216, -5], [13, 216, -17], [0, 216, -21]], ['glass', 'sheen', 'light', 'main', 'light']],
      [[[0, 227, 17], [8, 227, 14], [13, 226, 5], [14, 226, -6], [11, 225, -16], [0, 225, -19]], ['light', 'edge', 'light', 'main', 'light']],
      [[[0, 237, 4], [4, 237, 3], [6, 236, 0], [7, 236, -5], [5, 235, -11], [0, 235, -13]], null],
    ], 'edge');
    b.mirror(() => {
      plate(b, { outline: headLine(body, [[3, 208, 23], [11, 214, 17.4], [10.4, 211, 17.6], [4, 206, 22.4]]), lift: [0.5, 0, 1.2] }, { face: gearPaint('glow'), side: gearPaint('glow') });
      plate(b, { outline: headLine(body, [[9.4, 226, 14.6], [15, 219, 7], [13.6, 200, 7.6], [10, 207, 15.6]]), lift: [1.4, 0, 0.8], bevel: 0.6 }, cladLook(GOLD));
      shard(b, at(8, 226, 11), at(13, 251, 11), 3.6);
      shard(b, at(13, 224, 0), at(22, 245, -2), 3.4);
      shard(b, at(12, 220, -11), at(23, 235, -18), 3);
    });
    shard(b, at(0, 228, 14), at(0, 264, 11), 4.4);
    patch(b, panelAt(at(0, 199, 21.6), [0, -0.1, 1]), [0, 0], [1.6, 12], gearPaint('glow'), 1);
    const halo = panelAt(at(0, 219, -24), BEHIND);
    hoop(b, halo, [24, 27], 2, 12, { face: gearPaint('glow'), back: gearPaint('glow'), outer: gearPaint('glowLight'), inner: gearPaint('glowDeep') });
    for (const turn of [0.08, 0.2, 0.3, 0.42]) {
      const [x, y] = [Math.cos(turn * Math.PI * 2), Math.sin(turn * Math.PI * 2)];
      shard(b, spot(halo, x * 27, y * 25, 1), spot(halo, x * 41, y * 31, 8), 2.6);
    }
  });
}

export const HELMETS: Tiered = { scrap: bucket, ferro: riot, plasteel: sealed, duralloy: shark, sinter: oni, vaultGlass: archon };
