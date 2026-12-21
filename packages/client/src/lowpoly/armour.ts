import { GAME_CONTENT, GEAR_MOTIF_INFO, type EquipmentSlot, type GearForm, type GearMotif, type ItemDefinition, type WeaponKind } from '@containment/shared';
import { frontAngles, ModelBuilder, type LoftPainter, type LoftRing, type Paint, type Point } from './builder.ts';
import { colourOf, shade } from './colour.ts';
import {
  armRings,
  FRAMES,
  foot,
  grow,
  hand,
  handScale,
  HEAD_ANGLES,
  headShape,
  hipsShape,
  JOINT,
  LEVEL,
  legRings,
  limbOf,
  ring,
  ringAt,
  scaledAbout,
  SIDES,
  SLOT,
  surfaceYaw,
  surfaceZ,
  TORSO_ANGLES,
  torsoRing,
  type Frame,
  type Physique,
  type Side,
} from './body.ts';
import type { ColourSwaps, GearDefinition, KitSlot } from './config.ts';
import type { ModelData } from './model.ts';

export const GEAR_COLOUR = {
  primary: colourOf('#8a9cb2'),
  primaryDeep: colourOf('#5e6e82'),
  secondary: colourOf('#343c48'),
  secondaryDeep: colourOf('#222830'),
  glow: colourOf('#ff9c34'),
} as const;

export const FIXED_COLOUR = { rubber: colourOf('#1d1f23'), steel: colourOf('#6c767f') } as const;

const paint = (colour: number, extra: Omit<Paint, 'colour'> = {}): Paint => ({ colour, ...extra });
const primary = paint(GEAR_COLOUR.primary);
const primaryDeep = paint(GEAR_COLOUR.primaryDeep);
const secondary = paint(GEAR_COLOUR.secondary);
const secondaryDeep = paint(GEAR_COLOUR.secondaryDeep);
const glow: Paint = { colour: GEAR_COLOUR.glow, glow: true };
const rubber = paint(FIXED_COLOUR.rubber);
const steel = paint(FIXED_COLOUR.steel);
const skin = paint(SLOT.skin);

const COAT_ANGLES = frontAngles([-0.95, -0.7, -0.46, -0.36, -0.08, 0.08, 0.36, 0.46, 0.7, 0.95], 6);
const STRIPE_ANGLES = [0, 0.03, 0.14, 0.27, 0.39, 0.5, 0.61, 0.73, 0.86, 0.97];

const span = (side: Side, from: number, to: number): [number, number] => [Math.min(side * from, side * to), Math.max(side * from, side * to)];

function sideBox(b: ModelBuilder, side: Side, x: readonly [number, number], y: readonly [number, number], z: readonly [number, number], look: Paint): void {
  const [x0, x1] = span(side, x[0], x[1]);
  b.box([x0, y[0], z[0]], [x1, y[1], z[1]], look);
}

function torus(b: ModelBuilder, radius: number, tube: number, y: number, look: Paint, sides = 12): void {
  b.lathe({ profile: [[radius + tube, y], [radius, y + tube], [radius - tube, y], [radius, y - tube], [radius + tube, y]], sides, paint: look });
}

function bulwarkHelmet(b: ModelBuilder, frame: Frame): void {
  const k = frame.head;
  const level = (y: number) => scaledAbout(y, LEVEL.neck, k);
  const rows: readonly (readonly [number, number, number, number])[] = [
    [1.468, 0.072, 0.068, 0.074],
    [1.5, 0.08, 0.08, 0.086],
    [1.522, 0.108, 0.116, 0.114],
    [1.534, 0.116, 0.126, 0.12],
    [1.6, 0.124, 0.134, 0.13],
    [1.635, 0.126, 0.136, 0.132],
    [1.64, 0.118, 0.128, 0.126],
    [1.69, 0.118, 0.127, 0.128],
    [1.695, 0.127, 0.135, 0.134],
    [1.74, 0.121, 0.126, 0.13],
    [1.785, 0.1, 0.102, 0.112],
    [1.822, 0.066, 0.064, 0.076],
    [1.842, 0.026, 0.024, 0.03],
  ];
  const rings = rows.map(([at, across, deep, back]) => ring(level(at), across * k, deep * k, back * k, { group: JOINT.head }));
  const shell: LoftPainter = (band, _side, c) => {
    if (band === 0) return secondary;
    if (band === 1) return secondaryDeep;
    if (band === 2 || band === 5 || band === 7) return primaryDeep;
    if (band === 6) return c[2] > 0.04 * k ? glow : primaryDeep;
    return primary;
  };
  b.part(JOINT.head, () => {
    b.loft({ sides: 16, round: 2.4, rings, paint: shell, end: primary, creases: [1, 2, 3, 5, 6, 7, 8] });
    b.loft({
      axis: 'z',
      sides: 6,
      rings: [
        ring(-0.142 * k, 0.008, 0.006, 0.02, { off: level(1.7) }),
        ring(-0.112 * k, 0.014, 0.012, 0.024, { off: level(1.785) }),
        ring(-0.05 * k, 0.016, 0.014, 0.024, { off: level(1.833) }),
        ring(0.02 * k, 0.016, 0.014, 0.024, { off: level(1.846) }),
        ring(0.08 * k, 0.014, 0.012, 0.024, { off: level(1.816) }),
        ring(0.118 * k, 0.008, 0.006, 0.02, { off: level(1.77) }),
      ],
      paint: primaryDeep,
      start: primaryDeep,
      end: primaryDeep,
    });
    b.at({ x: 0.121 * k, y: level(1.662), z: -0.006, roll: -Math.PI / 2 }, () => {
      b.lathe({ profile: [[0.024, 0], [0.024, 0.014], [0.017, 0.024]], sides: 8, paint: secondaryDeep, creases: [1] });
      b.lathe({ profile: [[0.017, 0.024], [0.009, 0.03], [0, 0.031]], sides: 8, paint: glow });
    });
    b.box([-0.046 * k, level(1.538), 0.116 * k], [0.046 * k, level(1.6), 0.138 * k], secondaryDeep);
    for (let slat = 0; slat < 3; slat++) b.box([-0.038 * k, level(1.548 + slat * 0.017), 0.134 * k], [0.038 * k, level(1.557 + slat * 0.017), 0.142 * k], rubber);
  });
}

