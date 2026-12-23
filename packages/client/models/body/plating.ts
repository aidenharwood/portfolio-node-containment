import { FIXED_COLOUR, GEAR_COLOUR } from '../../src/lowpoly/gearColours.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder, Paint } from '../kit/builder.ts';
import { ARM, wristSeam, type Fit, type Frame, type Row } from './frame.ts';

const COLOUR = { ...GEAR_COLOUR, ...FIXED_COLOUR } as const;

export type GearTone = keyof typeof COLOUR;
export type Shade = GearTone | null | readonly (GearTone | null)[];

const LIGHTS: ReadonlySet<GearTone> = new Set(['glow', 'glowLight', 'glowDeep', 'signal']);

export const gearPaint = (tone: GearTone, extra: Omit<Paint, 'colour'> = {}): Paint => ({ colour: COLOUR[tone], ...(LIGHTS.has(tone) ? { glow: true } : {}), ...extra });

export interface Loop {
  readonly row: Row;
  readonly shade: Shade;
  readonly group?: number | readonly number[];
}

export const loop = (row: Row, shade: Shade = null, group?: number | readonly number[]): Loop => (group === undefined ? { row, shade } : { row, shade, group });

export interface ShellOptions {
  readonly closed?: boolean;
  readonly lining?: GearTone;
  readonly flat?: boolean;
}

export function shell(b: ModelBuilder, loops: readonly Loop[], options: ShellOptions = {}): void {
  const grouped = loops.some((entry) => entry.group !== undefined);
  const fallback = loops.find((entry) => entry.group !== undefined)?.group ?? 0;
  let last = fallback;
  const groups = loops.map((entry) => (last = entry.group ?? last));
  b.newSurface();
  b.sheet({
    rows: loops.map((entry) => entry.row),
    ...(grouped ? { groups } : {}),
    ...(options.closed ? { closed: true } : {}),
    ...(options.lining ? { lining: gearPaint(options.lining) } : {}),
    paint: (band, column) => {
      const { shade } = loops[band]!;
      const tone = shade === null || typeof shade === 'string' ? shade : (shade[column] ?? null);
      return tone === null ? null : gearPaint(tone, options.flat ? { flat: true } : {});
    },
  });
  b.newSurface();
}

export const throat = (row: Row): Row => row.map(([, y, z]): Point => [0, y, z]);

export const gathered = (row: Row): Row => {
  const middle = row.reduce((sum, point): Point => [sum[0] + point[0] / row.length, sum[1] + point[1] / row.length, sum[2] + point[2] / row.length], [0, 0, 0] as Point);
  return row.map(() => middle);
};

export function solid(b: ModelBuilder, loops: readonly Loop[], inside: GearTone): void {
  const whole = loops.map((entry): Loop => {
    const { shade } = entry;
    if (shade === null) return { ...entry, shade: inside };
    return typeof shade === 'string' ? entry : { ...entry, shade: [...shade, inside] };
  });
  shell(b, [loop(gathered(loops[0]!.row), inside), ...whole, loop(gathered(loops.at(-1)!.row))], { closed: true });
}

export const plus = (fit: Fit, by: number): Fit => (typeof fit === 'number' ? fit + by : fit.map((value) => value + by));

export const mix = (from: Point, to: Point, t: number): Point => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t];

export function onFront(row: Row, x: number, lift = 0): Point {
  const reach = Math.abs(x);
  const next = Math.max(1, row.findIndex((point, column) => column > 0 && point[0] >= reach));
  const [from, to] = [row[next - 1]!, row[next]!];
  const [, y, z] = mix(from, to, Math.max(0, Math.min(1, (reach - from[0]) / Math.max(1e-6, to[0] - from[0]))));
  return [x, y, z + lift];
}

export function inlay(rows: readonly Row[], column: number, from: number, to: number, lift: number): readonly [Row, Row] {
  const edge = (offset: number): Row =>
    rows.map((row): Point => {
      const [start, toward] = [row[column]!, row[column + (offset < 0 ? -1 : 1)]!];
      const [x, y, z] = mix(start, toward, Math.min(1, Math.abs(offset) / Math.max(1e-6, Math.hypot(toward[0] - start[0], toward[2] - start[2]))));
      return [x, y, z + lift];
    });
  return [edge(from), edge(to)];
}

export const AHEAD: Point = [0, 0, 1];
export const BEHIND: Point = [0, 0, -1];

export function strip(b: ModelBuilder, left: Row, right: Row, tone: GearTone, outward: Point): void {
  b.newSurface();
  for (let index = 0; index + 1 < left.length; index++) b.facet([left[index]!, right[index]!, right[index + 1]!, left[index + 1]!], outward, gearPaint(tone, { priority: 1 }));
  b.newSurface();
}

export function gripOf(body: Frame): Point {
  const wrist = wristSeam(body);
  return [-(wrist[ARM.outer]![0] + wrist[ARM.inner]![0]) / 2, 111, wrist[ARM.outer]![2]];
}

export const headFit = (body: Frame): ((point: Point) => Point) => (body.physique === 'male' ? (point) => point : ([x, y, z]) => [x * 0.95, 196 + (y - 196) * 0.96, z * 0.95]);
export const headLine = (body: Frame, row: Row): Row => row.map(headFit(body));

const LINTEL = 246;
const BROW = 236;

export function sweptBack([x, y, z]: Point): Point {
  if (y <= BROW) return [x, y, z];
  const reach = LINTEL - BROW;
  const low = BROW + reach * (1 - Math.exp((BROW - y) / reach));
  return [x, low, z - (y - low) * 0.8];
}
