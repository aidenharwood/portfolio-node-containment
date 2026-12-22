import type { ModelBuilder, Paint, Point } from './builder.ts';
import { colourOf } from './colour.ts';
import { ARM, wristSeam, type Fit, type Frame, type Row } from './frame.ts';

export const GEAR_COLOUR = {
  edge: colourOf('#c4d0dc'),
  light: colourOf('#9fb0c2'),
  main: colourOf('#8496aa'),
  deep: colourOf('#66778a'),
  dark: colourOf('#4b596a'),
  clothLight: colourOf('#505c6e'),
  cloth: colourOf('#38424f'),
  clothDeep: colourOf('#262d37'),
  glow: colourOf('#ff9c34'),
} as const;

export const FIXED_COLOUR = {
  rubber: colourOf('#1d1f23'),
  steel: colourOf('#5c646c'),
  steelLight: colourOf('#868e96'),
  strap: colourOf('#3e3428'),
  graphite: colourOf('#2b3036'),
  graphiteLight: colourOf('#414951'),
  graphiteDeep: colourOf('#16191d'),
  glass: colourOf('#0b1016'),
  sheen: colourOf('#33475a'),
  ink: colourOf('#dfe4e6'),
  hazard: colourOf('#e08a12'),
  copper: colourOf('#b06a3c'),
  coat: colourOf('#aab3b8'),
  coatLight: colourOf('#c6cdd0'),
  coatDeep: colourOf('#7b858c'),
  signal: colourOf('#ff2d3c'),
} as const;

const COLOUR = { ...GEAR_COLOUR, ...FIXED_COLOUR } as const;

export type GearTone = keyof typeof COLOUR;
export type Shade = GearTone | null | readonly (GearTone | null)[];

export const gearPaint = (tone: GearTone, extra: Omit<Paint, 'colour'> = {}): Paint => ({ colour: COLOUR[tone], ...(tone === 'glow' || tone === 'signal' ? { glow: true } : {}), ...extra });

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

const gathered = (row: Row): Row => {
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

export function stud(b: ModelBuilder, centre: Point, across: number, tall: number, depth: number, rim: GearTone, core: GearTone, facing: 1 | -1 = 1): void {
  const [x, y, z] = centre;
  const outline: readonly (readonly [number, number])[] = [[-0.5, -1], [0.5, -1], [1, 0], [0.5, 1], [-0.5, 1], [-1, 0]];
  const ring = (scale: number, lift: number): Row => outline.map(([u, v]): Point => [x + u * across * scale, y + v * tall * scale, z + facing * lift]);
  const base = ring(1, 0);
  const face = ring(0.62, depth);
  b.newSurface();
  base.forEach((corner, index) => {
    const next = (index + 1) % base.length;
    b.facet([corner, base[next]!, face[next]!, face[index]!], [corner[0] + base[next]![0] - 2 * x, corner[1] + base[next]![1] - 2 * y, facing * 0.5], gearPaint(rim, { flat: true }));
  });
  b.facet(face, [0, 0, facing], gearPaint(core, { flat: true }));
  b.newSurface();
}

export function strip(b: ModelBuilder, left: Row, right: Row, tone: GearTone, outward: Point): void {
  b.newSurface();
  for (let index = 0; index + 1 < left.length; index++) b.facet([left[index]!, right[index]!, right[index + 1]!, left[index + 1]!], outward, gearPaint(tone, { priority: 1 }));
  b.newSurface();
}

export interface CrateTones {
  readonly front: GearTone;
  readonly side: GearTone;
  readonly top: GearTone;
}

export function crate(b: ModelBuilder, [x, y, z]: Point, [across, tall, deep]: Point, tones: CrateTones): void {
  const [left, right, top, far] = [x - across / 2, x + across / 2, y + tall, z + deep];
  b.newSurface();
  const face = (points: Row, outward: Point, tone: GearTone): ModelBuilder => b.facet(points, outward, gearPaint(tone, { flat: true }));
  face([[left, y, far], [right, y, far], [right, top, far], [left, top, far]], [0, 0, 1], tones.front);
  face([[left, y, z], [right, y, z], [right, top, z], [left, top, z]], [0, 0, -1], tones.front);
  face([[right, y, z], [right, y, far], [right, top, far], [right, top, z]], [1, 0, 0], tones.side);
  face([[left, y, z], [left, y, far], [left, top, far], [left, top, z]], [-1, 0, 0], tones.side);
  face([[left, top, z], [right, top, z], [right, top, far], [left, top, far]], [0, 1, 0], tones.top);
  face([[left, y, z], [right, y, z], [right, y, far], [left, y, far]], [0, -1, 0], tones.side);
  b.newSurface();
}

export function rod(b: ModelBuilder, from: Point, to: Point, start: number, end: number, tone: GearTone): void {
  const ring = ([x, y, z]: Point, radius: number): Row => [[x + radius, y, z], [x, y, z + radius], [x - radius, y, z], [x, y, z - radius]];
  const [low, high] = [ring(from, start), ring(to, end)];
  b.newSurface();
  low.forEach((corner, index) => {
    const next = (index + 1) % low.length;
    b.facet([corner, low[next]!, high[next]!, high[index]!], [(corner[0] + low[next]![0]) / 2 - from[0], 0, (corner[2] + low[next]![2]) / 2 - from[2]], gearPaint(tone));
  });
  b.facet(high, [0, 1, 0], gearPaint(tone));
  b.newSurface();
}

export function gripOf(body: Frame): Point {
  const wrist = wristSeam(body);
  return [-(wrist[ARM.outer]![0] + wrist[ARM.inner]![0]) / 2, 111, wrist[ARM.outer]![2]];
}

export const shoulderFit = (body: Frame): ((point: Point) => Point) => (body.physique === 'male' ? (point) => point : ([x, y, z]) => [18 + (x - 20) * 0.88, y - 2, z * 0.9]);
export const shoulderRow = (body: Frame, row: Row): Row => row.map(shoulderFit(body));

export const headFit = (body: Frame): ((point: Point) => Point) => (body.physique === 'male' ? (point) => point : ([x, y, z]) => [x * 0.95, 196 + (y - 196) * 0.96, z * 0.95]);
export const headLine = (body: Frame, row: Row): Row => row.map(headFit(body));