function carapaceRings(frame: Frame): LoftRing[] {
  const levels: readonly (readonly [number, number])[] = [
    [0.96, 0.012],
    [1.02, 0.014],
    [1.02, 0.024],
    [1.09, 0.022],
    [1.09, 0.032],
    [1.16, 0.03],
    [1.16, 0.042],
    [1.26, 0.046],
    [1.34, 0.046],
    [1.41, 0.04],
    [1.45, 0.03],
    [1.49, 0.02],
  ];
  return levels.map(([y, pad]) => torsoRing(frame, y, 1.06, pad));
}

function bulwarkCarapace(b: ModelBuilder, frame: Frame): void {
  const rings = carapaceRings(frame);
  const steps = new Set([1, 3, 5]);
  const shell: LoftPainter = (band, _side, c) => {
    if (steps.has(band)) return primaryDeep;
    if (band === rings.length - 2) return secondary;
    if (band >= 6 && c[2] > 0 && Math.abs(c[0]) < 0.025) return primaryDeep;
    if (band >= 6 && band <= 8 && Math.abs(c[0]) > ringAt(rings, c[1]).across * 0.9) return secondary;
    return primary;
  };
  b.loft({ angles: TORSO_ANGLES, round: 3, rings, paint: shell, end: secondary, creases: [1, 2, 3, 4, 5, 6, 10] });
  b.part(JOINT.chest, () => {
    b.at({ y: 1.3, z: surfaceZ(rings, 1.3, 0, 3) - 0.004, pitch: Math.PI / 2 }, () => b.lathe({ profile: [[0.036, 0], [0.036, 0.009], [0.025, 0.015]], sides: 6, turn: Math.PI / 6, paint: secondaryDeep, top: glow, creases: [1] }));
    for (let segment = 0; segment < 4; segment++) {
      const y = 1.1 + segment * 0.085;
      const back = surfaceZ(rings, y + 0.032, 0, 3, false);
      b.box([-0.034, y, back - 0.03], [0.034, y + 0.064, back + 0.006], primaryDeep);
      b.box([-0.011, y + 0.014, back - 0.036], [0.011, y + 0.05, back - 0.028], glow);
    }
  });
  for (const side of SIDES) {
    const limb = limbOf(side);
    const x0 = side * (frame.arm + 0.006);
    const rows: readonly (readonly [number, number, number, number])[] = [
      [1.27, 0.068, 0.072, 0.02],
      [1.31, 0.074, 0.078, 0.02],
      [1.31, 0.086, 0.09, 0.018],
      [1.37, 0.092, 0.096, 0.014],
      [1.43, 0.09, 0.094, 0.008],
      [1.475, 0.07, 0.074, -0.002],
      [1.502, 0.034, 0.038, -0.01],
    ];
    const scale = frame.physique === 'female' ? 0.92 : 1;
    b.loft({
      sides: 10,
      rings: rows.map(([at, across, deep, shift]) => ring(at, across * scale, deep * scale, deep * scale, { x: x0 + side * shift, group: limb.upperArm })),
      paint: (band, _side, c) => (band === 0 ? primaryDeep : band === 1 ? ((c[0] - x0) * side > 0.01 ? glow : secondaryDeep) : primary),
      end: primary,
      creases: [1, 2],
    });
    const arm = armRings(frame, side, 1.12, 0.016, [{ at: 1.11, outward: -0.012 }]);
    b.loft({
      sides: 8,
      rings: arm,
      paint: (_band, _side, c) => {
        if (c[1] < 1.105) return (c[0] - side * frame.arm) * side > 0.03 && c[1] > 0.97 && c[1] < 1.07 ? glow : primary;
        if (c[1] < 1.115) return primaryDeep;
        return secondary;
      },
      start: primaryDeep,
      end: secondary,
      creases: [arm.findIndex((entry) => entry.at === 1.11) + 1],
    });
  }
}

function bulwarkGauntlets(b: ModelBuilder, frame: Frame): void {
  const scale = handScale(frame);
  for (const side of SIDES) {
    const limb = limbOf(side);
    hand(b, frame, side, { scale: 1.32, palm: primary, fingers: primaryDeep, thumb: primaryDeep });
    b.part(limb.hand, () => {
      b.loft({
        sides: 8,
        rings: [
          ring(0.852, 0.034 * scale, 0.042 * scale, 0.042 * scale, { x: side * frame.arm }),
          ring(0.9, 0.04 * scale, 0.05 * scale, 0.05 * scale, { x: side * frame.arm }),
          ring(0.93, 0.044 * scale, 0.054 * scale, 0.054 * scale, { x: side * frame.arm }),
        ],
        paint: (band) => (band === 0 ? primaryDeep : primary),
        creases: [1],
      });
      sideBox(b, side, [frame.arm + 0.022 * scale, frame.arm + 0.034 * scale], [0.772, 0.818], [-0.04 * scale, 0.036 * scale], secondaryDeep);
      sideBox(b, side, [frame.arm + 0.033 * scale, frame.arm + 0.037 * scale], [0.788, 0.802], [-0.03 * scale, 0.026 * scale], glow);
    });
  }
}

