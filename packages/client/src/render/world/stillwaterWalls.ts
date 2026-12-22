import type { VoxelCanvas } from '../voxel/denseVolume.ts';
import { VOXEL_EMISSIVE } from '../voxel/voxelKinds.ts';
import { zoneAccent } from './cityGround.ts';
import { TILE_RESOLUTION as R } from './worldScale.ts';

const INK = 0x111626;
const EDGE = 0x637389;

export function paintStillwaterWall(volume: VoxelCanvas, tx: number, ty: number, clinic = false): void {
  const accent = zoneAccent(clinic, tx, ty);
  for (let x = tx * R; x < (tx + 1) * R; x++) {
    for (let z = ty * R; z < (ty + 1) * R; z++) {
      const joint = x % 8 === 0 || z % 8 === 0;
      for (let y = 1; y <= 17; y++) {
        const lamp = y === 14 && x % 16 < 11 && z % 16 < 11;
        volume.set(x, y, z, lamp || y === 6 || y === 7 ? accent : y < 5 || y === 15 || joint ? INK : y === 17 ? EDGE : 0x41536a, lamp ? VOXEL_EMISSIVE : undefined);
      }
    }
  }
}
