import { TILE_KINDS, type ResolvedLevel } from '@containment/shared';
import { WALL_TOP } from '../../lowpoly/wallSet.ts';
import { BufferAttribute, BufferGeometry, Color, Mesh, MeshLambertMaterial, Vector3 } from 'three';
import { extendField } from '../gpu/materialSpecs.ts';
import { receiveFieldLights } from '../surface/fieldLights.ts';
import { darken, mix, noise3 } from '../surface/tint.ts';
import { LAND } from './landPalette.ts';
import { smoothNoise } from './noise.ts';
import { CELL } from './worldScale.ts';
import { measure } from '../../lowpoly/measure.ts';

const MARGIN = 60;
const RISE_FROM = 5;
const RISE_SLOPE = 1.2;
const RISE_CAP = 26;
const TERRACE = 0.25;
const ROCK_DARKEN = 0.32;
const ROCK_TINT = 0.22;
const SIDE_SHADE = 0.82;
const CUT_RADIUS = 1.2;
const CUT_NEAR = 0.92;
const CUT_REACH = 9;
const DIAGONAL = Math.SQRT2;
const BED = -0.3;
const BED_SHADE = 0.15;
const STRATUM_ROWS = 5;

export const isEnclosedLevel = (level: ResolvedLevel): boolean => level.definition.depth < 0;

const cutUniforms = {
  rockCutFrom: { value: new Vector3() },
  rockCutTo: { value: new Vector3() },
};

const CUT_FRAGMENT = `#include <clipping_planes_fragment>
{
	vec3 rockSpan = rockCutTo - rockCutFrom;
	float rockAlong = clamp( dot( vFieldWorld - rockCutFrom, rockSpan ) / max( dot( rockSpan, rockSpan ), 1e-4 ), 0.0, 1.0 );
	if ( rockAlong < ${CUT_NEAR.toFixed(3)} && distance( vFieldWorld, rockCutTo ) < ${CUT_REACH.toFixed(1)} && distance( vFieldWorld, rockCutFrom + rockSpan * rockAlong ) < ${CUT_RADIUS.toFixed(3)} ) discard;
}`;

function createRockMaterial(): MeshLambertMaterial {
  const material = receiveFieldLights(new MeshLambertMaterial({ vertexColors: true }));
  const lit = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    lit(shader, renderer);
    Object.assign(shader.uniforms, cutUniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\nuniform vec3 rockCutFrom;\nuniform vec3 rockCutTo;')
      .replace('#include <clipping_planes_fragment>', CUT_FRAGMENT);
  };
  material.customProgramCacheKey = () => `${key}-rock-cut-${CUT_RADIUS}-${CUT_NEAR}-${CUT_REACH}`;
  return extendField(material, { cut: { from: cutUniforms.rockCutFrom, to: cutUniforms.rockCutTo, near: CUT_NEAR, reach: CUT_REACH, radius: CUT_RADIUS } });
}

export const ROCK_MATERIAL = createRockMaterial();

export function cutRockAlong(camera: Vector3, focus: Vector3): void {
  cutUniforms.rockCutFrom.value.copy(camera);
  cutUniforms.rockCutTo.value.copy(focus);
}

class Quads {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly indices: number[] = [];

  quad(corners: readonly (readonly [number, number, number])[], normal: readonly [number, number, number], color: Color): void {
    const start = this.positions.length / 3;
    for (const corner of corners) {
      this.positions.push(corner[0], corner[1], corner[2]);
      this.normals.push(normal[0], normal[1], normal[2]);
      this.colors.push(color.r, color.g, color.b);
    }
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  geometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3));
    geometry.setIndex(new BufferAttribute(this.positions.length / 3 > 65535 ? new Uint32Array(this.indices) : new Uint16Array(this.indices), 1));
    measure(geometry);
    return geometry;
  }
}

function strataAt(tx: number, vy: number, ty: number): number {
  const band = Math.floor(vy / STRATUM_ROWS + smoothNoise(tx, ty, 9, 311) * 2);
  const shade = noise3(band, Math.floor(tx / 3), Math.floor(ty / 3), 313);
  if (shade < 0.3) return LAND.rockDark;
  return shade > 0.82 ? LAND.rockLight : LAND.rock;
}

export interface EnclosingRock {
  readonly mesh: Mesh;
  topAt(x: number, z: number): number;
  dispose(): void;
}