function bulwarkLegguards(b: ModelBuilder, frame: Frame): void {
  const hips = hipsShape(frame, 1.07, 0.012);
  const belt = hips.rings.length - 2;
  b.loft({ ...hips, paint: (band) => (band === belt ? primaryDeep : secondary), start: secondary, end: primaryDeep });
  b.part(JOINT.pelvis, () => {
    const front = surfaceZ(hips.rings, 1.0, 0, 2.4);
    b.box([-0.042, 0.99, front - 0.006], [0.042, 1.05, front + 0.01], primary);
    b.box([-0.026, 1.012, front + 0.009], [0.026, 1.026, front + 0.013], glow);
    const groin = surfaceZ(hips.rings, 0.9, 0, 2.4);
    b.box([-0.042, 0.84, groin - 0.01], [0.042, 0.97, groin + 0.008], { top: primaryDeep, bottom: primaryDeep, south: primary, east: primaryDeep, west: primaryDeep });
    for (const side of SIDES) {
      for (let lame = 0; lame < 2; lame++) {
        const x = side * 0.112;
        const z = surfaceZ(hips.rings, 0.9, x, 2.4) + 0.006 + lame * 0.005;
        b.at({ x, y: 0.97 - lame * 0.068, z, yaw: side * 0.36, pitch: -0.1 }, () =>
          b.box([-0.064, -0.078, -0.006], [0.064, 0, 0.006], { top: primaryDeep, bottom: primaryDeep, south: primary, north: secondaryDeep, east: primaryDeep, west: primaryDeep }),
        );
      }
    }
  });
  for (const side of SIDES) {
    const limb = limbOf(side);
    const suit = legRings(frame, side, 1.1, 0.006);
    b.loft({ sides: 8, rings: suit, paint: secondary, start: secondaryDeep });
    const plate = legRings(frame, side, 1.24, 0.014);
    b.loft({
      sides: 8,
      rings: [0.6, 0.68, 0.76, 0.84].map((y) => ({ ...ringAt(plate, y), group: limb.thigh })),
      paint: (_band, _side, c) => (c[2] > 0.0 ? primary : null),
      creases: [],
    });
    b.loft({
      sides: 8,
      rings: [0.13, 0.22, 0.32, 0.42, 0.46].map((y) => ({ ...ringAt(plate, y), group: limb.shin })),
      paint: (_band, _side, c) => (c[2] > -0.025 ? primary : null),
    });
    b.part(limb.shin, () => {
      const knee = surfaceZ(suit, 0.5, side * (frame.leg - 0.007), 2);
      b.at({ x: side * (frame.leg - 0.007), y: 0.5, z: knee - 0.012, pitch: Math.PI / 2 }, () => {
        b.lathe({ profile: [[0.054, 0], [0.052, 0.014], [0.038, 0.03], [0.016, 0.037]], sides: 8, paint: primary, top: glow });
      });
    });
  }
}

function magBoots(b: ModelBuilder, frame: Frame): void {
  for (const side of SIDES) foot(b, frame, side, { scale: 1.28, shaft: 0.32, upper: primary, sole: rubber, trim: primaryDeep, welt: glow });
}

function barrier(b: ModelBuilder, frame: Frame): void {
  const rings = carapaceRings(frame);
  b.part(JOINT.chest, () => {
    const back = surfaceZ(rings, 1.3, 0, 3, false);
    b.box([-0.11, 1.16, back - 0.075], [0.11, 1.42, back + 0.01], { top: primaryDeep, bottom: primaryDeep, north: primary, east: primaryDeep, west: primaryDeep });
    b.box([-0.072, 1.19, back - 0.082], [0.072, 1.235, back - 0.074], glow);
    b.at({ y: 1.33, z: back - 0.075, pitch: -Math.PI / 2 }, () => b.lathe({ profile: [[0.046, 0], [0.046, 0.01], [0.03, 0.017]], sides: 6, turn: Math.PI / 6, paint: secondaryDeep, top: glow, creases: [1] }));
    for (const side of SIDES) {
      b.lathe({ x: side * 0.085, z: back - 0.038, profile: [[0.017, 1.42], [0.017, 1.52], [0.012, 1.54], [0.012, 1.6]], sides: 8, paint: steel, creases: [1, 2] });
      b.lathe({ x: side * 0.085, z: back - 0.038, profile: [[0, 1.596], [0.019, 1.61], [0.017, 1.632], [0, 1.642]], sides: 8, paint: glow });
    }
  });
}

function inRightHand(b: ModelBuilder, frame: Frame, build: () => void): void {
  b.part(JOINT.handR, () => b.at({ x: -frame.arm, y: LEVEL.wrist - 0.068 * handScale(frame), z: 0.012, pitch: Math.PI / 2 }, build));
}

function powerHammer(b: ModelBuilder, frame: Frame): void {
  inRightHand(b, frame, () => {
    b.lathe({ profile: [[0.017, -0.28], [0.017, 0.66]], sides: 8, paint: secondary });
    b.lathe({ profile: [[0.021, -0.11], [0.021, 0.11]], sides: 8, paint: rubber, top: rubber, bottom: rubber });
    b.lathe({ profile: [[0, -0.322], [0.022, -0.316], [0.029, -0.3], [0.025, -0.28], [0.018, -0.274]], sides: 8, paint: primaryDeep });
    b.lathe({ profile: [[0.027, 0.57], [0.027, 0.63]], sides: 8, paint: primaryDeep, top: primaryDeep, bottom: primaryDeep });
    b.at({ y: 0.7, roll: -Math.PI / 2 }, () => {
      b.lathe({ profile: [[0, -0.172], [0.064, -0.172], [0.074, -0.162], [0.074, -0.13]], sides: 8, paint: primaryDeep, creases: [1, 2], turn: Math.PI / 8 });
      b.lathe({ profile: [[0.067, -0.13], [0.067, 0.08]], sides: 8, paint: primary, bottom: primaryDeep, top: primaryDeep, turn: Math.PI / 8 });
      b.lathe({ profile: [[0.038, 0.08], [0.038, 0.15]], sides: 8, paint: steel, turn: Math.PI / 8 });
      b.lathe({ profile: [[0.042, 0.098], [0.042, 0.116]], sides: 8, paint: glow, turn: Math.PI / 8 });
      b.lathe({ profile: [[0.058, 0.15], [0.058, 0.17], [0.05, 0.178], [0, 0.18]], sides: 8, paint: primaryDeep, bottom: primaryDeep, creases: [1], turn: Math.PI / 8 });
      for (const z of [-1, 1]) b.box([-0.009, -0.1, z > 0 ? 0.061 : -0.069], [0.009, 0.05, z > 0 ? 0.069 : -0.061], glow);
    });
  });
}

