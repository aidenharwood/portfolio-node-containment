import { columnCells, glyphCells, lettersOf, SYMBOLS, textCells, type GlyphCell } from './glyphs.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder, Paint } from './builder.ts';
import type { Row } from '../body/frame.ts';

export const sum = (left: Point, right: Point): Point => [left[0] + right[0], left[1] + right[1], left[2] + right[2]];
export const less = (left: Point, right: Point): Point => [left[0] - right[0], left[1] - right[1], left[2] - right[2]];
export const times = (point: Point, factor: number): Point => [point[0] * factor, point[1] * factor, point[2] * factor];
export const dot = (left: Point, right: Point): number => left[0] * right[0] + left[1] * right[1] + left[2] * right[2];
export const cross = (left: Point, right: Point): Point => [left[1] * right[2] - left[2] * right[1], left[2] * right[0] - left[0] * right[2], left[0] * right[1] - left[1] * right[0]];
export const sizeOf = (point: Point): number => Math.hypot(point[0], point[1], point[2]);
export const unit = (point: Point): Point => {
  const length = sizeOf(point);
  return length > 1e-9 ? times(point, 1 / length) : [0, 0, 0];
};
export const middleOf = (row: Row): Point => times(row.reduce<Point>(sum, [0, 0, 0]), 1 / row.length);

function sweptBy(row: Row): Point {
  let swept: Point = [0, 0, 0];
  for (let index = 1; index + 1 < row.length; index++) swept = sum(swept, cross(less(row[index]!, row[0]!), less(row[index + 1]!, row[0]!)));
  return swept;
}

export const facingOf = (row: Row): Point => unit(sweptBy(row));

export interface Panel {
  readonly centre: Point;
  readonly right: Point;
  readonly up: Point;
  readonly out: Point;
}

export function panelOf(face: Row, upward: Point = [0, 1, 0]): Panel {
  const out = facingOf(face);
  const right = unit(cross(upward, out));
  return { centre: middleOf(face), right, up: cross(out, right), out };
}

export function panelAt(centre: Point, out: Point, upward: Point = [0, 1, 0]): Panel {
  const facing = unit(out);
  const right = unit(cross(upward, facing));
  return { centre, right, up: cross(facing, right), out: facing };
}

export const spot = (panel: Panel, x: number, y: number, lift = 0): Point => sum(panel.centre, sum(times(panel.right, x), sum(times(panel.up, y), times(panel.out, lift))));

export type Shading = Paint | ((facing: Point) => Paint);

export interface PlateLook {
  readonly face: Paint | null;
  readonly back?: Paint | null;
  readonly bevel?: Shading;
  readonly side?: Shading;
}

export interface PlateShape {
  readonly outline: Row;
  readonly lift: Point;
  readonly bevel?: number;
}

export interface Finish {
  readonly face: Paint;
  readonly top: Paint;
  readonly under: Paint;
  readonly side: Paint;
}

export const byFacing = ({ face, top, under }: Finish) => (facing: Point): Paint => (facing[1] > 0.45 ? top : facing[1] < -0.4 ? under : face);

export const plateLook = (finish: Finish): PlateLook => ({ face: finish.face, side: finish.side, bevel: byFacing(finish) });

const shadeFor = (shading: Shading, facing: Point): Paint => (typeof shading === 'function' ? shading(facing) : shading);

export function plate(b: ModelBuilder, { outline, lift, bevel = 0 }: PlateShape, look: PlateLook): Row {
  const base = dot(facingOf(outline), lift) >= 0 ? outline : [...outline].reverse();
  const depth = sizeOf(lift);
  const out = unit(lift);
  const normal = facingOf(base);
  const count = base.length;
  const inward = base.map((from, index) => unit(cross(normal, less(base[(index + 1) % count]!, from))));
  const rise = Math.max(0, 1 - bevel / Math.max(1e-6, depth));
  const rim = base.map((point) => sum(point, times(lift, rise)));
  const face = base.map((point, index): Point => {
    const [before, after] = [inward[(index + count - 1) % count]!, inward[index]!];
    return sum(sum(point, lift), times(sum(before, after), bevel / Math.max(0.35, 1 + dot(before, after))));
  });
  const side = look.side ?? look.bevel ?? look.face!;
  const slope = look.bevel ?? look.face!;
  const flat = (paint: Paint): Paint => ({ flat: true, ...paint });
  b.newSurface();
  base.forEach((from, index) => {
    const next = (index + 1) % count;
    const outward = times(inward[index]!, -1);
    if (rise > 0) b.facet([from, base[next]!, rim[next]!, rim[index]!], outward, flat(shadeFor(side, outward)));
    if (bevel > 0) {
      const facing = unit(sum(outward, out));
      b.facet([rim[index]!, rim[next]!, face[next]!, face[index]!], facing, flat(shadeFor(slope, facing)));
    }
  });
  if (look.face) b.facet(face, out, flat(look.face));
  const back = look.back === undefined ? shadeFor(side, times(out, -1)) : look.back;
  if (back) b.facet(base, times(out, -1), flat(back));
  b.newSurface();
  return face;
}

