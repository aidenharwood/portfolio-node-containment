import { BufferAttribute, BufferGeometry } from 'three';
import { SURFACE_MEAN, SURFACES } from '../../lowpoly/surfaces.ts';

export type Rgb = readonly [number, number, number];
export type Weights = readonly [number, number, number, number];
export type Spot = readonly [number, number];

export const PLAIN = -1;
export const SPLAT = -2;
export const LIFT = 0.008;

const NO_WEIGHTS: Weights = [0, 0, 0, 0];
const TEXEL_ORIGIN = 96;

const LINEAR = Float32Array.from({ length: 256 }, (_, byte) => (byte <= 10 ? byte / 255 / 12.92 : ((byte / 255 + 0.055) / 1.055) ** 2.4));
const TILES_PER_REPEAT = new Map(SURFACES.map((surface) => [surface.id, surface.tilesPerRepeat] as const));
const LEVELLED = new Set(SURFACES.filter((surface) => surface.mean !== undefined).map((surface) => surface.id));

export const rgbOf = (hex: number): Rgb => [LINEAR[(hex >> 16) & 255] as number, LINEAR[(hex >> 8) & 255] as number, LINEAR[hex & 255] as number];

export const scaled = (colour: Rgb, amount: number): Rgb => [colour[0] * amount, colour[1] * amount, colour[2] * amount];

export const inkOn = (hex: number, layer: number): Rgb => (layer === SPLAT || LEVELLED.has(layer) ? scaled(rgbOf(hex), 1 / SURFACE_MEAN) : rgbOf(hex));

export interface SheetPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly normal: Rgb;
  readonly colour: Rgb;
  readonly weights?: Weights;
  readonly alpha?: number;
}

export const UP: Rgb = [0, 1, 0];

export class SurfaceSheet {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colours: number[] = [];
  private readonly texels: number[] = [];
  private readonly weights: number[] = [];
  private readonly indices: number[] = [];
  private readonly channels: 3 | 4;
  private readonly splat: boolean;
  private readonly originX: number;
  private readonly originZ: number;

  constructor(at: { readonly x: number; readonly y: number }, options: { readonly channels?: 3 | 4; readonly splat?: boolean } = {}) {
    this.channels = options.channels ?? 3;
    this.splat = options.splat ?? false;
    this.originX = Math.floor(at.x / TEXEL_ORIGIN) * TEXEL_ORIGIN;
    this.originZ = Math.floor(at.y / TEXEL_ORIGIN) * TEXEL_ORIGIN;
  }

  get triangles(): number {
    return this.indices.length / 3;
  }

  vertex(point: SheetPoint, layer: number, u: number, v: number): number {
    const at = this.positions.length / 3;
    this.positions.push(point.x, point.y, point.z);
    this.normals.push(point.normal[0], point.normal[1], point.normal[2]);
    this.colours.push(point.colour[0], point.colour[1], point.colour[2]);
    if (this.channels === 4) this.colours.push(point.alpha ?? 1);
    this.texels.push(u, v, layer);
    if (this.splat) this.weights.push(...(point.weights ?? NO_WEIGHTS));
    return at;
  }

  flat(point: SheetPoint, layer: number, turned = false): number {
    const across = point.x + 0.5 - this.originX;
    const along = point.z + 0.5 - this.originZ;
    const share = layer < 0 ? 1 : 1 / (TILES_PER_REPEAT.get(layer) ?? 1);
    return turned ? this.vertex(point, layer, along * share, across * share) : this.vertex(point, layer, across * share, along * share);
  }

  upright(point: SheetPoint, layer: number, along: number): number {
    const share = layer < 0 ? 1 : 1 / (TILES_PER_REPEAT.get(layer) ?? 1);
    return this.vertex(point, layer, (along + 0.5) * share, -point.y * share);
  }

  face(a: number, b: number, c: number): void {
    this.indices.push(a, b, c);
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.indices.push(a, b, c, a, c, d);
  }

