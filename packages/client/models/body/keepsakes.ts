import type { EquipmentSlot } from '@containment/shared';
import type { Point } from '../../src/lowpoly/model.ts';
import { JOINT } from '../../src/lowpoly/joints.ts';
import { HEADS } from './body.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { block, FRAME, METAL, mount, OUTWARD, PALE, prism, SHELL, toneBy, turned } from './cladding.ts';
import type { Covered } from '../../src/lowpoly/wearing.ts';
import { ARM, armRow, torsoFront, torsoRow, torsoSeam, type Frame, type Row } from './frame.ts';
import { barrel, curve, disc, drawn, panelAt, patch, pipe, symbol } from '../kit/hardware.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, headFit, type GearTone } from './plating.ts';

type Build = (b: ModelBuilder, body: Frame) => void;

export interface Keepsake {
  readonly key: string;
  readonly slot: EquipmentSlot;
  readonly hides: readonly Covered[];
  readonly build: Build;
}

interface Drape {
  readonly hem: readonly number[];
  readonly tones: readonly GearTone[];
  readonly border: GearTone;
  readonly emblem?: 'star' | 'bolt' | 'eye' | 'heart' | 'wedges' | 'trefoil' | 'mcorp' | 'ring';
  readonly eyes?: boolean;
  readonly spikes?: boolean;
}

const DROP = [188, 172, 146, 116] as const;
const PLEAT = 1.7;
const CLEAR = { yoke: -19, back: -23.5 } as const;

function drape({ hem, tones, border, emblem, eyes = false, spikes = false }: Drape): Build {
  return (b, body) => {
    const slim = body.physique === 'female' ? 0.88 : 1;
    const columns = hem.length;
    const reach = (level: number): number => (level > 175 ? 19 : 19 + (186 - level) * 0.075) * slim;
    const at = (column: number, level: number, lift = 0): Point => {
      const across = 1 - (column / (columns - 1)) * 2;
      const bow = 5 * across * across;
      return [across * reach(level), level, CLEAR[level > 175 ? 'yoke' : 'back'] - Math.max(0, 160 - level) * 0.05 + bow - (column % 2) * PLEAT - lift];
    };
    b.part(JOINT.drape, () => {
      const rows = [hem.map((foot, column) => at(column, foot)), hem.map((foot, column) => at(column, foot + 5)), ...[...DROP].reverse().map((level) => hem.map((_, column) => at(column, level)))];
      b.newSurface();
      b.sheet({ rows, paint: (band, column) => ({ ...gearPaint(band === 0 ? border : tones[column % tones.length]!), flat: true }), lining: gearPaint('clothDeep') });
      b.newSurface();
      const rear = panelAt([0, 152, -25.6], BEHIND);
      if (emblem) symbol(b, rear, emblem, { cell: 2.2, lift: 0.6 }, gearPaint('glow'));
      if (eyes) for (const side of [1, -1]) {
        disc(b, panelAt([side * 11 * slim, 140, -25.6], BEHIND), 6, 7, gearPaint('dark', { priority: 1 }), 0.8);
        disc(b, panelAt([side * 11 * slim, 140, -25.6], BEHIND), 3, 6, gearPaint('glow', { priority: 2 }), 1);
      }
    });
    b.part(JOINT.chest, () => {
      const collar = torsoSeam(body, 'collar', 3.4);
      b.mirror((side) => {
        b.newSurface();
        b.sheet({ rows: [collar.map(([x, y, z]): Point => [x * 1.25, y - 7, z * 1.2]), collar.map(([x, y, z]): Point => [x * 1.16, y + 2, z * 1.14]), collar], paint: (band) => ({ ...gearPaint(band === 0 ? 'main' : 'deep'), flat: true }) });
        b.newSurface();
        prism(b, [[[8, 186, -15], [27 * slim, 184, -13], [30 * slim, 186, 4], [10, 189, 6]], [[8, 192, -13], [25 * slim, 191, -11], [27 * slim, 192, 3], [10, 195, 5]]], toneBy(SHELL), [null, 'light']);
        const clasp = mount(b, panelAt([side === 1 ? 12 : 12, 186, 9], AHEAD), [0, 0], [6, 6], 2, 0.8, METAL);
        patch(b, clasp, [0, 0], [3, 3], gearPaint('glow'), 0.4);
        if (spikes) for (const [x, z, tall] of [[13, -8, 9], [20, -6, 11], [26, -3, 8]] as const) barrel(b, [x * slim, 190, z], [x * slim * 1.12, 190 + tall, z - 3], turned([[0, 3, 'clothLight'], [1, 0.4, 'edge']]), { sides: 4, flat: true });
      });
    });
  };
}

