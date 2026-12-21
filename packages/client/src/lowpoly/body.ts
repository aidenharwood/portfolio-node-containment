import { turnsToSteps, type Animation, type JointPose, type Keyframe, type Skeleton } from './animation.ts';
import { frontAngles, ModelBuilder, type LoftPainter, type LoftRing, type LoftShape, type Paint, type Point } from './builder.ts';
import { colourOf } from './colour.ts';
import type { KitDefinition, KitSlot } from './config.ts';
import { UNITS_PER_TILE, type ModelData } from './model.ts';

export type Side = 1 | -1;
export type Physique = 'male' | 'female';

export const SIDES: readonly Side[] = [1, -1];

export const JOINT = {
  pelvis: 0,
  chest: 1,
  head: 2,
  upperArmL: 3,
  forearmL: 4,
  handL: 5,
  upperArmR: 6,
  forearmR: 7,
  handR: 8,
  thighL: 9,
  shinL: 10,
  footL: 11,
  thighR: 12,
  shinR: 13,
  footR: 14,
} as const;

export interface Limb {
  readonly upperArm: number;
  readonly forearm: number;
  readonly hand: number;
  readonly thigh: number;
  readonly shin: number;
  readonly foot: number;
}

export const limbOf = (side: Side): Limb =>
  side === 1
    ? { upperArm: JOINT.upperArmL, forearm: JOINT.forearmL, hand: JOINT.handL, thigh: JOINT.thighL, shin: JOINT.shinL, foot: JOINT.footL }
    : { upperArm: JOINT.upperArmR, forearm: JOINT.forearmR, hand: JOINT.handR, thigh: JOINT.thighR, shin: JOINT.shinR, foot: JOINT.footR };

export const LEVEL = { ankle: 0.09, knee: 0.5, hip: 0.9, pelvis: 0.95, chest: 1.08, wrist: 0.885, elbow: 1.14, shoulder: 1.41, neck: 1.5 } as const;
export const ARM_X = 0.216;
export const HIP_X = 0.095;
export const KNEE_X = 0.09;

export interface Frame {
  readonly physique: Physique;
  readonly arm: number;
  readonly limb: number;
  readonly leg: number;
  readonly head: number;
  readonly jaw: number;
  readonly torso: readonly LoftRing[];
  readonly hips: readonly LoftRing[];
}

export const ring = (at: number, across: number, deep: number, back: number, extra: Omit<LoftRing, 'at' | 'across' | 'deep' | 'back'> = {}): LoftRing => ({ at, across, deep, back, ...extra });

export const FRAMES: Readonly<Record<Physique, Frame>> = {
  male: {
    physique: 'male',
    arm: 0.218,
    limb: 1,
    leg: 0.094,
    head: 1,
    jaw: 1,
    torso: [
      ring(0.97, 0.152, 0.1, 0.096, { group: JOINT.pelvis }),
      ring(1.03, 0.148, 0.098, 0.094, { group: JOINT.pelvis }),
      ring(1.1, 0.146, 0.1, 0.095, { group: JOINT.chest }),
      ring(1.19, 0.157, 0.108, 0.1, { group: JOINT.chest }),
      ring(1.28, 0.17, 0.118, 0.104, { group: JOINT.chest }),
      ring(1.35, 0.186, 0.115, 0.104, { group: JOINT.chest }),
      ring(1.41, 0.198, 0.1, 0.098, { group: JOINT.chest, off: -0.002 }),
      ring(1.45, 0.155, 0.08, 0.085, { group: JOINT.chest, off: -0.008 }),
      ring(1.476, 0.075, 0.056, 0.062, { group: JOINT.chest, off: -0.01 }),
    ],
    hips: [
      ring(0.8, 0.05, 0.045, 0.045),
      ring(0.84, 0.164, 0.096, 0.104),
      ring(0.9, 0.176, 0.102, 0.112),
      ring(0.97, 0.166, 0.109, 0.109),
      ring(1.045, 0.158, 0.109, 0.106),
    ],
  },
  female: {
    physique: 'female',
    arm: 0.204,
    limb: 0.88,
    leg: 0.1,
    head: 0.96,
    jaw: 0.9,
    torso: [
      ring(0.97, 0.16, 0.098, 0.1, { group: JOINT.pelvis }),
      ring(1.03, 0.142, 0.092, 0.09, { group: JOINT.pelvis }),
      ring(1.1, 0.128, 0.088, 0.086, { group: JOINT.chest }),
      ring(1.19, 0.138, 0.1, 0.09, { group: JOINT.chest }),
      ring(1.27, 0.152, 0.13, 0.094, { group: JOINT.chest }),
      ring(1.33, 0.164, 0.126, 0.096, { group: JOINT.chest }),
      ring(1.4, 0.178, 0.098, 0.092, { group: JOINT.chest, off: -0.002 }),
      ring(1.445, 0.14, 0.076, 0.08, { group: JOINT.chest, off: -0.008 }),
      ring(1.472, 0.068, 0.052, 0.058, { group: JOINT.chest, off: -0.01 }),
    ],
    hips: [
      ring(0.8, 0.05, 0.045, 0.045),
      ring(0.84, 0.176, 0.098, 0.112),
      ring(0.9, 0.188, 0.104, 0.122),
      ring(0.97, 0.168, 0.108, 0.11),
      ring(1.045, 0.148, 0.104, 0.102),
    ],
  },
};

