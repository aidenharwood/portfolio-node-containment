export const VOXEL_EMPTY = 0;
export const VOXEL_SOLID = 1;
export const VOXEL_EMISSIVE = 2;
export const VOXEL_GLASS = 3;

export type VoxelKind = typeof VOXEL_SOLID | typeof VOXEL_EMISSIVE | typeof VOXEL_GLASS;

export interface VoxelSource {
  kindAt(x: number, y: number, z: number): number;
  colorAt(x: number, y: number, z: number): number;
}

export interface VoxelGrid {
  readonly kinds: Uint8Array;
  readonly colors: Uint32Array;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly originX: number;
  readonly originZ: number;
  readonly ceiling?: Int16Array;
}

export interface VoxelBounds {
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
}

export const occludes = (kind: number): boolean => kind === VOXEL_SOLID || kind === VOXEL_EMISSIVE;

export type KindReader = (x: number, y: number, z: number) => number;

export function gridReaders(grid: VoxelGrid): { readonly kindAt: KindReader; readonly colorAt: KindReader } {
  const { kinds, colors, width, height, depth, originX, originZ, ceiling } = grid;
  const indexOf = (x: number, y: number, z: number): number => {
    const lx = x - originX;
    const lz = z - originZ;
    if (lx < 0 || y < 0 || lz < 0 || lx >= width || y >= height || lz >= depth) return -1;
    if (ceiling && y >= (ceiling[lz * width + lx] as number)) return -1;
    return (y * depth + lz) * width + lx;
  };
  return {
    kindAt: (x, y, z) => {
      const index = indexOf(x, y, z);
      return index < 0 ? VOXEL_EMPTY : (kinds[index] as number);
    },
    colorAt: (x, y, z) => {
      const index = indexOf(x, y, z);
      return index < 0 ? 0 : (colors[index] as number);
    },
  };
}