function skirmisherHood(b: ModelBuilder, frame: Frame): void {
  const k = frame.head;
  const level = (y: number) => scaledAbout(y, LEVEL.neck, k);
  const rows: readonly (readonly [number, number, number, number, number, number])[] = [
    [1.43, 0.168, 0.13, 0.135, -0.01, JOINT.chest],
    [1.48, 0.13, 0.112, 0.12, -0.012, JOINT.chest],
    [1.52, 0.104, 0.086, 0.112, -0.006, JOINT.head],
    [1.58, 0.106, 0.118, 0.12, 0, JOINT.head],
    [1.64, 0.108, 0.12, 0.125, 0, JOINT.head],
    [1.7, 0.106, 0.116, 0.126, 0, JOINT.head],
    [1.75, 0.092, 0.1, 0.116, 0, JOINT.head],
    [1.79, 0.066, 0.07, 0.09, 0, JOINT.head],
    [1.815, 0.03, 0.03, 0.045, 0, JOINT.head],
  ];
  const rings = rows.map(([at, across, deep, back, off, group]) => (group === JOINT.head ? ring(level(at), across * k, deep * k, back * k, { off: off * k, group }) : ring(at, across, deep, back, { off, group })));
  b.loft({
    angles: HEAD_ANGLES,
    round: 2.3,
    rings,
    paint: (band, _side, c) => (c[1] > level(1.505) && c[1] < level(1.715) && c[2] > 0.03 && Math.abs(c[0]) < 0.086 * k ? null : band === 0 ? primaryDeep : primary),
    end: primary,
  });
  b.part(JOINT.head, () => {
    b.box([0.096 * k, level(1.652), -0.014 * k], [0.12 * k, level(1.706), 0.046 * k], secondaryDeep);
    b.at({ x: 0.078 * k, y: level(1.69), z: 0.078 * k, yaw: Math.atan2(-0.065, 0.072) }, () => b.box([-0.005, -0.005, -0.05 * k], [0.005, 0.005, 0.05 * k], secondaryDeep));
    b.at({ x: 0.04 * k, y: level(1.664), z: 0.112 * k, pitch: Math.PI / 2 }, () => b.lathe({ profile: [[0.024, -0.006], [0.024, 0.006], [0.018, 0.011]], sides: 10, paint: secondaryDeep, top: glow, creases: [1] }));
  });
}

function jacketRings(frame: Frame): LoftRing[] {
  return grow(frame.torso, 1.07, 0.012);
}

function skirmisherJacket(b: ModelBuilder, frame: Frame): void {
  const rings = jacketRings(frame);
  const last = rings.length - 2;
  b.loft({
    angles: TORSO_ANGLES,
    round: 2.7,
    rings,
    paint: (band, _side, c) => {
      if (band === 0) return primaryDeep;
      if (band === last) return secondaryDeep;
      if (Math.abs(c[0]) > ringAt(rings, c[1]).across * 0.82) return secondary;
      if (band === 4 && c[2] > 0) return primaryDeep;
      return primary;
    },
    end: secondaryDeep,
  });
  const female = frame.physique === 'female';
  b.part(JOINT.chest, () => {
    for (const x of [-0.072, 0, 0.072]) {
      const px = x * (female ? 0.9 : 1);
      const y = female ? 1.05 : 1.07;
      const z = surfaceZ(rings, y + 0.05, px, 2.7);
      b.at({ x: px, y, z: z - 0.006, yaw: surfaceYaw(rings, y + 0.05, px, 2.7) }, () => {
        b.box([-0.03, 0, -0.004], [0.03, 0.1, 0.03], { top: primaryDeep, bottom: primaryDeep, south: primaryDeep, east: primaryDeep, west: primaryDeep });
        b.box([-0.032, 0.076, -0.004], [0.032, 0.108, 0.034], primary);
      });
    }
    const rx = 0.1 * (female ? 0.9 : 1);
    const ry = female ? 1.36 : 1.3;
    const rz = surfaceZ(rings, ry + 0.035, rx, 2.7);
    b.at({ x: rx, y: ry, z: rz - 0.006, yaw: surfaceYaw(rings, ry + 0.035, rx, 2.7) }, () => {
      b.box([-0.024, 0, -0.004], [0.024, 0.07, 0.026], secondaryDeep);
      b.lathe({ x: 0.012, z: 0.011, profile: [[0.006, 0.07], [0.006, 0.13], [0, 0.135]], sides: 4, paint: rubber });
    });
  });
  for (const side of SIDES) {
    const limb = limbOf(side);
    b.loft({ sides: 8, rings: armRings(frame, side, 1.06, 0.006, [{ at: 1.17, outward: 0.008 }]), paint: (_band, _side, c) => (c[1] > 1.169 ? primary : secondary), start: secondary, end: primary });
    b.part(limb.forearm, () =>
      b.at({ x: side * frame.arm, y: LEVEL.elbow - 0.01, z: -0.042 * frame.limb, pitch: -Math.PI / 2 }, () => b.lathe({ profile: [[0.04, 0], [0.038, 0.01], [0.026, 0.02], [0, 0.024]], sides: 8, paint: primaryDeep })),
    );
  }
}

