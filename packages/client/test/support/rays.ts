import type { TileKindId } from '@containment/shared';
import type { BufferGeometry } from 'three';
import { BatchSheet } from '../../src/render/world/batchSheet.ts';
import { interiorMaskOf } from '../../src/render/world/chunkStructure.ts';
import type { BatchLayerName } from '../../src/render/world/fadeBatch.ts';
import type { OwnedLayout } from '../../src/render/world/ownedLayout.ts';

export type Vec = readonly [number, number, number];

const EPSILON = 1e-9;
const less = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function hitsBetween(geometry: BufferGeometry | null | undefined, from: Vec, to: Vec): Vec[] {
  if (!geometry?.index) return [];
  const position = geometry.getAttribute('position');
  const corner = (at: number): Vec => [position.getX(at), position.getY(at), position.getZ(at)];
  const along = less(to, from);
  const found: number[] = [];
  const { array } = geometry.index;
  for (let at = 0; at < array.length; at += 3) {
    const [a, b, c] = [corner(array[at]!), corner(array[at + 1]!), corner(array[at + 2]!)];
    const [ab, ac] = [less(b, a), less(c, a)];
    const side = cross(along, ac);
    const facing = dot(ab, side);
    if (Math.abs(facing) < EPSILON) continue;
    const start = less(from, a);
    const u = dot(start, side) / facing;
    const turned = cross(start, ab);
    const v = dot(along, turned) / facing;
    const t = dot(ac, turned) / facing;
    if (u >= -EPSILON && v >= -EPSILON && u + v <= 1 + EPSILON && t >= 0 && t <= 1) found.push(t);
  }
  return found.sort((a, b) => a - b).map((t) => [from[0] + along[0] * t, from[1] + along[1] * t, from[2] + along[2] * t]);
}

export class Cast {
  private readonly layers: Partial<Record<BatchLayerName, BufferGeometry>>;

  constructor(sheet: BatchSheet) {
    const { layers } = sheet.parts();
    this.layers = { solid: layers.solid?.geometry, emissive: layers.emissive?.geometry, glass: layers.glass?.geometry };
  }

  blocked(from: Vec, to: Vec): Vec[] {
    return [...hitsBetween(this.layers.solid, from, to), ...hitsBetween(this.layers.emissive, from, to)];
  }

  glazed(from: Vec, to: Vec): Vec[] {
    return hitsBetween(this.layers.glass, from, to);
  }
}

const KINDS: Readonly<Record<string, TileKindId>> = {
  '#': 'wall',
  C: 'cladding',
  Q: 'blockwork',
  K: 'brick',
  D: 'door',
  '-': 'boards',
  ';': 'terrazzo',
  '.': 'plating',
  P: 'paving',
  g: 'grass',
  f: 'fence',
  B: 'barrier',
  R: 'rock',
  X: 'cliff',
  Y: 'trees',
  ':': 'gravel',
};

export function planOf(rows: readonly string[], extra: Partial<OwnedLayout> = {}): OwnedLayout {
  const base: OwnedLayout = {
    width: rows[0]?.length ?? 0,
    height: rows.length,
    tileAt: ({ x, y }) => KINDS[rows[y]?.[x] ?? ' '] ?? 'void',
    heightAt: () => 0,
    ...extra,
  };
  return { ...base, interiorAt: interiorMaskOf(base) };
}
