import { BufferAttribute, BufferGeometry } from 'three';
import type { Point } from '../../lowpoly/model.ts';
import { standingShade } from '../../lowpoly/meshing.ts';
import { seedAt } from '../../lowpoly/neonBeat.ts';
import type { SurfaceLayer } from '../surface/materials.ts';
import { NEON_ATTRIBUTE } from '../surface/neon.ts';
import type { BatchLayer, BatchParts, IndexRange } from './fadeBatch.ts';
import { EVERY_SIDE, ShadowBlocks, type OpenSides } from './shadowBlocks.ts';
import type { Stamp, StampPart } from './stamps.ts';
import { repeatsPerTile, type Rgb } from './surfaceSheet.ts';
import { measure } from '../../lowpoly/measure.ts';

export type Turn = 0 | 1 | 2 | 3;

export interface StampPlace {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn?: Turn;
  readonly side?: number;
  readonly out?: number;
  readonly stretch?: number;
  readonly along?: number;
  readonly tone?: Rgb;
  readonly glow?: Rgb;
  readonly beat?: number;
  readonly seed?: number;
}

export type PieceBox = readonly [number, number, number, number, number, number];

export interface Sheeting {
  readonly colour: Rgb;
  readonly layer: number;
  readonly uvs?: readonly (readonly [number, number])[];
}

const COSINE = [1, 0, -1, 0] as const;
const SINE = [0, 1, 0, -1] as const;
const ALONG_WRAP = 96;
const PLAIN: Rgb = [1, 1, 1];
const HIGH = 9;
const FIRST_VERTICES = 512;
const GLASS_GAIN = 2.2;

const luminous = ([red, green, blue]: Rgb): Rgb => [red * GLASS_GAIN, green * GLASS_GAIN, blue * GLASS_GAIN];

const wrapped = (value: number): number => ((value % ALONG_WRAP) + ALONG_WRAP) % ALONG_WRAP;

function grown<T extends Float32Array | Uint32Array>(array: T, needed: number): T {
  if (needed <= array.length) return array;
  const larger = new (array.constructor as new (length: number) => T)(Math.max(needed, array.length * 2));
  larger.set(array);
  return larger;
}

function normalsTurned(part: StampPart, turn: Turn): Float32Array {
  const known = part.turnedNormals[turn];
  if (known) return known;
  const cosine = COSINE[turn];
  const sine = SINE[turn];
  const turned = new Float32Array(part.normals.length);
  for (let at = 0; at < turned.length; at += 3) {
    const nx = part.normals[at]!;
    const nz = part.normals[at + 2]!;
    turned[at] = nx * cosine + nz * sine;
    turned[at + 1] = part.normals[at + 1]!;
    turned[at + 2] = nz * cosine - nx * sine;
  }
  return (part.turnedNormals[turn] = turned);
}

class SheetLayer {
  private readonly channels: 3 | 4;
  private readonly textured: boolean;
  private positions = new Float32Array(FIRST_VERTICES * 3);
  private normals = new Float32Array(FIRST_VERTICES * 3);
  private colours: Float32Array;
  private texels: Float32Array;
  private beats: Float32Array | null = null;
  private index = new Uint32Array(FIRST_VERTICES * 2);
  private readonly ranges: (IndexRange | null)[] = [];
  private vertices = 0;
  private indices = 0;
  private opened = 0;
  private readonly low: [number, number, number] = [Infinity, Infinity, Infinity];
  private readonly high: [number, number, number] = [-Infinity, -Infinity, -Infinity];

  constructor(channels: 3 | 4, textured: boolean) {
    this.channels = channels;
    this.textured = textured;
    this.colours = new Float32Array(FIRST_VERTICES * channels);
    this.texels = new Float32Array(textured ? FIRST_VERTICES * 3 : 0);
  }

  private reserve(vertices: number, indices: number): number {
    const start = this.vertices;
    const end = start + vertices;
    this.positions = grown(this.positions, end * 3);
    this.normals = grown(this.normals, end * 3);
    this.colours = grown(this.colours, end * this.channels);
    if (this.textured) this.texels = grown(this.texels, end * 3);
    this.index = grown(this.index, this.indices + indices);
    this.vertices = end;
    return start;
  }

