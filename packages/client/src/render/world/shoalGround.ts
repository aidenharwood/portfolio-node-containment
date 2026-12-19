import type { TileKindId } from '@containment/shared';
import type { VoxelCanvas } from '../voxel/denseVolume.ts';
import { jitter, mix, noise3 } from '../voxel/palette.ts';
import { TILE_RESOLUTION as R } from './worldScale.ts';

const brass = 0xe5a54c, blue = 0x215765, ivory = 0xffe6ab;

// Cut the eight points in pairs of asymmetric triangles, like inlaid marquetry.
function sundial(x: number, z: number, stone: number): number {
  const r = Math.hypot(x,z);
  if (r > 37) return stone;
  if (r < 4 || Math.abs(r - 32) < 1 || r > 35) return brass;
  const angle = Math.atan2(z,x);
  if (r > 31) return Math.cos(angle * 32) > 0.75 ? ivory : blue;
  const segment = Math.round(angle * 4 / Math.PI);
  const a = angle - segment * Math.PI / 4;
  const width = 7 * (1 - r / (segment % 2 === 0 ? 30 : 19));
  if (Math.abs(r * Math.sin(a)) < width) return a < 0 ? brass : blue;
  if (Math.abs(r - 14) < 0.65 || Math.abs(r - 28) < 0.55) return 0x538884;
  return stone;
}

function mosaic(x: number, z: number): number {
  const left = x < 32 * R, top = z < 47 * R;
  const dx = x + 0.5 - (left ? 23.5 : 40.5) * R;
  const dz = z + 0.5 - (top ? 43.5 : 50.5) * R;
  const r = Math.hypot(dx, dz);
  const ink = left ? top ? 0xec643d : 0xb077cc : top ? 0x3ba4dc : 0xf5ba3d;
  if (Math.abs(r-24) < 1.6 || Math.abs(r-19) < 0.8 || Math.abs(dx) + Math.abs(dz) < 9) return ink;
  if (r > 25.6 || Math.abs(dx) + Math.abs(dz) < 11) return ivory;
  if (r > 20 && Math.sin(16 * Math.atan2(dz,dx)) > 0.5) return ivory;
  return mix(blue,ink,0.28);
}

export function paintShoal(v: VoxelCanvas, kind: TileKindId, tx: number, ty: number) {
  for (let x = tx * R; x < (tx+1) * R; x++) for (let z = ty * R; z < (ty+1) * R; z++) {
    const n = noise3(x,0,z,413);
    const swell = Math.sin(x * 0.21 + z * 0.09) * Math.cos(z * 0.29 - x * 0.13);
    const grain = noise3(x >> 2, 1, z >> 2, 178);
    if (kind === 'water') {
      v.set(x,0,z, mix(0x117483,0x4ecab3,0.45 + swell * 0.22 + n * 0.08));
      continue;
    }
    v.set(x,0,z,kind === 'boards' ? 0x6c3a2c : 0x8d7660);
    let color: number;
    if (kind === 'boards') {
      const [u,w] = ty >= 31 ? [x,z] : [z,x];
      const joint = (u + 8 * ((w >> 2) % 3)) % 24;
      const board = noise3((u - joint) >> 3,0,w >> 2);
      color = w % 4 === 0 || joint === 0 ? 0x76402b : joint === 2 && w % 4 === 2 ? brass
        : mix(0xad5738,0xffbd73, board * 0.68 + 0.11 * Math.sin(u / 4 + w * 3));
    } else if (kind === 'paving') {
      const joint = (x + (z & 4)) % 8;
      const sandstone = z % 4 === 0 || joint === 0 ? 0xb39472 : mix(0xdcb57f,0xffe6b4,noise3(x-joint,3,z>>2));
      color = sundial(x-32.5*R+0.5,z-24.5*R+0.5,sandstone);
    } else if (kind === 'ceramic') {
      color = mosaic(x,z);
    } else if (kind === 'grass') {
      color = mix(0x387d54,0xb8d753,0.5 + swell * 0.3 + (grain-0.5)*0.4);
      if (n > 0.962) {
        v.set(x,2,z,0x5c983e);
        if (n > 0.987) v.set(x,3,z,grain < 0.3 ? ivory : grain < 0.6 ? 0xffb221 : 0xf25636);
      }
    } else {
      color = kind === 'gravel' ? mix(0x445465,0x838693,grain*0.72 + 0.14*swell) : mix(0xd9a564,ivory,0.58 + 0.2*swell);
      if (n > 0.988) v.set(x,2,z, n > 0.995 ? ivory : 0xba8063);
    }
    v.set(x,1,z,jitter(color,0.035,n));
  }
}
