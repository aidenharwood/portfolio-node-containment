import { ModelBuilder, type Paint, type Point } from './builder.ts';
import { colourOf } from './colour.ts';
import type { KitDefinition, KitSlot } from './config.ts';
import { ARM, armholeSeam, armRow, FRAMES, JOINT, LEG, legRow, limbOf, moved, shoulderRing, thighSeam, TORSO, torsoFront, torsoRow, torsoSeam, wristSeam, type Fit, type Frame, type Physique, type Row } from './frame.ts';
import { UNITS_PER_TILE, type ModelData } from './model.ts';

export const SLOT = {
  skin: colourOf('#c48a62'),
  skinDeep: colourOf('#a06c4a'),
  lips: colourOf('#9a5a44'),
  eye: colourOf('#241a14'),
  sclera: colourOf('#cfc8bc'),
  hair: colourOf('#4a3020'),
  hairLight: colourOf('#64452e'),
  hairDeep: colourOf('#2e1c12'),
  top: colourOf('#4a6c7c'),
  topLight: colourOf('#6a90a2'),
  topDeep: colourOf('#36525f'),
  topTrim: colourOf('#28404c'),
  under: colourOf('#8e8a80'),
  legs: colourOf('#3c424c'),
  legsLight: colourOf('#525a68'),
  legsDeep: colourOf('#2a2e36'),
  shoes: colourOf('#4c3626'),
  shoesLight: colourOf('#6e5440'),
  shoesDeep: colourOf('#36261a'),
  sole: colourOf('#1a1614'),
  belt: colourOf('#241a12'),
  buckle: colourOf('#8c8f94'),
} as const;

export type Tone = keyof typeof SLOT;

const tone = (name: Tone): Paint => ({ colour: SLOT[name] });

export function sculpt(build: (b: ModelBuilder) => void): ModelData {
  const b = new ModelBuilder();
  b.at({ scale: 1 / UNITS_PER_TILE }, () => build(b));
  return b.build();
}

interface HeadForm {
  readonly face: readonly Row[];
  readonly rear: readonly Row[];
  readonly top: Point;
  readonly nape: Row;
  readonly sclera: Row;
  readonly iris: Row;
  readonly brow: Row | null;
  readonly lips: Row;
  readonly ear: readonly Row[];
}

export const HEADS: Readonly<Record<Physique, HeadForm>> = {
  male: {
    face: [
      [[0, 194, 9], [4, 195, 8], [7, 198, 5], [8, 202, -1]],
      [[0, 196, 15], [4, 197, 14], [8, 201, 8], [10, 205, 1]],
      [[0, 201, 16], [4, 201, 14], [9, 205, 10], [11, 208, 2]],
      [[0, 204, 16], [3, 204, 15], [10, 208, 12], [12, 210, 2]],
      [[0, 206, 20], [3, 206, 15], [10, 208, 12], [12, 210, 2]],
      [[0, 210, 17], [3, 210, 14], [10, 211, 11], [12, 212, 2]],
      [[0, 213, 15], [3, 213, 14], [10, 214, 11], [12, 215, 2]],
      [[0, 215, 16], [4, 216, 16], [10, 216, 12], [12, 217, 2]],
      [[0, 222, 15], [5, 222, 14], [9, 222, 10], [11, 222, 1]],
      [[0, 227, 7], [4, 227, 6], [7, 226, 3], [8, 226, -1]],
    ],
    rear: [
      [[8, 203, -7], [0, 204, -9]],
      [[11, 211, -9], [0, 212, -13]],
      [[10, 220, -10], [0, 221, -12]],
      [[7, 226, -7], [0, 227, -7]],
    ],
    top: [0, 229, 0],
    nape: [[0, 197, 7], [4, 198, 6], [4, 198, 6], [7, 201, -2], [7, 205, -7], [7, 205, -7], [0, 205, -9]],
    sclera: [[4, 211, 14], [8, 211, 12], [9, 213, 12], [5, 213, 14]],
    iris: [[5, 211, 14], [7, 211, 13], [7, 213, 13], [5, 213, 14]],
    brow: null,
    lips: [[0, 200, 16], [4, 201, 15], [0, 202, 17]],
    ear: [
      [[12, 208, 1], [14, 209, -2], [11, 209, -4]],
      [[12, 215, 1], [14, 215, -2], [11, 214, -4]],
    ],
  },
  female: {
    face: [
      [[0, 195, 8], [3, 196, 7], [6, 199, 4], [7, 203, -1]],
      [[0, 197, 14], [3, 197, 13], [7, 201, 8], [9, 205, 1]],
      [[0, 201, 14], [4, 201, 13], [8, 205, 10], [10, 208, 1]],
      [[0, 204, 15], [2, 204, 14], [9, 208, 11], [11, 210, 1]],
      [[0, 205, 18], [2, 206, 14], [9, 208, 11], [11, 210, 1]],
      [[0, 209, 15], [3, 209, 13], [10, 210, 10], [11, 212, 1]],
      [[0, 212, 14], [3, 212, 13], [10, 213, 10], [11, 214, 1]],
      [[0, 214, 15], [4, 215, 14], [10, 215, 11], [11, 216, 1]],
      [[0, 221, 14], [5, 221, 13], [9, 221, 9], [10, 221, 0]],
      [[0, 225, 7], [4, 225, 6], [7, 225, 3], [8, 225, -1]],
    ],
    rear: [
      [[7, 203, -7], [0, 203, -9]],
      [[10, 211, -9], [0, 211, -13]],
      [[10, 219, -9], [0, 220, -12]],
      [[7, 225, -7], [0, 226, -7]],
    ],
    top: [0, 227, 0],
    nape: [[0, 198, 6], [3, 199, 5], [3, 199, 5], [6, 202, -2], [6, 204, -7], [6, 204, -7], [0, 204, -9]],
    sclera: [[4, 210, 13], [8, 210, 11], [9, 212, 11], [5, 212, 13]],
    iris: [[5, 210, 13], [7, 210, 12], [7, 212, 12], [5, 212, 13]],
    brow: [[3, 214, 15], [7, 215, 13], [10, 214, 12], [7, 216, 13], [4, 215, 15]],
    lips: [[0, 200, 15], [3, 201, 14], [2, 202, 14], [0, 202, 15]],
    ear: [
      [[11, 207, 0], [12, 208, -2], [10, 208, -4]],
      [[11, 213, 0], [12, 213, -2], [10, 212, -4]],
    ],
  },
};