  private put(at: number, x: number, y: number, z: number): void {
    this.positions[at] = x;
    this.positions[at + 1] = y;
    this.positions[at + 2] = z;
    this.widenTo(x, y, z);
  }

  private widenTo(x: number, y: number, z: number): void {
    const { low, high } = this;
    low[0] = Math.min(low[0], x);
    low[1] = Math.min(low[1], y);
    low[2] = Math.min(low[2], z);
    high[0] = Math.max(high[0], x);
    high[1] = Math.max(high[1], y);
    high[2] = Math.max(high[2], z);
  }

  sheet(points: readonly Point[], facing: Point, { colour, layer, uvs }: Sheeting): void {
    const [a, b, c] = points as [Point, Point, Point];
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cross: Point = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const turned = cross[0] * facing[0] + cross[1] * facing[1] + cross[2] * facing[2] < 0;
    const reach = (Math.hypot(...cross) || 1) * (turned ? -1 : 1);
    const normal: Point = [cross[0] / reach, cross[1] / reach, cross[2] / reach];
    const share = repeatsPerTile(layer);
    const shade = standingShade(normal[1], Math.sqrt(Math.max(0, 1 - normal[1] * normal[1])), HIGH);
    const start = this.reserve(points.length, (points.length - 2) * 3);
    points.forEach(([x, y, z], corner) => {
      const to = (start + corner) * 3;
      this.put(to, x, y, z);
      this.normals.set(normal, to);
      for (let channel = 0; channel < 3; channel++) this.colours[to + channel] = colour[channel]! * shade;
      const [u, v] = uvs?.[corner] ?? [x, z];
      this.texels[to] = u * share;
      this.texels[to + 1] = v * share;
      this.texels[to + 2] = layer;
    });
    for (let corner = 2; corner < points.length; corner++) {
      this.index[this.indices++] = start;
      this.index[this.indices++] = start + (turned ? corner : corner - 1);
      this.index[this.indices++] = start + (turned ? corner - 1 : corner);
    }
  }

  private beat(part: StampPart, start: number, beat: number, seed: number): void {
    if (!part.beats && beat === 0) return;
    this.beats = grown(this.beats ?? new Float32Array(this.positions.length / 3), start + part.count);
    for (let vertex = 0; vertex < part.count; vertex++) {
      const own = part.beats?.[vertex] ?? 0;
      this.beats[start + vertex] = own > 0 ? own + seed : beat;
    }
  }

  add(part: StampPart, { x, y, z, turn = 0, side = 0, out = 0, stretch = 1, along = 0, beat = 0, seed = seedAt(x, z) }: StampPlace, tint: Rgb): void {
    const start = this.reserve(part.count, part.index.length);
    this.beat(part, start, beat, seed);
    this.place(part, start, x, y, z, COSINE[turn], SINE[turn], side, out, stretch);
    this.normals.set(normalsTurned(part, turn), start * 3);
    this.colours.set(part.colours, start * this.channels);
    if (tint[0] !== 1 || tint[1] !== 1 || tint[2] !== 1) this.tint(part, start, tint);
    if (this.textured && part.texels) this.wrap(part.texels, part.notes, start, wrapped(along));
    const { index, indices } = this;
    const { length } = part.index;
    for (let entry = 0; entry < length; entry++) index[indices + entry] = part.index[entry]! + start;
    this.indices += length;
  }

  private place({ count, positions: from, low, high }: StampPart, start: number, x: number, y: number, z: number, cosine: number, sine: number, side: number, out: number, stretch: number): void {
    const { positions } = this;
    for (let at = 0, to = start * 3; at < count * 3; at += 3, to += 3) {
      const px = from[at]! * stretch + side;
      const pz = from[at + 2]! + out;
      positions[to] = x + px * cosine + pz * sine;
      positions[to + 1] = y + from[at + 1]!;
      positions[to + 2] = z - px * sine + pz * cosine;
    }
    for (const acrossAt of [low[0], high[0]]) {
      for (const outAt of [low[2], high[2]]) {
        const px = acrossAt * stretch + side;
        const pz = outAt + out;
        this.widenTo(x + px * cosine + pz * sine, y + low[1], z - px * sine + pz * cosine);
      }
    }
    this.high[1] = Math.max(this.high[1], y + high[1]);
  }

