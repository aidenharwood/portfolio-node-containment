import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { BEAT_SHIFT } from '../../src/lowpoly/neonBeat.ts';
import { FACE_FLAT, FACE_GLOW, NO_TEXTURE, OPAQUE, OWN_MAPPING, PRIORITY_LEVELS, UNITS_PER_TILE, type ModelData, type Point } from '../../src/lowpoly/model.ts';

export interface Paint {
  readonly colour: number;
  readonly flat?: boolean;
  readonly glow?: boolean;
  readonly beat?: number;
  readonly opacity?: number;
  readonly texture?: number;
  readonly repeat?: number;
  readonly priority?: number;
}


export interface Placement {
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly yaw?: number;
  readonly pitch?: number;
  readonly roll?: number;
  readonly scale?: number | Point;
}

export interface BoxPaints {
  readonly top?: Paint | null;
  readonly bottom?: Paint | null;
  readonly north?: Paint | null;
  readonly south?: Paint | null;
  readonly east?: Paint | null;
  readonly west?: Paint | null;
}

export interface LatheOptions {
  readonly x?: number;
  readonly z?: number;
  readonly profile: readonly (readonly [number, number])[];
  readonly sides: number;
  readonly paint: Paint | readonly Paint[];
  readonly top?: Paint | null;
  readonly bottom?: Paint | null;
  readonly creases?: readonly number[];
  readonly turn?: number;
  readonly jitter?: number;
  readonly seed?: number;
}

export type SheetPainter = (band: number, column: number) => Paint | null;

export interface SheetOptions {
  readonly rows: readonly (readonly Point[])[];
  readonly paint: Paint | SheetPainter;
  readonly groups?: readonly (number | readonly number[])[];
  readonly closed?: boolean;
  readonly lining?: Paint;
}

export interface ExtrudeOptions {
  readonly profile: readonly (readonly [number, number])[];
  readonly from: number;
  readonly to: number;
  readonly paint: Paint | readonly Paint[];
  readonly caps?: Paint | null;
  readonly smooth?: boolean;
}

export interface GableOptions {
  readonly min: Point;
  readonly max: Point;
  readonly roof: Paint;
  readonly ends: Paint;
}

interface Face {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly paint: Paint;
  readonly mapping: number;
}

const MAX_VERTICES = 0xffff;
const unit = (value: number): number => Math.max(-32768, Math.min(32767, Math.round(value * UNITS_PER_TILE)));
const hash = (a: number, b: number, seed: number): number => {
  let value = Math.imul(a, 0x27d4eb2d) ^ Math.imul(b + 0x165667b1, 0x85ebca6b) ^ Math.imul(seed + 0x9e3779b9, 0xc2b2ae35);
  value = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d);
  value = Math.imul(value ^ (value >>> 12), 0x297a2d39);
  return ((value ^ (value >>> 15)) >>> 0) / 0xffffffff;
};

const sub = (left: Point, right: Point): Point => [left[0] - right[0], left[1] - right[1], left[2] - right[2]];
const add = (left: Point, right: Point): Point => [left[0] + right[0], left[1] + right[1], left[2] + right[2]];
const scaled = (point: Point, factor: number): Point => [point[0] * factor, point[1] * factor, point[2] * factor];
const dot = (left: Point, right: Point): number => left[0] * right[0] + left[1] * right[1] + left[2] * right[2];
const cross = (left: Point, right: Point): Point => [left[1] * right[2] - left[2] * right[1], left[2] * right[0] - left[0] * right[2], left[0] * right[1] - left[1] * right[0]];
const normalised = (point: Point): Point => {
  const length = Math.hypot(point[0], point[1], point[2]);
  return length > 1e-9 ? scaled(point, 1 / length) : [0, 0, 0];
};

type Corners = readonly [Point, Point, Point, Point];

function foldsAcross([a, b, c, d]: Corners): boolean {
  const rise = dot(cross(sub(b, a), sub(c, a)), sub(d, a));
  if (Math.abs(rise) > 1e-9) return rise < 0;
  const first = sub(c, a);
  const second = sub(d, b);
  return dot(first, first) <= dot(second, second);
}

export class ModelBuilder {
  private readonly xs: number[] = [];
  private readonly ys: number[] = [];
  private readonly zs: number[] = [];
  private readonly groups: number[] = [];
  private readonly lookup = new Map<string, number>();
  private readonly faces: Face[] = [];
  private readonly mappings: (readonly [number, number, number])[] = [];
  private readonly mappingLookup = new Map<string, number>();
  private readonly stack: Matrix4[] = [];
  private matrix = new Matrix4();
  private mirrored = false;
  private group = 0;
  private surface = 0;
  private surfaces = 0;
  private readonly scratch = new Vector3();

