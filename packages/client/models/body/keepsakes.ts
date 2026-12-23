import type { EquipmentSlot } from '@containment/shared';
import type { Point } from '../../src/lowpoly/model.ts';
import { JOINT } from '../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { block, FRAME, METAL, mount, OUTWARD, PALE, prism, SHELL, toneBy, turned } from './cladding.ts';
import type { Covered } from '../../src/lowpoly/wearing.ts';
import { torsoSeam, type Frame, type Row } from './frame.ts';
import { barrel, panelAt, patch, pipe, symbol } from '../kit/hardware.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, headFit, type GearTone } from './plating.ts';
import { UNIQUE_BODYWEAR } from './uniques/bodywear.ts';
import { UNIQUE_HEADGEAR } from './uniques/headgear.ts';
import { UNIQUE_WEAPONS } from './uniques/weapons.ts';

type Build = (b: ModelBuilder, body: Frame) => void;

export interface Keepsake {
  readonly slot: EquipmentSlot;
  readonly hides: readonly Covered[];
  readonly build: Build;
}

interface Drape {
  readonly hem: readonly number[];
  readonly tones: readonly GearTone[];
  readonly border: GearTone;
  readonly emblem?: 'star' | 'bolt' | 'eye' | 'heart' | 'wedges' | 'trefoil' | 'ring';
}

const DROP = [188, 172, 146, 116] as const;
const PLEAT = 1.7;
const CLEAR = { yoke: -19, back: -23.5 } as const;

function drape({ hem, tones, border, emblem }: Drape): Build {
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

const mantle = (emblem: NonNullable<Drape['emblem']>): Keepsake => ({ slot: 'back', hides: [], build: drape({ ...MANTLE, emblem }) });

export const KEEPSAKES: Readonly<Record<string, Keepsake>> = {
  mantleStar: mantle('star'),
  mantleBolt: mantle('bolt'),
  mantleEye: mantle('eye'),
  mantleHeart: mantle('heart'),
  mantleWedges: mantle('wedges'),
  mantleTrefoil: mantle('trefoil'),
  mantleRing: mantle('ring'),
  'wraith-shroud': { slot: 'back', hides: [], build: drape({ hem: [76, 64, 78, 58, 72, 62, 80, 66, 74], tones: ['main', 'deep', 'main', 'dark', 'dark', 'main', 'deep', 'main'], border: 'deep' }) },
  'survey-loupe': { slot: 'eyes', hides: [], build: loupe },
  'strays-collar': { slot: 'utility', hides: [], build: collar },
  ...UNIQUE_HEADGEAR,
  ...UNIQUE_BODYWEAR,
  ...UNIQUE_WEAPONS,
};
