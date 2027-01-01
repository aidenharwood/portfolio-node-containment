import { BufferAttribute, BufferGeometry, Color, Matrix3, Vector3, type Matrix4 } from 'three';
import { linearOf } from './colour.ts';
import { BEAT_SHIFT } from './neonBeat.ts';
import { FACE_FLAT, FACE_GLOW, NO_TEXTURE, OPAQUE, UNITS_PER_TILE, faceCountOf, vertexCountOf, type ModelData } from './model.ts';

export const NO_LAYER = -1;
export const PRIORITY_LIFT = 1 / 256;
const MITRE_LIMIT = 2;
const SAME_PLANE = 0.999;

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

const FORM_LIGHT = new Vector3(-0.3, 0.72, 0.62).normalize();
const FORM_AMBIENT = 0.72;
const FORM_CONTRAST = 0.29;
const FORM_FLOOR = 0.45;
const DISPLAY_GAMMA = 2.2;

export const formShadeOf = (x: number, y: number, z: number): number => Math.max(FORM_FLOOR, FORM_AMBIENT + FORM_CONTRAST * (x * FORM_LIGHT.x + y * FORM_LIGHT.y + z * FORM_LIGHT.z)) ** DISPLAY_GAMMA;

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
  const faces = faceCountOf(model);
  for (let face = 0; face < faces; face++) {
    if ((model.flags[face]! & FACE_FLAT) !== 0) continue;
    const at = face * 3;
    const length = Math.hypot(faceNormal[at]!, faceNormal[at + 1]!, faceNormal[at + 2]!) || 1;
    for (let corner = 0; corner < 3; corner++) {
      const to = (corner === 0 ? model.a[face]! : corner === 1 ? model.b[face]! : model.c[face]!) * 3;
      normals[to]! += faceNormal[at]! / length;
      normals[to + 1]! += faceNormal[at + 1]! / length;
      normals[to + 2]! += faceNormal[at + 2]! / length;
    }
  }
  for (let vertex = 0; vertex < normals.length; vertex += 3) {
    const length = Math.hypot(normals[vertex]!, normals[vertex + 1]!, normals[vertex + 2]!);
    if (length > 0) for (let axis = 0; axis < 3; axis++) normals[vertex + axis]! /= length;
  }
  return normals;
}

export function liftDirections(model: ModelData, faceNormal: Float32Array): Float32Array {
  const directions = new Float32Array(faceCountOf(model) * 9);
  const meetings = new Map<string, Vector3[]>();
  const corners: { readonly at: number; readonly key: string; readonly normal: Vector3 }[] = [];
  for (let face = 0; face < faceCountOf(model); face++) {
    if (model.priority[face] === 0) continue;
    const normal = new Vector3().fromArray(faceNormal, face * 3).normalize();
    [model.a[face]!, model.b[face]!, model.c[face]!].forEach((vertex, corner) => {
      const key = [model.priority[face], model.group[vertex], model.x[vertex], model.y[vertex], model.z[vertex]].join();
      const planes = meetings.get(key) ?? [];
      if (!planes.some((plane) => plane.dot(normal) > SAME_PLANE)) planes.push(normal);
      meetings.set(key, planes);
      corners.push({ at: face * 9 + corner * 3, key, normal });
    });
  }
  for (const { at, key, normal } of corners) {
    const planes = meetings.get(key)!;
    const sum = planes.reduce((total, plane) => total.add(plane), new Vector3());
    const length = sum.length();
    const direction = length < 1e-3 ? normal : sum.multiplyScalar(Math.min(planes.length / length, MITRE_LIMIT) / length);
    direction.toArray(directions, at);
  }
  return directions;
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

export function meshModel(model: ModelData, textured = true): ModelMesh {
  const faces = faceCountOf(model);
  const faceNormal = faceNormals(model);
  const vertexNormal = smoothNormals(model, faceNormal);
  const direction = liftDirections(model, faceNormal);
  const buckets: Record<MeshLayer, number[]> = { solid: [], glow: [], glass: [] };
  for (let face = 0; face < faces; face++) buckets[layerOf(model, face)].push(face);
  const colour = new Color();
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
    const beats = layer === 'glow' && chosen.some((face) => model.flags[face]! >> BEAT_SHIFT > 0) ? Float32Array.from({ length: count }, (_, at) => model.flags[chosen[Math.floor(at / 3)]!]! >> BEAT_SHIFT) : null;
    for (let slot = 0; slot < chosen.length; slot++) {
      const face = chosen[slot]!;
      const flat = (model.flags[face]! & FACE_FLAT) !== 0;
      const nx = faceNormal[face * 3]!;
      const ny = faceNormal[face * 3 + 1]!;
      const nz = faceNormal[face * 3 + 2]!;
      const length = Math.hypot(nx, ny, nz) || 1;
      const lift = model.priority[face]! * PRIORITY_LIFT;
      const texture = model.texture[face]!;
      const uv = textured && texture !== NO_TEXTURE && layer !== 'glow' ? textureCoordinates(model, face) : null;
      const opacity = model.opacity[face]! / OPAQUE;
      linearOf(model.colour[face]!, colour);
      const { r, g, b } = colour;
      for (let corner = 0; corner < 3; corner++) {
        const vertex = corner === 0 ? model.a[face]! : corner === 1 ? model.b[face]! : model.c[face]!;
        const at = slot * 3 + corner;
        const to = at * 3;
        source[at] = vertex;
        position[to] = model.x[vertex]! / UNITS_PER_TILE;
        position[to + 1] = model.y[vertex]! / UNITS_PER_TILE;
        position[to + 2] = model.z[vertex]! / UNITS_PER_TILE;
        if (lift !== 0) {
          const along = face * 9 + corner * 3;
          position[to] = model.x[vertex]! / UNITS_PER_TILE + direction[along]! * lift;
          position[to + 1] = model.y[vertex]! / UNITS_PER_TILE + direction[along + 1]! * lift;
          position[to + 2] = model.z[vertex]! / UNITS_PER_TILE + direction[along + 2]! * lift;
        }
        const leaning = vertex * 3;
        const smooth = !flat && (vertexNormal[leaning] !== 0 || vertexNormal[leaning + 1] !== 0 || vertexNormal[leaning + 2] !== 0);
        normal[to] = smooth ? vertexNormal[leaning]! : nx / length;
        normal[to + 1] = smooth ? vertexNormal[leaning + 1]! : ny / length;
        normal[to + 2] = smooth ? vertexNormal[leaning + 2]! : nz / length;
        const ink = at * channels;
        colours[ink] = r;
        colours[ink + 1] = g;
        colours[ink + 2] = b;
        if (channels === 4) colours[ink + 3] = opacity;
        if (!texel) continue;
        if (uv) {
          texel[to] = uv[corner * 2]!;
          texel[to + 1] = uv[corner * 2 + 1]!;
        }
        texel[to + 2] = uv ? texture : NO_LAYER;
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position.slice(), 3));
    geometry.setAttribute('normal', new BufferAttribute(normal.slice(), 3));
    geometry.setAttribute('color', new BufferAttribute(colours, channels));
    if (texel) geometry.setAttribute('lowpolyTexel', new BufferAttribute(texel, 3));
    if (beats) geometry.setAttribute('neon', new BufferAttribute(beats, 1));
    return { geometry, source, restPosition: position, restNormal: normal };
  };
  return { solid: build('solid'), glow: build('glow'), glass: build('glass'), triangles: faces };
}

