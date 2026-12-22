import { noise3 } from '../voxel/palette.ts';

export const smoothstep = (t: number): number => t * t * (3 - 2 * t);

export const ramp = (from: number, to: number, value: number): number => smoothstep(Math.max(0, Math.min(1, (value - from) / (to - from))));

export function smoothNoise(x: number, z: number, scale: number, salt: number): number {
  const gx = Math.floor(x / scale);
  const gz = Math.floor(z / scale);
  const fx = smoothstep((x - gx * scale) / scale);
  const fz = smoothstep((z - gz * scale) / scale);
  const top = noise3(gx, 0, gz, salt) * (1 - fx) + noise3(gx + 1, 0, gz, salt) * fx;
  const bottom = noise3(gx, 0, gz + 1, salt) * (1 - fx) + noise3(gx + 1, 0, gz + 1, salt) * fx;
  return top * (1 - fz) + bottom * fz;
}
