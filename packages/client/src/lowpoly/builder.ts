import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { FACE_FLAT, FACE_GLOW, NO_TEXTURE, OPAQUE, OWN_MAPPING, PRIORITY_LEVELS, UNITS_PER_TILE, type ModelData } from './model.ts';

export interface Paint {
  readonly colour: number;
  readonly flat?: boolean;
  readonly glow?: boolean;
  readonly opacity?: number;
  readonly texture?: number;
  readonly repeat?: number;
  readonly priority?: number;
}

export type Point = readonly [number, number, number];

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

export interface LoftRing {
  readonly at: number;
  readonly across: number;
  readonly deep: number;
  readonly back?: number;
  readonly x?: number;
  readonly off?: number;
  readonly round?: number;
  readonly group?: number;
}

export type LoftPainter = (band: number, side: number, centre: Point) => Paint | null;
export type LoftPaint = Paint | readonly Paint[] | LoftPainter;

export interface LoftShape {
  readonly axis?: 'y' | 'z';
  readonly rings: readonly LoftRing[];
  readonly sides?: number;
  readonly angles?: readonly number[];
  readonly turn?: number;
  readonly round?: number;
}

export interface LoftOptions extends LoftShape {
  readonly paint: LoftPaint;
  readonly start?: Paint | null;
  readonly end?: Paint | null;
  readonly creases?: readonly number[];
}

export const loftAngles = (shape: LoftShape): readonly number[] => shape.angles ?? Array.from({ length: shape.sides ?? 8 }, (_, side) => side / (shape.sides ?? 8));

export function ringVertex(shape: LoftShape, ring: LoftRing, fraction: number): Point {
  const angle = (shape.turn ?? 0) - fraction * Math.PI * 2;
  const exponent = 2 / (ring.round ?? shape.round ?? 2);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const u = Math.sign(cos) * Math.abs(cos) ** exponent;
  const v = Math.sign(sin) * Math.abs(sin) ** exponent;
  const x = (ring.x ?? 0) + ring.across * u;
  if ((shape.axis ?? 'y') === 'y') return [x, ring.at, (ring.off ?? 0) + (v >= 0 ? ring.deep : (ring.back ?? ring.deep)) * v];
  return [x, (ring.off ?? 0) - (v >= 0 ? (ring.back ?? ring.deep) : ring.deep) * v, ring.at];
}

export function frontAngles(across: readonly number[], backSegments: number): number[] {
  const back = Array.from({ length: backSegments + 1 }, (_, segment) => segment / (backSegments * 2));
  const front = across.filter((u) => u > -1 && u < 1).map((u) => 1 - Math.acos(u) / (Math.PI * 2));
  return [...back, ...front].sort((left, right) => left - right);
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
const cross = (left: Point, right: Point): Point => [left[1] * right[2] - left[2] * right[1], left[2] * right[0] - left[0] * right[2], left[0] * right[1] - left[1] * right[0]];
const normalised = (point: Point): Point => {
  const length = Math.hypot(point[0], point[1], point[2]);
  return length > 1e-9 ? scaled(point, 1 / length) : [0, 0, 0];
};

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
  private group = 0;
  private surface = 0;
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
    build();
    this.matrix = this.stack.pop()!;
    return this;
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

  newSurface(): this {
    this.surface++;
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

  loft(options: LoftOptions): this {
    const { rings } = options;
    const angles = loftAngles(options);
    const sides = angles.length;
    const creases = new Set(options.creases ?? []);
    for (let index = 1; index < rings.length; index++) if (rings[index]!.at < rings[index - 1]!.at) throw new Error('loft rings must run along the axis');
    const paintOf = (band: number, side: number, centre: Point): Paint | null => {
      const paint = options.paint;
      if (typeof paint === 'function') return (paint as LoftPainter)(band, side, centre);
      if (Array.isArray(paint)) return (paint as readonly Paint[])[band] ?? (paint as readonly Paint[]).at(-1)!;
      return paint as Paint;
    };
    const points = rings.map((ring) => angles.map((fraction) => ringVertex(options, ring, fraction)));
    const groupOf = (ring: number) => rings[ring]!.group ?? this.group;
    this.newSurface();
    for (let band = 0; band + 1 < rings.length; band++) {
      if (band > 0 && creases.has(band)) this.newSurface();
      const below = points[band]!;
      const above = points[band + 1]!;
      for (let side = 0; side < sides; side++) {
        const next = (side + 1) % sides;
        const corners = [below[side]!, below[next]!, above[next]!, above[side]!] as const;
        const centre = scaled(corners.reduce((sum, corner) => add(sum, corner), [0, 0, 0] as Point), 0.25);
        const paint = paintOf(band, side, centre);
        if (!paint) continue;
        this.quadOf(corners, [this.vertex(corners[0], groupOf(band)), this.vertex(corners[1], groupOf(band)), this.vertex(corners[2], groupOf(band + 1)), this.vertex(corners[3], groupOf(band + 1))], paint);
      }
    }
    if (options.start) {
      this.newSurface();
      this.polygonIn([...points[0]!].reverse(), { flat: true, ...options.start }, groupOf(0));
    }
    if (options.end) {
      this.newSurface();
      this.polygonIn(points.at(-1)!, { flat: true, ...options.end }, groupOf(rings.length - 1));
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
      flags[index] = (paint.flat ? FACE_FLAT : 0) | (paint.glow ? FACE_GLOW : 0);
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

  private quadOf(points: readonly [Point, Point, Point, Point], indices: readonly [number, number, number, number], paint: Paint): void {
    const [p0, p1, , p3] = points;
    const mapping = paint.texture === undefined ? OWN_MAPPING : this.mappingOf(p0, sub(p1, p0), sub(p3, p0), paint.repeat ?? 1);
    const [a, b, c, d] = indices;
    this.face(d, a, b, paint, mapping);
    this.face(d, b, c, paint, mapping);
  }

  private polygonIn(points: readonly Point[], paint: Paint, group: number): void {
    const previous = this.group;
    this.group = group;
    this.polygon(points, paint);
    this.group = previous;
  }

  private face(a: number, b: number, c: number, paint: Paint, mapping: number): void {
    if (a === b || b === c || a === c) return;
    this.faces.push({ a, b, c, paint, mapping });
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
