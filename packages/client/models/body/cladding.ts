import type { ModelBuilder, Paint } from '../kit/builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { cross, dot, facingOf, fitting, hull, less, panelOf, pipe, plate, plateLook, slab, slabLook, spot, times, type Finish, type Panel, type PlateLook, type SlabLook, type Turning } from '../kit/hardware.ts';
import type { Frame, Row } from './frame.ts';
import { gathered, gearPaint, loop, mix, shell, type GearTone, type Shade } from './plating.ts';

export type Place = readonly [column: number, level: number];

export interface Cladding {
  readonly face: GearTone;
  readonly top: GearTone;
  readonly under: GearTone;
  readonly side: GearTone;
}

export const SHELL: Cladding = { face: 'main', top: 'light', under: 'deep', side: 'dark' };
export const BRIGHT: Cladding = { face: 'light', top: 'edge', under: 'main', side: 'dark' };
export const FRAME: Cladding = { face: 'graphite', top: 'graphiteLight', under: 'graphiteDeep', side: 'graphiteDeep' };
export const PALE: Cladding = { face: 'graphiteLight', top: 'steel', under: 'graphite', side: 'graphiteDeep' };
export const METAL: Cladding = { face: 'steel', top: 'steelLight', under: 'graphiteLight', side: 'graphiteDeep' };
export const CLOTH: Cladding = { face: 'cloth', top: 'clothLight', under: 'clothDeep', side: 'clothDeep' };
export const HAZARD: Cladding = { face: 'hazard', top: 'hazard', under: 'graphiteDeep', side: 'graphiteDeep' };

export const finishOf = ({ face, top, under, side }: Cladding): Finish => ({ face: gearPaint(face), top: gearPaint(top), under: gearPaint(under), side: gearPaint(side) });

export const cladLook = (cladding: Cladding): PlateLook => plateLook(finishOf(cladding));
export const flushLook = (cladding: Cladding): PlateLook => ({ ...cladLook(cladding), back: null });

export function onHull(rows: readonly Row[], [column, level]: Place): Point {
  const row = Math.max(0, Math.min(rows.length - 2, Math.floor(level)));
  const from = Math.max(0, Math.min(rows[0]!.length - 2, Math.floor(column)));
  const along = (line: Row): Point => mix(line[from]!, line[from + 1]!, column - from);
  return mix(along(rows[row]!), along(rows[row + 1]!), level - row);
}

function outwardOf(rows: readonly Row[], places: readonly Place[]): Point {
  const [column, level] = places.reduce(([c, l], [x, y]) => [c + x / places.length, l + y / places.length], [0, 0]);
  const step = 0.05;
  return cross(less(onHull(rows, [column + step, level]), onHull(rows, [column - step, level])), less(onHull(rows, [column, level + step]), onHull(rows, [column, level - step])));
}

export function clad(b: ModelBuilder, rows: readonly Row[], places: readonly Place[], depth: number, bevel: number, cladding: Cladding): Row {
  const outline = places.map((place) => onHull(rows, place));
  const facing = facingOf(outline);
  const outward = times(facing, dot(facing, outwardOf(rows, places)) < 0 ? -1 : 1);
  return plate(b, { outline, lift: times(outward, depth), bevel }, flushLook(cladding));
}

export const mirrorRow = (row: Row): Row => row.map(([x, y, z]): Point => [-x, y, z]).reverse();
export const panelOn = (face: Row, side: 1 | -1 = 1): Panel => panelOf(side === 1 ? face : mirrorRow(face));

export const mount = (b: ModelBuilder, panel: Panel, at: readonly [number, number], size: readonly [number, number], depth: number, bevel: number, cladding: Cladding): Panel => fitting(b, panel, at, size, depth, bevel, flushLook(cladding));

export const boxed = (b: ModelBuilder, panel: Panel, at: readonly [number, number], size: readonly [number, number], depth: number, bevel: number, cladding: Cladding): Panel => fitting(b, panel, at, size, depth, bevel, cladLook(cladding));

export const toneBy = ({ face, top, under }: Cladding) => (facing: Point): GearTone => (facing[1] > 0.45 ? top : facing[1] < -0.4 ? under : face);

const toned = (tone: GearTone | null): Paint | null => (tone ? gearPaint(tone) : null);

export const prism = (b: ModelBuilder, rings: readonly Row[], finish: (facing: Point, band: number) => GearTone | null, caps: readonly [GearTone | null, GearTone | null] = [null, null]): void =>
  hull(b, rings, (facing, band) => toned(finish(facing, band)), [toned(caps[0]), toned(caps[1])]);

export const block = (b: ModelBuilder, min: Point, max: Point, bevel: number, cladding: Cladding, extra?: SlabLook): void => slab(b, min, max, bevel, slabLook(finishOf(cladding), extra));

export function boxRing(x: number, y: number, z: number, halfX: number, halfZ: number, cut: number, tilt = 0): Row {
  const at = (across: number, along: number): Point => [x + across, y + (across / Math.max(1e-6, halfX)) * tilt, z + along];
  return [
    at(halfX, halfZ - cut),
    at(halfX, cut - halfZ),
    at(halfX - cut, -halfZ),
    at(cut - halfX, -halfZ),
    at(-halfX, cut - halfZ),
    at(-halfX, halfZ - cut),
    at(cut - halfX, halfZ),
    at(halfX - cut, halfZ),
  ];
}

export function casing(b: ModelBuilder, rings: readonly Row[], shades: readonly Shade[], group?: readonly number[]): void {
  const last = rings.length - 1;
  shell(b, [
    ...rings.map((ring, index) => loop(ring, index === last ? 'graphiteDeep' : (shades[index] ?? null), group?.[index])),
    loop(gathered(rings[last]!), null, group?.[last]),
  ], { closed: true, flat: true });
}

export function hose(b: ModelBuilder, path: Row, radius: number, groups?: readonly number[], tones: readonly GearTone[] = ['rubber', 'graphite']): void {
  pipe(b, path, { radius, sides: 4, paint: (segment) => gearPaint(tones[segment % tones.length]!), caps: null, ...(groups ? { groups } : {}) });
}

export const suitFit = (body: Frame): ((row: Row) => Row) => (body.physique === 'male' ? (row) => row : (row) => row.map(([x, y, z]): Point => [x * 0.9, y - 1, z]));
export const armShift = (body: Frame): number => (body.physique === 'male' ? 0 : -3);
export const shifted = (row: Row, x: number): Row => row.map((point): Point => [point[0] + x, point[1], point[2]]);

export const OUTWARD: Point = [1, 0, 0];

export const turned = (stops: readonly (readonly [number, number, GearTone])[]): Turning[] => stops.map(([along, radius, tone]) => [along, radius, gearPaint(tone)]);

export function chevrons(b: ModelBuilder, panel: Panel, count: number, pitch: number, half: number, wide: number, tone: GearTone, lift = 0.6): void {
  b.newSurface();
  for (let index = 0; index < count; index++) {
    const shift = (index - (count - 1) / 2) * pitch;
    for (const way of [1, -1]) {
      const at = (x: number, y: number): Point => spot(panel, x + shift, y, lift);
      b.facet([at(-wide, way * half), at(0, way * half), at(wide, 0), at(0, 0)], panel.out, gearPaint(tone, { flat: true, priority: 1 }));
    }
  }
  b.newSurface();
}