  part(group: number, build: () => void): this {
    const previous = this.group;
    this.group = group;
    build();
    this.group = previous;
    return this;
  }

  at(placement: Placement, build: () => void): this {
    const scale = placement.scale ?? 1;
    const local = new Matrix4().compose(
      new Vector3(placement.x ?? 0, placement.y ?? 0, placement.z ?? 0),
      new Quaternion().setFromEuler(new Euler(placement.pitch ?? 0, placement.yaw ?? 0, placement.roll ?? 0, 'YXZ')),
      typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(scale[0], scale[1], scale[2]),
    );
    this.stack.push(this.matrix);
    this.matrix = this.matrix.clone().multiply(local);
    this.mirrored = this.matrix.determinant() < 0;
    build();
    this.matrix = this.stack.pop()!;
    this.mirrored = this.matrix.determinant() < 0;
    return this;
  }

  mirror(build: (side: 1 | -1) => void): this {
    const { surface, surfaces } = this;
    let furthest = surfaces;
    for (const side of [1, -1] as const) {
      this.surface = surface;
      this.surfaces = surfaces;
      this.at({ scale: [side, 1, 1] }, () => build(side));
      furthest = Math.max(furthest, this.surfaces);
    }
    this.surfaces = furthest;
    return this.newSurface();
  }

  vertex(point: Point, group = this.group): number {
    const placed = this.scratch.set(point[0], point[1], point[2]).applyMatrix4(this.matrix);
    const x = unit(placed.x);
    const y = unit(placed.y);
    const z = unit(placed.z);
    const key = `${x},${y},${z},${group},${this.surface}`;
    const known = this.lookup.get(key);
    if (known !== undefined) return known;
    if (this.xs.length >= MAX_VERTICES) throw new RangeError('a model holds at most 65535 vertices');
    const index = this.xs.length;
    this.xs.push(x);
    this.ys.push(y);
    this.zs.push(z);
    this.groups.push(group);
    this.lookup.set(key, index);
    return index;
  }

  lined(lining: Paint, build: () => void): this {
    const first = this.faces.length;
    build();
    const twins = new Map<number, number>();
    const twin = (vertex: number): number => {
      const known = twins.get(vertex);
      if (known !== undefined) return known;
      if (this.xs.length >= MAX_VERTICES) throw new RangeError('a model holds at most 65535 vertices');
      const index = this.xs.length;
      for (const lane of [this.xs, this.ys, this.zs, this.groups]) lane.push(lane[vertex]!);
      twins.set(vertex, index);
      return index;
    };
    const solid = this.faces.slice(first).filter(({ paint }) => (paint.opacity ?? 1) >= 1);
    for (const { a, b, c } of solid) this.faces.push({ a: twin(a), b: twin(c), c: twin(b), paint: lining, mapping: OWN_MAPPING });
    return this;
  }

  newSurface(): this {
    this.surface = ++this.surfaces;
    return this;
  }

  triangle(p0: Point, p1: Point, p2: Point, paint: Paint): this {
    const mapping = paint.texture === undefined ? OWN_MAPPING : this.mappingOf(p0, sub(p1, p0), cross(cross(sub(p1, p0), sub(p2, p0)), sub(p1, p0)), paint.repeat ?? 1);
    this.face(this.vertex(p0), this.vertex(p1), this.vertex(p2), paint, mapping);
    return this;
  }

  quad(p0: Point, p1: Point, p2: Point, p3: Point, paint: Paint): this {
    this.quadOf([p0, p1, p2, p3], [this.vertex(p0), this.vertex(p1), this.vertex(p2), this.vertex(p3)], paint);
    return this;
  }

  facet(points: readonly Point[], outward: Point, paint: Paint): this {
    if (points.length < 3) return this;
    let normal: Point = [0, 0, 0];
    for (let index = 1; index + 1 < points.length; index++) normal = add(normal, cross(sub(points[index]!, points[0]!), sub(points[index + 1]!, points[0]!)));
    const facing = normal[0] * outward[0] + normal[1] * outward[1] + normal[2] * outward[2];
    return this.polygon(facing >= 0 ? points : [...points].reverse(), paint);
  }

  polygon(points: readonly Point[], paint: Paint): this {
    if (points.length < 3) return this;
    const first = points[0]!;
    const mapping = paint.texture === undefined ? OWN_MAPPING : this.mappingOf(first, sub(points[1]!, first), cross(cross(sub(points[1]!, first), sub(points[2]!, first)), sub(points[1]!, first)), paint.repeat ?? 1);
    const pivot = this.vertex(first);
    for (let index = 1; index + 1 < points.length; index++) this.face(pivot, this.vertex(points[index]!), this.vertex(points[index + 1]!), paint, mapping);
    return this;
  }