const MANTLE: Omit<Drape, 'emblem'> = { hem: [88, 80, 76, 74, 76, 80, 88], tones: ['deep', 'main', 'main', 'main', 'main', 'deep'], border: 'glow' };

function loupe(b: ModelBuilder, body: Frame): void {
  const at = headFit(body);
  b.part(JOINT.head, () => {
    const loop: readonly Point[] = [[0, 218, 18], [9, 217, 15.4], [14.4, 215, 5], [14.6, 214, -5], [10, 213, -14.6], [0, 213, -17.6], [-10, 213, -14.6], [-14.6, 214, -5], [-14.4, 215, 5], [-9, 217, 15.4], [0, 218, 18]];
    pipe(b, loop.map(at), { radius: 1, sides: 4, paint: gearPaint('graphiteDeep') });
    const [x, y, z] = at([6.6, 212.4, 13]);
    barrel(b, [x, y, z], [x, y, z + 7], turned([[0, 4, 'dark'], [0.4, 4.6, 'main'], [0.75, 4.6, 'light'], [1, 3.8, 'deep']]), { sides: 7, end: gearPaint('glow'), flat: true });
    block(b, [x - 1.6, y + 3, z + 1], [x + 1.6, y + 7, z + 4], 0, FRAME);
  });
}

interface MaskFace {
  readonly halves?: boolean;
  readonly grin?: boolean;
}

function mask({ halves = false, grin = false }: MaskFace): Build {
  return (b, body) => {
    const { face } = HEADS[body.physique];
    const levels = [0, 1, 2, 3, 5, 6, 7, 8];
    const push = ([x, y, z]: Point): Point => [x * 1.09 + Math.sign(x) * 0.3, y, z + 2.2];
    const rows = levels.map((level) => face[level]!.map((point, column) => (level === 3 && column === 0 ? push([0, point[1], point[2] + 2.6]) : push(point))));
    const on = (column: number, level: number, side: 1 | -1): Point => {
      const [low, high] = [rows[Math.floor(level)]!, rows[Math.min(rows.length - 1, Math.floor(level) + 1)]!];
      const [c, t] = [Math.floor(column), level - Math.floor(level)];
      const across = (row: Row): Point => {
        const [from, to] = [row[c]!, row[Math.min(row.length - 1, c + 1)]!];
        return [from[0] + (to[0] - from[0]) * (column - c), from[1] + (to[1] - from[1]) * (column - c), from[2] + (to[2] - from[2]) * (column - c)];
      };
      const [a, d] = [across(low), across(high)];
      return [side * (a[0] + (d[0] - a[0]) * t), a[1] + (d[1] - a[1]) * t, a[2] + (d[2] - a[2]) * t];
    };
    b.part(JOINT.head, () => {
      b.mirror((side) => {
        const dark = halves && side === -1;
        b.newSurface();
        b.sheet({ rows, paint: (band, column) => ({ ...gearPaint(dark ? (column === 2 ? 'clothDeep' : 'clothLight') : band <= 1 || column === 2 ? 'main' : 'edge'), flat: true }) });
        b.newSurface();
      });
      for (const side of [1, -1] as const) {
        b.newSurface();
        const slit: readonly (readonly [number, number])[] = grin ? [[0.7, 4.3], [1.3, 5], [2, 4.4], [1.9, 4.05], [1.3, 4.5], [0.8, 4]] : [[0.75, 4.2], [2.1, 4.6], [2, 5], [0.85, 4.7]];
        b.facet(slit.map(([column, level]) => on(column, level, side)), [side * 0.3, 0, 1], gearPaint(halves && side === 1 ? 'graphiteDeep' : 'glow', { flat: true, priority: 2 }));
        if (grin) b.facet(([[0, 1.1], [1.7, 1.9], [1.9, 2.3], [0, 1.7]] as const).map(([column, level]) => on(column, level, side)), [side * 0.3, 0, 1], gearPaint('graphiteDeep', { flat: true, priority: 2 }));
        b.newSurface();
      }
    });
  };
}