export interface SlabLook {
  readonly front?: Paint | null;
  readonly back?: Paint | null;
  readonly top?: Paint | null;
  readonly bottom?: Paint | null;
  readonly side?: Paint | null;
  readonly left?: Paint | null;
  readonly right?: Paint | null;
  readonly edge?: Paint;
}

export const slabLook = ({ face, top, under, side }: Finish, extra: SlabLook = {}): SlabLook => ({
  front: face,
  back: face,
  side: face,
  top,
  bottom: side,
  edge: top.colour === face.colour ? under : top,
  ...extra,
});

export function slab(b: ModelBuilder, min: Point, max: Point, bevel: number, look: Paint | SlabLook): void {
  const paints: SlabLook = 'colour' in look ? { front: look, back: look, top: look, bottom: look, side: look, edge: look } : look;
  const shell = paints.side ?? paints.front ?? paints.back ?? paints.top ?? null;
  const closed = (paint: Paint | null | undefined, spare = shell): Paint | null => (paint === undefined ? spare : paint);
  const lateral = closed(paints.side);
  const faces: readonly (readonly [Point, Paint | null])[] = [
    [[0, 0, 1], closed(paints.front)],
    [[0, 0, -1], closed(paints.back)],
    [[0, 1, 0], closed(paints.top)],
    [[0, -1, 0], closed(paints.bottom)],
    [[1, 0, 0], closed(paints.right, lateral)],
    [[-1, 0, 0], closed(paints.left, lateral)],
  ];
  const paintAt = (axis: number, sign: number): Paint | null => faces.find(([facing]) => facing[axis] === sign)![1];
  const corner = (signs: Point, along: number): Point => {
    const at = [0, 1, 2].map((axis) => (signs[axis]! > 0 ? max[axis]! : min[axis]!) - (axis === along ? 0 : signs[axis]! * bevel));
    return [at[0]!, at[1]!, at[2]!];
  };
  const flat = (paint: Paint): Paint => ({ flat: true, ...paint });
  const signed = (axis: number, sign: number, other: number, one: number, last: number, two: number): Point => {
    const signs = [0, 0, 0];
    signs[axis] = sign;
    signs[other] = one;
    signs[last] = two;
    return [signs[0]!, signs[1]!, signs[2]!];
  };
  b.newSurface();
  for (let axis = 0; axis < 3; axis++) {
    const [other, last] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const sign of [1, -1]) {
      const paint = paintAt(axis, sign);
      const outward = signed(axis, sign, other, 0, last, 0);
      if (paint) b.facet([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([one, two]) => corner(signed(axis, sign, other, one!, last, two!), axis)), outward, flat(paint));
      if (bevel <= 0) continue;
      for (const across of [1, -1]) {
        const neighbour = paintAt(other, across);
        if (!paint && !neighbour) continue;
        const edge = paints.edge ?? paint ?? neighbour!;
        const [from, to] = [-1, 1].map((two) => signed(axis, sign, other, across, last, two)) as [Point, Point];
        b.facet([corner(from, axis), corner(to, axis), corner(to, other), corner(from, other)], signed(axis, sign, other, across, last, 0), flat(edge));
      }
    }
  }
  if (bevel > 0) {
    for (const x of [1, -1])
      for (const y of [1, -1])
        for (const z of [1, -1]) {
          const paint = paints.edge ?? paintAt(1, y) ?? paintAt(0, x) ?? paintAt(2, z);
          if (paint) b.facet([corner([x, y, z], 0), corner([x, y, z], 1), corner([x, y, z], 2)], [x, y, z], flat(paint));
        }
  }
  b.newSurface();
}

