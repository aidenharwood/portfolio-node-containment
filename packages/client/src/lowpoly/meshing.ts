import { BufferAttribute, BufferGeometry, Color, Matrix3, Vector3, type Matrix4 } from 'three';
import { linearOf } from './colour.ts';
import { FACE_FLAT, FACE_GLOW, NO_TEXTURE, OPAQUE, UNITS_PER_TILE, faceCountOf, vertexCountOf, type ModelData } from './model.ts';

export const NO_LAYER = -1;
export const SPLAT_LAYER = -2;
export const PRIORITY_LIFT = 1 / 256;

export type MeshLayer = 'solid' | 'glow' | 'glass';

export interface MeshPart {
  readonly geometry: BufferGeometry;
  readonly source: Uint32Array;
  readonly restPosition: Float32Array;
  readonly restNormal: Float32Array;
}

export interface ModelMesh {
  readonly solid: MeshPart | null;
  readonly glow: MeshPart | null;
  readonly glass: MeshPart | null;
  readonly triangles: number;
}

export interface MeshOptions {
  readonly textured?: boolean;
  readonly textureColour?: (texture: number) => number | undefined;
}

const layerOf = (model: ModelData, face: number): MeshLayer => ((model.flags[face]! & FACE_GLOW) !== 0 ? 'glow' : model.opacity[face]! < OPAQUE ? 'glass' : 'solid');

export function faceNormals(model: ModelData): Float32Array {
  const faces = faceCountOf(model);
  const normals = new Float32Array(faces * 3);
  for (let face = 0; face < faces; face++) {
    const a = model.a[face]!;
    const b = model.b[face]!;
    const c = model.c[face]!;
    const ux = model.x[b]! - model.x[a]!;
    const uy = model.y[b]! - model.y[a]!;
    const uz = model.z[b]! - model.z[a]!;
    const vx = model.x[c]! - model.x[a]!;
    const vy = model.y[c]! - model.y[a]!;
    const vz = model.z[c]! - model.z[a]!;
    normals[face * 3] = uy * vz - uz * vy;
    normals[face * 3 + 1] = uz * vx - ux * vz;
    normals[face * 3 + 2] = ux * vy - uy * vx;
  }
  return normals;
}

export function smoothNormals(model: ModelData, faceNormal: Float32Array): Float32Array {
  const normals = new Float32Array(vertexCountOf(model) * 3);
  for (let face = 0; face < faceCountOf(model); face++) {
    if ((model.flags[face]! & FACE_FLAT) !== 0) continue;
    for (const vertex of [model.a[face]!, model.b[face]!, model.c[face]!]) {
      normals[vertex * 3]! += faceNormal[face * 3]!;
      normals[vertex * 3 + 1]! += faceNormal[face * 3 + 1]!;
      normals[vertex * 3 + 2]! += faceNormal[face * 3 + 2]!;
    }
  }
  for (let vertex = 0; vertex < normals.length; vertex += 3) {
    const length = Math.hypot(normals[vertex]!, normals[vertex + 1]!, normals[vertex + 2]!);
    if (length > 0) for (let axis = 0; axis < 3; axis++) normals[vertex + axis]! /= length;
  }
  return normals;
}

export function textureCoordinates(model: ModelData, face: number): Float32Array {
  const coordinates = new Float32Array(6);
  const mapping = model.mapping[face]!;
  const p = mapping >= 0 ? model.mapP[mapping]! : model.a[face]!;
  const m = mapping >= 0 ? model.mapM[mapping]! : model.b[face]!;
  const n = mapping >= 0 ? model.mapN[mapping]! : model.c[face]!;
  const e1 = [model.x[m]! - model.x[p]!, model.y[m]! - model.y[p]!, model.z[m]! - model.z[p]!] as const;
  const e2 = [model.x[n]! - model.x[p]!, model.y[n]! - model.y[p]!, model.z[n]! - model.z[p]!] as const;
  const dot = (left: readonly number[], right: readonly number[]) => left[0]! * right[0]! + left[1]! * right[1]! + left[2]! * right[2]!;
  const aa = dot(e1, e1);
  const ab = dot(e1, e2);
  const bb = dot(e2, e2);
  const determinant = aa * bb - ab * ab;
  if (Math.abs(determinant) < 1e-9) return coordinates;
  [model.a[face]!, model.b[face]!, model.c[face]!].forEach((vertex, corner) => {
    const offset = [model.x[vertex]! - model.x[p]!, model.y[vertex]! - model.y[p]!, model.z[vertex]! - model.z[p]!];
    const along1 = dot(offset, e1);
    const along2 = dot(offset, e2);
    coordinates[corner * 2] = (bb * along1 - ab * along2) / determinant;
    coordinates[corner * 2 + 1] = (aa * along2 - ab * along1) / determinant;
  });
  return coordinates;
}