function lantern(b: ModelBuilder, body: Frame): void {
  const [x, , z] = torsoRow(body, 128, 6)[2]!;
  b.part(JOINT.pelvis, () => {
    pipe(b, [[x - 3, 132, z], [x + 3, 130, z + 1], [x + 4, 122, z + 1]], { radius: 0.8, sides: 4, paint: gearPaint('steel') });
    const [cx, cz] = [x + 4, z + 1];
    barrel(b, [cx, 100, cz], [cx, 122, cz], turned([[0, 4.4, 'graphiteDeep'], [0.12, 5.4, 'main'], [0.24, 4, 'glow'], [0.7, 4, 'main'], [0.86, 5.4, 'light'], [1, 2, 'graphite']]), { sides: 6, start: gearPaint('graphiteDeep'), end: gearPaint('graphite'), flat: true });
    for (const [dx, dz] of [[4.6, 0], [-4.6, 0], [0, 4.6], [0, -4.6]] as const) pipe(b, [[cx + dx, 104, cz + dz], [cx + dx, 117, cz + dz]], { radius: 0.6, sides: 3, paint: gearPaint('graphite') });
  });
}

function collar(b: ModelBuilder, body: Frame): void {
  const row = torsoSeam(body, 'collar', 1.6);
  const lifted = (grow: number, rise: number): Row => row.map(([x, y, z]): Point => [x * grow, y + rise, z * grow]);
  b.part(JOINT.chest, () => {
    b.mirror(() => {
      b.newSurface();
      b.sheet({ rows: [lifted(1, 1), lifted(1.12, 1.4), lifted(1.12, 5), lifted(1, 5.4)], paint: (band) => ({ ...gearPaint(band === 1 ? 'main' : 'deep'), flat: true }) });
      b.newSurface();
    });
    const tag = mount(b, panelAt([0, 191.6, row[0]![2] * 1.12 + 0.6], AHEAD), [0, 0], [7, 7], 1.8, 0.8, METAL);
    patch(b, tag, [0, 0], [4, 4], gearPaint('glow'), 0.4);
  });
}

function badge(b: ModelBuilder, body: Frame): void {
  b.part(JOINT.chest, () => {
    const face = mount(b, panelAt(torsoFront(body, 9, 160, 5.8), AHEAD), [0, 0], [9, 12], 1.6, 0.6, SHELL);
    patch(b, face, [0, 2.6], [5, 4], gearPaint('graphiteDeep'), 0.4);
    patch(b, face, [0, -2.4], [6, 1.4], gearPaint('glow'), 0.4);
  });
}

function keyring(b: ModelBuilder, body: Frame): void {
  const [x, , z] = torsoRow(body, 128, 6)[2]!;
  b.part(JOINT.pelvis, () => {
    pipe(b, [[x - 2, 131, z], [x + 3, 129, z + 1], [x + 3, 122, z + 1]], { radius: 0.8, sides: 4, paint: gearPaint('steelLight') });
    prism(b, drawn([[x - 1, 106], [x + 7, 106], [x + 7, 122], [x - 1, 122]], z - 1, z + 2.6, 1), toneBy(SHELL), ['deep', 'main']);
    const face = panelAt([x + 3, 115, z + 2.6], AHEAD);
    patch(b, face, [0, 3], [5, 2], gearPaint('glow'), 0.6);
    patch(b, face, [0, -3], [5, 4], gearPaint('graphiteDeep'), 0.6);
  });
}

function wristPad(b: ModelBuilder, body: Frame): void {
  const outer = armRow(body, 138, 3)[ARM.outer]!;
  b.part(JOINT.forearmL, () => {
    const face = mount(b, panelAt([outer[0] - 1.6, 138, outer[2]], OUTWARD), [0, 0], [13, 17], 3.4, 1, SHELL);
    patch(b, face, [0, 1.4], [9, 10], gearPaint('glass'), 0.4);
    for (const [y, long] of [[4.4, 6], [1.8, 4], [-0.8, 7]] as const) patch(b, face, [(long - 7) / 2, y], [long, 1.2], gearPaint('glow'), 0.8);
    patch(b, face, [0, -6.2], [7, 1.6], gearPaint('steelLight'), 0.4);
  });
}

function feather(b: ModelBuilder, body: Frame): void {
  const at = headFit(body);
  b.part(JOINT.head, () => {
    for (const [lean, tall] of [[0, 26], [6, 20]] as const) {
      const spine = curve([[14, 219, -2], [16, 219 + tall * 0.5, -5 - lean], [14, 219 + tall, -13 - lean]], 2).map(at);
      b.newSurface();
      const wide = [1, 2.6, 3.2, 2.6, 0.4];
      b.sheet({ rows: spine.map(([x, y, z], index): Row => [[x, y, z - (wide[index] ?? 0.4)], [x + 0.6, y, z], [x, y, z + (wide[index] ?? 0.4)]]), paint: (band) => ({ ...gearPaint(band >= spine.length - 3 ? 'clothLight' : 'light'), flat: true }), lining: gearPaint('main', { flat: true }) });
      b.newSurface();
    }
  });
}