const perpendicular = (along: Point): Point => unit(cross(along, Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));

export interface PipeOptions {
  readonly radius: number | readonly number[];
  readonly sides?: number;
  readonly paint: Paint | ((segment: number) => Paint);
  readonly groups?: readonly number[];
  readonly caps?: Paint | null;
  readonly turn?: number;
}

export function pipe(b: ModelBuilder, path: Row, options: PipeOptions): void {
  const sides = options.sides ?? 5;
  const radiusAt = (index: number): number => (typeof options.radius === 'number' ? options.radius : (options.radius[index] ?? options.radius.at(-1)!));
  let normal: Point | null = null;
  const rings = path.map((centre, index): Row => {
    const along = unit(less(path[Math.min(path.length - 1, index + 1)]!, path[Math.max(0, index - 1)]!));
    normal = normal === null ? perpendicular(along) : unit(less(normal, times(along, dot(normal, along))));
    const across = cross(along, normal);
    return Array.from({ length: sides }, (_, side): Point => {
      const angle = (options.turn ?? 0) + (side / sides) * Math.PI * 2;
      return sum(centre, sum(times(normal!, Math.cos(angle) * radiusAt(index)), times(across, Math.sin(angle) * radiusAt(index))));
    });
  });
  const paintAt = (segment: number): Paint => (typeof options.paint === 'function' ? options.paint(segment) : options.paint);
  b.newSurface();
  b.sheet({ rows: rings, closed: true, ...(options.groups ? { groups: options.groups } : {}), paint: paintAt });
  const seal = (ring: Row, outward: Point, segment: number, group: number | undefined): void => {
    if (options.caps === null) return;
    const cap: Paint = { flat: true, ...(options.caps ?? paintAt(segment)) };
    b.newSurface();
    if (group === undefined) b.facet(ring, outward, cap);
    else b.part(group, () => b.facet(ring, outward, cap));
  };
  seal(rings[0]!, less(path[0]!, path[1]!), 0, options.groups?.[0]);
  seal(rings.at(-1)!, less(path.at(-1)!, path.at(-2)!), path.length - 2, options.groups?.at(-1));
  b.newSurface();
}

export function sag(from: Point, to: Point, drop: number, steps: number): Row {
  return Array.from({ length: steps + 1 }, (_, step): Point => {
    const t = step / steps;
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - drop * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  });
}

export function curve(points: Row, steps: number): Row {
  const at = (index: number): Point => points[Math.max(0, Math.min(points.length - 1, index))]!;
  const path: Point[] = [];
  for (let index = 0; index + 1 < points.length; index++) {
    const [before, from, to, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      const axis = (a: number, p: number, q: number, z: number): number => 0.5 * (2 * p + (q - a) * t + (2 * a - 5 * p + 4 * q - z) * t * t + (3 * p - a - 3 * q + z) * t * t * t);
      path.push([axis(before[0], from[0], to[0], after[0]), axis(before[1], from[1], to[1], after[1]), axis(before[2], from[2], to[2], after[2])]);
    }
  }
  return [...path, points.at(-1)!];
}

export type Turning = readonly [along: number, radius: number, paint: Paint];

export interface BarrelOptions {
  readonly sides?: number;
  readonly turn?: number;
  readonly squash?: number;
  readonly upward?: Point;
  readonly start?: Paint | null;
  readonly end?: Paint | null;
  readonly flat?: boolean;
}

export function barrel(b: ModelBuilder, from: Point, to: Point, turnings: readonly Turning[], options: BarrelOptions = {}): void {
  const sides = options.sides ?? 8;
  const along = unit(less(to, from));
  const reach = sizeOf(less(to, from));
  const normal = options.upward ? unit(less(options.upward, times(along, dot(options.upward, along)))) : perpendicular(along);
  const across = cross(along, normal);
  const ring = ([share, radius]: Turning): Row =>
    Array.from({ length: sides }, (_, side): Point => {
      const angle = (options.turn ?? 0) + (side / sides) * Math.PI * 2;
      return sum(sum(from, times(along, reach * share)), sum(times(normal, Math.cos(angle) * radius), times(across, Math.sin(angle) * radius * (options.squash ?? 1))));
    });
  const rings = turnings.map(ring);
  const finish = (paint: Paint): Paint => (options.flat ? { flat: true, ...paint } : paint);
  for (let band = 0; band + 1 < rings.length; band++) {
    b.newSurface();
    b.sheet({ rows: [rings[band]!, rings[band + 1]!], closed: true, paint: finish(turnings[band]![2]) });
  }
  b.newSurface();
  if (options.start) b.facet(rings[0]!, times(along, -1), { flat: true, ...options.start });
  b.newSurface();
  if (options.end) b.facet(rings.at(-1)!, along, { flat: true, ...options.end });
  b.newSurface();
}