  sheet(options: SheetOptions): this {
    const { rows, paint, lining } = options;
    const groupOf = (row: number, column: number): number => {
      const entry = options.groups?.[row] ?? this.group;
      return typeof entry === 'number' ? entry : (entry[column] ?? this.group);
    };
    const outer = this.surface;
    const inner = lining ? ++this.surfaces : outer;
    for (let band = 0; band + 1 < rows.length; band++) {
      const below = rows[band]!;
      const above = rows[band + 1]!;
      const count = below.length;
      if (above.length !== count) throw new Error('every row of a sheet needs the same number of points');
      for (let column = 0; column < (options.closed ? count : count - 1); column++) {
        const next = (column + 1) % count;
        const look = typeof paint === 'function' ? paint(band, column) : paint;
        if (!look) continue;
        const corners: Corners = [below[column]!, below[next]!, above[next]!, above[column]!];
        const groups = [groupOf(band, column), groupOf(band, next), groupOf(band + 1, next), groupOf(band + 1, column)] as const;
        const across = foldsAcross(corners);
        this.quadOf(corners, [this.vertex(corners[0], groups[0]), this.vertex(corners[1], groups[1]), this.vertex(corners[2], groups[2]), this.vertex(corners[3], groups[3])], look, across);
        if (!lining) continue;
        this.surface = inner;
        this.quadOf([corners[1], corners[0], corners[3], corners[2]], [this.vertex(corners[1], groups[1]), this.vertex(corners[0], groups[0]), this.vertex(corners[3], groups[3]), this.vertex(corners[2], groups[2])], lining, !across);
        this.surface = outer;
      }
    }
    return this;
  }