function skirmisherGloves(b: ModelBuilder, frame: Frame): void {
  const scale = handScale(frame);
  for (const side of SIDES) {
    hand(b, frame, side, { scale: 1.08, palm: secondary, fingers: skin, thumb: skin });
    b.part(limbOf(side).hand, () =>
      b.loft({ sides: 8, rings: [ring(0.862, 0.025 * scale, 0.041 * scale, 0.041 * scale, { x: side * frame.arm }), ring(0.89, 0.025 * scale, 0.039 * scale, 0.039 * scale, { x: side * frame.arm })], paint: primaryDeep, start: primaryDeep }),
    );
  }
}

function skirmisherFatigues(b: ModelBuilder, frame: Frame): void {
  const hips = hipsShape(frame, 1.03, 0.006);
  const belt = hips.rings.length - 2;
  b.loft({ ...hips, paint: (band) => (band === belt ? secondaryDeep : primary), start: primary, end: secondaryDeep });
  b.part(JOINT.pelvis, () => {
    const front = surfaceZ(hips.rings, 1.018, 0, 2.4);
    b.box([-0.024, 1.0, front - 0.004], [0.024, 1.036, front + 0.006], steel);
  });
  for (const side of SIDES) {
    const limb = limbOf(side);
    const rings = legRings(frame, side, 1.06, 0.006);
    b.loft({ sides: 8, rings, paint: (band, _side, c) => (band === 0 ? primaryDeep : side === -1 && band === 5 && c[1] > 0.69 && c[1] < 0.71 ? secondaryDeep : primary), start: primaryDeep });
    const thigh = ringAt(rings, 0.68);
    const outer = (thigh.x ?? 0) + side * thigh.across;
    b.part(limb.thigh, () =>
      b.at({ x: outer - side * 0.006, y: 0.62, z: 0.004, yaw: side * Math.PI / 2 }, () => {
        if (side === 1) {
          b.box([-0.042, 0, -0.004], [0.042, 0.094, 0.022], primaryDeep);
          b.box([-0.044, 0.074, -0.004], [0.044, 0.1, 0.026], primary);
        } else {
          b.box([-0.03, -0.02, -0.004], [0.03, 0.13, 0.03], secondaryDeep);
          b.box([-0.016, 0.13, 0.002], [0.016, 0.17, 0.024], rubber);
        }
      }),
    );
    b.part(limb.shin, () => {
      const knee = surfaceZ(rings, 0.49, side * (frame.leg - 0.007), 2);
      b.at({ x: side * (frame.leg - 0.007), y: 0.49, z: knee - 0.01, pitch: Math.PI / 2 }, () => b.lathe({ profile: [[0.047, 0], [0.045, 0.012], [0.03, 0.022], [0, 0.026]], sides: 8, paint: secondaryDeep }));
    });
  }
}

function skirmisherTreads(b: ModelBuilder, frame: Frame): void {
  for (const side of SIDES) foot(b, frame, side, { scale: 1.08, shaft: 0.21, upper: secondaryDeep, sole: rubber, trim: primaryDeep, welt: steel });
}

function reconPack(b: ModelBuilder, frame: Frame): void {
  const rings = jacketRings(frame);
  b.part(JOINT.chest, () => {
    const back = surfaceZ(rings, 1.22, 0, 2.7, false);
    b.box([-0.1, 1.06, back - 0.09], [0.1, 1.34, back + 0.008], { top: primaryDeep, bottom: primaryDeep, north: primary, east: primary, west: primary });
    b.box([-0.104, 1.29, back - 0.097], [0.104, 1.355, back + 0.004], primaryDeep);
    for (const side of SIDES) sideBox(b, side, [0.098, 0.134], [1.1, 1.27], [back - 0.075, back - 0.012], primaryDeep);
    for (const z of [back - 0.03, back - 0.07]) {
      b.at({ y: 1.036, z, roll: -Math.PI / 2 }, () => {
        b.lathe({ profile: [[0.02, -0.088], [0.02, 0.088]], sides: 8, paint: glow });
        b.lathe({ profile: [[0.023, -0.1], [0.023, -0.086]], sides: 8, paint: steel, bottom: steel });
        b.lathe({ profile: [[0.023, 0.086], [0.023, 0.1]], sides: 8, paint: steel, top: steel });
      });
    }
    b.at({ x: 0.07, y: 1.35, z: back - 0.07, pitch: -0.14 }, () => {
      b.lathe({ profile: [[0.01, 0], [0.01, 0.04], [0.006, 0.05], [0.006, 0.6]], sides: 4, paint: secondaryDeep });
      b.lathe({ profile: [[0, 0.595], [0.01, 0.61], [0, 0.625]], sides: 6, paint: glow });
    });
  });
}

function railRifle(b: ModelBuilder, frame: Frame): void {
  inRightHand(b, frame, () => {
      b.at({ pitch: 0.25 }, () => b.box([-0.014, -0.07, -0.022], [0.014, 0.03, 0.022], rubber));
      b.box([-0.026, 0.03, -0.09], [0.026, 0.105, 0.2], { top: primary, south: primaryDeep, north: primaryDeep, east: primary, west: primary, bottom: secondary });
      b.box([-0.022, 0.005, -0.38], [0.022, 0.095, -0.09], secondary);
      b.box([-0.024, -0.006, -0.402], [0.024, 0.1, -0.38], rubber);
      b.box([-0.03, 0.028, 0.2], [0.03, 0.095, 0.42], secondary);
      for (const s of [-1, 1]) b.box([s * 0.014 - 0.005, 0.044, 0.2], [s * 0.014 + 0.005, 0.082, 0.76], primaryDeep);
      b.box([-0.006, 0.05, 0.42], [0.006, 0.076, 0.74], glow);
      b.box([-0.026, 0.036, 0.74], [0.026, 0.09, 0.78], primaryDeep);
      b.box([-0.008, 0.105, -0.02], [0.008, 0.124, 0.0], secondaryDeep);
      b.box([-0.008, 0.105, 0.08], [0.008, 0.124, 0.1], secondaryDeep);
      b.at({ y: 0.14, pitch: Math.PI / 2 }, () => b.lathe({ profile: [[0.02, -0.06], [0.02, 0.12], [0.026, 0.13], [0.026, 0.16]], sides: 8, paint: secondaryDeep, top: glow, bottom: glow }));
      b.box([-0.016, -0.06, 0.07], [0.016, 0.03, 0.13], secondaryDeep);
      b.box([-0.017, -0.04, 0.085], [0.017, -0.012, 0.115], glow);
  });
}