export function meshModel(model: ModelData, options: MeshOptions = {}): ModelMesh {
  const textured = options.textured ?? true;
  const faces = faceCountOf(model);
  const faceNormal = faceNormals(model);
  const vertexNormal = smoothNormals(model, faceNormal);
  const buckets: Record<MeshLayer, number[]> = { solid: [], glow: [], glass: [] };
  for (let face = 0; face < faces; face++) buckets[layerOf(model, face)].push(face);
  const colour = new Color();
  const tint = new Color();
  const build = (layer: MeshLayer): MeshPart | null => {
    const chosen = buckets[layer];
    if (chosen.length === 0) return null;
    const count = chosen.length * 3;
    const position = new Float32Array(count * 3);
    const normal = new Float32Array(count * 3);
    const channels = layer === 'glass' ? 4 : 3;
    const colours = new Float32Array(count * channels);
    const texel = layer === 'glow' ? null : new Float32Array(count * 3);
    const source = new Uint32Array(count);
    chosen.forEach((face, slot) => {
      const flat = (model.flags[face]! & FACE_FLAT) !== 0;
      const nx = faceNormal[face * 3]!;
      const ny = faceNormal[face * 3 + 1]!;
      const nz = faceNormal[face * 3 + 2]!;
      const length = Math.hypot(nx, ny, nz) || 1;
      const lift = (model.priority[face]! * PRIORITY_LIFT) / length;
      const texture = model.texture[face]!;
      const average = texture !== NO_TEXTURE ? options.textureColour?.(texture) : undefined;
      const sampled = textured && texture !== NO_TEXTURE && layer !== 'glow';
      linearOf(model.colour[face]!, colour);
      if (!sampled && average !== undefined) colour.multiply(linearOf(average, tint));
      const uv = sampled ? textureCoordinates(model, face) : null;
      [model.a[face]!, model.b[face]!, model.c[face]!].forEach((vertex, corner) => {
        const at = slot * 3 + corner;
        source[at] = vertex;
        position[at * 3] = model.x[vertex]! / UNITS_PER_TILE + nx * lift;
        position[at * 3 + 1] = model.y[vertex]! / UNITS_PER_TILE + ny * lift;
        position[at * 3 + 2] = model.z[vertex]! / UNITS_PER_TILE + nz * lift;
        const smooth = !flat && (vertexNormal[vertex * 3] !== 0 || vertexNormal[vertex * 3 + 1] !== 0 || vertexNormal[vertex * 3 + 2] !== 0);
        normal[at * 3] = smooth ? vertexNormal[vertex * 3]! : nx / length;
        normal[at * 3 + 1] = smooth ? vertexNormal[vertex * 3 + 1]! : ny / length;
        normal[at * 3 + 2] = smooth ? vertexNormal[vertex * 3 + 2]! : nz / length;
        colours[at * channels] = colour.r;
        colours[at * channels + 1] = colour.g;
        colours[at * channels + 2] = colour.b;
        if (channels === 4) colours[at * channels + 3] = model.opacity[face]! / OPAQUE;
        if (texel) {
          texel[at * 3] = uv ? uv[corner * 2]! : 0;
          texel[at * 3 + 1] = uv ? uv[corner * 2 + 1]! : 0;
          texel[at * 3 + 2] = uv ? texture : NO_LAYER;
        }
      });
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position.slice(), 3));
    geometry.setAttribute('normal', new BufferAttribute(normal.slice(), 3));
    geometry.setAttribute('color', new BufferAttribute(colours, channels));
    if (texel) geometry.setAttribute('lowpolyTexel', new BufferAttribute(texel, 3));
    geometry.computeBoundingSphere();
    return { geometry, source, restPosition: position, restNormal: normal };
  };
  return { solid: build('solid'), glow: build('glow'), glass: build('glass'), triangles: faces };
}

const normalMatrix = new Matrix3();
const point = new Vector3();

export function poseMesh(mesh: ModelMesh, model: ModelData, poses: readonly (Matrix4 | null | undefined)[]): void {
  for (const part of [mesh.solid, mesh.glow, mesh.glass]) {
    if (!part) continue;
    const position = part.geometry.getAttribute('position') as BufferAttribute;
    const normal = part.geometry.getAttribute('normal') as BufferAttribute;
    const positions = position.array as Float32Array;
    const normals = normal.array as Float32Array;
    let group = -1;
    let pose: Matrix4 | null | undefined = null;
    for (let index = 0; index < part.source.length; index++) {
      const next = model.group[part.source[index]!]!;
      if (next !== group) {
        group = next;
        pose = poses[group];
        if (pose) normalMatrix.getNormalMatrix(pose);
      }
      const at = index * 3;
      if (!pose) {
        positions.set(part.restPosition.subarray(at, at + 3), at);
        normals.set(part.restNormal.subarray(at, at + 3), at);
        continue;
      }
      point.fromArray(part.restPosition, at).applyMatrix4(pose).toArray(positions, at);
      point.fromArray(part.restNormal, at).applyMatrix3(normalMatrix).normalize().toArray(normals, at);
    }
    position.needsUpdate = true;
    normal.needsUpdate = true;
    part.geometry.computeBoundingSphere();
  }
}

export function disposeMesh(mesh: ModelMesh): void {
  mesh.solid?.geometry.dispose();
  mesh.glow?.geometry.dispose();
  mesh.glass?.geometry.dispose();
}