export const SLOT = {
  skin: colourOf('#c48a62'),
  lips: colourOf('#9a5a44'),
  eye: colourOf('#241a14'),
  hair: colourOf('#4a3020'),
  hairDeep: colourOf('#2e1c12'),
  top: colourOf('#4a6c7c'),
  topTrim: colourOf('#28404c'),
  legs: colourOf('#3c424c'),
  legsTrim: colourOf('#2a2e36'),
  shoes: colourOf('#4c3626'),
  shoesTrim: colourOf('#8c7a64'),
  sole: colourOf('#1a1614'),
  belt: colourOf('#241a12'),
  buckle: colourOf('#a8b0b8'),
  sclera: colourOf('#e2dbd0'),
} as const;

export const TORSO_ANGLES = frontAngles([-0.95, -0.72, -0.4, -0.07, 0.07, 0.4, 0.72, 0.95], 6);
export const HEAD_ANGLES = frontAngles([-0.93, -0.62, -0.24, 0, 0.24, 0.62, 0.93], 4);

const solid = (colour: number, extra: Omit<Paint, 'colour'> = {}): Paint => ({ colour, ...extra });

export function grow(rings: readonly LoftRing[], scale: number, pad: number, extra: Partial<LoftRing> = {}): LoftRing[] {
  return rings.map((entry) => ({ ...entry, across: entry.across * scale + pad, deep: entry.deep * scale + pad, back: (entry.back ?? entry.deep) * scale + pad, ...extra }));
}

export function ringAt(rings: readonly LoftRing[], y: number): LoftRing {
  let upper = rings.findIndex((entry) => entry.at >= y);
  if (upper === -1) upper = rings.length - 1;
  upper = Math.max(1, upper);
  const below = rings[upper - 1]!;
  const above = rings[upper]!;
  const t = Math.max(0, Math.min(1, (y - below.at) / Math.max(1e-6, above.at - below.at)));
  const mix = (from: number, to: number) => from + (to - from) * t;
  return {
    at: y,
    across: mix(below.across, above.across),
    deep: mix(below.deep, above.deep),
    back: mix(below.back ?? below.deep, above.back ?? above.deep),
    off: mix(below.off ?? 0, above.off ?? 0),
    x: mix(below.x ?? 0, above.x ?? 0),
  };
}

export function surfaceZ(rings: readonly LoftRing[], y: number, x: number, round = 2, front = true): number {
  const at = ringAt(rings, y);
  const u = Math.min(1, Math.abs(x - (at.x ?? 0)) / Math.max(1e-6, at.across));
  const reach = (1 - u ** round) ** (1 / round);
  return (at.off ?? 0) + (front ? at.deep : -(at.back ?? at.deep)) * reach;
}

export function surfaceYaw(rings: readonly LoftRing[], y: number, x: number, round = 2): number {
  const step = 0.004;
  return -Math.atan((surfaceZ(rings, y, x + step, round) - surfaceZ(rings, y, x - step, round)) / (step * 2));
}

export const scaledAbout = (value: number, origin: number, scale: number): number => origin + (value - origin) * scale;

export function headShape(frame: Frame): LoftShape {
  const scale = frame.head;
  const jaw = frame.jaw;
  const rows: readonly (readonly [number, number, number, number, number])[] = [
    [1.528, 0.036 * jaw, 0.022, 0.02, 0.05],
    [1.546, 0.064 * jaw, 0.05, 0.05, 0.03],
    [1.568, 0.078 * jaw, 0.076, 0.07, 0.012],
    [1.586, 0.082, 0.088, 0.08, 0.006],
    [1.606, 0.086, 0.094, 0.088, 0.003],
    [1.632, 0.09, 0.098, 0.096, 0],
    [1.652, 0.092, 0.1, 0.102, 0],
    [1.674, 0.093, 0.102, 0.106, 0],
    [1.69, 0.092, 0.101, 0.108, 0],
    [1.72, 0.088, 0.094, 0.106, 0],
    [1.75, 0.075, 0.077, 0.092, 0],
    [1.775, 0.05, 0.05, 0.064, 0],
    [1.788, 0.022, 0.02, 0.03, 0],
  ];
  return {
    rings: rows.map(([at, across, deep, back, off]) => ({ at: scaledAbout(at, LEVEL.neck, scale), across: across * scale, deep: deep * scale, back: back * scale, off: off * scale, group: JOINT.head })),
    angles: HEAD_ANGLES,
    round: 2.3,
  };
}

export const headPoint = (frame: Frame, point: Point): Point => [point[0] * frame.head, scaledAbout(point[1], LEVEL.neck, frame.head), point[2] * frame.head];

type Feature = readonly (readonly [number, number])[];

const FEATURE = {
  eye: [[3, 212], [4, 213], [6, 213], [7, 212], [6, 211], [4, 211]],
  iris: [[4, 211], [6, 211], [6, 213], [4, 213]],
  brow: [[3, 215], [8, 215], [7, 216], [3, 216]],
  mouth: [[-3, 202], [3, 202], [2, 201], [-2, 201]],
} as const satisfies Readonly<Record<string, Feature>>;

function faceDecal(b: ModelBuilder, frame: Frame, shape: LoftShape, feature: Feature, side: Side, colour: number, priority: number): void {
  const points = feature.map(([across, up]): Point => {
    const [x, y] = headPoint(frame, [(side * across) / UNITS_PER_TILE, up / UNITS_PER_TILE, 0]);
    const z = surfaceZ(shape.rings, y, x, shape.round ?? 2);
    return [x, y, Math.ceil(z * UNITS_PER_TILE + 0.25) / UNITS_PER_TILE];
  });
  b.facet(points, [0, 0, 1], { colour, flat: true, priority });
}