interface Block {
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  readonly tall: number;
}

function blocksOf(cells: readonly GlyphCell[]): Block[] {
  const free = new Set(cells.map(({ x, y }) => `${x},${y}`));
  const blocks: Block[] = [];
  const ordered = [...cells].sort((left, right) => left.y - right.y || left.x - right.x);
  for (const { x, y } of ordered) {
    if (!free.has(`${x},${y}`)) continue;
    const span = (dx: number, dy: number): number => {
      let count = 1;
      while (free.has(`${x + dx * count},${y + dy * count}`)) count++;
      return count;
    };
    const [wide, tall] = [span(1, 0), span(0, 1)];
    const block = wide >= tall ? { x, y, wide, tall: 1 } : { x, y, wide: 1, tall };
    for (let row = 0; row < block.tall; row++) for (let column = 0; column < block.wide; column++) free.delete(`${x + column},${y + row}`);
    blocks.push(block);
  }
  return blocks;
}

export interface MarkOptions {
  readonly x?: number;
  readonly y?: number;
  readonly cell: number;
  readonly flip?: boolean;
  readonly lift?: number;
  readonly stacked?: boolean;
}

function lay(b: ModelBuilder, panel: Panel, cells: readonly GlyphCell[], options: MarkOptions, paint: Paint): void {
  if (cells.length === 0) return;
  const { cell, x = 0, y = 0, lift = 0 } = options;
  const [wide, tall] = [Math.max(...cells.map((entry) => entry.x)) + 1, Math.max(...cells.map((entry) => entry.y)) + 1];
  const turn = options.flip ? -1 : 1;
  const at = (column: number, row: number): Point => spot(panel, x + turn * (column - wide / 2) * cell, y + (row - tall / 2) * cell, lift);
  b.newSurface();
  for (const block of blocksOf(cells)) {
    const [left, right, low, high] = [block.x, block.x + block.wide, block.y, block.y + block.tall];
    b.facet([at(left, low), at(right, low), at(right, high), at(left, high)], panel.out, { flat: true, priority: 1, ...paint });
  }
  b.newSurface();
}

export const stencil = (b: ModelBuilder, panel: Panel, text: string, options: MarkOptions, paint: Paint): void => lay(b, panel, options.stacked ? columnCells(lettersOf(text)) : textCells(text), options, paint);

export const symbol = (b: ModelBuilder, panel: Panel, name: keyof typeof SYMBOLS & string, options: MarkOptions, paint: Paint): void => lay(b, panel, glyphCells(SYMBOLS[name] ?? []), options, paint);

export type Outline = readonly (readonly [number, number])[];

export function decal(b: ModelBuilder, panel: Panel, outline: Outline, paint: Paint, lift = 0): void {
  b.newSurface();
  b.facet(outline.map(([x, y]) => spot(panel, x, y, lift)), panel.out, { flat: true, priority: 1, ...paint });
  b.newSurface();
}

export function chamfered([x, y]: readonly [number, number], [wide, tall]: readonly [number, number], cut: number): Outline {
  const [across, along] = [wide / 2, tall / 2];
  return [[across, cut - along], [across, along - cut], [across - cut, along], [cut - across, along], [-across, along - cut], [-across, cut - along], [cut - across, -along], [across - cut, -along]].map(([u, v]) => [x + u!, y + v!] as const);
}

export const patch = (b: ModelBuilder, panel: Panel, [x, y]: readonly [number, number], [wide, tall]: readonly [number, number], paint: Paint, lift = 0): void =>
  decal(b, panel, [[x - wide / 2, y - tall / 2], [x + wide / 2, y - tall / 2], [x + wide / 2, y + tall / 2], [x - wide / 2, y + tall / 2]], paint, lift);