function adeptCrown(b: ModelBuilder, frame: Frame): void {
  const k = frame.head;
  const level = (y: number) => scaledAbout(y, LEVEL.neck, k);
  const rows: readonly (readonly [number, number, number, number, number, number])[] = [
    [1.42, 0.2, 0.14, 0.16, -0.02, JOINT.chest],
    [1.47, 0.15, 0.118, 0.13, -0.015, JOINT.chest],
    [1.52, 0.108, 0.088, 0.118, -0.008, JOINT.head],
    [1.6, 0.112, 0.124, 0.128, 0, JOINT.head],
    [1.67, 0.114, 0.126, 0.134, 0, JOINT.head],
    [1.73, 0.11, 0.12, 0.138, -0.006, JOINT.head],
    [1.78, 0.094, 0.1, 0.13, -0.016, JOINT.head],
    [1.82, 0.066, 0.068, 0.108, -0.03, JOINT.head],
    [1.85, 0.03, 0.03, 0.06, -0.05, JOINT.head],
    [1.862, 0.008, 0.008, 0.02, -0.065, JOINT.head],
  ];
  const rings = rows.map(([at, across, deep, back, off, group]) => (group === JOINT.head ? ring(level(at), across * k, deep * k, back * k, { off: off * k, group }) : ring(at, across, deep, back, { off, group })));
  b.loft({
    angles: HEAD_ANGLES,
    round: 2.3,
    rings,
    paint: (band, _side, c) => (c[1] > level(1.505) && c[1] < level(1.722) && c[2] > 0.03 && Math.abs(c[0]) < 0.09 * k ? null : band <= 1 ? primaryDeep : primary),
    end: primary,
  });
  const head = headShape(frame).rings;
  const band = ringAt(head, level(1.718));
  b.part(JOINT.head, () => {
    b.loft({
      angles: HEAD_ANGLES,
      round: 2.3,
      rings: [ring(level(1.705), band.across + 0.008, band.deep + 0.008, (band.back ?? band.deep) + 0.008), ring(level(1.731), band.across + 0.007, band.deep + 0.007, (band.back ?? band.deep) + 0.007)],
      paint: (_band, _side, c) => (c[2] > 0 ? secondaryDeep : null),
    });
    for (const u of [-0.62, -0.3, 0, 0.3, 0.62]) {
      const x = u * band.across;
      const z = surfaceZ(head, level(1.718), x, 2.3) + 0.008;
      b.at({ x, y: level(1.718), z, yaw: surfaceYaw(head, level(1.718), x, 2.3), pitch: Math.PI / 2 }, () => b.lathe({ profile: [[0.009, 0], [0.008, 0.005], [0, 0.009]], sides: 6, paint: glow }));
    }
  });
}

function adeptLongcoat(b: ModelBuilder, frame: Frame): void {
  const hip = ringAt(frame.hips, 0.9);
  const flare: readonly (readonly [number, number, number, number])[] = [
    [0.46, 0.05, 0.07, 0.08],
    [0.62, 0.035, 0.045, 0.055],
    [0.78, 0.022, 0.024, 0.03],
    [0.9, 0.014, 0.014, 0.016],
  ];
  const skirt = flare.map(([at, across, deep, back]) => ring(at, hip.across + across, hip.deep + deep, (hip.back ?? hip.deep) + back, { group: JOINT.pelvis }));
  const torso = [0.97, 1.03, 1.1, 1.19, 1.28, 1.35, 1.41, 1.45, 1.476].map((y) => torsoRing(frame, y, 1.06, 0.012));
  const rings = [...skirt, ...torso];
  const waist = rings.findIndex((entry) => entry.at === 1.03);
  b.loft({
    angles: COAT_ANGLES,
    round: 2.6,
    rings,
    paint: (band, _side, c) => {
      const u = Math.abs(c[0]) / ringAt(rings, c[1]).across;
      const front = c[2] > 0.02;
      if (front && c[1] < 0.95 && u < 0.36) return null;
      if (front && u > 0.36 && u < 0.46) return glow;
      if (band === waist) return secondaryDeep;
      if (band >= rings.length - 3) return primaryDeep;
      return primary;
    },
    start: secondaryDeep,
    end: primaryDeep,
  });
  b.loft({
    sides: 12,
    rings: [ring(1.44, 0.1, 0.086, 0.096, { off: -0.008, group: JOINT.chest }), ring(1.56, 0.086, 0.074, 0.086, { off: -0.012, group: JOINT.chest }), ring(1.6, 0.092, 0.08, 0.09, { off: -0.014, group: JOINT.chest })],
    paint: (band, _side, c) => (c[2] > 0.03 && Math.abs(c[0]) < 0.04 ? null : band === 1 ? primaryDeep : primary),
  });
  for (const side of SIDES) {
    b.loft({
      angles: STRIPE_ANGLES,
      turn: side === 1 ? 0 : Math.PI,
      rings: armRings(frame, side, 1.12, 0.01, [{ at: 0.95, outward: -0.005 }]),
      paint: (_band, index, c) => (c[1] < 0.952 ? secondary : index === 0 || index === STRIPE_ANGLES.length - 1 ? glow : primary),
      start: secondary,
      end: primary,
    });
  }
}