function head(b: ModelBuilder, frame: Frame): void {
  const shape = headShape(frame);
  const skin = solid(SLOT.skin);
  b.part(JOINT.head, () => {
    b.loft({ ...shape, paint: skin, start: skin, end: skin });
    for (const side of SIDES) {
      faceDecal(b, frame, shape, FEATURE.eye, side, SLOT.sclera, 1);
      faceDecal(b, frame, shape, FEATURE.iris, side, SLOT.eye, 2);
      faceDecal(b, frame, shape, FEATURE.brow, side, SLOT.hairDeep, 1);
    }
    faceDecal(b, frame, shape, FEATURE.mouth, 1, SLOT.lips, 1);
    const at = (point: Point) => headPoint(frame, point);
    const nose = { flat: true, colour: SLOT.skin };
    const top = at([0, 1.66, 0.1]);
    const tip = at([0, 1.61, 0.124]);
    const left = at([0.018, 1.602, 0.1]);
    const right = at([-0.018, 1.602, 0.1]);
    const base = at([0, 1.6, 0.112]);
    b.facet([top, left, tip], [1, 0.2, 0.7], nose);
    b.facet([top, tip, right], [-1, 0.2, 0.7], nose);
    b.facet([left, base, tip], [0.4, -1, 0.5], nose);
    b.facet([right, tip, base], [-0.4, -1, 0.5], nose);
    for (const side of SIDES) {
      const ear = [[-0.012, 1.606], [0.008, 1.612], [0.013, 1.64], [0.008, 1.672], [-0.008, 1.678], [-0.019, 1.656], [-0.018, 1.622]] as const;
      b.extrude({
        profile: ear.map(([z, y]) => [z * frame.head, scaledAbout(y, LEVEL.neck, frame.head)] as const),
        from: side * 0.083 * frame.head,
        to: side * 0.098 * frame.head,
        paint: skin,
        caps: skin,
      });
    }
  });
  const neck = frame.physique === 'female' ? 0.88 : 1;
  b.loft({
    sides: 10,
    rings: [
      ring(1.43, 0.062 * neck, 0.054 * neck, 0.054 * neck, { off: -0.006, group: JOINT.chest }),
      ring(1.5, 0.056 * neck, 0.05 * neck, 0.052 * neck, { off: -0.008, group: JOINT.head }),
      ring(1.556, 0.052 * neck, 0.047 * neck, 0.048 * neck, { off: -0.012, group: JOINT.head }),
    ],
    paint: skin,
  });
}

export type HairStyle = 'crop' | 'buzz' | 'long' | 'bun' | 'ridge';

type Cover = (centre: Point, band: number) => boolean;

function hairShell(b: ModelBuilder, frame: Frame, scale: number, pad: number, cover: Cover, colour: number, from = 3): void {
  const shape = headShape(frame);
  const rings = shape.rings.slice(from).map((entry, index, all) => ({
    ...entry,
    at: entry.at + (index === all.length - 1 ? pad * 2.2 : index === all.length - 2 ? pad * 1.2 : 0),
    across: entry.across * scale + pad,
    deep: entry.deep * scale + pad,
    back: (entry.back ?? entry.deep) * scale + pad * 1.3,
  }));
  b.loft({ ...shape, rings, paint: (band, _side, centre) => (cover(centre, band) ? solid(colour) : null), end: solid(colour) });
}

function hair(b: ModelBuilder, frame: Frame, style: HairStyle): void {
  const level = (y: number) => scaledAbout(y, LEVEL.neck, frame.head);
  const hairline = (front: number): Cover => (c) => c[1] > level(front) || (c[2] < 0.04 * frame.head && c[1] > level(1.672)) || (c[2] < -0.02 && c[1] > level(1.59));
  const cropped = hairline(1.722);
  b.part(JOINT.head, () => {
    if (style === 'crop') hairShell(b, frame, 1.07, 0.008, cropped, SLOT.hair);
    if (style === 'buzz') hairShell(b, frame, 1.02, 0.003, hairline(1.73), SLOT.hairDeep);
    if (style === 'bun') {
      hairShell(b, frame, 1.05, 0.006, hairline(1.728), SLOT.hair);
      b.lathe({ x: 0, z: -0.118 * frame.head, profile: [[0, level(1.67)], [0.03, level(1.68)], [0.042, level(1.705)], [0.036, level(1.735)], [0.018, level(1.75)], [0, level(1.755)]], sides: 8, paint: solid(SLOT.hair) });
      b.lathe({ x: 0, z: -0.104 * frame.head, profile: [[0.044, level(1.698)], [0.044, level(1.712)]], sides: 8, paint: solid(SLOT.hairDeep, { flat: true }) });
    }
    if (style === 'long') {
      const k = frame.head;
      const framed: Cover = (c) => hairline(1.725)(c, 0) || (c[2] < 0.03 * k && c[1] > level(1.6));
      hairShell(b, frame, 1.07, 0.009, framed, SLOT.hair, 2);
      b.loft({
        sides: 10,
        rings: [
          ring(1.39, 0.098, 0.022, 0.04, { off: -0.088 }),
          ring(1.45, 0.11, 0.034, 0.058, { off: -0.082 }),
          ring(1.52, 0.112, 0.05, 0.076, { off: -0.062 }),
          ring(level(1.6), 0.1 * k, 0.07 * k, 0.1 * k, { off: -0.03 * k }),
          ring(level(1.66), 0.09 * k, 0.07 * k, 0.1 * k, { off: -0.03 * k }),
        ],
        paint: solid(SLOT.hair),
        start: solid(SLOT.hairDeep),
      });
      for (const side of SIDES) {
        b.loft({
          sides: 6,
          round: 2.4,
          rings: [
            ring(1.47, 0.012, 0.014, 0.014, { x: side * 0.084 * k, off: 0.0 }),
            ring(level(1.55), 0.015, 0.02, 0.02, { x: side * 0.091 * k, off: 0.008 * k }),
            ring(level(1.63), 0.014, 0.024, 0.024, { x: side * 0.097 * k, off: 0.02 * k }),
            ring(level(1.7), 0.01, 0.022, 0.022, { x: side * 0.096 * k, off: 0.026 * k }),
          ],
          paint: solid(SLOT.hair),
          start: solid(SLOT.hairDeep),
          end: solid(SLOT.hair),
        });
      }
    }
    if (style === 'ridge') {
      hairShell(b, frame, 1.015, 0.002, hairline(1.73), SLOT.hairDeep);
      b.loft({
        axis: 'z',
        sides: 6,
        round: 2.4,
        rings: [
          ring(-0.13, 0.008, 0.012, 0.03, { off: level(1.63) }),
          ring(-0.1, 0.016, 0.04, 0.04, { off: level(1.71) }),
          ring(-0.04, 0.02, 0.055, 0.045, { off: level(1.775) }),
          ring(0.02, 0.02, 0.055, 0.045, { off: level(1.79) }),
          ring(0.07, 0.016, 0.04, 0.04, { off: level(1.77) }),
          ring(0.098, 0.006, 0.014, 0.03, { off: level(1.74) }),
        ],
        paint: solid(SLOT.hair),
        start: solid(SLOT.hair),
        end: solid(SLOT.hair),
      });
    }
  });
}