  box(min: Point, max: Point, paint: Paint | BoxPaints): this {
    const [x0, y0, z0] = min;
    const [x1, y1, z1] = max;
    const sides: BoxPaints = 'colour' in paint ? { top: paint, north: paint, south: paint, east: paint, west: paint } : paint;
    this.newSurface();
    const flat = (side: Paint | null | undefined): Paint | null => (side ? { flat: true, ...side } : null);
    const top = flat(sides.top);
    const bottom = flat(sides.bottom);
    const south = flat(sides.south);
    const north = flat(sides.north);
    const east = flat(sides.east);
    const west = flat(sides.west);
    if (top) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top);
    if (bottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], bottom);
    if (south) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], south);
    if (north) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], north);
    if (east) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], east);
    if (west) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], west);
    return this.newSurface();
  }

  lathe(options: LatheOptions): this {
    const { profile, sides } = options;
    const turn = options.turn ?? 0;
    const centreX = options.x ?? 0;
    const centreZ = options.z ?? 0;
    const creases = new Set(options.creases ?? []);
    const paints = Array.isArray(options.paint) ? (options.paint as readonly Paint[]) : null;
    const ring = (level: number): Point[] => {
      const [radius, height] = profile[level]!;
      return Array.from({ length: sides }, (_, side): Point => {
        const angle = turn - (side / sides) * Math.PI * 2;
        const wobble = radius > 0 && options.jitter ? 1 + (hash(level, side, options.seed ?? 0) * 2 - 1) * options.jitter : 1;
        return [centreX + Math.cos(angle) * radius * wobble, height, centreZ + Math.sin(angle) * radius * wobble];
      });
    };
    this.newSurface();
    for (let level = 0; level + 1 < profile.length; level++) {
      if (level > 0 && creases.has(level)) this.newSurface();
      const paint = paints ? (paints[level] ?? paints.at(-1)!) : (options.paint as Paint);
      const below = ring(level);
      const above = ring(level + 1);
      for (let side = 0; side < sides; side++) {
        const next = (side + 1) % sides;
        this.quad(below[side]!, below[next]!, above[next]!, above[side]!, paint);
      }
    }
    const lastLevel = profile.length - 1;
    if (options.top && profile[lastLevel]![0] > 0) {
      this.newSurface();
      this.polygon(ring(lastLevel), { flat: true, ...options.top });
    }
    if (options.bottom && profile[0]![0] > 0) {
      this.newSurface();
      this.polygon(ring(0).reverse(), { flat: true, ...options.bottom });
    }
    return this.newSurface();
  }

  extrude(options: ExtrudeOptions): this {
    const { from, to } = options;
    const area = options.profile.reduce((sum, [z0, y0], index) => {
      const [z1, y1] = options.profile[(index + 1) % options.profile.length]!;
      return sum + z0 * y1 - z1 * y0;
    }, 0);
    const profile = (area >= 0) === (to >= from) ? options.profile : [...options.profile].reverse();
    const paints = Array.isArray(options.paint) ? (options.paint as readonly Paint[]) : null;
    this.newSurface();
    profile.forEach(([z0, y0], index) => {
      const [z1, y1] = profile[(index + 1) % profile.length]!;
      const paint = paints ? (paints[index] ?? paints.at(-1)!) : (options.paint as Paint);
      this.quad([to, y0, z0], [to, y1, z1], [from, y1, z1], [from, y0, z0], options.smooth ? paint : { flat: true, ...paint });
    });
    if (options.caps) {
      const caps: Paint = { flat: true, ...options.caps };
      this.newSurface();
      this.polygon(profile.map(([z, y]): Point => [from, y, z]), caps);
      this.newSurface();
      this.polygon(profile.map(([z, y]): Point => [to, y, z]).reverse(), caps);
    }
    return this.newSurface();
  }

  gable(options: GableOptions): this {
    const [x0, y0, z0] = options.min;
    const [x1, y1, z1] = options.max;
    const middle = (z0 + z1) / 2;
    const roof: Paint = { flat: true, ...options.roof };
    const ends: Paint = { flat: true, ...options.ends };
    this.newSurface();
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, middle], [x0, y1, middle], roof);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, middle], [x1, y1, middle], roof);
    this.triangle([x1, y0, z1], [x1, y0, z0], [x1, y1, middle], ends);
    this.triangle([x0, y0, z0], [x0, y0, z1], [x0, y1, middle], ends);
    return this.newSurface();
  }

  build(): ModelData {
    const faceCount = this.faces.length;
    const colour = new Uint16Array(faceCount);
    const flags = new Uint8Array(faceCount);
    const priority = new Uint8Array(faceCount);
    const opacity = new Uint8Array(faceCount);
    const texture = new Int16Array(faceCount);
    const mapping = new Int16Array(faceCount);
    this.faces.forEach((face, index) => {
      const paint = face.paint;
      colour[index] = paint.colour;
      flags[index] = (paint.flat ? FACE_FLAT : 0) | (paint.glow ? FACE_GLOW | ((paint.beat ?? 0) << BEAT_SHIFT) : 0);
      priority[index] = Math.max(0, Math.min(PRIORITY_LEVELS - 1, paint.priority ?? 0));
      opacity[index] = Math.round(Math.max(0, Math.min(1, paint.opacity ?? 1)) * OPAQUE);
      texture[index] = paint.texture ?? NO_TEXTURE;
      mapping[index] = face.mapping;
    });
    return {
      x: Int16Array.from(this.xs),
      y: Int16Array.from(this.ys),
      z: Int16Array.from(this.zs),
      group: Uint8Array.from(this.groups),
      a: Uint16Array.from(this.faces, (face) => face.a),
      b: Uint16Array.from(this.faces, (face) => face.b),
      c: Uint16Array.from(this.faces, (face) => face.c),
      colour,
      flags,
      priority,
      opacity,
      texture,
      mapping,
      mapP: Uint16Array.from(this.mappings, (entry) => entry[0]),
      mapM: Uint16Array.from(this.mappings, (entry) => entry[1]),
      mapN: Uint16Array.from(this.mappings, (entry) => entry[2]),
    };
  }

  private quadOf(points: Corners, indices: readonly [number, number, number, number], paint: Paint, across = false): void {
    const [p0, p1, , p3] = points;
    const mapping = paint.texture === undefined ? OWN_MAPPING : this.mappingOf(p0, sub(p1, p0), sub(p3, p0), paint.repeat ?? 1);
    const [a, b, c, d] = indices;
    if (across) {
      this.face(a, b, c, paint, mapping);
      this.face(a, c, d, paint, mapping);
      return;
    }
    this.face(d, a, b, paint, mapping);
    this.face(d, b, c, paint, mapping);
  }

  private face(a: number, b: number, c: number, paint: Paint, mapping: number): void {
    if (a === b || b === c || a === c) return;
    this.faces.push(this.mirrored ? { a, b: c, c: b, paint, mapping } : { a, b, c, paint, mapping });
  }

  private mappingOf(origin: Point, across: Point, up: Point, repeat: number): number {
    const span = 1 / Math.max(1e-6, repeat);
    const p = this.vertex(origin);
    const m = this.vertex(add(origin, scaled(normalised(across), span)));
    const n = this.vertex(add(origin, scaled(normalised(up), span)));
    const key = `${p},${m},${n}`;
    const known = this.mappingLookup.get(key);
    if (known !== undefined) return known;
    this.mappings.push([p, m, n]);
    this.mappingLookup.set(key, this.mappings.length - 1);
    return this.mappings.length - 1;
  }
}