function adeptConduits(b: ModelBuilder, frame: Frame): void {
  const scale = handScale(frame);
  for (const side of SIDES) {
    hand(b, frame, side, { scale: 1.06, palm: secondary, fingers: secondary, thumb: secondary, tips: glow });
    b.part(limbOf(side).hand, () => sideBox(b, side, [frame.arm + 0.02 * scale, frame.arm + 0.025 * scale], [0.8, 0.875], [-0.004, 0.004], glow));
  }
}

function adeptLeggings(b: ModelBuilder, frame: Frame): void {
  const hips = hipsShape(frame, 1.02, 0.004);
  const belt = hips.rings.length - 2;
  b.loft({ ...hips, paint: (band) => (band === belt ? primaryDeep : secondary), start: secondary, end: primaryDeep });
  for (const side of SIDES) {
    b.loft({
      angles: STRIPE_ANGLES,
      turn: side === 1 ? 0 : Math.PI,
      rings: legRings(frame, side, 1.02, 0.004),
      paint: (_band, index) => (index === 0 || index === STRIPE_ANGLES.length - 1 ? glow : secondary),
      start: secondaryDeep,
    });
  }
}

function adeptBoots(b: ModelBuilder, frame: Frame): void {
  for (const side of SIDES) {
    const limb = limbOf(side);
    foot(b, frame, side, { scale: 1.03, shaft: 0.36, upper: primaryDeep, sole: secondaryDeep, trim: primaryDeep });
    const x = side * (frame.leg - 0.004);
    b.part(limb.foot, () => b.box([x - 0.004, 0.02, -0.074], [x + 0.004, 0.09, -0.066], glow));
    b.part(limb.shin, () => b.box([x - 0.004, 0.09, -0.06], [x + 0.004, 0.37, -0.052], glow));
  }
}

function adeptCloak(b: ModelBuilder, frame: Frame): void {
  const width = frame.physique === 'female' ? 0.93 : 1;
  const rows: readonly (readonly [number, number, number, number, number])[] = [
    [1.02, 0.25, 0.04, 0.18, -0.01],
    [1.16, 0.25, 0.04, 0.165, -0.01],
    [1.3, 0.255, 0.05, 0.15, -0.01],
    [1.41, 0.245, 0.07, 0.125, -0.008],
    [1.47, 0.175, 0.085, 0.105, -0.01],
    [1.505, 0.1, 0.07, 0.082, -0.012],
  ];
  const covered = (band: number, c: Point) => c[2] < -0.01 || (band >= 3 && c[2] < 0.06);
  const outer = rows.map(([at, across, deep, back, off]) => ring(at, across * width, deep, back, { off, group: JOINT.chest }));
  const inner = outer.map((entry) => ({ ...entry, across: -(entry.across - 0.007), deep: entry.deep - 0.007, back: (entry.back ?? entry.deep) - 0.007 }));
  b.loft({ sides: 14, rings: outer, paint: (band, index, c) => (covered(band, c) ? (band >= 1 && index === 3 ? glow : band === 0 ? secondaryDeep : primary) : null) });
  b.loft({ sides: 14, rings: inner, paint: (band, _index, c) => (covered(band, c) ? secondaryDeep : null) });
}

function resonator(b: ModelBuilder, frame: Frame): void {
  inRightHand(b, frame, () => {
    b.lathe({ profile: [[0, -0.5], [0.014, -0.44], [0.017, -0.42]], sides: 8, paint: primaryDeep });
    b.lathe({ profile: [[0.017, -0.42], [0.021, -0.3], [0.021, 0.4], [0.016, 0.5]], sides: 8, paint: secondary });
    b.lathe({ profile: [[0.024, -0.12], [0.024, 0.14]], sides: 8, paint: secondaryDeep, top: secondaryDeep, bottom: secondaryDeep });
    b.lathe({ profile: [[0.016, 0.5], [0.04, 0.54], [0.044, 0.56], [0.03, 0.58]], sides: 8, paint: primary, creases: [1, 2] });
    b.lathe({ profile: [[0, 0.56], [0.028, 0.62], [0.03, 0.66], [0, 0.77]], sides: 6, paint: glow });
    for (const [y, radius, tube] of [[0.6, 0.074, 0.009], [0.67, 0.094, 0.01], [0.74, 0.068, 0.008]] as const) torus(b, radius, tube, y, glow);
  });
}

export interface GearPiece {
  readonly key: string;
  readonly motif: GearMotif;
  readonly slot: EquipmentSlot;
  readonly weapon?: WeaponKind;
  readonly hides: readonly KitSlot[];
  readonly build: (b: ModelBuilder, frame: Frame) => void;
}