const REAR_OF = [0, 0, 0, 1, 1, 1, 1, 2, 2, 3] as const;

const EYE_BAND = 5;
const BROW_BAND = 6;
const AHEAD: Point = [0, 0, 1];

function headTone(form: HeadForm, band: number, column: number): Tone {
  if (band === 0) return 'skinDeep';
  if (column === 0 && band === 3) return 'skinDeep';
  if (column === 1 && band === EYE_BAND) return 'skinDeep';
  if (column === 1 && band === BROW_BAND) return form.brow ? 'skinDeep' : 'hairDeep';
  return 'skin';
}

function head(b: ModelBuilder, body: Frame): void {
  const form = HEADS[body.physique];
  const rows = form.face.map((row, index): Row => [...row, ...form.rear[REAR_OF[index]!]!]);
  const crown = rows.at(-1)!;
  const decal = (points: Row, name: Tone, priority: number): void => {
    b.facet(points, AHEAD, { colour: SLOT[name], flat: true, priority });
  };
  b.part(JOINT.head, () =>
    b.mirror(() => {
      b.sheet({ rows, paint: (band, column) => tone(headTone(form, band, column)) });
      for (let column = 0; column + 1 < crown.length; column++) b.triangle(crown[column]!, crown[column + 1]!, form.top, tone('skin'));
      b.newSurface();
      decal(form.sclera, 'sclera', 1);
      decal(form.iris, 'eye', 2);
      decal(form.lips, 'lips', 1);
      if (form.brow) decal(form.brow, 'hairDeep', 1);
      b.newSurface();
      b.sheet({ rows: form.ear, paint: (_band, column) => tone(column === 0 ? 'skin' : 'skinDeep') });
      b.facet(form.ear[1]!, [0, 1, 0], tone('skin'));
    }),
  );
  const collar = torsoSeam(body, 'collar', -1).map(([x, y, z]): Point => [x, y - 3, z]);
  b.mirror(() => b.sheet({ rows: [collar, form.nape], groups: [JOINT.chest, JOINT.head], paint: tone('skinDeep') }));
}

export type HairStyle = 'crop' | 'buzz' | 'long' | 'bun' | 'ridge' | 'undercut' | 'swept' | 'braids';

interface HairForm {
  readonly rows: readonly Row[];
  readonly top: Point;
}

