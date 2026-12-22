import type { Augment, FaceMark } from '@containment/shared';
import type { Point } from '../../src/lowpoly/model.ts';
import { JOINT } from '../../src/lowpoly/joints.ts';
import { SLOT } from '../../src/lowpoly/gearColours.ts';
import { HEADS, type Tone } from './body.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { block, clad, FRAME, METAL, mount, onHull, OUTWARD, PALE, turned, type Place } from './cladding.ts';
import type { Frame, Row } from './frame.ts';
import { barrel, curve, panelAt, patch, pipe } from '../kit/hardware.ts';
import { AHEAD, gearPaint, headFit, type GearTone } from './plating.ts';

type Build = (b: ModelBuilder, body: Frame) => void;

const MARK_PRIORITY = 2;

const mirrored = ([x, y, z]: Point, side: 1 | -1): Point => [x * side, y, z];

function mark(b: ModelBuilder, body: Frame, side: 1 | -1, tone: Tone | GearTone, shapes: readonly (readonly Place[])[]): void {
  const { face } = HEADS[body.physique];
  const paint = tone in SLOT ? { colour: SLOT[tone as Tone] } : gearPaint(tone as GearTone);
  b.part(JOINT.head, () => {
    b.newSurface();
    for (const shape of shapes) b.facet(shape.map((place) => mirrored(onHull(face, place), side)), [side * 0.5, 0, 1], { ...paint, flat: true, priority: MARK_PRIORITY });
    b.newSurface();
  });
}

const slash = (from: Place, to: Place, wide: number): readonly Place[] => [[from[0] - wide, from[1]], [from[0] + wide, from[1]], [to[0] + wide, to[1]], [to[0] - wide, to[1]]];

const FRECKLES: readonly Place[] = [[1.05, 4.2], [1.3, 3.5], [1.55, 4.3], [0.55, 4.6], [1.75, 3.2]];

const freckle = ([column, level]: Place): readonly Place[] => [[column - 0.09, level], [column, level - 0.16], [column + 0.09, level], [column, level + 0.16]];

export const FACE_MARK_BUILDS: Readonly<Record<Exclude<FaceMark, 'none'>, Build>> = {
  scarBrow: (b, body) => mark(b, body, 1, 'lips', [slash([0.95, 7.7], [1.35, 6.7], 0.07), slash([1.6, 4.9], [1.95, 3.1], 0.07)]),
  scarCheek: (b, body) => mark(b, body, -1, 'lips', [slash([1.1, 4.4], [1.95, 2.3], 0.08), slash([1.2, 3], [1.75, 3.6], 0.06)]),
  freckles: (b, body) => {
    for (const side of [1, -1] as const) mark(b, body, side, 'skinDeep', FRECKLES.map(freckle));
  },
  barcodeTattoo: (b, body) => mark(b, body, 1, 'graphiteDeep', [0, 0.18, 0.44, 0.58, 0.8].map((shift, index) => slash([1.15 + shift, 4.5], [1.15 + shift, 2.9], index % 2 === 0 ? 0.045 : 0.02))),
  burnMark: (b, body) => mark(b, body, 1, 'lips', [
    [[1.1, 2.2], [1.9, 2.1], [1.95, 3.3], [1.2, 3.6]],
    [[1.95, 2.1], [2.7, 2.6], [2.8, 4.8], [2.05, 4.7]],
    [[2.05, 5.2], [2.8, 5.2], [2.7, 6.8], [2.2, 6.4]],
  ]),
};

function ocularImplant(b: ModelBuilder, body: Frame): void {
  const at = headFit(body);
  const [x, y, z] = at([6.6, 212.6, 12.4]);
  b.part(JOINT.head, () => {
    barrel(b, [x, y, z - 1], [x, y, z + 4], turned([[0, 4.4, 'graphiteDeep'], [0.4, 4.4, 'steel'], [0.8, 3.4, 'steelLight'], [1, 2.2, 'graphiteDeep']]), { sides: 6, end: gearPaint('glow'), flat: true });
    const temple = mount(b, panelAt(at([12.4, 213, 5]), OUTWARD), [0, 0], [11, 6], 1.6, 0.6, FRAME);
    patch(b, temple, [1, 0], [5, 1.6], gearPaint('glow'), 0.6);
  });
}

function jawPlate(b: ModelBuilder, body: Frame): void {
  const { face } = HEADS[body.physique];
  b.part(JOINT.head, () =>
    b.mirror(() => {
      clad(b, face, [[0.35, 0.15], [2.4, 0.4], [2.9, 2.1], [1.3, 1.5]], 1.8, 0.6, PALE);
      clad(b, face, [[2.55, 1.4], [3, 1.6], [3, 4.3], [2.6, 4.1]], 1.6, 0.4, METAL);
      const [x, y, z] = headFit(body)([12.4, 206, 1]);
      patch(b, panelAt([x, y, z], [1, 0, 0.3]), [0, 0], [2, 2], gearPaint('glow'), 1.8);
    }),
  );
}