  private tint({ count, colours: from, notes }: StampPart, start: number, tint: Rgb): void {
    const { channels, colours } = this;
    const [red, green, blue] = tint;
    for (let vertex = 0; vertex < count; vertex++) {
      if (!(notes[vertex * 2 + 1]! > 0)) continue;
      const at = vertex * channels;
      const to = (start + vertex) * channels;
      colours[to] = from[at]! * red;
      colours[to + 1] = from[at + 1]! * green;
      colours[to + 2] = from[at + 2]! * blue;
    }
  }

  private wrap(from: Float32Array, notes: Float32Array, start: number, shift: number): void {
    const { texels } = this;
    texels.set(from, start * 3);
    if (shift === 0) return;
    for (let at = 0, note = 0, to = start * 3; at < from.length; at += 3, note += 2, to += 3) texels[to] = from[at]! + shift * notes[note]!;
  }

  get drawn(): boolean {
    return this.indices > this.opened;
  }

  widen(box: [number, number, number, number, number, number]): void {
    for (let axis = 0; axis < 3; axis++) {
      box[axis] = Math.min(box[axis]!, this.low[axis]!);
      box[axis + 3] = Math.max(box[axis + 3]!, this.high[axis]!);
    }
  }

  close(): void {
    this.ranges.push(this.drawn ? { start: this.opened, count: this.indices - this.opened } : null);
    this.opened = this.indices;
    this.low.fill(Infinity);
    this.high.fill(-Infinity);
  }

  layer(): BatchLayer | null {
    if (this.indices === 0) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.positions.slice(0, this.vertices * 3), 3));
    geometry.setAttribute('normal', new BufferAttribute(this.normals.slice(0, this.vertices * 3), 3));
    geometry.setAttribute('color', new BufferAttribute(this.colours.slice(0, this.vertices * this.channels), this.channels));
    if (this.beats) geometry.setAttribute(NEON_ATTRIBUTE, new BufferAttribute(grown(this.beats, this.vertices).slice(0, this.vertices), 1));
    if (this.textured) geometry.setAttribute('lowpolyTexel', new BufferAttribute(this.texels.slice(0, this.vertices * 3), 3));
    const index = this.index.subarray(0, this.indices);
    geometry.setIndex(new BufferAttribute(this.vertices > 0xffff ? index.slice() : Uint16Array.from(index), 1));
    measure(geometry);
    return { geometry, ranges: this.ranges };
  }
}

export class BatchSheet {
  private readonly layers: Readonly<Record<SurfaceLayer, SheetLayer>> = {
    solid: new SheetLayer(3, true),
    emissive: new SheetLayer(3, false),
    glass: new SheetLayer(4, true),
  };
  private readonly shade = new ShadowBlocks();
  private pieces = 0;

  get count(): number {
    return this.pieces;
  }

  stamp(stamp: Stamp, place: StampPlace): void {
    if (stamp.solid) this.layers.solid.add(stamp.solid, place, place.tone ?? PLAIN);
    if (stamp.emissive) this.layers.emissive.add(stamp.emissive, place, place.glow ?? PLAIN);
    if (stamp.glass) this.layers.glass.add(stamp.glass, place, place.glow ? luminous(place.glow) : PLAIN);
  }

  polygon(points: readonly Point[], facing: Point, sheeting: Sheeting): void {
    this.layers.solid.sheet(points, facing, sheeting);
  }

  block(low: Point, high: Point, open: OpenSides = EVERY_SIDE): void {
    this.shade.add(low, high, open);
  }

  close(): PieceBox | null {
    const layers = Object.values(this.layers);
    if (!layers.some((layer) => layer.drawn)) return null;
    const box: [number, number, number, number, number, number] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const layer of layers) {
      layer.widen(box);
      layer.close();
    }
    this.shade.close();
    this.pieces++;
    return box;
  }

  parts(): BatchParts {
    return { count: this.pieces, layers: { solid: this.layers.solid.layer(), emissive: this.layers.emissive.layer(), glass: this.layers.glass.layer() }, shade: this.shade.layer() };
  }
}