const CLIPPED: HairForm = {
  rows: [
    [[0, 221, 16], [5, 222, 14], [9, 220, 11], [12, 217, 4], [13, 210, 2], [13, 211, -4], [10, 204, -10], [0, 203, -13]],
    [[0, 227, 12], [5, 226, 12], [10, 225, 8], [13, 221, 2], [13, 219, 0], [13, 219, -5], [11, 219, -12], [0, 218, -15]],
    [[0, 230, 5], [4, 229, 5], [8, 228, 3], [9, 228, 0], [9, 228, 0], [9, 228, -5], [7, 227, -10], [0, 228, -11]],
  ],
  top: [0, 230, -1],
};

const HAIR: Readonly<Record<HairStyle, HairForm>> = {
  crop: {
    rows: [
      [[0, 220, 16], [5, 221, 15], [10, 219, 11], [13, 216, 5], [13, 208, 2], [13, 210, -3], [10, 204, -9], [0, 203, -11]],
      [[0, 227, 18], [5, 227, 16], [11, 225, 10], [13, 221, 4], [13, 219, 1], [14, 219, -4], [11, 216, -12], [0, 215, -16]],
      [[0, 232, 9], [4, 231, 8], [8, 229, 5], [10, 227, 1], [10, 227, 0], [10, 227, -5], [7, 225, -11], [0, 226, -13]],
    ],
    top: [0, 232, -2],
  },
  buzz: CLIPPED,
  undercut: CLIPPED,
  ridge: {
    rows: [
      [[0, 222, 15], [5, 222, 14], [9, 221, 11], [12, 217, 3], [13, 211, 2], [13, 211, -4], [10, 204, -10], [0, 203, -13]],
      [[0, 227, 12], [5, 226, 12], [10, 225, 8], [13, 221, 2], [13, 219, 0], [13, 219, -5], [11, 219, -12], [0, 218, -15]],
      [[0, 230, 5], [4, 229, 5], [8, 228, 3], [9, 228, 0], [9, 228, 0], [9, 228, -5], [7, 227, -10], [0, 228, -11]],
    ],
    top: [0, 230, -1],
  },
  swept: {
    rows: [
      [[0, 221, 16], [5, 221, 15], [10, 218, 11], [13, 214, 5], [13, 208, 2], [13, 209, -4], [10, 201, -11], [0, 200, -14]],
      [[0, 233, 14], [5, 232, 13], [10, 228, 9], [13.6, 220, 3], [14, 218, -1], [14, 216, -6], [11, 211, -15], [0, 209, -20]],
      [[0, 237, 3], [4, 236, 3], [8, 233, 1], [10, 229, -2], [11, 227, -4], [10, 225, -9], [8, 221, -16], [0, 221, -20]],
    ],
    top: [0, 236, -7],
  },
  braids: {
    rows: [
      [[0, 221, 15], [5, 221, 14], [9, 219, 11], [12.6, 215, 4], [13, 209, 2], [13, 210, -4], [9, 203, -10], [0, 203, -12]],
      [[0, 227, 13], [5, 227, 12], [10, 225, 8], [13.6, 220, 3], [13.6, 218, 0], [13.6, 218, -5], [11, 218, -12], [0, 218, -15]],
      [[0, 232, 4], [4, 231, 4], [8, 229, 2], [10, 227, 0], [10, 227, -1], [10, 227, -5], [8, 226, -11], [0, 228, -12]],
    ],
    top: [0, 232, -3],
  },
  bun: {
    rows: [
      [[0, 220, 15], [5, 220, 14], [9, 218, 11], [12, 214, 4], [12, 207, 2], [12, 209, -4], [8, 203, -9], [0, 203, -11]],
      [[0, 226, 12], [5, 226, 12], [10, 224, 8], [13, 219, 3], [13, 218, 0], [13, 218, -5], [11, 218, -12], [0, 218, -15]],
      [[0, 231, 3], [4, 230, 4], [8, 228, 3], [10, 227, 0], [10, 227, -1], [10, 227, -5], [8, 226, -11], [0, 228, -12]],
    ],
    top: [0, 231, -3],
  },
  long: {
    rows: [
      [[0, 222, 15], [5, 219, 15], [10, 214, 12], [13, 211, 6], [14, 211, 1], [14, 212, -5], [11, 211, -12], [0, 211, -15]],
      [[0, 227, 14], [6, 227, 14], [11, 222, 10], [13, 219, 4], [14, 219, 0], [14, 219, -5], [11, 219, -12], [0, 219, -16]],
      [[0, 231, 5], [4, 230, 5], [8, 228, 3], [10, 226, 0], [10, 226, -1], [10, 226, -5], [7, 225, -11], [0, 226, -13]],
    ],
    top: [0, 231, -3],
  },
};

