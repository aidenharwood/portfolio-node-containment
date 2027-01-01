import type { BufferAttribute, BufferGeometry } from 'three';
import { BufferAttribute as Attribute } from 'three';
import { library } from '../../cache/library.ts';
import { bakeStandingShade, meshModel, type MeshPart, type ModelMesh } from '../../lowpoly/meshing.ts';
import { NO_TEXTURE, type Point } from '../../lowpoly/model.ts';
import { isLevelled } from '../../lowpoly/textureIds.ts';
import { weld } from '../../lowpoly/weld.ts';
import { NEON_ATTRIBUTE } from '../surface/neon.ts';
import { repeatsPerTile } from './surfaceSheet.ts';

export interface StampPart {
  readonly count: number;
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly colours: Float32Array;
  readonly texels: Float32Array | null;
  readonly notes: Float32Array;
  readonly beats: Float32Array | null;
  readonly index: ArrayLike<number>;
  readonly low: Point;
  readonly high: Point;
  readonly turnedNormals: (Float32Array | undefined)[];
}

export interface Stamp {
  readonly solid: StampPart | null;
  readonly emissive: StampPart | null;
  readonly glass: StampPart | null;
}

const STAMPS = new Map<string, Stamp>();
const WHITE = 0.99;

function annotate(part: MeshPart, takesGlow: boolean): void {
  const { geometry, restPosition } = part;
  const colour = geometry.getAttribute('color') as BufferAttribute;
  const texel = geometry.getAttribute('lowpolyTexel') as BufferAttribute | undefined;
  const notes = new Float32Array(colour.count * 2);
  for (let first = 0; first < colour.count; first += 3) {
    const at = (corner: number, axis: number): number => restPosition[(first + corner) * 3 + axis]!;
    const edge = (corner: number, axis: number): number => at(corner, axis) - at(0, axis);
    const nx = Math.abs(edge(1, 1) * edge(2, 2) - edge(1, 2) * edge(2, 1));
    const ny = Math.abs(edge(1, 2) * edge(2, 0) - edge(1, 0) * edge(2, 2));
    const nz = Math.abs(edge(1, 0) * edge(2, 1) - edge(1, 1) * edge(2, 0));
    const layer = texel ? texel.getZ(first) : NO_TEXTURE;
    const share = layer === NO_TEXTURE ? 0 : repeatsPerTile(layer);
    const red = colour.getX(first);
    const grey = red === colour.getY(first) && red === colour.getZ(first);
    const tinted = takesGlow ? grey : grey && red > WHITE && isLevelled(layer);
    for (let corner = 0; corner < 3; corner++) {
      const vertex = first + corner;
      const [x, y, z] = [at(corner, 0), at(corner, 1), at(corner, 2)];
      if (texel && layer !== NO_TEXTURE) {
        if (ny > nx && ny > nz) texel.setXY(vertex, x * share, z * share);
        else texel.setXY(vertex, (nx > nz ? z : x) * share, -y * share);
      }
      notes[vertex * 2] = share;
      notes[vertex * 2 + 1] = tinted ? 1 : 0;
    }
  }
  geometry.setAttribute('notes', new Attribute(notes, 2));
}

const arrayOf = (geometry: BufferGeometry, name: string): Float32Array => geometry.getAttribute(name).array as Float32Array;

function stampPart(part: MeshPart | null): StampPart | null {
  if (!part) return null;
  const geometry = weld(part.geometry);
  return {
    count: geometry.getAttribute('position').count,
    positions: arrayOf(geometry, 'position'),
    normals: arrayOf(geometry, 'normal'),
    colours: arrayOf(geometry, 'color'),
    texels: geometry.hasAttribute('lowpolyTexel') ? arrayOf(geometry, 'lowpolyTexel') : null,
    notes: arrayOf(geometry, 'notes'),
    beats: geometry.hasAttribute(NEON_ATTRIBUTE) ? arrayOf(geometry, NEON_ATTRIBUTE) : null,
    index: geometry.index!.array,
    low: geometry.boundingBox!.min.toArray(),
    high: geometry.boundingBox!.max.toArray(),
    turnedNormals: [],
  };
}

function kept(key: string, make: () => Stamp): Stamp {
  const known = STAMPS.get(key);
  if (known) return known;
  const stamp = make();
  STAMPS.set(key, stamp);
  return stamp;
}

const partsOf = (mesh: ModelMesh): Stamp => {
  bakeStandingShade(mesh);
  return { solid: stampPart(mesh.solid), emissive: stampPart(mesh.glow), glass: stampPart(mesh.glass) };
};

export const stampOf = (piece: string): Stamp =>
  kept(piece, () => {
    const mesh = meshModel(library().piece(piece));
    if (mesh.solid) annotate(mesh.solid, false);
    if (mesh.glow) annotate(mesh.glow, true);
    if (mesh.glass) annotate(mesh.glass, true);
    return partsOf(mesh);
  });

const LAYERS = ['solid', 'glow', 'glass'] as const;

export const stampOfModel = (id: number): Stamp =>
  kept(`model ${id}`, () => {
    const mesh = meshModel(library().model(id));
    for (const layer of LAYERS) {
      const geometry = mesh[layer]?.geometry;
      geometry?.setAttribute('notes', new Attribute(new Float32Array(geometry.getAttribute('position').count * 2), 2));
    }
    return partsOf(mesh);
  });