export function serviceTool(b: ModelBuilder, body: Frame): void {
  const [x, y, z] = gripOf(body);
  b.part(JOINT.handR, () =>
    b.at({ x, y, z }, () => {
      barrel(b, [0, 0, -9], [0, 0, 11], turned([[0, 3, 'graphiteDeep'], [0.1, 3.4, 'graphite'], [0.7, 3, 'rubber'], [0.75, 3.8, 'steel'], [1, 3.8, 'steelLight']]), { sides: 6, start: gearPaint('graphiteDeep'), flat: true });
      block(b, [-4, -4.4, 10], [4, 4.4, 24], 1.2, PALE);
      patch(b, panelAt([4, 0, 17], OUTWARD), [0, 0], [8, 2], gearPaint('hazard'), 0.6);
      patch(b, panelAt([-4, 0, 17], [-1, 0, 0]), [0, 0], [8, 2], gearPaint('hazard'), 0.6);
      for (const way of [1, -1]) block(b, [-1.4, way > 0 ? 1.4 : -3.6, 24], [1.4, way > 0 ? 3.6 : -1.4, 33], 0, METAL);
      barrel(b, [0, 0, 24], [0, 0, 31], turned([[0, 1.2, 'glow'], [1, 0.5, 'glow']]), { sides: 4, end: gearPaint('glow'), flat: true });
    }),
  );
}

export const KEEPSAKES = {
  mantleStar: { key: 'mastery mantle (star)', slot: 'back', hides: [], build: drape({ ...MANTLE, emblem: 'star' }) },
  mantleBolt: { key: 'mastery mantle (bolt)', slot: 'back', hides: [], build: drape({ ...MANTLE, emblem: 'bolt' }) },
  mantleEye: { key: 'mastery mantle (eye)', slot: 'back', hides: [], build: drape({ ...MANTLE, emblem: 'eye' }) },
  mantleHeart: { key: 'mastery mantle (heart)', slot: 'back', hides: [], build: drape({ ...MANTLE, emblem: 'heart' }) },
  mantleWedges: { key: 'mastery mantle (wedges)', slot: 'back', hides: [], build: drape({ ...MANTLE, emblem: 'wedges' }) },
  mantleTrefoil: { key: 'mastery mantle (trefoil)', slot: 'back', hides: [], build: drape({ ...MANTLE, emblem: 'trefoil' }) },
  mantleRing: { key: 'mastery mantle (ring)', slot: 'back', hides: [], build: drape({ ...MANTLE, emblem: 'ring' }) },
  standard: { key: 'cohort standard', slot: 'back', hides: [], build: drape({ hem: [96, 82, 76, 72, 76, 82, 96], tones: ['main', 'clothLight', 'main', 'main', 'clothLight', 'main'], border: 'clothLight', emblem: 'mcorp' }) },
  shroud: { key: 'shroud', slot: 'back', hides: [], build: drape({ hem: [76, 64, 78, 58, 72, 62, 80, 66, 74], tones: ['main', 'deep', 'main', 'dark', 'dark', 'main', 'deep', 'main'], border: 'deep' }) },
  mothCloak: { key: 'moth cloak', slot: 'back', hides: [], build: drape({ hem: [92, 70, 62, 70, 84, 70, 62, 70, 92], tones: ['light', 'main', 'deep', 'main', 'main', 'deep', 'main', 'light'], border: 'edge', eyes: true }) },
  hideMantle: { key: 'hide mantle', slot: 'back', hides: [], build: drape({ hem: [112, 98, 106, 92, 104, 96, 114], tones: ['main', 'deep', 'clothLight', 'clothLight', 'deep', 'main'], border: 'dark', spikes: true }) },
  loupe: { key: 'loupe', slot: 'eyes', hides: [], build: loupe },
  twinMask: { key: 'twin mask', slot: 'eyes', hides: [], build: mask({ halves: true }) },
  grinMask: { key: 'grin mask', slot: 'eyes', hides: [], build: mask({ grin: true }) },
  lantern: { key: 'belt lantern', slot: 'utility', hides: [], build: lantern },
  collar: { key: 'collar', slot: 'utility', hides: [], build: collar },
  badge: { key: 'badge', slot: 'utility', hides: [], build: badge },
  keyring: { key: 'key', slot: 'utility', hides: [], build: keyring },
  wristPad: { key: 'wrist pad', slot: 'secondary', hides: [], build: wristPad },
  feather: { key: 'feather', slot: 'head', hides: [], build: feather },
} as const satisfies Readonly<Record<string, Keepsake>>;

export type KeepsakeName = keyof typeof KEEPSAKES;