const SWEEP: readonly Row[] = [
  [[-9, 222, 13], [-6, 220, 17], [0, 219, 19.6], [8, 215, 18.4], [13.6, 210, 12.4], [14.4, 212, 9]],
  [[-10, 224, 9], [-6, 228, 16], [1, 231, 18.4], [9, 227, 17], [14.4, 218, 11.4], [14.4, 217, 7]],
  [[-10, 226, 2], [-6, 232.4, 4], [1, 236, 5], [9, 231.6, 5], [14.6, 220, 3], [14, 217, 1]],
  [[-9, 225, -6], [-6, 230, -7], [0, 233, -8], [7, 229, -8.6], [13, 220, -7], [13, 217, -6]],
  [[-6, 219, -13], [-4, 222, -15.4], [0, 224, -16.4], [5, 221, -15.6], [9, 216, -13], [9, 214, -11]],
];

const BRAID: Row = [[10, 206, -8], [13, 199, -10], [14.5, 190, -10], [15, 181, -8], [15, 172, -5], [14.5, 164, -1], [14, 157, 3]];

const KNOT: readonly Row[] = [
  [[0, 212, -13], [3, 211, -16], [0, 210, -19]],
  [[0, 217, -13], [7, 216, -19], [0, 214, -25]],
  [[0, 223, -13], [6, 223, -19], [0, 222, -25]],
  [[0, 226, -15], [2, 227, -18], [0, 227, -21]],
];

const FALL: readonly Row[] = [
  [[9, 184, 11], [13, 180, 9], [16, 184, 0], [13, 178, -9], [6, 175, -14], [0, 178, -16]],
  [[10, 197, 11], [14, 195, 8], [16, 196, -1], [14, 195, -9], [7, 194, -15], [0, 194, -17]],
  [[10, 214, 12], [13, 211, 6], [14, 211, 1], [14, 212, -5], [11, 211, -12], [0, 211, -15]],
];

const CREST: readonly Row[] = [
  [[3, 220, 15], [4, 226, 9], [4, 228, 1], [4, 225, -10], [3, 210, -14]],
  [[0, 229, 20], [0, 238, 12], [0, 240, 1], [0, 234, -13], [0, 216, -20]],
];

function hair(b: ModelBuilder, style: HairStyle): void {
  const form = HAIR[style];
  const crown = form.rows.at(-1)!;
  const shaved = style === 'buzz' || style === 'ridge' || style === 'undercut';
  const layer = (band: number): Paint => tone(shaved || band === 0 ? 'hairDeep' : band === 1 ? 'hair' : 'hairLight');
  b.part(JOINT.head, () => {
    b.mirror(() => {
      b.sheet({ rows: form.rows, paint: (band, column) => (style === 'long' && band === 0 && column < 3 ? tone('hair') : layer(band)) });
      for (let column = 0; column + 1 < crown.length; column++) b.triangle(crown[column]!, crown[column + 1]!, form.top, layer(2));
    });
    if (style === 'bun') {
      b.mirror(() => {
        b.sheet({ rows: KNOT, paint: layer });
        b.facet(KNOT.at(-1)!, [0, 1, 0], layer(2));
      });
    }
    if (style === 'undercut') {
      b.newSurface();
      b.sheet({ rows: SWEEP, paint: (band, column) => tone(column === 4 ? 'hairDeep' : (column + band) % 3 === 0 ? 'hair' : 'hairLight') });
      b.facet([...SWEEP.at(-1)!], [0, 0, -1], tone('hairDeep'));
      b.newSurface();
    }
    if (style === 'braids') {
      b.mirror(() => {
        BRAID.slice(1).forEach(([x, y, z], index) => {
          const [px, py, pz] = BRAID[index]!;
          const [cx, cy, cz] = [(x + px) / 2, (y + py) / 2, (z + pz) / 2];
          const wide = 3.4 - index * 0.28;
          const ring = (at: Point, size: number): Row => [[at[0] + size, at[1], at[2]], [at[0], at[1], at[2] + size], [at[0] - size, at[1], at[2]], [at[0], at[1], at[2] - size]];
          b.newSurface();
          b.sheet({ closed: true, rows: [ring([x, y, z], 1), ring([cx, cy, cz], wide), ring([px, py, pz], 1)], paint: (band) => ({ ...tone(index === BRAID.length - 2 ? 'topTrim' : band === 0 ? 'hairDeep' : index % 2 === 0 ? 'hair' : 'hairLight'), flat: true }) });
        });
        b.newSurface();
      });
    }
    if (style === 'long') b.mirror(() => b.sheet({ rows: FALL, paint: (band, column) => tone(column === 0 ? 'hairLight' : band === 0 || column === 2 ? 'hairDeep' : 'hair'), lining: tone('hairDeep') }));
    if (style === 'ridge') {
      b.mirror(() => {
        b.sheet({ rows: CREST, paint: (_band, column) => tone(column === 1 || column === 2 ? 'hairLight' : 'hair') });
        b.triangle([0, 219, 15], [3, 220, 15], [0, 229, 20], tone('hairLight'));
        b.triangle([3, 210, -14], [0, 209, -14], [0, 216, -20], tone('hair'));
      });
    }
  });
}

