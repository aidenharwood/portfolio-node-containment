import { BufferAttribute, BufferGeometry, Group } from 'three';
import { layeredObject, setFaded, type SurfaceLayer, type LayeredOptions } from '../surface/materials.ts';
import { mergeGeometries } from '../surface/mergeGeometry.ts';
import type { MeshLayers } from '../surface/meshLayers.ts';
import { shadowCaster } from './shadowBlocks.ts';

export interface IndexRange {
  readonly start: number;
  readonly count: number;
}

export interface BatchLayer {
  readonly geometry: BufferGeometry;
  readonly ranges: readonly (IndexRange | null)[];
}

export interface BatchParts {
  readonly count: number;
  readonly layers: Readonly<Record<SurfaceLayer, BatchLayer | null>>;
  readonly shade: BatchLayer | null;
}

function mergeLayer(geometries: readonly (BufferGeometry | null)[]): BatchLayer | null {
  const entries = geometries.flatMap((geometry, index) => (geometry ? [{ index, geometry }] : []));
  if (entries.length === 0) return null;
  const geometry = mergeGeometries(entries);
  if (!geometry.index) throw new Error('FadeBatch pieces must be indexed');
  const ranges: (IndexRange | null)[] = geometries.map(() => null);
  let start = 0;
  for (const entry of entries) {
    const count = entry.geometry.index?.count ?? 0;
    ranges[entry.index] = { start, count };
    start += count;
  }
  return { geometry, ranges };
}

export function mergeBatch(pieces: readonly MeshLayers[]): BatchParts {
  return {
    count: pieces.length,
    layers: {
      solid: mergeLayer(pieces.map((piece) => piece.solid)),
      emissive: mergeLayer(pieces.map((piece) => piece.emissive)),
      glass: mergeLayer(pieces.map((piece) => piece.glass)),
    },
    shade: null,
  };
}

interface LiveLayer {
  readonly geometry: BufferGeometry;
  readonly full: BufferAttribute['array'];
  readonly ranges: readonly (IndexRange | null)[];
}

export class FadeBatch {
  readonly root = new Group();
  private readonly parts: BatchParts;
  private readonly options: LayeredOptions;
  private readonly faded: boolean[];
  private readonly hidden: boolean[];
  private readonly fadedGroups: (Group | null)[];
  private readonly layers: LiveLayer[] = [];
  private dirty = false;

  static of(pieces: readonly MeshLayers[], options: LayeredOptions = {}): FadeBatch {
    return new FadeBatch(mergeBatch(pieces), options);
  }

  constructor(parts: BatchParts, options: LayeredOptions = {}) {
    this.parts = parts;
    this.options = options;
    this.faded = Array.from({ length: parts.count }, () => false);
    this.hidden = Array.from({ length: parts.count }, () => false);
    this.fadedGroups = Array.from({ length: parts.count }, () => null);
    const { solid, emissive, glass } = parts.layers;
    for (const layer of [solid, emissive, glass, parts.shade]) {
      if (layer?.geometry.index) this.layers.push({ geometry: layer.geometry, full: layer.geometry.index.array.slice(), ranges: layer.ranges });
    }
    if (solid || emissive || glass) this.root.add(layeredObject({ solid: solid?.geometry ?? null, emissive: emissive?.geometry ?? null, glass: glass?.geometry ?? null }, parts.shade ? { ...options, castShadow: false } : options));
    if (parts.shade) this.root.add(shadowCaster(parts.shade));
  }

  get size(): number {
    return this.parts.count;
  }

  private pieceOf(layer: BatchLayer | null, index: number): BufferGeometry | null {
    const range = layer?.ranges[index];
    const source = layer?.geometry;
    if (!range || !source?.index) return null;
    const live = this.layers.find((entry) => entry.geometry === source);
    const indices = (live?.full ?? source.index.array).slice(range.start, range.start + range.count);
    const piece = new BufferGeometry();
    for (const [name, attribute] of Object.entries(source.attributes)) piece.setAttribute(name, attribute);
    piece.setIndex(new BufferAttribute(indices, 1));
    piece.boundingBox = source.boundingBox;
    piece.boundingSphere = source.boundingSphere;
    return piece;
  }

  setFaded(index: number, faded: boolean): void {
    if (this.faded[index] === faded) return;
    this.faded[index] = faded;
    this.dirty = true;
    let group = this.fadedGroups[index];
    if (!group && faded) {
      const { solid, emissive, glass } = this.parts.layers;
      const { faded: materials } = this.options;
      const piece = { solid: this.pieceOf(solid, index), emissive: this.pieceOf(emissive, index), glass: this.pieceOf(glass, index) };
      group = layeredObject(piece, materials ? { castShadow: false, materials } : this.options);
      if (!materials) setFaded(group, true);
      this.fadedGroups[index] = group;
      this.root.add(group);
    }
    if (group) group.visible = faded && !this.hidden[index];
  }

  setHidden(index: number, hidden: boolean): void {
    if (this.hidden[index] === hidden) return;
    this.hidden[index] = hidden;
    this.dirty = true;
    const group = this.fadedGroups[index];
    if (group) group.visible = Boolean(this.faded[index]) && !hidden;
  }

  flush(): void {
    if (!this.dirty) return;
    this.dirty = false;
    for (const { geometry, full, ranges } of this.layers) {
      const index = geometry.index!;
      let written = 0;
      ranges.forEach((range, piece) => {
        if (!range || this.faded[piece] || this.hidden[piece]) return;
        index.array.set(full.subarray(range.start, range.start + range.count), written);
        written += range.count;
      });
      index.clearUpdateRanges();
      index.addUpdateRange(0, written);
      index.needsUpdate = true;
      geometry.setDrawRange(0, written);
    }
  }
}
