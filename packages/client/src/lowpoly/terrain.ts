import { BufferAttribute, BufferGeometry, Color } from 'three';
import { ByteReader, ByteWriter, readRuns, writeRuns } from '../cache/bytes.ts';
import { linearOf } from './colour.ts';
import type { SurfaceDefinition } from './config.ts';
import { NO_TEXTURE, UNITS_PER_TILE } from './model.ts';
import { NO_LAYER, SPLAT_LAYER } from './meshing.ts';

export const TILE_SHAPES = ['full', 'half', 'diagonal', 'corner', 'chamfer', 'quarter', 'ell'] as const;
export type TileShape = (typeof TILE_SHAPES)[number];
export const GROUND_SLOTS = 4;
export const COLOUR_BLEND = 3;
export const SPLAT_BLEND = 1;

export interface TerrainObject {
  readonly id: number;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

export interface TerrainSquare {
  readonly size: number;
  readonly heights: Int16Array;
  readonly ground: Uint8Array;
  readonly overlay: Uint8Array;
  readonly shape: Uint8Array;
  readonly objects: readonly TerrainObject[];
}

type Polygon = readonly (readonly [number, number])[];

interface ShapeTemplate {
  readonly overlay: readonly Polygon[];
  readonly ground: readonly Polygon[];
}

const SHAPE_TEMPLATES: Readonly<Record<TileShape, ShapeTemplate>> = {
  full: { overlay: [[[0, 0], [1, 0], [1, 1], [0, 1]]], ground: [] },
  half: { overlay: [[[0, 0], [1, 0], [1, 0.5], [0, 0.5]]], ground: [[[0, 0.5], [1, 0.5], [1, 1], [0, 1]]] },
  diagonal: { overlay: [[[0, 0], [1, 0], [0, 1]]], ground: [[[1, 0], [1, 1], [0, 1]]] },
  corner: { overlay: [[[0, 0], [0.5, 0], [0, 0.5]]], ground: [[[0.5, 0], [1, 0], [1, 1], [0, 1], [0, 0.5]]] },
  chamfer: { overlay: [[[0, 0], [1, 0], [1, 0.5], [0.5, 1], [0, 1]]], ground: [[[1, 0.5], [1, 1], [0.5, 1]]] },
  quarter: { overlay: [[[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]]], ground: [[[0.5, 0], [1, 0], [1, 1], [0.5, 1]], [[0, 0.5], [0.5, 0.5], [0.5, 1], [0, 1]]] },
  ell: { overlay: [[[0, 0], [1, 0], [1, 0.5], [0, 0.5]], [[0, 0.5], [0.5, 0.5], [0.5, 1], [0, 1]]], ground: [[[0.5, 0.5], [1, 0.5], [1, 1], [0.5, 1]]] },
};

export const shapeCode = (shape: TileShape, rotation: number): number => TILE_SHAPES.indexOf(shape) | ((rotation & 3) << 4);
export const shapeOf = (code: number): TileShape => TILE_SHAPES[code & 0x0f] ?? 'full';
export const rotationOf = (code: number): number => (code >> 4) & 3;

export function rotatePoint(u: number, v: number, rotation: number): readonly [number, number] {
  let x = u;
  let y = v;
  for (let turn = 0; turn < (rotation & 3); turn++) [x, y] = [1 - y, x];
  return [x, y];
}

export function shapeForCorners(mask: number, cut: 'chamfer' | 'diagonal' = 'chamfer'): { readonly shape: TileShape; readonly rotation: number } | null {
  const inside = [0, 1, 2, 3].filter((corner) => (mask >> corner) & 1);
  if (inside.length === 0) return null;
  if (inside.length === 4) return { shape: 'full', rotation: 0 };
  if (inside.length === 1) return { shape: 'corner', rotation: inside[0]! };
  if (inside.length === 3) {
    const missing = [0, 1, 2, 3].find((corner) => !((mask >> corner) & 1))!;
    return { shape: cut, rotation: (missing + 2) % 4 };
  }
  const [first, second] = inside as [number, number];
  if ((first + 2) % 4 === second) return { shape: 'full', rotation: 0 };
  return { shape: 'half', rotation: second - first === 1 ? first : second };
}

export function shapePolygons(code: number): ShapeTemplate {
  const template = SHAPE_TEMPLATES[shapeOf(code)];
  const rotation = rotationOf(code);
  const turn = (polygon: Polygon): Polygon => polygon.map(([u, v]) => rotatePoint(u, v, rotation));
  return { overlay: template.overlay.map(turn), ground: template.ground.map(turn) };
}

export const cornerIndex = (square: TerrainSquare, x: number, z: number): number => z * (square.size + 1) + x;
export const tileIndex = (square: TerrainSquare, x: number, z: number): number => z * square.size + x;

export function heightAt(square: TerrainSquare, x: number, z: number): number {
  const clampedX = Math.max(0, Math.min(square.size - 1e-6, x));
  const clampedZ = Math.max(0, Math.min(square.size - 1e-6, z));
  const tileX = Math.floor(clampedX);
  const tileZ = Math.floor(clampedZ);
  const u = clampedX - tileX;
  const v = clampedZ - tileZ;
  const corner = (dx: number, dz: number) => square.heights[cornerIndex(square, tileX + dx, tileZ + dz)]! / UNITS_PER_TILE;
  return (corner(0, 0) * (1 - u) + corner(1, 0) * u) * (1 - v) + (corner(0, 1) * (1 - u) + corner(1, 1) * u) * v;
}

const MAGIC = [0x4c, 0x54] as const;
const VERSION = 1;

export function encodeTerrain(square: TerrainSquare): Uint8Array {
  const writer = new ByteWriter();
  writer.byte(MAGIC[0]);
  writer.byte(MAGIC[1]);
  writer.byte(VERSION);
  writer.varint(square.size);
  const span = square.size + 1;
  for (let z = 0; z < span; z++) {
    for (let x = 0; x < span; x++) {
      const at = (dx: number, dz: number) => (x + dx < 0 || z + dz < 0 ? 0 : square.heights[(z + dz) * span + x + dx]!);
      const predicted = x === 0 ? at(0, -1) : z === 0 ? at(-1, 0) : at(-1, 0) + at(0, -1) - at(-1, -1);
      writer.signed(square.heights[z * span + x]! - predicted);
    }
  }
  writeRuns(writer, square.ground);
  writeRuns(writer, square.overlay);
  writeRuns(writer, square.shape);
  const objects = [...square.objects].sort((left, right) => left.z - right.z || left.x - right.x);
  writer.varint(objects.length);
  let lastX = 0;
  let lastZ = 0;
  for (const object of objects) {
    writer.varint(object.id);
    writer.signed(object.x - lastX);
    writer.signed(object.z - lastZ);
    writer.byte(object.facing);
    lastX = object.x;
    lastZ = object.z;
  }
  return writer.finish();
}

export function decodeTerrain(bytes: Uint8Array): TerrainSquare {
  const reader = new ByteReader(bytes);
  if (reader.byte() !== MAGIC[0] || reader.byte() !== MAGIC[1]) throw new Error('not a terrain square');
  const version = reader.byte();
  if (version !== VERSION) throw new Error(`unsupported terrain version ${version}`);
  const size = reader.varint();
  const span = size + 1;
  const heights = new Int16Array(span * span);
  for (let z = 0; z < span; z++) {
    for (let x = 0; x < span; x++) {
      const at = (dx: number, dz: number) => (x + dx < 0 || z + dz < 0 ? 0 : heights[(z + dz) * span + x + dx]!);
      const predicted = x === 0 ? at(0, -1) : z === 0 ? at(-1, 0) : at(-1, 0) + at(0, -1) - at(-1, -1);
      heights[z * span + x] = predicted + reader.signed();
    }
  }
  const ground = new Uint8Array(size * size);
  const overlay = new Uint8Array(size * size);
  const shape = new Uint8Array(size * size);
  readRuns(reader, ground);
  readRuns(reader, overlay);
  readRuns(reader, shape);
  const objects: TerrainObject[] = [];
  let lastX = 0;
  let lastZ = 0;
  for (let count = reader.varint(); count > 0; count--) {
    const id = reader.varint();
    lastX += reader.signed();
    lastZ += reader.signed();
    objects.push({ id, x: lastX, z: lastZ, facing: reader.byte() });
  }
  if (reader.remaining !== 0) throw new Error(`terrain has ${reader.remaining} unread bytes`);
  return { size, heights, ground, overlay, shape, objects };
}

export interface TerrainLook {
  readonly grounds: ReadonlyMap<number, SurfaceDefinition>;
  readonly overlays: ReadonlyMap<number, SurfaceDefinition>;
  readonly textured: boolean;
  readonly textureColour: (texture: number) => number | undefined;
  readonly repeatsPerTile: (texture: number) => number;
}

export interface TerrainMesh {
  readonly geometry: BufferGeometry;
  readonly groundLayers: readonly number[];
  readonly triangles: number;
}

export function groundSlotsOf(square: TerrainSquare, grounds: ReadonlyMap<number, SurfaceDefinition>): number[] {
  const textures: number[] = [];
  for (const id of new Set(square.ground)) {
    const texture = grounds.get(id)?.texture ?? NO_TEXTURE;
    if (!textures.includes(texture)) textures.push(texture);
  }
  if (textures.length > GROUND_SLOTS) throw new Error(`a terrain square blends at most ${GROUND_SLOTS} ground textures, not ${textures.length}`);
  while (textures.length < GROUND_SLOTS) textures.push(NO_TEXTURE);
  return textures;
}

export function blendCorners(square: TerrainSquare, reach: number, sample: (tile: number) => readonly number[], channels: number): Float32Array {
  const span = square.size + 1;
  const size = square.size;
  const out = new Float32Array(span * span * channels);
  const tileValues = Array.from({ length: size * size }, (_, tile) => sample(tile));
  const clamp = (value: number) => Math.max(0, Math.min(size - 1, value));
  for (let z = 0; z < span; z++) {
    for (let x = 0; x < span; x++) {
      const base = (z * span + x) * channels;
      let count = 0;
      for (let tz = z - reach; tz < z + reach; tz++) {
        for (let tx = x - reach; tx < x + reach; tx++) {
          const values = tileValues[clamp(tz) * size + clamp(tx)]!;
          for (let channel = 0; channel < channels; channel++) out[base + channel]! += values[channel]!;
          count++;
        }
      }
      for (let channel = 0; channel < channels; channel++) out[base + channel]! /= count;
    }
  }
  return out;
}

export function cornerNormals(square: TerrainSquare): Float32Array {
  const span = square.size + 1;
  const normals = new Float32Array(span * span * 3);
  const height = (x: number, z: number) => square.heights[Math.max(0, Math.min(span - 1, z)) * span + Math.max(0, Math.min(span - 1, x))]! / UNITS_PER_TILE;
  for (let z = 0; z < span; z++) {
    for (let x = 0; x < span; x++) {
      const nx = (height(x - 1, z) - height(x + 1, z)) / 2;
      const nz = (height(x, z - 1) - height(x, z + 1)) / 2;
      const length = Math.hypot(nx, 1, nz);
      normals.set([nx / length, 1 / length, nz / length], (z * span + x) * 3);
    }
  }
  return normals;
}

export function meshTerrain(square: TerrainSquare, look: TerrainLook): TerrainMesh {
  const span = square.size + 1;
  const groundLayers = groundSlotsOf(square, look.grounds);
  const colour = new Color();
  const scratch = new Color();
  const surfaceColour = (surface: SurfaceDefinition | undefined): readonly [number, number, number] => {
    if (!surface) return [1, 0, 1];
    linearOf(surface.colour, colour);
    const average = surface.texture !== NO_TEXTURE ? look.textureColour(surface.texture) : undefined;
    if (!look.textured && average !== undefined) colour.multiply(linearOf(average, scratch));
    return [colour.r, colour.g, colour.b];
  };
  const tints = blendCorners(square, COLOUR_BLEND, (tile) => surfaceColour(look.grounds.get(square.ground[tile]!)), 3);
  const weights = blendCorners(square, SPLAT_BLEND, (tile) => {
    const slot = groundLayers.indexOf(look.grounds.get(square.ground[tile]!)?.texture ?? NO_TEXTURE);
    return [0, 1, 2, 3].map((index) => (index === slot ? 1 : 0));
  }, GROUND_SLOTS);
  const normals = cornerNormals(square);
  const positions: number[] = [];
  const normalValues: number[] = [];
  const colours: number[] = [];
  const texels: number[] = [];
  const splats: number[] = [];
  const corner = (x: number, z: number) => z * span + x;
  const lerpCorners = (data: Float32Array, channels: number, x: number, z: number, u: number, v: number): number[] =>
    Array.from({ length: channels }, (_, channel) => {
      const at = (dx: number, dz: number) => data[corner(x + dx, z + dz) * channels + channel]!;
      return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
    });
  const heightsData = Float32Array.from(square.heights, (value) => value / UNITS_PER_TILE);
  const emit = (x: number, z: number, polygon: Polygon, overlay: SurfaceDefinition | null) => {
    const points = polygon.map(([u, v]) => {
      const [height] = lerpCorners(heightsData, 1, x, z, u, v);
      return { u, v, position: [x + u, height!, z + v] as const };
    });
    for (let index = 1; index + 1 < points.length; index++) {
      let triangle = [points[0]!, points[index]!, points[index + 1]!];
      const [p0, p1, p2] = triangle as [(typeof points)[number], (typeof points)[number], (typeof points)[number]];
      const upward = (p1.position[2] - p0.position[2]) * (p2.position[0] - p0.position[0]) - (p1.position[0] - p0.position[0]) * (p2.position[2] - p0.position[2]);
      if (upward < 0) triangle = [p0, p2, p1];
      for (const point of triangle) {
        positions.push(...point.position);
        normalValues.push(...lerpCorners(normals, 3, x, z, point.u, point.v));
        if (overlay) {
          colours.push(...surfaceColour(overlay));
          const sampled = look.textured && overlay.texture !== NO_TEXTURE;
          const repeats = sampled ? look.repeatsPerTile(overlay.texture) : 0;
          texels.push(point.position[0] * repeats, point.position[2] * repeats, sampled ? overlay.texture : NO_LAYER);
          splats.push(0, 0, 0, 0);
        } else {
          colours.push(...lerpCorners(tints, 3, x, z, point.u, point.v));
          texels.push(point.position[0], point.position[2], look.textured ? SPLAT_LAYER : NO_LAYER);
          splats.push(...lerpCorners(weights, GROUND_SLOTS, x, z, point.u, point.v));
        }
      }
    }
  };
  for (let z = 0; z < square.size; z++) {
    for (let x = 0; x < square.size; x++) {
      const tile = tileIndex(square, x, z);
      const overlayId = square.overlay[tile]!;
      const overlay = overlayId > 0 ? (look.overlays.get(overlayId - 1) ?? null) : null;
      if (!overlay) {
        emit(x, z, SHAPE_TEMPLATES.full.overlay[0]!, null);
        continue;
      }
      const polygons = shapePolygons(square.shape[tile]!);
      for (const polygon of polygons.overlay) emit(x, z, polygon, overlay);
      for (const polygon of polygons.ground) emit(x, z, polygon, null);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(Float32Array.from(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(Float32Array.from(normalValues), 3));
  geometry.setAttribute('color', new BufferAttribute(Float32Array.from(colours), 3));
  geometry.setAttribute('lowpolyTexel', new BufferAttribute(Float32Array.from(texels), 3));
  geometry.setAttribute('lowpolyWeights', new BufferAttribute(Float32Array.from(splats), 4));
  geometry.computeBoundingSphere();
  return { geometry, groundLayers, triangles: positions.length / 9 };
}