export const GEAR_PIECES: readonly GearPiece[] = [
  { key: 'bulwark helmet', motif: 'bulwark', slot: 'head', hides: ['head', 'hair', 'jaw'], build: bulwarkHelmet },
  { key: 'bulwark carapace', motif: 'bulwark', slot: 'torso', hides: ['torso', 'arms'], build: bulwarkCarapace },
  { key: 'bulwark gauntlets', motif: 'bulwark', slot: 'hands', hides: ['hands'], build: bulwarkGauntlets },
  { key: 'bulwark legguards', motif: 'bulwark', slot: 'legs', hides: ['legs'], build: bulwarkLegguards },
  { key: 'bulwark mag-boots', motif: 'bulwark', slot: 'feet', hides: ['feet'], build: magBoots },
  { key: 'bulwark barrier', motif: 'bulwark', slot: 'back', hides: [], build: barrier },
  { key: 'power hammer', motif: 'bulwark', slot: 'primary', weapon: 'maul', hides: [], build: powerHammer },
  { key: 'skirmisher hood', motif: 'skirmisher', slot: 'head', hides: ['hair'], build: skirmisherHood },
  { key: 'skirmisher jacket', motif: 'skirmisher', slot: 'torso', hides: ['torso', 'arms'], build: skirmisherJacket },
  { key: 'skirmisher gloves', motif: 'skirmisher', slot: 'hands', hides: ['hands'], build: skirmisherGloves },
  { key: 'skirmisher fatigues', motif: 'skirmisher', slot: 'legs', hides: ['legs'], build: skirmisherFatigues },
  { key: 'skirmisher treads', motif: 'skirmisher', slot: 'feet', hides: ['feet'], build: skirmisherTreads },
  { key: 'skirmisher pack', motif: 'skirmisher', slot: 'back', hides: [], build: reconPack },
  { key: 'rail rifle', motif: 'skirmisher', slot: 'primary', weapon: 'rifle', hides: [], build: railRifle },
  { key: 'adept crown', motif: 'warden', slot: 'head', hides: ['hair'], build: adeptCrown },
  { key: 'adept longcoat', motif: 'warden', slot: 'torso', hides: ['torso', 'arms'], build: adeptLongcoat },
  { key: 'adept conduits', motif: 'warden', slot: 'hands', hides: ['hands'], build: adeptConduits },
  { key: 'adept leggings', motif: 'warden', slot: 'legs', hides: ['legs'], build: adeptLeggings },
  { key: 'adept boots', motif: 'warden', slot: 'feet', hides: ['feet'], build: adeptBoots },
  { key: 'adept cloak', motif: 'warden', slot: 'back', hides: [], build: adeptCloak },
  { key: 'resonator', motif: 'warden', slot: 'primary', weapon: 'resonator', hides: [], build: resonator },
];

export const GEAR_MODEL_BASE = 200;

export const gearModelId = (piece: number, physique: Physique): number => GEAR_MODEL_BASE + piece * 2 + (physique === 'female' ? 1 : 0);

export interface GearModelSample {
  readonly id: number;
  readonly name: string;
  readonly build: () => ModelData;
}

export const GEAR_MODELS: readonly GearModelSample[] = GEAR_PIECES.flatMap((piece, index) =>
  (['male', 'female'] as const).map((physique) => ({
    id: gearModelId(index, physique),
    name: `${piece.key} (${physique})`,
    build: () => {
      const b = new ModelBuilder();
      piece.build(b, FRAMES[physique]);
      return b.build();
    },
  })),
);

export interface FormLook {
  readonly item: string;
  readonly primary: string;
  readonly secondary: string;
  readonly glow: string;
}

function lookOf(match: (item: ItemDefinition) => boolean): FormLook {
  for (const item of GAME_CONTENT.items.values()) {
    const equipment = item.equipment;
    if (!equipment || !match(item)) continue;
    return { item: item.name, primary: equipment.visual.primary, secondary: equipment.visual.secondary, glow: equipment.visual.emissive ?? equipment.visual.primary };
  }
  throw new Error('the item catalogue has no gear for this look');
}

export function pieceLook(piece: GearPiece, form: GearForm): FormLook {
  return lookOf((item) => {
    const equipment = item.equipment!;
    if (equipment.visual.form !== form) return false;
    if (piece.weapon) return equipment.weapon?.kind === piece.weapon;
    return equipment.visual.motif === piece.motif && equipment.slot === piece.slot;
  });
}

export function formSwaps(look: FormLook): ColourSwaps {
  const main = colourOf(look.primary);
  const second = colourOf(look.secondary);
  return [
    [GEAR_COLOUR.primary, main],
    [GEAR_COLOUR.primaryDeep, shade(main, -0.14)],
    [GEAR_COLOUR.secondary, second],
    [GEAR_COLOUR.secondaryDeep, shade(second, -0.08)],
    [GEAR_COLOUR.glow, colourOf(look.glow)],
  ];
}

export interface GearSet {
  readonly motif: GearMotif;
  readonly form: GearForm;
  readonly name: string;
  readonly gear: readonly number[];
}

export const SETS: readonly (readonly [GearMotif, GearForm])[] = [
  ['bulwark', 'plasteel'],
  ['bulwark', 'sinter'],
  ['skirmisher', 'ferro'],
  ['skirmisher', 'vaultGlass'],
  ['warden', 'duralloy'],
  ['warden', 'scrap'],
];

const lineName = (look: FormLook): string => look.item.split(' ').slice(0, -1).join(' ');

function buildGear(): { definitions: GearDefinition[]; sets: GearSet[] } {
  const definitions: GearDefinition[] = [];
  const sets: GearSet[] = [];
  for (const [motif, form] of SETS) {
    const gear: number[] = [];
    let line = '';
    GEAR_PIECES.forEach((piece, index) => {
      if (piece.motif !== motif) return;
      const look = pieceLook(piece, form);
      if (piece.slot === 'torso') line = lineName(look);
      const id = definitions.length;
      definitions.push({ id, name: look.item, slot: piece.slot, model: gearModelId(index, 'male'), femaleModel: gearModelId(index, 'female'), hides: piece.hides, recolour: formSwaps(look) });
      gear.push(id);
    });
    sets.push({ motif, form, name: `${GEAR_MOTIF_INFO[motif].name} · ${line}`, gear });
  }
  return { definitions, sets };
}

const BUILT = buildGear();

export const GEAR_DEFINITIONS: readonly GearDefinition[] = BUILT.definitions;
export const GEAR_SETS: readonly GearSet[] = BUILT.sets;

export function gearSet(motif: GearMotif, form: GearForm): GearSet {
  const set = GEAR_SETS.find((entry) => entry.motif === motif && entry.form === form);
  if (!set) throw new Error(`no ${form} ${motif} set`);
  return set;
}