function distancesFromRooms(level: ResolvedLevel, width: number, height: number): Float32Array {
  const { layout } = level;
  const distance = new Float32Array(width * height).fill(Infinity);
  for (let gy = 0; gy < height; gy++) {
    for (let gx = 0; gx < width; gx++) {
      const tx = gx - MARGIN;
      const ty = gy - MARGIN;
      const inside = tx >= 0 && ty >= 0 && tx < layout.width && ty < layout.height;
      if (inside && layout.tileAt({ x: tx, y: ty }) !== 'void') distance[gy * width + gx] = 0;
    }
  }
  const relax = (at: number, from: number, step: number): void => {
    const through = (distance[from] as number) + step;
    if (through < (distance[at] as number)) distance[at] = through;
  };
  for (let gy = 0; gy < height; gy++) {
    for (let gx = 0; gx < width; gx++) {
      const at = gy * width + gx;
      if (gx > 0) relax(at, at - 1, 1);
      if (gy > 0) {
        relax(at, at - width, 1);
        if (gx > 0) relax(at, at - width - 1, DIAGONAL);
        if (gx < width - 1) relax(at, at - width + 1, DIAGONAL);
      }
    }
  }
  for (let gy = height - 1; gy >= 0; gy--) {
    for (let gx = width - 1; gx >= 0; gx--) {
      const at = gy * width + gx;
      if (gx < width - 1) relax(at, at + 1, 1);
      if (gy < height - 1) {
        relax(at, at + width, 1);
        if (gx < width - 1) relax(at, at + width + 1, DIAGONAL);
        if (gx > 0) relax(at, at + width - 1, DIAGONAL);
      }
    }
  }
  return distance;
}

export function buildEnclosingRock(level: ResolvedLevel): EnclosingRock {
  const { layout } = level;
  const width = layout.width + MARGIN * 2;
  const height = layout.height + MARGIN * 2;
  const distance = distancesFromRooms(level, width, height);
  const tops = new Float32Array(width * height).fill(Number.NaN);
  for (let gy = 0; gy < height; gy++) {
    for (let gx = 0; gx < width; gx++) {
      const at = gy * width + gx;
      const away = distance[at] as number;
      if (away === 0) continue;
      const tx = gx - MARGIN;
      const ty = gy - MARGIN;
      const crest = Math.floor(smoothNoise(tx, ty, 5, 301) * 3) * CELL;
      const swell = 0.6 + 0.8 * smoothNoise(tx, ty, 11, 307);
      const rise = Math.min(RISE_CAP, Math.max(0, away - RISE_FROM) * RISE_SLOPE * swell);
      tops[at] = WALL_TOP + crest + Math.round(rise / TERRACE) * TERRACE;
    }
  }
  const tint = new Color(level.ambience.tint).getHex();
  const shade = new Color();
  const colorOf = (tx: number, vy: number, ty: number, side: boolean): Color => {
    const base = strataAt(tx, vy, ty);
    shade.setHex(mix(darken(base, ROCK_DARKEN), tint, ROCK_TINT));
    return side ? shade.multiplyScalar(SIDE_SHADE) : shade;
  };
  const quads = new Quads();
  const neighbours = [
    [1, 0, [1, 0, 0]],
    [-1, 0, [-1, 0, 0]],
    [0, 1, [0, 0, 1]],
    [0, -1, [0, 0, -1]],
  ] as const;
  for (let gy = 0; gy < height; gy++) {
    for (let gx = 0; gx < width; gx++) {
      const top = tops[gy * width + gx] as number;
      if (Number.isNaN(top)) continue;
      const tx = gx - MARGIN;
      const ty = gy - MARGIN;
      const west = tx - 0.5;
      const east = tx + 0.5;
      const north = ty - 0.5;
      const south = ty + 0.5;
      quads.quad([[west, top, north], [west, top, south], [east, top, south], [east, top, north]], [0, 1, 0], colorOf(tx, Math.round(top / CELL), ty, false));
      for (const [dx, dy, normal] of neighbours) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const beside = tops[ny * width + nx] as number;
        let bottom = beside;
        if (Number.isNaN(beside)) {
          const kind = layout.tileAt({ x: tx + dx, y: ty + dy });
          if (!TILE_KINDS[kind].walkable) continue;
          bottom = 0;
        }
        if (bottom >= top) continue;
        const ax = dx === 0 ? (dy > 0 ? east : west) : dx > 0 ? east : west;
        const bx = dx === 0 ? (dy > 0 ? west : east) : ax;
        const az = dy === 0 ? (dx > 0 ? north : south) : dy > 0 ? south : north;
        const bz = dy === 0 ? (dx > 0 ? south : north) : az;
        quads.quad([[ax, bottom, az], [ax, top, az], [bx, top, bz], [bx, bottom, bz]], normal, colorOf(tx, Math.round((top + bottom) / 2 / CELL), ty, true));
      }
    }
  }
  const floor = colorOf(0, 0, 0, true).multiplyScalar(BED_SHADE);
  const [left, right, near, far] = [-MARGIN - 0.5, layout.width + MARGIN - 0.5, -MARGIN - 0.5, layout.height + MARGIN - 0.5];
  quads.quad([[left, BED, near], [left, BED, far], [right, BED, far], [right, BED, near]], [0, 1, 0], floor);
  const mesh = new Mesh(quads.geometry(), ROCK_MATERIAL);
  mesh.name = 'enclosingRock';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  const topAt = (x: number, z: number): number => {
    const gx = Math.round(x) + MARGIN;
    const gy = Math.round(z) + MARGIN;
    if (gx < 0 || gy < 0 || gx >= width || gy >= height) return WALL_TOP + RISE_CAP;
    const top = tops[gy * width + gx] as number;
    return Number.isNaN(top) ? 0 : top;
  };
  return {
    mesh,
    topAt,
    dispose: () => {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    },
  };
}