function beard(b: ModelBuilder, frame: Frame): void {
  const shape = headShape(frame);
  const width = 0.092 * frame.head;
  const tip = ring(scaledAbout(1.508, LEVEL.neck, frame.head), 0.036, 0.02, 0.02, { off: 0.062 * frame.head, group: JOINT.head });
  const rings = [tip, ...grow(shape.rings.slice(0, 6), 1.06, 0.007)];
  b.part(JOINT.head, () =>
    b.loft({
      ...shape,
      rings,
      paint: (band, _side, c) => {
        if (c[2] < -0.03) return null;
        const u = Math.abs(c[0]) / width;
        if (band <= 2) return solid(SLOT.hair);
        if (band === 3) return u > 0.36 ? solid(SLOT.hair) : null;
        if (band === 4) return u < 0.42 || u > 0.72 ? solid(SLOT.hair) : null;
        if (band === 5) return u > 0.72 ? solid(SLOT.hair) : null;
        return null;
      },
      start: solid(SLOT.hairDeep),
    }),
  );
}

export type TopStyle = 'tee' | 'jacket';

export function torsoShape(frame: Frame): LoftShape {
  return { rings: frame.torso, angles: TORSO_ANGLES, round: 2.6 };
}

export function torsoRing(frame: Frame, y: number, scale: number, pad: number): LoftRing {
  const at = ringAt(frame.torso, Math.min(y, frame.torso.at(-1)!.at));
  return { at: y, across: at.across * scale + pad, deep: at.deep * scale + pad, back: (at.back ?? at.deep) * scale + pad, off: at.off ?? 0, group: y < LEVEL.chest ? JOINT.pelvis : JOINT.chest };
}

function torso(b: ModelBuilder, frame: Frame, style: TopStyle): void {
  const shape = torsoShape(frame);
  const last = frame.torso.length - 2;
  const painter: LoftPainter = (band, _side, c) => {
    if (band === 0 || band === last) return solid(SLOT.topTrim);
    if (style === 'jacket' && c[2] > 0.03 && Math.abs(c[0]) < 0.02) return solid(SLOT.topTrim);
    if (style === 'tee' && band === 4 && c[2] > 0.02) return solid(SLOT.topTrim);
    return solid(SLOT.top);
  };
  b.loft({ ...shape, paint: painter, end: solid(SLOT.topTrim) });
  if (style !== 'jacket') return;
  b.part(JOINT.chest, () => {
    b.loft({
      sides: 12,
      rings: [ring(frame.torso.at(-2)!.at, 0.088, 0.07, 0.078, { off: -0.008 }), ring(1.52, 0.074, 0.062, 0.066, { off: -0.012 })],
      paint: (_band, _side, c) => (c[2] > 0.035 && Math.abs(c[0]) < 0.03 ? null : solid(SLOT.topTrim)),
    });
    for (const side of SIDES) {
      const x = side * 0.088 * (frame.physique === 'female' ? 0.92 : 1);
      const y = frame.physique === 'female' ? 1.18 : 1.24;
      const z = surfaceZ(frame.torso, y + 0.04, x, 2.6);
      b.at({ x, y, z: z - 0.006, yaw: surfaceYaw(frame.torso, y + 0.04, x, 2.6) }, () => {
        b.box([-0.032, 0, -0.004], [0.032, 0.07, 0.012], { top: solid(SLOT.topTrim), south: solid(SLOT.top), east: solid(SLOT.topTrim), west: solid(SLOT.topTrim), bottom: solid(SLOT.topTrim) });
        b.box([-0.035, 0.055, -0.004], [0.035, 0.078, 0.016], solid(SLOT.topTrim));
      });
    }
  });
}

export interface ArmRing {
  readonly at: number;
  readonly radius: number;
  readonly deep: number;
  readonly inward?: number;
}