const BEARD: readonly Row[] = [
  [[0, 188, 12], [4, 190, 10], [7, 197, 5], [9, 203, 1]],
  [[0, 190, 17], [4, 192, 15], [9, 200, 9], [10, 206, 2]],
  [[0, 199, 17], [5, 200, 15], [10, 205, 11], [12, 212, 2]],
];

function beard(b: ModelBuilder): void {
  b.part(JOINT.head, () =>
    b.mirror(() => {
      b.sheet({ rows: BEARD, paint: (band) => tone(band === 0 ? 'hairDeep' : 'hair') });
      b.quad([5, 200, 15], [6, 203, 14], [3, 205, 16], [0, 203, 18], tone('hair'));
      b.triangle([0, 203, 18], [3, 205, 16], [0, 205, 17], tone('hair'));
    }),
  );
}

export type TopStyle = 'tee' | 'jacket';

const SEAM_PAD: Fit = [1, 1, 0, 0, 0, 1, 1];
const SHIRT_HEM: Fit = [136, 137, 139, 140, 139, 137, 136];
const JACKET_HEM: Fit = [130, 131, 133, 134, 133, 131, 130];
const CHEST_BAND = 5;

const raised = (fit: Fit, by: number): Fit => (typeof fit === 'number' ? fit + by : fit.map((level) => level + by));
const opensForArm = (band: number, column: number): boolean => band === CHEST_BAND && (column === TORSO.flank || column === TORSO.side);
const underArm = (column: number): boolean => column === TORSO.flank || column === TORSO.side;

function coat(body: Frame, hem: Fit, flare: number): Row[] {
  return [torsoRow(body, hem, flare - 2.5), torsoRow(body, hem, flare), torsoRow(body, raised(hem, 4), flare - 0.6), torsoRow(body, 148, 1.4), torsoRow(body, 158, 1), torsoSeam(body, 'chest', SEAM_PAD), torsoSeam(body, 'yoke', SEAM_PAD), torsoSeam(body, 'collar')];
}

const COAT_GROUPS = [JOINT.pelvis, JOINT.pelvis, JOINT.pelvis, JOINT.chest, JOINT.chest, JOINT.chest, JOINT.chest, JOINT.chest] as const;

function tee(b: ModelBuilder, body: Frame): void {
  const rows = coat(body, SHIRT_HEM, 3.5);
  const rim = rows.at(-1)!;
  b.mirror(() => {
    b.sheet({ rows, groups: COAT_GROUPS, paint: (band, column) => (opensForArm(band, column) ? null : tone(band <= 1 || underArm(column) ? 'topDeep' : band === CHEST_BAND ? 'topLight' : 'top')) });
    b.part(JOINT.chest, () => b.sheet({ rows: [rim, rim.map(([x, y, z]): Point => [x - Math.sign(x), y + 2, z - Math.sign(z)])], paint: tone('topTrim') }));
  });
}