  geometry(): BufferGeometry | null {
    if (this.indices.length === 0) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colours), this.channels));
    geometry.setAttribute('lowpolyTexel', new BufferAttribute(new Float32Array(this.texels), 3));
    if (this.splat) geometry.setAttribute('lowpolyWeights', new BufferAttribute(new Float32Array(this.weights), 4));
    const vertices = this.positions.length / 3;
    geometry.setIndex(new BufferAttribute(vertices > 65535 ? new Uint32Array(this.indices) : new Uint16Array(this.indices), 1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

export interface Paint {
  readonly hex: number;
  readonly layer?: number;
  readonly lit?: boolean;
}

const areaOf = (outline: readonly Spot[]): number => outline.reduce((sum, [x, z], index) => {
  const [nx, nz] = outline[(index + 1) % outline.length] as Spot;
  return sum + x * nz - nx * z;
}, 0);

export class GroundSheets {
  readonly solid: SurfaceSheet;
  readonly glow: SurfaceSheet;
  readonly film: SurfaceSheet;
  private readonly heightAt: (x: number, z: number) => number;

  constructor(at: { readonly x: number; readonly y: number }, heightAt: (x: number, z: number) => number) {
    this.solid = new SurfaceSheet(at, { splat: true });
    this.glow = new SurfaceSheet(at);
    this.film = new SurfaceSheet(at, { channels: 4 });
    this.heightAt = heightAt;
  }

  groundAt(x: number, z: number): number {
    return this.heightAt(x, z);
  }

  shape(outline: readonly Spot[], paint: Paint, lift = 1): void {
    const { hex, layer = PLAIN, lit = false } = paint;
    const sheet = lit ? this.glow : this.solid;
    const colour = inkOn(hex, layer);
    const upward = areaOf(outline) < 0 ? outline : [...outline].reverse();
    const corners = upward.map(([x, z]) => sheet.flat({ x, y: this.heightAt(x, z) + LIFT * lift, z, normal: UP, colour }, layer));
    for (let index = 2; index < corners.length; index++) sheet.face(corners[0] as number, corners[index - 1] as number, corners[index] as number);
  }

  rect(x0: number, z0: number, x1: number, z1: number, paint: Paint, lift = 1): void {
    this.shape([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], paint, lift);
  }

  line(path: readonly Spot[], width: number, paint: Paint, lift = 1): void {
    const half = width / 2;
    const count = path.length;
    const closed = count > 2 && Math.hypot((path[0] as Spot)[0] - (path[count - 1] as Spot)[0], (path[0] as Spot)[1] - (path[count - 1] as Spot)[1]) < 1e-6;
    const directionAt = (index: number): Spot => {
      const [ax, az] = path[index] as Spot;
      const [bx, bz] = path[index + 1] as Spot;
      const length = Math.hypot(bx - ax, bz - az) || 1;
      return [(bx - ax) / length, (bz - az) / length];
    };
    const edges = path.map(([x, z], index): readonly [Spot, Spot] => {
      const before = index > 0 ? directionAt(index - 1) : closed ? directionAt(count - 2) : directionAt(0);
      const after = index < count - 1 ? directionAt(index) : closed ? directionAt(0) : before;
      const mx = -(before[1] + after[1]);
      const mz = before[0] + after[0];
      const length = Math.hypot(mx, mz) || 1;
      const reach = half / Math.max(0.35, (mx * -after[1] + mz * after[0]) / length);
      return [[x + (mx / length) * reach, z + (mz / length) * reach], [x - (mx / length) * reach, z - (mz / length) * reach]];
    });
    for (let index = 1; index < edges.length; index++) {
      const [left, right] = edges[index - 1] as readonly [Spot, Spot];
      const [nextLeft, nextRight] = edges[index] as readonly [Spot, Spot];
      this.shape([left, right, nextRight, nextLeft], paint, lift);
    }
  }

  ring(x: number, z: number, inner: number, outer: number, sides: number, paint: (segment: number) => Paint | null, lift = 1, turn = 0): void {
    const at = (segment: number, radius: number): Spot => {
      const angle = turn + (segment / sides) * Math.PI * 2;
      return [x + Math.sin(angle) * radius, z - Math.cos(angle) * radius];
    };
    for (let segment = 0; segment < sides; segment++) {
      const look = paint(segment);
      if (look) this.shape([at(segment, inner), at(segment, outer), at(segment + 1, outer), at(segment + 1, inner)], look, lift);
    }
  }

  stain(outline: readonly Spot[], centre: Spot, hex: number, alphas: readonly [number, number], lift = 1): void {
    const colour = rgbOf(hex);
    const at = (x: number, z: number, alpha: number): number => this.film.flat({ x, y: this.heightAt(x, z) + LIFT * lift, z, normal: UP, colour, alpha }, PLAIN);
    const upward = areaOf(outline) < 0 ? outline : [...outline].reverse();
    const middle = at(centre[0], centre[1], alphas[0]);
    const inner = upward.map(([x, z]) => at(centre[0] + (x - centre[0]) * 0.62, centre[1] + (z - centre[1]) * 0.62, alphas[1]));
    const outer = upward.map(([x, z]) => at(x, z, 0));
    for (let index = 0; index < upward.length; index++) {
      const next = (index + 1) % upward.length;
      this.film.face(middle, inner[index] as number, inner[next] as number);
      this.film.quad(inner[index] as number, outer[index] as number, outer[next] as number, inner[next] as number);
    }
  }
}