const ARM_RINGS: readonly ArmRing[] = [
  { at: 0.885, radius: 0.033, deep: 0.032 },
  { at: 0.95, radius: 0.039, deep: 0.036 },
  { at: 1.03, radius: 0.046, deep: 0.042 },
  { at: 1.1, radius: 0.044, deep: 0.041 },
  { at: 1.14, radius: 0.042, deep: 0.04 },
  { at: 1.2, radius: 0.046, deep: 0.044 },
  { at: 1.29, radius: 0.051, deep: 0.048 },
  { at: 1.35, radius: 0.056, deep: 0.053 },
  { at: 1.4, radius: 0.054, deep: 0.054, inward: 0.002 },
  { at: 1.43, radius: 0.046, deep: 0.05, inward: 0.008 },
  { at: 1.452, radius: 0.031, deep: 0.04, inward: 0.016 },
  { at: 1.466, radius: 0.012, deep: 0.022, inward: 0.026 },
];

export interface ArmCut {
  readonly at: number;
  readonly outward: number;
}

export function armRings(frame: Frame, side: Side, scale = 1, pad = 0, cuts: readonly ArmCut[] = []): LoftRing[] {
  const limb = limbOf(side);
  const radiusAt = (y: number) => {
    const upper = Math.max(1, ARM_RINGS.findIndex((entry) => entry.at >= y));
    const below = ARM_RINGS[upper - 1]!;
    const above = ARM_RINGS[upper]!;
    const t = (y - below.at) / (above.at - below.at);
    return { radius: below.radius + (above.radius - below.radius) * t, deep: below.deep + (above.deep - below.deep) * t };
  };
  const make = (at: number, radius: number, deep: number, extra: number, inward = 0): LoftRing => {
    return {
      at,
      across: radius * frame.limb * scale + pad + extra,
      deep: deep * frame.limb * scale + pad + extra,
      back: deep * frame.limb * scale + pad + extra,
      x: side * (frame.arm - inward),
      group: at < LEVEL.elbow ? limb.forearm : limb.upperArm,
    };
  };
  const rings: LoftRing[] = [];
  const thickness = (y: number) => cuts.reduce((sum, cut) => (y > cut.at ? cut.outward : sum), 0);
  for (const entry of ARM_RINGS) {
    for (const cut of cuts) {
      const previous = rings.at(-1);
      if (previous && previous.at < cut.at && entry.at > cut.at) {
        const { radius, deep } = radiusAt(cut.at);
        const lower = cuts.filter((other) => other.at < cut.at).at(-1)?.outward ?? 0;
        rings.push(make(cut.at, radius, deep, lower), make(cut.at, radius, deep, cut.outward));
      }
    }
    rings.push(make(entry.at, entry.radius, entry.deep, thickness(entry.at), entry.inward));
  }
  return rings;
}

export type SleeveStyle = 'short' | 'long';

function arms(b: ModelBuilder, frame: Frame, style: SleeveStyle): void {
  for (const side of SIDES) {
    if (style === 'short') {
      const rings = armRings(frame, side, 1, 0, [{ at: 1.24, outward: 0.007 }]);
      b.loft({ sides: 8, rings, paint: (_band, _side, c) => solid(c[1] >= 1.239 ? SLOT.top : SLOT.skin), start: solid(SLOT.skin), end: solid(SLOT.top) });
    } else {
      const rings = armRings(frame, side, 1, 0.009, [{ at: 0.93, outward: -0.005 }]);
      b.loft({ sides: 8, rings, paint: (_band, _side, c) => solid(c[1] < 0.932 ? SLOT.topTrim : SLOT.top), start: solid(SLOT.topTrim), end: solid(SLOT.top) });
    }
  }
}

export interface HandStyle {
  readonly scale?: number;
  readonly palm: Paint;
  readonly fingers?: Paint;
  readonly thumb?: Paint;
  readonly tips?: Paint;
}

export const handScale = (frame: Frame): number => (frame.physique === 'female' ? 0.98 : 1.1);

export function hand(b: ModelBuilder, frame: Frame, side: Side, style: HandStyle): void {
  const inward = -side;
  const fingers = style.fingers ?? style.palm;
  b.part(limbOf(side).hand, () =>
    b.at({ x: side * frame.arm, y: LEVEL.wrist, scale: (style.scale ?? 1) * handScale(frame) }, () => {
      b.loft({
        sides: 6,
        round: 2.6,
        rings: [
          ring(-0.15, 0.011, 0.026, 0.026, { x: inward * 0.012, off: 0.006 }),
          ring(-0.12, 0.014, 0.032, 0.032, { x: inward * 0.008, off: 0.004 }),
          ring(-0.085, 0.017, 0.036, 0.036, { x: inward * 0.002, off: 0.002 }),
          ring(-0.04, 0.02, 0.038, 0.038),
          ring(0, 0.02, 0.031, 0.031),
        ],
        paint: (band) => (band < 2 ? fingers : style.palm),
        start: style.tips ?? fingers,
      });
      b.loft({
        sides: 5,
        rings: [
          ring(-0.1, 0.009, 0.009, 0.009, { x: inward * 0.012, off: 0.036 }),
          ring(-0.065, 0.011, 0.011, 0.011, { x: inward * 0.009, off: 0.034 }),
          ring(-0.025, 0.013, 0.012, 0.012, { x: inward * 0.004, off: 0.026 }),
        ],
        paint: style.thumb ?? fingers,
        start: style.thumb ?? fingers,
      });
    }),
  );
}

const LEG_RINGS: readonly (readonly [number, number, number, number, number])[] = [
  [0.11, 0.046, 0.048, 0.048, -0.004],
  [0.2, 0.049, 0.051, 0.056, -0.005],
  [0.33, 0.057, 0.057, 0.07, -0.006],
  [0.45, 0.054, 0.056, 0.056, -0.007],
  [0.51, 0.058, 0.062, 0.056, -0.007],
  [0.62, 0.068, 0.07, 0.068, -0.004],
  [0.74, 0.079, 0.082, 0.082, -0.002],
  [0.86, 0.084, 0.09, 0.092, -0.004],
];