function neuralPort(b: ModelBuilder, body: Frame): void {
  const at = headFit(body);
  b.part(JOINT.head, () => {
    const socket = panelAt(at([11.6, 217, -6]), [1, 0.15, -0.35]);
    const base = mount(b, socket, [0, 0], [9, 9], 2.4, 1, FRAME);
    patch(b, base, [0, 1.6], [5, 2], gearPaint('glow'), 0.6);
    patch(b, base, [0, -2], [5, 1.4], gearPaint('steelLight'), 0.6);
    pipe(b, curve([at([12, 213, -8]), at([13.5, 204, -11]), at([9, 197, -10])], 2), { radius: 1, sides: 4, paint: gearPaint('rubber') });
  });
}

const TRACES: readonly (readonly Place[])[] = [
  [[2.7, 8.2], [2.3, 7.2], [2.35, 5.9]],
  [[2.9, 5], [2.3, 4.2], [1.7, 3.4], [1.65, 2.2]],
  [[2.55, 2.9], [2.1, 2], [2.05, 0.9]],
];

function circuitTrace(b: ModelBuilder, body: Frame): void {
  const { face } = HEADS[body.physique];
  b.part(JOINT.head, () => {
    b.newSurface();
    for (const path of TRACES) {
      for (let index = 0; index + 1 < path.length; index++) {
        const [from, to] = [path[index]!, path[index + 1]!];
        b.facet(slash(from, to, 0.05).map((place) => onHull(face, place)), [0.6, 0, 1], gearPaint('glow', { flat: true, priority: MARK_PRIORITY + 1 }));
      }
      const [column, level] = path.at(-1)!;
      b.facet(([[-0.12, -0.2], [0.12, -0.2], [0.12, 0.2], [-0.12, 0.2]] as const).map(([dx, dy]) => onHull(face, [column + dx, level + dy])), [0.6, 0, 1], gearPaint('glow', { flat: true, priority: MARK_PRIORITY + 1 }));
    }
    b.newSurface();
  });
}

export function respirator(b: ModelBuilder, body: Frame): void {
  const at = headFit(body);
  const line = (row: Row): Row => row.map(at);
  b.part(JOINT.head, () => {
    b.mirror(() => {
      const rows = [line([[0, 194, 14], [5, 195, 12], [9, 201, 7]]), line([[0, 196, 20], [5, 197, 18], [10.4, 202, 9.4]]), line([[0, 205, 22.4], [5, 205, 18.4], [10.8, 207, 11.4]]), line([[0, 209, 18.6], [4, 208.6, 15.4], [10.4, 209, 11.4]])];
      b.newSurface();
      b.sheet({ rows, paint: (band) => ({ ...gearPaint(band === 1 ? 'graphiteLight' : 'graphiteDeep'), flat: true }) });
      b.newSurface();
      const [x, y, z] = at([7.6, 199, 14.6]);
      barrel(b, [x, y, z], [x + 4.6, y - 2.4, z + 4.4], turned([[0, 3.6, 'graphite'], [0.3, 4.2, 'steel'], [0.8, 4.2, 'steelLight'], [1, 3.2, 'graphiteDeep']]), { sides: 6, end: gearPaint('graphiteLight'), flat: true });
      pipe(b, line([[10.4, 204, 9], [12.8, 207, 3], [12.6, 210, -6]]), { radius: 1, sides: 4, paint: gearPaint('rubber') });
    });
    patch(b, panelAt(at([0, 201, 21.4]), AHEAD), [0, 0], [4, 3], gearPaint('glow'), 0.8);
  });
}

export const AUGMENT_BUILDS: Readonly<Record<Exclude<Augment, 'none'>, Build>> = { ocularImplant, jawPlate, neuralPort, circuitTrace, respirator };

export function earpiece(b: ModelBuilder, body: Frame): void {
  const at = headFit(body);
  b.part(JOINT.head, () => {
    for (const side of [1, -1] as const) {
      const [x, y, z] = at([12.2, 212, -2]);
      block(b, [Math.min(side * x, side * (x + 4)), y - 5, z - 5], [Math.max(side * x, side * (x + 4)), y + 5, z + 5], 1.4, FRAME);
      const face = panelAt([side * (x + 4), y, z], [side, 0, 0]);
      patch(b, face, [0, 0], [5, 5], gearPaint('main'), 0.6);
      patch(b, face, [0, 3], [5, 1.4], gearPaint('glow'), 1.2);
    }
    const band = [[13.6, 216, -2], [12.6, 226, -2], [7, 234, -2], [0, 236.4, -2]] as const;
    const arch = [...band.map(([x, y, z]): Point => [x, y, z]), ...[...band].reverse().slice(1).map(([x, y, z]): Point => [-x, y, z])].map(at);
    pipe(b, arch, { radius: 1.3, sides: 4, paint: gearPaint('graphite') });
    pipe(b, ([[-14, 208, 0], [-13, 201, 9], [-5, 200, 19]] as const).map(([x, y, z]) => at([x, y, z])), { radius: 0.8, sides: 4, paint: gearPaint('graphiteDeep') });
    const [mx, my, mz] = at([-3.6, 200, 19.6]);
    block(b, [mx - 2, my - 1.4, mz - 1.4], [mx + 2, my + 1.4, mz + 1.4], 0, FRAME);
  });
}