function jacket(b: ModelBuilder, body: Frame): void {
  const rows = coat(body, JACKET_HEM, 5);
  const opening = [0, 0, 0, 0, 0, 4, 6, 6];
  const edged = rows.map((row, index): Row => {
    const [front, ...rest] = row as [Point, ...Point[]];
    const x = opening[index]!;
    if (x === 0) return row;
    const next = rest[0]!;
    const t = Math.min(1, x / Math.max(1e-6, next[0]));
    return [[x, front[1] + (next[1] - front[1]) * t, front[2] + (next[2] - front[2]) * t + 0.6], ...rest];
  });
  const rim = rows.at(-1)!;
  const chest = JOINT.chest;
  b.mirror(() => {
    b.sheet({ rows: edged, groups: COAT_GROUPS, paint: (band, column) => (opensForArm(band, column) ? null : tone(band === 0 || underArm(column) ? 'topDeep' : band === 1 ? 'topTrim' : band === CHEST_BAND ? 'topLight' : 'top')) });
    b.newSurface();
    b.part(chest, () => {
      const inner = (row: number): Row => [torsoFront(body, 0, rows[row]![0]![1], 0), edged[row]![0]!];
      b.sheet({ rows: [inner(4), inner(5), inner(6), inner(7)], paint: tone('under') });
      b.newSurface();
      const lapel = (row: number, width: number): Row => {
        const [x, y, z] = edged[row]![0]!;
        return [[x, y, z + 1.6], torsoFront(body, x + width, y, body.physique === 'female' ? 3.6 : 3)];
      };
      const broad = body.physique === 'female' ? 4.2 : 7;
      b.sheet({ rows: [lapel(4, 0), lapel(5, broad), lapel(6, 6), lapel(7, 1)], paint: tone('topTrim') });
      b.newSurface();
      const stand = rim.slice(TORSO.flank);
      b.sheet({ rows: [stand, stand.map(([x, y, z], index): Point => [x * 1.08, y + (index === 0 ? 3 : 5), z * 1.08])], paint: tone('topTrim'), lining: tone('topDeep') });
      b.newSurface();
    });
    const zip = (level: number, lift: number): Row => [torsoFront(body, 0, level, lift), torsoFront(body, 1.4, level, lift)];
    b.sheet({ rows: [zip(130, 5.6), zip(134, 5), zip(148, 2), zip(158, 1.6)], groups: [JOINT.pelvis, JOINT.pelvis, chest, chest], paint: tone('topTrim') });
  });
}

function torso(b: ModelBuilder, body: Frame, style: TopStyle): void {
  if (style === 'tee') tee(b, body);
  else jacket(b, body);
}

export type SleeveStyle = 'short' | 'long';

function arms(b: ModelBuilder, body: Frame, style: SleeveStyle): void {
  b.mirror((side) => {
    const { upperArm, forearm, hand } = limbOf(side);
    if (style === 'short') {
      const hem = armRow(body, [165, 164, 162, 161, 162, 164], [3, 3, 2, 2, 2, 3]);
      const lip = armRow(body, [165, 164, 162, 161, 162, 164], 0);
      const trim = moved(hem, 0, 3, 0).map(([x, y, z]): Point => [x - 0.4, y, z]);
      b.sheet({ closed: true, rows: [lip, hem, trim, shoulderRing(body, 1), armholeSeam(body)], groups: [upperArm, upperArm, upperArm, upperArm, JOINT.chest], paint: (band) => tone(band === 0 ? 'topDeep' : band === 1 ? 'topTrim' : 'top') });
      b.newSurface();
      b.sheet({ closed: true, rows: [wristSeam(body), armRow(body, 144), armRow(body, 153), armRow(body, [169, 168, 163, 162, 163, 168], -0.5)], groups: [hand, forearm, upperArm, upperArm], paint: tone('skin') });
      return;
    }
    const cuff = armRow(body, 129, 2);
    b.sheet({
      closed: true,
      rows: [wristSeam(body), cuff, armRow(body, 133, 1.6), armRow(body, 144, 1), armRow(body, 153, 1.4), armRow(body, 164, 1), shoulderRing(body, 1), armholeSeam(body)],
      groups: [hand, forearm, forearm, forearm, upperArm, upperArm, upperArm, JOINT.chest],
      paint: (band, column) => tone(band === 0 ? 'topDeep' : band === 1 ? 'topTrim' : column >= 2 && column <= 3 ? 'topDeep' : 'top'),
    });
  });
}

export interface HandTones {
  readonly palm: Paint;
  readonly back: Paint;
  readonly fingers: Paint;
}