export function legRings(frame: Frame, side: Side, scale = 1, pad = 0, from = 0): LoftRing[] {
  const limb = limbOf(side);
  return LEG_RINGS.filter(([at]) => at >= from).map(([at, across, deep, back, shift]) => ({
    at,
    across: across * scale * (frame.physique === 'female' ? 0.96 : 1) + pad,
    deep: deep * scale + pad,
    back: back * scale + pad,
    x: side * (frame.leg + shift),
    group: at <= LEVEL.knee ? limb.shin : limb.thigh,
  }));
}

export const legShape = (frame: Frame, side: Side, scale = 1, pad = 0): LoftShape => ({ sides: 8, rings: legRings(frame, side, scale, pad) });

export function hipsShape(frame: Frame, scale = 1, pad = 0): LoftShape {
  return { rings: grow(frame.hips, scale, pad, { group: JOINT.pelvis }), angles: TORSO_ANGLES, round: 2.4 };
}

function trousers(b: ModelBuilder, frame: Frame, cargo: boolean): void {
  const hips = hipsShape(frame);
  const belt = hips.rings.length - 2;
  b.loft({ ...hips, paint: (band) => solid(band === belt ? SLOT.belt : SLOT.legs), start: solid(SLOT.legs), end: solid(SLOT.belt) });
  b.part(JOINT.pelvis, () => {
    const z = surfaceZ(hips.rings, 1.018, 0, 2.4);
    b.box([-0.022, 1.0, z - 0.004], [0.022, 1.036, z + 0.006], { top: solid(SLOT.buckle), south: solid(SLOT.buckle), east: solid(SLOT.buckle), west: solid(SLOT.buckle), bottom: solid(SLOT.buckle) });
  });
  for (const side of SIDES) {
    const shape = legShape(frame, side);
    b.loft({
      ...shape,
      paint: (band, _side, c) => (cargo && band === 5 && (c[0] - side * frame.leg) * side > 0.035 ? solid(SLOT.legsTrim) : band === 0 ? solid(SLOT.legsTrim) : solid(SLOT.legs)),
      start: solid(SLOT.legsTrim),
    });
  }
}

export interface FootStyle {
  readonly scale?: number;
  readonly shaft?: number;
  readonly upper: Paint;
  readonly sole: Paint;
  readonly trim?: Paint;
  readonly welt?: Paint;
}

export function shoeRings(frame: Frame, side: Side): LoftRing[] {
  const x = side * (frame.leg - 0.004);
  const rows: readonly (readonly [number, number, number, number])[] = [
    [-0.065, 0.03, 0.026, 0.036],
    [-0.048, 0.042, 0.044, 0.046],
    [0, 0.046, 0.058, 0.052],
    [0.06, 0.048, 0.034, 0.042],
    [0.12, 0.048, 0.024, 0.032],
    [0.165, 0.04, 0.02, 0.026],
    [0.182, 0.026, 0.012, 0.02],
  ];
  return rows.map(([at, across, deep, off]) => ({ at, across, deep, back: off, off, x, group: limbOf(side).foot }));
}

export function foot(b: ModelBuilder, frame: Frame, side: Side, style: FootStyle): void {
  const rings = shoeRings(frame, side);
  const scale = (style.scale ?? 1) * (frame.physique === 'female' ? 1 : 1.08);
  const x = side * (frame.leg - 0.004);
  const trim = style.trim ?? style.upper;
  b.at({ x, scale }, () =>
    b.at({ x: -x }, () => {
      b.loft({
        axis: 'z',
        sides: 8,
        round: 2.6,
        rings,
        paint: (band, _side, c) => (c[1] < 0.014 ? style.sole : style.welt && c[1] < 0.03 ? style.welt : band >= 2 && band <= 3 && c[1] > 0.06 && Math.abs(c[0] - x) < 0.022 ? trim : style.upper),
        start: style.upper,
        end: style.upper,
      });
      if (style.shaft) {
        b.loft({
          sides: 8,
          rings: [ring(0.07, 0.046, 0.05, 0.05, { x, off: -0.004, group: limbOf(side).foot }), ring(style.shaft - 0.04, 0.046, 0.048, 0.05, { x, off: -0.004, group: limbOf(side).shin }), ring(style.shaft, 0.05, 0.052, 0.054, { x, off: -0.004, group: limbOf(side).shin })],
          paint: (band) => (band === 1 ? trim : style.upper),
          end: trim,
        });
      }
    }),
  );
}

function shoes(b: ModelBuilder, frame: Frame): void {
  for (const side of SIDES) foot(b, frame, side, { upper: solid(SLOT.shoes), sole: solid(SLOT.sole), trim: solid(SLOT.shoesTrim) });
}

function bareHands(b: ModelBuilder, frame: Frame): void {
  for (const side of SIDES) hand(b, frame, side, { palm: solid(SLOT.skin) });
}

export interface KitSample {
  readonly id: number;
  readonly name: string;
  readonly slot: KitSlot;
  readonly build: () => ModelData;
}

const kit = (build: (b: ModelBuilder) => void) => () => {
  const b = new ModelBuilder();
  build(b);
  return b.build();
};

export const KIT_MODEL_BASE = 100;

