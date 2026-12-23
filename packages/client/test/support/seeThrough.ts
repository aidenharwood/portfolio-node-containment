import { Matrix4, Vector3 } from 'three';
import { faceCountOf, OPAQUE, UNITS_PER_TILE, type ModelData } from '../../src/lowpoly/model.ts';

export type Surface = readonly Float32Array[];

export interface View {
  readonly yaw: number;
  readonly pitch: number;
}

export interface Gap {
  readonly share: number;
  readonly view: View;
}

const CORNERS = [0, 1, 2] as const;
const PIXELS = 64;
const SAME_DEPTH = 0.004;
const EYE_LEVEL = 1.2;
const YAWS = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5] as const;
const PITCHES = [10, 32, 60] as const;
const FROM_BELOW = -15;

export const VIEWS: readonly View[] = PITCHES.flatMap((pitch) => YAWS.map((yaw) => ({ yaw, pitch })));
export const VIEWS_FROM_BELOW: readonly View[] = YAWS.map((yaw) => ({ yaw, pitch: FROM_BELOW }));

export function surfaceOf(model: ModelData, place: (group: number) => Matrix4 = () => new Matrix4()): Float32Array {
  const faces = Array.from({ length: faceCountOf(model) }, (_, face) => face).filter((face) => model.opacity[face] === OPAQUE);
  const surface = new Float32Array(faces.length * 9);
  const places = new Map<number, Matrix4>();
  const point = new Vector3();
  faces.forEach((face, slot) => {
    [model.a[face]!, model.b[face]!, model.c[face]!].forEach((vertex, corner) => {
      const group = model.group[vertex]!;
      if (!places.has(group)) places.set(group, place(group));
      point.set(model.x[vertex]!, model.y[vertex]!, model.z[vertex]!).divideScalar(UNITS_PER_TILE).applyMatrix4(places.get(group)!).toArray(surface, slot * 9 + corner * 3);
    });
  });
  return surface;
}

export const aboveGround = (surface: Float32Array): Float32Array =>
  Float32Array.from(Array.from({ length: surface.length / 9 }, (_, face) => surface.subarray(face * 9, face * 9 + 9)).filter((corners) => CORNERS.some((corner) => corners[corner * 3 + 1]! > 0)).flatMap((corners) => [...corners]));

function shareSeenThrough(surface: Surface, { yaw, pitch }: View): number {
  const [turn, tilt] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180];
  const [cosTurn, sinTurn, cosTilt, sinTilt] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)];
  let [left, low, right, high] = [Infinity, Infinity, -Infinity, -Infinity];
  const flattened = surface.map((points) => {
    const seen = new Float32Array(points.length);
    for (let at = 0; at < points.length; at += 3) {
      const along = points[at]! * sinTurn + points[at + 2]! * cosTurn;
      seen[at] = points[at]! * cosTurn - points[at + 2]! * sinTurn;
      seen[at + 1] = points[at + 1]! * cosTilt - along * sinTilt;
      seen[at + 2] = along * cosTilt + points[at + 1]! * sinTilt;
      left = Math.min(left, seen[at]!);
      right = Math.max(right, seen[at]!);
      low = Math.min(low, seen[at + 1]!);
      high = Math.max(high, seen[at + 1]!);
    }
    return seen;
  });
  const scale = PIXELS / Math.max(right - left, high - low, 1e-6);
  const nearest = new Float32Array(PIXELS * PIXELS).fill(-Infinity);
  const shows = new Int8Array(PIXELS * PIXELS);
  for (const seen of flattened) {
    for (let at = 0; at < seen.length; at += 9) {
      const [ax, ay, az] = [(seen[at]! - left) * scale, (seen[at + 1]! - low) * scale, seen[at + 2]!];
      const [bx, by, bz] = [(seen[at + 3]! - left) * scale, (seen[at + 4]! - low) * scale, seen[at + 5]!];
      const [cx, cy, cz] = [(seen[at + 6]! - left) * scale, (seen[at + 7]! - low) * scale, seen[at + 8]!];
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-6) continue;
      const [fromX, toX] = [Math.max(0, Math.floor(Math.min(ax, bx, cx))), Math.min(PIXELS - 1, Math.floor(Math.max(ax, bx, cx)))];
      const [fromY, toY] = [Math.max(0, Math.floor(Math.min(ay, by, cy))), Math.min(PIXELS - 1, Math.floor(Math.max(ay, by, cy)))];
      for (let y = fromY; y <= toY; y++) {
        for (let x = fromX; x <= toX; x++) {
          const [px, py] = [x + 0.5, y + 0.5];
          const a = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area;
          const b = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area;
          const c = 1 - a - b;
          if (a < 0 || b < 0 || c < 0) continue;
          const depth = a * az + b * bz + c * cz + (area > 0 ? SAME_DEPTH : 0);
          const pixel = y * PIXELS + x;
          if (depth <= nearest[pixel]!) continue;
          nearest[pixel] = depth;
          shows[pixel] = area > 0 ? 1 : -1;
        }
      }
    }
  }
  let [covered, open] = [0, 0];
  shows.forEach((side, pixel) => {
    if (side === 0) return;
    const height = ((Math.floor(pixel / PIXELS) + 0.5) / scale + low) * cosTilt + nearest[pixel]! * sinTilt;
    if (pitch < 0 && height < EYE_LEVEL) return;
    covered++;
    if (side < 0) open++;
  });
  return covered === 0 ? 0 : open / covered;
}

export const widestGap = (surface: Surface, views: readonly View[] = VIEWS): Gap =>
  views.map((view) => ({ share: shareSeenThrough(surface, view), view })).reduce((widest, gap) => (gap.share > widest.share ? gap : widest));