export function fist(b: ModelBuilder, body: Frame, tones: HandTones, pad = 0): void {
  const wrist = wristSeam(body);
  const [cx, , cz] = [(wrist[0]![0] + wrist[3]![0]) / 2, 0, wrist[0]![2]] as const;
  const k = (body.physique === 'female' ? 0.86 : 1) + pad * 0.12;
  const at = (x: number, y: number, z: number): Point => [cx + x * k, 127 + (y - 127) * (0.94 + pad * 0.03), cz + z * k];
  const rows: readonly Row[] = [
    [at(3, 104, 1), at(1, 104, -3), at(-3, 105, -3), at(-4, 106, 1), at(-3, 106, 4), at(1, 104, 5)],
    [at(6, 110, 1), at(4, 110, -5), at(-3, 110, -5), at(-5, 111, 1), at(-4, 111, 5), at(4, 110, 6)],
    [at(6, 118, 1), at(4, 118, -5), at(-2, 118, -5), at(-3, 118, 1), at(-4, 114, 9), at(1, 116, 9)],
    wrist,
  ];
  b.sheet({ closed: true, rows, paint: (band, column) => (band === 0 ? tones.fingers : column === ARM.backInner || column === ARM.inner ? tones.palm : tones.back) });
  b.polygon([...rows[0]!].reverse(), tones.fingers);
}

function bareHands(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    b.part(limbOf(side).hand, () => fist(b, body, { palm: tone('skinDeep'), back: tone('skin'), fingers: tone('skin') }));
  });
}

const BELT = { bottom: 130, top: 138 } as const;

export interface LegTones {
  readonly main: Paint;
  readonly deep: Paint;
  readonly knee: Paint;
}

export type Hem = 'loose' | { readonly tucked: number } | { readonly cut: number };

function hemRows(body: Frame, hem: Hem): readonly Row[] {
  if (hem === 'loose') return [legRow(body, 22, -1), legRow(body, 31, 0.6), legRow(body, 58, 0.5)];
  if ('cut' in hem) return [legRow(body, hem.cut)];
  return [legRow(body, hem.tucked - 6, -3), legRow(body, hem.tucked + 5, 0.2), legRow(body, 58, 0.5)];
}

export function trouserLegs(b: ModelBuilder, body: Frame, tones: LegTones, hem: Hem = 'loose'): void {
  const { pelvis } = JOINT;
  const drop = (row: Row): Row => row.filter((_, column) => column !== TORSO.side);
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    b.part(pelvis, () => b.sheet({ rows: [drop(torsoSeam(body, 'crotch')), drop(torsoSeam(body, 'hip', 0.5)), drop(torsoRow(body, BELT.bottom, 1))], paint: (_band, column) => (column === TORSO.flank ? tones.deep : tones.main) }));
    const shins = hemRows(body, hem);
    const kneeBand = shins.length;
    b.sheet({
      closed: true,
      rows: [...shins, legRow(body, 76, 0.5), legRow(body, 96), thighSeam(body)],
      groups: [...shins.map(() => shin), shin, thigh, pelvis],
      paint: (band, column) => {
        if (band === kneeBand && (column === LEG.front || column === LEG.frontInner)) return tones.knee;
        return (band === 0 && hem === 'loose') || column === LEG.back || column === LEG.backInner ? tones.deep : tones.main;
      },
    });
  });
}

function trousers(b: ModelBuilder, body: Frame, cargo: boolean): void {
  const { pelvis } = JOINT;
  trouserLegs(b, body, { main: tone('legs'), deep: tone('legsDeep'), knee: tone(cargo ? 'legsLight' : 'legs') });
  b.part(pelvis, () => {
    b.mirror(() => b.sheet({ rows: [torsoRow(body, BELT.bottom, 0), torsoRow(body, BELT.bottom, 1.8), torsoRow(body, BELT.top, 2.6), torsoRow(body, BELT.top + 3, 0)], paint: tone('belt') }));
    const at = (x: number, y: number): Point => torsoFront(body, x, y, 2.6);
    b.mirror(() => b.facet([at(0, 131), at(3, 131), at(3, 137), at(0, 137)], AHEAD, tone('buckle')));
  });
  if (!cargo) return;
  b.mirror((side) => {
    const patch = (level: number, pad: number): Row => {
      const flush = legRow(body, level, 0);
      const proud = legRow(body, level, pad);
      return [flush[LEG.frontOuter]!, proud[LEG.frontOuter]!, proud[LEG.backOuter]!, flush[LEG.backOuter]!];
    };
    b.part(limbOf(side).thigh, () => {
      b.sheet({ rows: [patch(86, 0), patch(86, 2), patch(97, 2.4)], paint: tone('legsDeep') });
      b.newSurface();
      b.sheet({ rows: [patch(95, 1.4), patch(95, 3), patch(101, 2.6), patch(103, 0)], paint: tone('legsLight') });
    });
  });
}