export interface RibbonOptions {
  readonly closed?: boolean;
  readonly lift?: number;
  readonly depth?: number;
  readonly side?: Paint;
}

export function ribbon(b: ModelBuilder, panel: Panel, path: Outline, weight: number, paint: Paint, options: RibbonOptions = {}): void {
  const { closed = false, lift = 0, depth = 0, side } = options;
  const count = path.length;
  const at = (index: number): readonly [number, number] => path[(index + count) % count]!;
  const heading = (from: readonly [number, number], to: readonly [number, number]): readonly [number, number] => {
    const reach = Math.max(1e-6, Math.hypot(to[0] - from[0], to[1] - from[1]));
    return [(to[0] - from[0]) / reach, (to[1] - from[1]) / reach];
  };
  const edges = path.map((point, index): readonly [left: readonly [number, number], right: readonly [number, number]] => {
    const [first, last] = [!closed && index === 0, !closed && index === count - 1];
    const before = first ? heading(point, at(1)) : heading(at(index - 1), point);
    const after = last ? before : heading(point, at(index + 1));
    const size = Math.max(1e-6, Math.hypot(before[0] + after[0], before[1] + after[1]));
    const across = [-(before[1] + after[1]) / size, (before[0] + after[0]) / size] as const;
    const reach = weight / 2 / Math.max(0.45, across[1] * after[0] - across[0] * after[1]);
    const end = first ? -weight / 2 : last ? weight / 2 : 0;
    const [x, y] = [point[0] + after[0] * end, point[1] + after[1] * end];
    return [[x + across[0] * reach, y + across[1] * reach], [x - across[0] * reach, y - across[1] * reach]];
  });
  const place = ([x, y]: readonly [number, number], height: number): Point => spot(panel, x, y, lift + height);
  const face: Paint = { flat: true, ...(depth > 0 ? {} : { priority: 1 }), ...paint };
  b.newSurface();
  for (let index = 0; index < (closed ? count : count - 1); index++) {
    const [from, to] = [edges[index]!, edges[(index + 1) % count]!];
    b.facet([place(from[1], depth), place(to[1], depth), place(to[0], depth), place(from[0], depth)], panel.out, face);
    if (!side || depth <= 0) continue;
    for (const hand of [0, 1] as const) {
      const outward = less(place(from[hand], 0), place(from[1 - hand]!, 0));
      b.facet([place(from[hand], 0), place(to[hand], 0), place(to[hand], depth), place(from[hand], depth)], outward, { flat: true, ...side });
    }
  }
  if (side && depth > 0 && !closed) {
    for (const [end, within] of [[0, 1], [count - 1, count - 2]] as const) {
      const [left, right] = edges[end]!;
      b.facet([place(left, 0), place(right, 0), place(right, depth), place(left, depth)], less(place(at(end), 0), place(at(within), 0)), { flat: true, ...side });
    }
  }
  b.newSurface();
}

export function louvres(b: ModelBuilder, panel: Panel, [x, y]: readonly [number, number], [wide, tall]: readonly [number, number], count: number, paint: Paint, lift = 0): void {
  const pitch = tall / count;
  for (let slot = 0; slot < count; slot++) patch(b, panel, [x, y - tall / 2 + pitch * (slot + 0.5)], [wide, pitch * 0.5], paint, lift);
}

export function fitting(b: ModelBuilder, panel: Panel, [x, y]: readonly [number, number], [wide, tall]: readonly [number, number], depth: number, bevel: number, look: PlateLook): Panel {
  const corner = (across: number, along: number): Point => spot(panel, x + (across * wide) / 2, y + (along * tall) / 2);
  return panelOf(plate(b, { outline: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], lift: times(panel.out, depth), bevel }, look), panel.up);
}

export type PaintFor = (facing: Point, band: number) => Paint | null;