const FRONT_SHARE = 0.2;
const SIDE_SHARE = 0.3;
const GROUND_REACH = 0.5;
const GROUND_DARKNESS = 0.24;

export function standingShade(rise: number, front: number, above: number): number {
  const lateral = Math.sqrt(Math.max(0, 1 - rise * rise)) * SIDE_SHARE + front * FRONT_SHARE;
  const low = rise > 0.6 ? 0 : 1 - Math.min(1, Math.max(0, above) / GROUND_REACH);
  return Math.max(FORM_FLOOR, FORM_AMBIENT + FORM_CONTRAST * (rise * FORM_LIGHT.y + lateral)) ** DISPLAY_GAMMA * (1 - low * GROUND_DARKNESS);
}

export function bakeStandingShade(mesh: ModelMesh): void {
  for (const part of [mesh.solid, mesh.glass]) {
    if (!part) continue;
    const { array, itemSize, count } = part.geometry.getAttribute('color') as BufferAttribute;
    const { restNormal, restPosition } = part;
    for (let index = 0, at = 0, ink = 0; index < count; index++, at += 3, ink += itemSize) {
      const shade = standingShade(restNormal[at + 1]!, restNormal[at + 2]!, restPosition[at + 1]!);
      array[ink]! *= shade;
      array[ink + 1]! *= shade;
      array[ink + 2]! *= shade;
    }
  }
}

const point = new Vector3();

export function bakeFormShade(mesh: ModelMesh, model: ModelData, poses: readonly (Matrix4 | null | undefined)[] = []): void {
  const turns = poses.map((pose) => (pose ? new Matrix3().getNormalMatrix(pose) : null));
  for (const part of [mesh.solid, mesh.glass]) {
    if (!part) continue;
    const colour = part.geometry.getAttribute('color') as BufferAttribute;
    const { array, itemSize } = colour;
    const { source, restNormal } = part;
    for (let index = 0, ink = 0; index < source.length; index++, ink += itemSize) {
      point.fromArray(restNormal, index * 3);
      const turn = turns[model.group[source[index]!]!];
      if (turn) point.applyMatrix3(turn).normalize();
      const shade = formShadeOf(point.x, point.y, point.z);
      array[ink]! *= shade;
      array[ink + 1]! *= shade;
      array[ink + 2]! *= shade;
    }
    colour.needsUpdate = true;
  }
}