const FOOT: readonly Row[] = [
  [[7, 0, 19], [15, 0, 18], [19, 0, 8], [16, 0, -10], [7, 0, -10], [3, 0, 8]],
  [[7, 5, 20], [15, 5, 19], [19, 5, 8], [17, 5, -10], [6, 5, -10], [3, 5, 8]],
  [[8, 11, 12], [14, 11, 11], [18, 13, 3], [16, 15, -9], [7, 15, -9], [5, 13, 3]],
  [[8, 21, 4], [14, 21, 4], [18, 21, -2], [15, 22, -9], [8, 22, -9], [5, 21, -2]],
];

export const footRow = (body: Frame, row: number, pad = 0, lift = 0): Row => {
  const k = body.physique === 'female' ? 0.92 : 1;
  return FOOT[row]!.map(([x, y, z]): Point => [11 + (x - 11) * (k + pad / 8), y + lift, (z + 1) * (k + pad / 18) - 1]);
};

export const shaftRow = (body: Frame, level: Fit, pad: Fit): Row => {
  const [front, frontOuter, backOuter, back, backInner, frontInner] = legRow(body, level, pad) as [Point, Point, Point, Point, Point, Point];
  const between = (left: Point, right: Point): Point => [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2, (left[2] + right[2]) / 2];
  return [between(front, frontInner), between(front, frontOuter), between(frontOuter, backOuter), between(backOuter, back), between(back, backInner), between(backInner, frontInner)];
};

function shoes(b: ModelBuilder, body: Frame): void {
  b.mirror((side) =>
    b.part(limbOf(side).foot, () => {
      const cuff = moved(footRow(body, 3, 0.8), 0, 4, 0);
      const rows = [footRow(body, 0), footRow(body, 1), footRow(body, 2), footRow(body, 3), cuff, moved(footRow(body, 3, -0.6), 0, 4, 0)];
      b.sheet({ closed: true, rows, paint: (band, column) => tone(band === 0 ? 'sole' : band === 1 ? (column === 0 || column === 5 ? 'shoesLight' : 'shoes') : band === 4 ? 'shoesDeep' : band === 3 ? 'shoesLight' : 'shoes') });
      b.newSurface();
      b.polygon([...footRow(body, 0)].reverse(), tone('sole'));
    }),
  );
}

export interface KitSample {
  readonly id: number;
  readonly name: string;
  readonly slot: KitSlot;
  readonly build: () => ModelData;
}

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
  hairUndercut: 23,
  hairSwept: 24,
  hairBraids: 25,
} as const;

const { male, female } = FRAMES;
const kit = (build: (b: ModelBuilder) => void) => () => sculpt(build);

export const KIT_SAMPLES: readonly KitSample[] = [
  { id: KIT.headMale, name: 'head (male)', slot: 'head', build: kit((b) => head(b, male)) },
  { id: KIT.headFemale, name: 'head (female)', slot: 'head', build: kit((b) => head(b, female)) },
  { id: KIT.hairCrop, name: 'hair: cropped', slot: 'hair', build: kit((b) => hair(b, 'crop')) },
  { id: KIT.hairBuzz, name: 'hair: buzz cut', slot: 'hair', build: kit((b) => hair(b, 'buzz')) },
  { id: KIT.hairRidge, name: 'hair: ridge', slot: 'hair', build: kit((b) => hair(b, 'ridge')) },
  { id: KIT.hairLong, name: 'hair: long', slot: 'hair', build: kit((b) => hair(b, 'long')) },
  { id: KIT.hairBun, name: 'hair: regulation bun', slot: 'hair', build: kit((b) => hair(b, 'bun')) },
  { id: KIT.beard, name: 'beard', slot: 'jaw', build: kit((b) => beard(b)) },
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
  { id: KIT.hairUndercut, name: 'hair: undercut', slot: 'hair', build: kit((b) => hair(b, 'undercut')) },
  { id: KIT.hairSwept, name: 'hair: swept back', slot: 'hair', build: kit((b) => hair(b, 'swept')) },
  { id: KIT.hairBraids, name: 'hair: braids', slot: 'hair', build: kit((b) => hair(b, 'braids')) },
];

export const KIT_DEFINITIONS: readonly KitDefinition[] = KIT_SAMPLES.map((sample) => ({ id: sample.id, name: sample.name, slot: sample.slot, model: KIT_MODEL_BASE + sample.id }));