export function hull(b: ModelBuilder, rings: readonly Row[], paintFor: PaintFor, caps: readonly [Paint | null, Paint | null] = [null, null]): void {
  const middle = middleOf(rings.flat());
  const faces = rings.slice(0, -1).flatMap((ring, band) => ring.map((from, index) => {
    const next = (index + 1) % ring.length;
    return { corners: [from, ring[next]!, rings[band + 1]![next]!, rings[band + 1]![index]!] as Row, band };
  }));
  const ends: readonly Row[] = [[...rings[0]!].reverse(), rings.at(-1)!];
  const volume = [...faces.map(({ corners }) => corners), ...ends].reduce((total, corners) => total + dot(sweptBy(corners), less(middleOf(corners), middle)), 0);
  const outward = (corners: Row): Point => times(facingOf(corners), volume < 0 ? -1 : 1);
  const face = (corners: Row, paint: Paint | null): void => {
    if (paint) b.facet(corners, outward(corners), { flat: true, ...paint });
  };
  b.newSurface();
  for (const { corners, band } of faces) face(corners, paintFor(outward(corners), band));
  ends.forEach((corners, index) => face(corners, caps[index]!));
  b.newSurface();
}

export function drawn(profile: readonly (readonly [number, number])[], from: number, to: number, cut: number): Row[] {
  const [cx, cy] = profile.reduce(([sx, sy], [x, y]) => [sx + x / profile.length, sy + y / profile.length], [0, 0]);
  const ring = (z: number, inset: number): Row => profile.map(([x, y]): Point => {
    const reach = Math.hypot(x - cx, y - cy);
    const k = Math.max(0, 1 - inset / Math.max(1e-6, reach));
    return [cx + (x - cx) * k, cy + (y - cy) * k, z];
  });
  const way = Math.sign(to - from);
  return cut > 0 ? [ring(from, cut), ring(from + way * cut, 0), ring(to - way * cut, 0), ring(to, cut)] : [ring(from, 0), ring(to, 0)];
}

export interface HoopLook {
  readonly face: Paint;
  readonly outer?: Paint | null;
  readonly inner?: Paint | null;
  readonly back?: Paint | null;
}

const around = (panel: Panel, radius: number, lift: number, turn: number): Point => spot(panel, Math.cos(turn) * radius, Math.sin(turn) * radius, lift);

export function hoop(b: ModelBuilder, panel: Panel, [inner, outer]: readonly [number, number], depth: number, sides: number, look: HoopLook, span: readonly [number, number] = [0, 1]): void {
  const turnAt = (side: number): number => (span[0] + ((span[1] - span[0]) * side) / sides) * Math.PI * 2;
  const flat = (paint: Paint): Paint => ({ flat: true, ...paint });
  b.newSurface();
  if (depth > 0 && span[1] - span[0] < 1) {
    for (const [turn, way] of [[turnAt(0), -1], [turnAt(sides), 1]] as const) {
      const along = less(around(panel, 1, 0, turn + way * 0.25), around(panel, 1, 0, turn));
      b.facet([around(panel, inner, 0, turn), around(panel, outer, 0, turn), around(panel, outer, depth, turn), around(panel, inner, depth, turn)], along, flat(look.face));
    }
  }
  for (let side = 0; side < sides; side++) {
    const [from, to] = [turnAt(side), turnAt(side + 1)];
    const outward = less(around(panel, 1, 0, (from + to) / 2), panel.centre);
    b.facet([around(panel, inner, depth, from), around(panel, outer, depth, from), around(panel, outer, depth, to), around(panel, inner, depth, to)], panel.out, flat(look.face));
    if (look.outer) b.facet([around(panel, outer, 0, from), around(panel, outer, 0, to), around(panel, outer, depth, to), around(panel, outer, depth, from)], outward, flat(look.outer));
    if (look.inner) b.facet([around(panel, inner, 0, from), around(panel, inner, 0, to), around(panel, inner, depth, to), around(panel, inner, depth, from)], times(outward, -1), flat(look.inner));
    if (look.back) b.facet([around(panel, inner, 0, from), around(panel, outer, 0, from), around(panel, outer, 0, to), around(panel, inner, 0, to)], times(panel.out, -1), flat(look.back));
  }
  b.newSurface();
}

export function disc(b: ModelBuilder, panel: Panel, radius: number, sides: number, paint: Paint, lift = 0, turn = 0): void {
  b.newSurface();
  b.facet(Array.from({ length: sides }, (_, side) => around(panel, radius, lift, turn + (side / sides) * Math.PI * 2)), panel.out, { flat: true, ...paint });
  b.newSurface();
}
