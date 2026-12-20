import { FILL_STEPS } from './microAssets.ts';
import { hash3, valueNoise3 } from './noise.ts';
import { COVER_EMPTY, COVER_FULL, COVER_MIXED, type MaterialName, type Paint, type Shape } from './shapes.ts';

export const GROUND_MATERIALS = ['grass', 'meadow', 'sand', 'rock', 'soil'] as const satisfies readonly MaterialName[];
export type GroundMaterial = (typeof GROUND_MATERIALS)[number];

export interface CapCorners {
  readonly heights: readonly [number, number, number, number];
  readonly materials: readonly [GroundMaterial, GroundMaterial, GroundMaterial, GroundMaterial];
}

export const GROUND_COLOURS: Readonly<Record<MaterialName, readonly [number, number, number]>> = {
  grass: [84, 138, 50],
  meadow: [150, 158, 72],
  sand: [190, 172, 130],
  rock: [124, 119, 110],
  soil: [118, 86, 58],
  moss: [92, 122, 58],
  bark: [96, 70, 50],
  leaf: [70, 128, 50],
  stone: [178, 172, 158],
  petal: [220, 80, 70],
};

const GRASS_DEPTH = 0.3;
const EMPTY_FILL = 0.5 / FILL_STEPS;
const SAND_DEPTH = 1.6;

export function capKey(corners: CapCorners): string {
  return corners.heights.join(',') + '|' + corners.materials.map((material) => GROUND_MATERIALS.indexOf(material)).join('');
}

export function capShape(corners: CapCorners, blockSize: number, voxel: number): Shape {
  const [h00, h10, h01, h11] = corners.heights;
  const heightAt = (x: number, z: number) => {
    const u = x / blockSize;
    const v = z / blockSize;
    return h00 * (1 - u) * (1 - v) + h10 * u * (1 - v) + h01 * (1 - u) * v + h11 * u * v;
  };
  const single = corners.materials.every((material) => material === corners.materials[0]);
  const surfaceMaterial = (x: number, y: number, z: number): GroundMaterial => {
    if (single) return corners.materials[0];
    const u = x / blockSize;
    const v = z / blockSize;
    const weights = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
    let pick = Math.min(0.999, Math.max(0, (valueNoise3(x * 1.7, y * 1.7, z * 1.7, 909) - 0.5) * 1.6 + 0.5 + (hash3(Math.floor(x * 8), Math.floor(y * 8), Math.floor(z * 8), 910) - 0.5) * 0.25));
    for (let corner = 0; corner < 4; corner++) {
      pick -= weights[corner]!;
      if (pick <= 0) return corners.materials[corner]!;
    }
    return corners.materials[3];
  };
  const layered = (material: GroundMaterial, depth: number): GroundMaterial => {
    if ((material === 'grass' || material === 'meadow') && depth > GRASS_DEPTH) return 'soil';
    if (material === 'sand' && depth > SAND_DEPTH) return 'soil';
    return material;
  };
  return {
    cover(x, y, z, size) {
      if (y + voxel * EMPTY_FILL >= Math.max(heightAt(x, z), heightAt(x + size, z), heightAt(x, z + size), heightAt(x + size, z + size))) return COVER_EMPTY;
      const near = x - voxel / 2;
      const far = x + size + voxel / 2;
      const front = z - voxel / 2;
      const back = z + size + voxel / 2;
      const buried = Math.min(heightAt(near, front), heightAt(far, front), heightAt(near, back), heightAt(far, back));
      if (y + size + voxel * 1.25 <= buried) return COVER_FULL;
      return COVER_MIXED;
    },
    surface(x, y, z, size, out) {
      const ground = heightAt(x, z);
      const fill = (ground - y) / size + 0.5;
      if (fill <= EMPTY_FILL) return false;
      out.fill = Math.min(1, fill);
      out.variant = Math.floor(hash3(Math.floor(x * 8), Math.floor(y * 8), Math.floor(z * 8), 404) * 3);
      const u = x / blockSize;
      const v = z / blockSize;
      const slopeX = ((h10 - h00) * (1 - v) + (h11 - h01) * v) / blockSize;
      const slopeZ = ((h01 - h00) * (1 - u) + (h11 - h10) * u) / blockSize;
      const length = Math.hypot(quantized(slopeX), 1, quantized(slopeZ));
      out.nx = -quantized(slopeX) / length;
      out.ny = 1 / length;
      out.nz = -quantized(slopeZ) / length;
      out.ao = ground - y > size * 1.5 ? 0.7 : 1;
      paintGround(out, layered(surfaceMaterial(x, y, z), ground - y), x, y, z);
      return true;
    },
    interior(_x, _y, _z, _size, out) {
      out.nx = 0;
      out.ny = 1;
      out.nz = 0;
      out.ao = 0.5;
      out.material = 'soil';
      [out.r, out.g, out.b] = GROUND_COLOURS.soil;
    },
  };
}

function quantized(slope: number): number {
  return Math.round(slope * 16) / 16;
}

function paintGround(out: Paint, material: GroundMaterial, x: number, y: number, z: number): void {
  const [r, g, b] = GROUND_COLOURS[material];
  const grain = Math.floor(hash3(Math.floor(x * 8), Math.floor(y * 8), Math.floor(z * 8), 17) * 4) / 3;
  const tone = 0.88 + grain * 0.24;
  const warm = material === 'grass' || material === 'meadow' ? (Math.floor(hash3(Math.floor(x * 2), 0, Math.floor(z * 2), 5) * 3) - 1) * 0.08 : 0;
  out.material = material;
  out.r = r * tone * (1 + warm);
  out.g = g * tone;
  out.b = b * tone * (1 - warm);
}
