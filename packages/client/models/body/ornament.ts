import type { GearForm } from '@containment/shared';
import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { barrel, cross, curve, facingOf, less, middleOf, patch, pipe, plate, spot, sum, times, unit, type Outline, type Panel } from '../kit/hardware.ts';
import { BRIGHT, cladLook, METAL, mount, prism, SHELL, turned, type Cladding } from './cladding.ts';
import type { Row } from './frame.ts';
import { gearPaint, loop, shell, type GearTone, type Shade } from './plating.ts';

export const GOLD: Cladding = { face: 'gold', top: 'goldLight', under: 'gold', side: 'gold' };
export const GLASS: Cladding = { face: 'glass', top: 'sheen', under: 'glass', side: 'glass' };
export const LIT: Cladding = { face: 'glow', top: 'glow', under: 'glow', side: 'glow' };
export const RUBBER: Cladding = { face: 'rubber', top: 'graphite', under: 'rubber', side: 'rubber' };
export const STRAP: Cladding = { face: 'strap', top: 'strap', under: 'rubber', side: 'rubber' };
export const RUST: Cladding = { face: 'rust', top: 'main', under: 'deep', side: 'dark' };
export const BONE: Cladding = { face: 'bone', top: 'bone', under: 'boneDeep', side: 'boneDeep' };

export function spike(b: ModelBuilder, from: Point, to: Point, radius: number, tones: readonly [GearTone, GearTone] = ['graphiteLight', 'edge'], sides = 4): void {
  barrel(b, from, to, turned(radius < 2.7 ? [[0, radius, tones[1]], [1, 0.3, tones[1]]] : [[0, radius, tones[0]], [0.4, radius * 0.68, tones[1]], [1, 0.3, tones[1]]]), { sides, start: gearPaint(tones[0]), end: gearPaint(tones[1]), flat: true });
}

export function horn(b: ModelBuilder, path: Row, radius: number, tones: readonly [GearTone, GearTone] = ['deep', 'edge'], sides = 5, group?: number): void {
  const points = curve(path, 2);
  const last = points.length - 1;
  pipe(b, points, {
    radius: points.map((_, index) => Math.max(0.3, radius * (1 - (index / last) ** 1.5))),
    sides,
    paint: (segment) => gearPaint(tones[segment < last * 0.5 ? 0 : 1], { flat: true }),
    ...(group === undefined ? {} : { groups: points.map(() => group) }),
  });
}

export function fin(b: ModelBuilder, outline: Row, thick: number, cladding: Cladding = SHELL, edge: GearTone = cladding.side): void {
  const out = facingOf(outline);
  const slab = (points: Row, depth: number, face: GearTone, side: GearTone): void => {
    plate(b, { outline: points.map((point) => sum(point, times(out, -depth / 2))), lift: times(out, depth) }, { face: gearPaint(face), back: gearPaint(face), side: gearPaint(side) });
  };
  const lit = edge === 'glow';
  slab(outline, thick, cladding.face, lit ? cladding.side : edge);
  if (!lit) return;
  const middle = middleOf(outline);
  slab(outline.map((point) => sum(point, times(unit(less(point, middle)), 1.8))), 1.2, 'glow', 'glow');
}