export const KIT = {
  headMale: 0,
  headFemale: 1,
  hairCrop: 2,
  hairBuzz: 3,
  hairRidge: 4,
  hairLong: 5,
  hairBun: 6,
  beard: 7,
  teeMale: 8,
  teeFemale: 9,
  jacketMale: 10,
  jacketFemale: 11,
  shortSleevesMale: 12,
  shortSleevesFemale: 13,
  longSleevesMale: 14,
  longSleevesFemale: 15,
  handsMale: 16,
  handsFemale: 17,
  trousersMale: 18,
  trousersFemale: 19,
  cargoMale: 20,
  shoesMale: 21,
  shoesFemale: 22,
} as const;

const { male, female } = FRAMES;

export const KIT_SAMPLES: readonly KitSample[] = [
  { id: KIT.headMale, name: 'head (male)', slot: 'head', build: kit((b) => head(b, male)) },
  { id: KIT.headFemale, name: 'head (female)', slot: 'head', build: kit((b) => head(b, female)) },
  { id: KIT.hairCrop, name: 'hair: cropped', slot: 'hair', build: kit((b) => hair(b, male, 'crop')) },
  { id: KIT.hairBuzz, name: 'hair: buzz cut', slot: 'hair', build: kit((b) => hair(b, male, 'buzz')) },
  { id: KIT.hairRidge, name: 'hair: ridge', slot: 'hair', build: kit((b) => hair(b, male, 'ridge')) },
  { id: KIT.hairLong, name: 'hair: long', slot: 'hair', build: kit((b) => hair(b, female, 'long')) },
  { id: KIT.hairBun, name: 'hair: regulation bun', slot: 'hair', build: kit((b) => hair(b, female, 'bun')) },
  { id: KIT.beard, name: 'beard', slot: 'jaw', build: kit((b) => beard(b, male)) },
  { id: KIT.teeMale, name: 'work shirt (male)', slot: 'torso', build: kit((b) => torso(b, male, 'tee')) },
  { id: KIT.teeFemale, name: 'work shirt (female)', slot: 'torso', build: kit((b) => torso(b, female, 'tee')) },
  { id: KIT.jacketMale, name: 'zip jacket (male)', slot: 'torso', build: kit((b) => torso(b, male, 'jacket')) },
  { id: KIT.jacketFemale, name: 'zip jacket (female)', slot: 'torso', build: kit((b) => torso(b, female, 'jacket')) },
  { id: KIT.shortSleevesMale, name: 'short sleeves (male)', slot: 'arms', build: kit((b) => arms(b, male, 'short')) },
  { id: KIT.shortSleevesFemale, name: 'short sleeves (female)', slot: 'arms', build: kit((b) => arms(b, female, 'short')) },
  { id: KIT.longSleevesMale, name: 'long sleeves (male)', slot: 'arms', build: kit((b) => arms(b, male, 'long')) },
  { id: KIT.longSleevesFemale, name: 'long sleeves (female)', slot: 'arms', build: kit((b) => arms(b, female, 'long')) },
  { id: KIT.handsMale, name: 'hands (male)', slot: 'hands', build: kit((b) => bareHands(b, male)) },
  { id: KIT.handsFemale, name: 'hands (female)', slot: 'hands', build: kit((b) => bareHands(b, female)) },
  { id: KIT.trousersMale, name: 'trousers (male)', slot: 'legs', build: kit((b) => trousers(b, male, false)) },
  { id: KIT.trousersFemale, name: 'trousers (female)', slot: 'legs', build: kit((b) => trousers(b, female, false)) },
  { id: KIT.cargoMale, name: 'cargo trousers (male)', slot: 'legs', build: kit((b) => trousers(b, male, true)) },
  { id: KIT.shoesMale, name: 'shoes (male)', slot: 'feet', build: kit((b) => shoes(b, male)) },
  { id: KIT.shoesFemale, name: 'shoes (female)', slot: 'feet', build: kit((b) => shoes(b, female)) },
];

export const KIT_DEFINITIONS: readonly KitDefinition[] = KIT_SAMPLES.map((sample) => ({ id: sample.id, name: sample.name, slot: sample.slot, model: KIT_MODEL_BASE + sample.id }));

const units = (point: Point): [number, number, number] => [Math.round(point[0] * UNITS_PER_TILE), Math.round(point[1] * UNITS_PER_TILE), Math.round(point[2] * UNITS_PER_TILE)];

export const SKELETON_HUMANOID = 0;

export const HUMANOID: Skeleton = {
  joints: [
    { parent: -1, pivot: units([0, LEVEL.pelvis, 0]), groups: [JOINT.pelvis] },
    { parent: JOINT.pelvis, pivot: units([0, LEVEL.chest, 0]), groups: [JOINT.chest] },
    { parent: JOINT.chest, pivot: units([0, LEVEL.neck, 0]), groups: [JOINT.head] },
    ...SIDES.flatMap((side) => {
      const limb = limbOf(side);
      return [
        { parent: JOINT.chest, pivot: units([side * ARM_X, LEVEL.shoulder, 0]), groups: [limb.upperArm] },
        { parent: limb.upperArm, pivot: units([side * ARM_X, LEVEL.elbow, 0]), groups: [limb.forearm] },
        { parent: limb.forearm, pivot: units([side * ARM_X, LEVEL.wrist, 0]), groups: [limb.hand] },
      ];
    }),
    ...SIDES.flatMap((side) => {
      const limb = limbOf(side);
      return [
        { parent: JOINT.pelvis, pivot: units([side * HIP_X, LEVEL.hip, 0]), groups: [limb.thigh] },
        { parent: limb.thigh, pivot: units([side * KNEE_X, LEVEL.knee, 0]), groups: [limb.shin] },
        { parent: limb.shin, pivot: units([side * KNEE_X, LEVEL.ankle, 0]), groups: [limb.foot] },
      ];
    }),
  ],
};

