import { Color } from 'three';
import { linearOf } from '../colour.ts';
import { FACE_GLOW, OPAQUE, UNITS_PER_TILE, type ModelData } from '../model.ts';
import type { Prop } from './kit.ts';

type Triple = readonly [number, number, number];

export interface PropOutline {
  readonly min: Triple;
  readonly max: Triple;
  readonly split: number;
  readonly crown: Color;
  readonly trunk: Color;
}

export interface PropGlow {
  readonly centre: Triple;
  readonly color: number;
  readonly size: number;
}

export const GLOW_MIN_AREA = 0.047;
const GLOW_DIM = 0.6;
const CROWN_SHARE = 0.4;
const LAYERS = 24;

interface Face {
  readonly corners: readonly [Triple, Triple, Triple];
  readonly area: number;
  readonly colour: Color;
  readonly glow: boolean;
  readonly opaque: boolean;
}

function facesOf(model: ModelData, [dx, dy, dz]: Triple = [0, 0, 0]): Face[] {
  const point = (index: number): Triple => [model.x[index]! / UNITS_PER_TILE + dx, model.y[index]! / UNITS_PER_TILE + dy, model.z[index]! / UNITS_PER_TILE + dz];
  return Array.from(model.a, (first, face) => {
    const corners = [point(first), point(model.b[face]!), point(model.c[face]!)] as const;
    const [p, q, r] = corners;
    const [u, v] = [[q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]] as const;
    const area = Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2;
    return { corners, area, colour: linearOf(model.colour[face]!), glow: (model.flags[face]! & FACE_GLOW) !== 0, opaque: model.opacity[face] === OPAQUE };
  });
}

function boundsOf(points: readonly Triple[]): { readonly min: Triple; readonly max: Triple } {
  const [min, max] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]] as [[number, number, number], [number, number, number]];
  for (const point of points) for (const axis of [0, 1, 2] as const) {
    min[axis] = Math.min(min[axis], point[axis]);
    max[axis] = Math.max(max[axis], point[axis]);
  }
  return { min, max };
}

export const propHeight = ({ base }: Prop): number => [base.a, base.b, base.c].reduce((top, corners) => corners.reduce((high, corner) => Math.max(high, base.y[corner]!), top), 0) / UNITS_PER_TILE;

function average(faces: readonly Face[]): Color | null {
  const sum = new Color(0, 0, 0);
  let area = 0;
  for (const face of faces) {
    const weight = face.area * (face.glow ? GLOW_DIM : 1);
    sum.r += face.colour.r * weight;
    sum.g += face.colour.g * weight;
    sum.b += face.colour.b * weight;
    area += face.area;
  }
  return area > 0 ? sum.multiplyScalar(1 / area) : null;
}

function crownStart(faces: readonly Face[], height: number): number {
  const spread = Array.from({ length: LAYERS }, (_, layer) => {
    const [low, high] = [(layer / LAYERS) * height, ((layer + 1) / LAYERS) * height];
    const across = faces.filter(({ corners }) => Math.min(...corners.map(([, y]) => y)) < high && Math.max(...corners.map(([, y]) => y)) > low);
    if (across.length === 0) return 0;
    const { min, max } = boundsOf(across.flatMap(({ corners }) => corners));
    return (max[0] - min[0]) * (max[2] - min[2]);
  });
  const widest = Math.max(...spread);
  return Math.max(0, spread.findIndex((area) => area >= widest * CROWN_SHARE)) / LAYERS;
}

export function outlineOf({ base }: Prop, trunked: boolean): PropOutline | null {
  const faces = facesOf(base).filter(({ opaque, area }) => opaque && area > 0);
  if (faces.length === 0) return null;
  const { min, max } = boundsOf(faces.flatMap(({ corners }) => corners));
  const split = trunked ? crownStart(faces, max[1]) : 0;
  const level = split * max[1];
  const above = ({ corners }: Face): boolean => (corners[0][1] + corners[1][1] + corners[2][1]) / 3 >= level;
  const crown = average(faces.filter(above)) ?? average(faces)!;
  return { min, max, split, crown, trunk: average(faces.filter((face) => !above(face))) ?? crown };
}

export function propGlow({ base, parts }: Prop): PropGlow | null {
  const lit = [...facesOf(base), ...parts.flatMap(({ model, at }) => facesOf(model, at))].filter(({ glow, area }) => glow && area > 0);
  if (lit.reduce((total, { area }) => total + area, 0) < GLOW_MIN_AREA) return null;
  const { min, max } = boundsOf(lit.flatMap(({ corners }) => corners));
  const colour = average(lit)!;
  return {
    centre: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2],
    color: colour.multiplyScalar(1 / Math.max(colour.r, colour.g, colour.b, 0.001)).getHex(),
    size: Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]),
  };
}