export function ringsAlong(from: Point, to: Point, stops: readonly (readonly [share: number, radius: number])[], sides: number, turn = 0): Row[] {
  const along = unit(less(to, from));
  const normal = unit(cross(along, Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const across = cross(along, normal);
  return stops.map(([share, radius]) => Array.from({ length: sides }, (_, side): Point => {
    const angle = turn + (side / sides) * Math.PI * 2;
    return sum(sum(from, times(less(to, from), share)), sum(times(normal, Math.cos(angle) * radius), times(across, Math.sin(angle) * radius)));
  }));
}

export type Facets = readonly [lit: GearTone, plain: GearTone, shaded: GearTone];

export const CRYSTAL: Facets = ['glowLight', 'glow', 'glowDeep'];
export const SOLID_CRYSTAL: Facets = ['edge', 'light', 'main'];

export function shard(b: ModelBuilder, from: Point, to: Point, radius: number, [lit, plain, shaded]: Facets = CRYSTAL, sides = 4): void {
  prism(b, ringsAlong(from, to, [[0, radius * 0.45], [0.34, radius], [1, 0.3]], sides, 0.5), (facing, band) => (facing[0] * (band === 0 ? -1 : 1) + facing[1] * 0.6 > 0.35 ? lit : facing[2] > 0 ? plain : shaded), [shaded, lit]);
}

export function rivets(b: ModelBuilder, panel: Panel, spots: Outline, size = 1.8, lift = 0.8, tone: GearTone = 'steelLight'): void {
  for (const at of spots) patch(b, panel, at, [size, size], gearPaint(tone), lift);
}

export const cornersOf = (wide: number, tall: number): Outline => [[-wide / 2, -tall / 2], [wide / 2, -tall / 2], [wide / 2, tall / 2], [-wide / 2, tall / 2]];

export function band(b: ModelBuilder, rowAt: (level: number, pad: number) => Row, from: number, to: number, pad: number, tones: readonly [Shade, Shade], group?: number): void {
  shell(b, [loop(rowAt(from, 0.4), tones[1], group), loop(rowAt(from, pad), tones[0], group), loop(rowAt(to, pad), tones[1], group), loop(rowAt(to, 0.4), null, group)], { closed: true, flat: true });
}

const polygonOn = (panel: Panel, [wide, tall]: readonly [number, number], outline: Outline, lift = 0): Row => outline.map(([x, y]) => spot(panel, x * wide, y * tall, lift));

export function emblem(b: ModelBuilder, panel: Panel, size: readonly [number, number], outline: Outline, depth: number, bevel: number, cladding: Cladding): void {
  plate(b, { outline: polygonOn(panel, size, outline), lift: times(panel.out, depth), bevel }, cladLook(cladding));
}

const KITE: Outline = [[-0.5, 0.08], [-0.24, -0.5], [0.24, -0.5], [0.5, 0.08], [0, 0.6]];
const BENT: Outline = [[-0.5, -0.46], [0.46, -0.52], [0.52, 0.42], [-0.44, 0.52]];
const LAMELLA: Outline = [[-0.5, -0.5], [0.5, -0.5], [0.56, 0.5], [-0.56, 0.5]];

export function signature(b: ModelBuilder, form: GearForm, panel: Panel, wide: number, tall: number, power = 1): void {
  const at = (x: number, y: number, lift: number): Point => spot(panel, x * wide, y * tall, lift);
  switch (form) {
    case 'scrap': {
      emblem(b, panel, [wide, tall], BENT, 2.6, 0.8, SHELL);
      patch(b, panel, [0, -tall * 0.12], [wide * 0.98, Math.max(2, tall * 0.2)], gearPaint('strap'), 3.2);
      rivets(b, panel, [[-wide * 0.32, tall * 0.3], [wide * 0.32, tall * 0.26], [wide * 0.3, -tall * 0.36]], 2, 3.2);
      return;
    }
    case 'ferro': {
      const face = mount(b, panel, [0, 0], [wide, tall], 4.6, 1.2, SHELL);
      rivets(b, face, cornersOf(wide * 0.66, tall * 0.66), 2);
      return;
    }
    case 'plasteel': {
      const face = mount(b, panel, [0, 0], [wide, tall], 4.2, 1.6, BRIGHT);
      patch(b, face, [0, -tall * 0.12], [wide * 0.5, 2], gearPaint('glow'), 0.6);
      return;
    }
    case 'duralloy': {
      emblem(b, panel, [wide, tall], KITE, 3.6, 1.2, BRIGHT);
      fin(b, [at(0, -0.4, 2.8), at(0, 0.5, 2.8), at(0, 1.05, 4 + 8 * power), at(0, 0.05, 6 + 2 * power)], 1.8, METAL, 'glow');
      return;
    }
    case 'sinter': {
      emblem(b, panel, [wide, tall * 0.62], LAMELLA.map(([x, y]) => [x * 0.86, y - 0.3] as const), 3, 1, BRIGHT);
      emblem(b, panel, [wide, tall * 0.62], LAMELLA.map(([x, y]) => [x, y + 0.36] as const), 5.4, 1.2, SHELL);
      spike(b, at(0, 0.16, 4.6), at(0, 0.62 + 0.2 * power, 10 + 7 * power), 3, ['dark', 'edge']);
      return;
    }
    case 'vaultGlass': {
      emblem(b, panel, [wide, tall], KITE.map(([x, y]) => [x * 0.96, -y * 0.86] as const), 3, 1, GOLD);
      for (const [x, y, reach] of [[-0.2, 0.62, 0.8], [0.22, 0.5, 0.62], [0, 0.95, 1.1]] as const) shard(b, at(x * 0.4, -0.2, 2), at(x * 1.7, y * (0.7 + 0.5 * power), 3 + 9 * reach * power), Math.max(2.2, wide * 0.2 * reach));
    }
  }
}