export type Grip = 'none' | 'heavy' | 'staff' | 'rifle';

export const ANIMATION = { walk: 0, idle: 1, walkHeavy: 2, idleHeavy: 3, walkRifle: 4, idleRifle: 5, walkStaff: 6, idleStaff: 7 } as const;

const steps = (radians: number): number => turnsToSteps(radians / (Math.PI * 2));
const pose = (rx: number, ry = 0, rz = 0, ty = 0): JointPose => [steps(rx), steps(ry), steps(rz), 0, Math.round(ty * UNITS_PER_TILE), 0];

type Poses = Map<number, JointPose>;

function hold(poses: Poses, grip: Grip, sway: number): void {
  if (grip === 'heavy') {
    poses.set(JOINT.upperArmR, pose(-0.25 + sway * 0.03, 0, -0.1));
    poses.set(JOINT.forearmR, pose(-2.0, 0, 0));
    poses.set(JOINT.handR, pose(-0.4, 0, 0));
  }
  if (grip === 'staff') {
    poses.set(JOINT.upperArmR, pose(-0.1 + sway * 0.03, 0, -0.12));
    poses.set(JOINT.forearmR, pose(-1.2, 0, 0));
    poses.set(JOINT.handR, pose(-0.27, 0, 0));
  }
  if (grip === 'rifle') {
    poses.set(JOINT.upperArmR, pose(-0.28 + sway * 0.03, 0.15, 0.1));
    poses.set(JOINT.forearmR, pose(-1.4, 0.15, 0));
    poses.set(JOINT.handR, pose(-0.1, 0, 0));
    poses.set(JOINT.upperArmL, pose(-0.75 + sway * 0.03, -0.25, -0.38));
    poses.set(JOINT.forearmL, pose(-1.15, -0.7, 0));
    poses.set(JOINT.handL, pose(0, 0, 0.3));
  }
}

function walkCycle(grip: Grip): Animation {
  const count = 8;
  const frames: Keyframe[] = Array.from({ length: count }, (_, frame) => {
    const phase = (frame / count) * Math.PI * 2;
    const poses: Poses = new Map();
    poses.set(JOINT.pelvis, pose(0, -0.07 * Math.sin(phase), 0, 0.014 * Math.cos(phase * 2)));
    poses.set(JOINT.chest, pose(0.05, 0.1 * Math.sin(phase), 0));
    poses.set(JOINT.head, pose(-0.05, -0.03 * Math.sin(phase), 0));
    for (const side of SIDES) {
      const limb = limbOf(side);
      const legPhase = side === 1 ? phase : phase + Math.PI;
      const thigh = -0.44 * Math.sin(legPhase);
      const knee = 0.1 + 0.62 * Math.max(0, Math.cos(legPhase + 0.35));
      poses.set(limb.thigh, pose(thigh));
      poses.set(limb.shin, pose(knee));
      poses.set(limb.foot, pose(-(thigh + knee) * 0.85 + 0.12 * Math.max(0, -Math.sin(legPhase + 0.6))));
      const swing = 0.38 * Math.sin(legPhase);
      poses.set(limb.upperArm, pose(swing, 0, side * 0.05));
      poses.set(limb.forearm, pose(-0.2 - 0.3 * Math.max(0, -Math.sin(legPhase))));
    }
    hold(poses, grip, Math.sin(phase * 2));
    return { duration: 140, joints: poses };
  });
  return { skeleton: SKELETON_HUMANOID, loop: true, frames };
}

function idleCycle(grip: Grip): Animation {
  const looks = [0, 0.22, 0.22, 0.05, -0.2, -0.2];
  const frames: Keyframe[] = looks.map((look, frame) => {
    const breath = frame % 2 === 0 ? 0 : 1;
    const poses: Poses = new Map();
    poses.set(JOINT.pelvis, pose(0, 0, 0, -0.004 * breath));
    poses.set(JOINT.chest, pose(-0.015 * breath, 0, 0));
    poses.set(JOINT.head, pose(frame === 3 ? 0.06 : 0.02, look, 0));
    for (const side of SIDES) {
      const limb = limbOf(side);
      poses.set(limb.upperArm, pose(0.02 * breath, 0, side * (0.07 + 0.015 * breath)));
      poses.set(limb.forearm, pose(-0.14 - 0.03 * breath));
      poses.set(limb.thigh, pose(0, 0, side * 0.02));
      poses.set(limb.foot, pose(0, 0, -side * 0.02));
    }
    hold(poses, grip, breath);
    return { duration: 650, joints: poses };
  });
  return { skeleton: SKELETON_HUMANOID, loop: true, frames };
}

export interface AnimationSample {
  readonly id: number;
  readonly name: string;
  readonly build: () => Animation;
}

export const ANIMATION_SAMPLES: readonly AnimationSample[] = [
  { id: ANIMATION.walk, name: 'walk', build: () => walkCycle('none') },
  { id: ANIMATION.idle, name: 'idle', build: () => idleCycle('none') },
  { id: ANIMATION.walkHeavy, name: 'walk (heavy weapon)', build: () => walkCycle('heavy') },
  { id: ANIMATION.idleHeavy, name: 'idle (heavy weapon)', build: () => idleCycle('heavy') },
  { id: ANIMATION.walkRifle, name: 'walk (rifle)', build: () => walkCycle('rifle') },
  { id: ANIMATION.idleRifle, name: 'idle (rifle)', build: () => idleCycle('rifle') },
  { id: ANIMATION.walkStaff, name: 'walk (staff)', build: () => walkCycle('staff') },
  { id: ANIMATION.idleStaff, name: 'idle (staff)', build: () => idleCycle('staff') },
];
