import { Group, Vector3 } from 'three';
import { darken, jitter, lighten, noise3 } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE, VOXEL_GLASS, VOXEL_SOLID, type VoxelKind } from '../voxel/voxelKinds.ts';
import { ACTOR_OPTIONS, createVoxelObject } from '../voxel/voxelMaterials.ts';
import type { VoxelMeshes } from '../voxel/voxelMesher.ts';
import { VoxelModel, type Paint } from '../voxel/voxelModel.ts';
import { CHARACTER_VOXEL_SIZE } from '../world/worldScale.ts';
import { swingCurve, type EntityPose, type EntityRig } from './entityRig.ts';

type Gait = 'scurry' | 'hop' | 'trot' | 'hover' | 'drift' | 'loom';

interface CreatureLook {
  readonly build: () => VoxelModel;
  readonly gait: Gait;
  readonly scale?: number;
  readonly muzzle?: readonly [number, number, number];
  readonly accent?: number;
  readonly spin?: boolean;
}

const GAIT_CADENCE: Readonly<Record<Gait, number>> = { scurry: 2.2, trot: 1.4, hop: 1, loom: 0.5, hover: 1, drift: 1 };

const AIRBORNE: ReadonlySet<Gait> = new Set(['hover', 'drift']);

const SPIRITS: ReadonlySet<string> = new Set(['lamplighter', 'tideWraith', 'vaultEcho', 'crateWisp']);

type StrikeKey = readonly [number, number, 'in' | 'out' | 'hold'];

const STRIKE: readonly StrikeKey[] = [[0, 0, 'out'], [0.35, -0.25, 'out'], [0.45, 1, 'in'], [0.6, 1, 'hold'], [1, 0, 'out']];

export function creatureStrike(progress: number | null): number {
  if (progress === null) return 0;
  const t = Math.min(1, Math.max(0, progress));
  let index = 0;
  while (index < STRIKE.length - 2 && t > STRIKE[index + 1]![0]) index++;
  const [startAt, from] = STRIKE[index]!;
  const [endAt, to, ease] = STRIKE[index + 1]!;
  const raw = endAt > startAt ? (t - startAt) / (endAt - startAt) : 1;
  const shaped = ease === 'in' ? raw ** 3 : ease === 'out' ? 1 - (1 - raw) ** 3 : raw;
  return from + (to - from) * shaped;
}

const fur = (color: number, salt: number): Paint => (x, y, z) => jitter(color, 0.07, noise3(x, y, z, salt));

const mod = (value: number, by: number): number => ((value % by) + by) % by;

const trainingDrone = (): VoxelModel => {
  const shell = 0xe5e6db;
  const carbon = 0x1d2534;
  const beacon = 0x11aee8;
  const model = new VoxelModel().fill(-4, 8, -4, 3, 14, 3, (x, y, z) => (noise3(x, y, z, 3) > 0.9 ? darken(shell, 0.25) : jitter(shell, 0.02, noise3(x, y, z, 2))));
  model.paintExisting(-4, 14, -4, 3, 14, 3, (x, _y, z) => {
    const ring = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5));
    return ring > 3 ? 0xe86a1c : ring > 2 ? 0xd8d6cc : ring > 1 ? 0xe86a1c : 0xd8322a;
  });
  model.paintExisting(-4, 8, -4, 3, 9, 3, carbon);
  model.fill(-4, 11, 4, 3, 13, 4, carbon).fill(-2, 10, 5, 1, 13, 5, 0x384964);
  model.fill(-1, 11, 6, 0, 12, 6, beacon, VOXEL_EMISSIVE);
  for (const x of [-3, 2]) {
    model.set(x, 12, 4, 0xff8722, VOXEL_EMISSIVE);
    model.fill(x, 6, -2, x, 8, 2, carbon).fill(x, 6, -3, x, 6, 3, 0x697b85);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx > 0 ? 3 : -4;
    const cz = sz > 0 ? 3 : -4;
    const tx = cx + 2 * sx;
    const tz = cz + 2 * sz;
    model.set(cx + sx, 13, cz, 0x2a2e31).set(cx + sx, 13, cz + sz, 0x2a2e31).set(tx, 13, cz + sz, 0x2a2e31).set(tx, 13, tz, 0x2a2e31);
    model.fill(tx - 1, 14, tz - 1, tx + 1, 14, tz + 1, 0x9aa4ac, VOXEL_GLASS).set(tx, 14, tz, carbon);
    model.fill(tx - 2, 14, tz - 2, tx + 2, 14, tz + 2, (x, _y, z) => Math.hypot(x - tx, z - tz) >= 2 ? carbon : null);
    model.fill(tx - 1, 14, tz + sz * 2, tx + 1, 14, tz + sz * 2, beacon, VOXEL_EMISSIVE);
  }
  model.fill(-2, 6, -2, 1, 7, 1, 0x2a2e31);
  return model;
};

const crateWisp = (): VoxelModel => {
  const glow = 0x6ddb38;
  const model = new VoxelModel();
  for (let x = -3; x <= 3; x++) for (let y = 6; y <= 13; y++) for (let z = -3; z <= 3; z++) {
    if (Math.hypot(x, (y - 9.5) * 0.9, z) <= 3.4 - noise3(x, y, z, 5) * 0.8) model.set(x, y, z, jitter(glow, 0.12, noise3(x, y, z, 6)), VOXEL_EMISSIVE);
  }
  model.fill(-2, 8, -1, 1, 12, 2, (x, y, z) => jitter(glow, 0.12, noise3(x, y, z, 6)), VOXEL_EMISSIVE);
  model.fill(-3, 13, -1, 0, 13, 1, 0x23304c).fill(-1, 14, -1, 2, 14, 1, 0x29344a);
  for (const side of [-1, 1]) {
    const x = side * 3;
    model.fill(x, 8, -1, x, 11, 1, 0x403568).fill(x, 12, 0, x, 14, 0, 0xa038f3, VOXEL_EMISSIVE);
    model.fill(x, 7, 0, x, 7, 1, 0x27334c).set(x, 6, 0, glow, VOXEL_EMISSIVE);
  }
  model.fill(-1, 10, 3, -1, 11, 3, 0x1a2a10).fill(1, 10, 3, 1, 11, 3, 0x1a2a10).fill(0, 10, 3, 0, 11, 3, glow, VOXEL_EMISSIVE);
  return model;
};

const canalRat = (): VoxelModel => {
  const hide = 0x6e5a4a;
  const pink = 0xd89a9a;
  const model = new VoxelModel().fill(-2, 1, -4, 1, 4, 3, fur(hide, 3)).fill(-1, 5, -2, 0, 5, 1, fur(hide, 3));
  model.fill(-2, 1, 4, 1, 3, 5, fur(lighten(hide, 0.1), 4)).fill(-1, 1, 6, 0, 2, 7, fur(lighten(hide, 0.2), 4)).fill(-1, 2, 8, 0, 2, 8, pink);
  model.set(-2, 3, 5, 0xff4f4f, VOXEL_EMISSIVE).set(1, 3, 5, 0xff4f4f, VOXEL_EMISSIVE);
  model.fill(-2, 4, 4, -2, 5, 4, pink).fill(1, 4, 4, 1, 5, 4, pink);
  model.fill(-1, 2, -6, 0, 2, -5, pink).fill(0, 1, -7, 0, 2, -7, pink).fill(0, 1, -9, 0, 1, -8, pink);
  for (const x of [-2, 1]) for (const z of [-3, 2]) model.fill(x, 0, z, x, 0, z + 1, darken(hide, 0.3));
  return model;
};

const pigeon = (): VoxelModel => {
  const grey = 0x7a7f8a;
  const model = new VoxelModel().fill(-2, 2, -3, 1, 6, 2, fur(grey, 7)).fill(-1, 6, 1, 0, 9, 3, fur(lighten(grey, 0.1), 8));
  model.paintExisting(-1, 6, 1, 0, 7, 3, (_x, y, z) => ((y + z) % 2 === 0 ? 0x4a8a6a : 0x7a4a8a));
  model.paintExisting(-1, 8, 1, 0, 9, 3, darken(grey, 0.25));
  model.paintExisting(-2, 6, -2, 1, 6, -2, 0x2a2a30).paintExisting(-2, 6, 0, 1, 6, 0, 0x2a2a30);
  model.set(-2, 8, 2, 0xff8a3a).set(1, 8, 2, 0xff8a3a);
  model.fill(-1, 7, 4, 0, 7, 4, 0x6a5a5a).fill(-1, 8, 4, 0, 8, 4, 0xe8e0d8);
  model.fill(-3, 3, -3, -3, 5, 1, darken(grey, 0.2)).fill(2, 3, -3, 2, 5, 1, darken(grey, 0.2));
  model.paintExisting(-3, 5, -3, -3, 5, 1, lighten(grey, 0.15)).paintExisting(2, 5, -3, 2, 5, 1, lighten(grey, 0.15));
  model.fill(-2, 4, -5, 1, 4, -4, darken(grey, 0.15)).fill(-2, 4, -6, 1, 4, -6, darken(grey, 0.5));
  model.fill(-2, 0, 0, -2, 1, 0, 0xd85a5a).fill(1, 0, 0, 1, 1, 0, 0xd85a5a).set(-2, 0, 1, 0xd85a5a).set(1, 0, 1, 0xd85a5a);
  return model;
};

const canine = (model: VoxelModel, coat: Paint, muzzle: Paint, dark: number, kind: VoxelKind, eyes: number, eyeKind: VoxelKind): VoxelModel => {
  model.fill(-3, 5, -7, 2, 10, 5, coat, kind).fill(-2, 9, 6, 1, 13, 9, coat, kind).fill(-1, 9, 10, 0, 11, 12, muzzle, kind);
  model.fill(-1, 11, 13, 0, 11, 13, 0x1a1a1a);
  model.set(-2, 12, 9, eyes, eyeKind).set(1, 12, 9, eyes, eyeKind);
  model.fill(-2, 14, 7, -2, 15, 8, dark, kind).fill(2, 11, 7, 2, 13, 8, dark, kind);
  model.fill(-1, 10, -9, 0, 11, -8, coat, kind).fill(-1, 11, -10, 0, 13, -10, coat, kind);
  for (const x of [-3, 1]) for (const z of [-6, 4]) model.fill(x, 0, z, x + 1, 4, z + 1, dark, kind);
  return model;
};

const strayDog = (): VoxelModel => {
  const coat = 0x8a6a42;
  const model = canine(new VoxelModel(), fur(coat, 11), fur(lighten(coat, 0.15), 13), darken(coat, 0.3), VOXEL_SOLID, 0x1a1a1a, VOXEL_SOLID);
  model.paintExisting(-1, 9, 10, 0, 9, 12, darken(coat, 0.4));
  model.paintExisting(-3, 10, -6, 2, 10, 3, (x, y, z) => (noise3(x, y, z, 16) > 0.4 ? darken(coat, 0.25) : null));
  model.paintExisting(-3, 5, -7, 2, 10, 5, (x, y, z) => (noise3(x, y, z, 17) > 0.85 ? lighten(coat, 0.2) : null));
  model.paintExisting(-2, 9, 6, 1, 10, 6, 0xc84a4a);
  return model;
};

const gutterMite = (): VoxelModel => {
  const shell = 0x52683a;
  const glow = 0x6ddb38;
  const model = new VoxelModel().fill(-3, 1, -3, 2, 4, 3, fur(shell, 21)).fill(-2, 5, -2, 1, 5, 2, fur(lighten(shell, 0.15), 22));
  const leg = darken(shell, 0.35);
  for (const z of [-2, 0, 2]) {
    model.fill(-4, 2, z, -4, 3, z, leg).set(-5, 3, z, leg).fill(-6, 0, z, -6, 3, z, leg);
    model.fill(3, 2, z, 3, 3, z, leg).set(4, 3, z, leg).fill(5, 0, z, 5, 3, z, leg);
  }
  model.set(-2, 3, 4, glow, VOXEL_EMISSIVE).set(1, 3, 4, glow, VOXEL_EMISSIVE).fill(-1, 1, 4, 0, 2, 4, 0x1a2010);
  model.set(-2, 5, -1, glow, VOXEL_EMISSIVE).set(0, 5, 1, glow, VOXEL_EMISSIVE).set(1, 5, -2, glow, VOXEL_EMISSIVE);
  model.paintExisting(-2, 2, -3, 1, 3, -3, glow, VOXEL_EMISSIVE);
  return model;
};

const siltEel = (): VoxelModel => {
  const skin = 0x2e403c;
  const model = new VoxelModel();
  for (let z = -10; z <= 9; z++) {
    const xc = Math.round(Math.sin(z * 0.45) * 2);
    if (z < -6) model.fill(xc - 1, 0, z, xc, 1, z, fur(skin, 23));
    else model.fill(xc - 2, 0, z, xc + 1, 2, z, fur(skin, 23));
    model.paintExisting(xc - 2, 0, z, xc + 1, 0, z, 0x4a5a4a);
    if (z >= -6 && z <= 5) model.fill(xc - 1, 3, z, xc, 3, z, 0x3a6a5a);
  }
  model.fill(-4, 0, 10, -1, 3, 12, fur(lighten(skin, 0.1), 24)).paintExisting(-3, 1, 12, -2, 1, 12, 0xd87a7a);
  model.set(-4, 3, 11, 0xffd23f, VOXEL_EMISSIVE).set(-1, 3, 11, 0xffd23f, VOXEL_EMISSIVE);
  return model;
};

const scrapCrawler = (): VoxelModel => {
  const plate = 0x6a4a3a;
  const model = new VoxelModel().fill(-5, 3, -6, 4, 8, 5, fur(plate, 25));
  for (const [x, door, handle] of [[-5, 0x8a3a2a, -6], [4, 0x3a5a7a, 5]] as const) {
    model.paintExisting(x, 4, -4, x, 7, 3, door).paintExisting(x, 6, -3, x, 7, 0, 0x6a8a9a).set(handle, 6, 1, 0xb0b0b0);
  }
  model.paintExisting(-4, 8, -4, 3, 8, 2, 0x8a3a2a).paintExisting(-3, 8, 3, 2, 8, 4, 0x6a8a9a);
  model.fill(-3, 4, 6, 2, 7, 8, 0x3a3f44).fill(-4, 6, 9, -3, 7, 11, 0x8a5a3a).fill(2, 6, 9, 3, 7, 11, 0x8a5a3a);
  model.set(-2, 7, 9, 0xffb35a, VOXEL_EMISSIVE).set(1, 7, 9, 0xffb35a, VOXEL_EMISSIVE);
  for (const z of [-5, -1, 3]) {
    model.fill(-8, 5, z, -6, 6, z + 1, 0x4a4f54).fill(-9, 1, z, -8, 6, z + 1, 0x5d666c).fill(-9, 0, z, -8, 0, z + 1, 0x2a2a2a);
    model.fill(5, 5, z, 7, 6, z + 1, 0x4a4f54).fill(7, 1, z, 8, 6, z + 1, 0x5d666c).fill(7, 0, z, 8, 0, z + 1, 0x2a2a2a);
  }
  for (const [x, z] of [[-3, -3], [1, 0], [-2, 3]] as const) for (let y = 9; y <= 11; y++) model.set(x, y, z, y % 2 === 0 ? 0x9a9a9a : 0x4a4a4a);
  return model;
};

const rustling = (): VoxelModel => {
  const metals = [0x6a4a3a, 0x5d666c, 0x8a5a3a, 0x3a4a52, 0x9a4a22];
  const model = new VoxelModel().fill(-3, 3, -2, 2, 15, 2, fur(0x3a3f44, 26));
  for (let i = 0; i < 18; i++) {
    const x = -5 + Math.floor(noise3(i, 0, 3, 27) * 7);
    const z = -4 + Math.floor(noise3(i, 1, 3, 27) * 5);
    const y = 3 + Math.floor(noise3(i, 2, 3, 27) * 12);
    model.fill(x, y, z, x + 2 + (i % 3), y + 2, z + 2, jitter(metals[i % 5] as number, 0.08, noise3(i, 4, 3, 28)));
  }
  model.fill(-5, 5, -3, -4, 10, 2, 0x1a1a1a).paintExisting(-5, 7, -1, -4, 8, 0, 0x9a9a9a);
  model.fill(3, 12, 0, 5, 13, 1, 0x5d666c).fill(5, 4, 0, 6, 11, 1, 0x5d666c).fill(6, 3, 1, 7, 4, 1, 0x8a8a8a);
  model.fill(-3, 0, -1, -2, 3, 0, 0x3a3f44).fill(1, 0, -1, 2, 3, 0, 0x3a3f44);
  model.fill(-1, 11, 3, 0, 12, 3, 0xe8a21c, VOXEL_EMISSIVE);
  return model;
};

const lineMimic = (): VoxelModel => {
  const coat = 0x4e4a5e;
  const paint = (x: number, y: number, z: number): number => jitter(coat, 0.06, noise3(x, y, z, 29));
  const model = new VoxelModel().fill(-4, 4, -2, 3, 17, 2, paint).fill(-4, 4, -3, 3, 5, 3, paint);
  for (let y = 4; y <= 7; y++) for (let z = -3; z <= -2; z++) model.remove(-1, y, z).remove(0, y, z);
  model.fill(-6, 7, -1, -5, 17, 1, paint).fill(4, 7, -1, 5, 17, 1, paint).fill(-6, 5, 0, -6, 6, 0, 0x1a1a22).fill(5, 5, 0, 5, 6, 0, 0x1a1a22);
  model.paintExisting(-4, 17, -2, 3, 17, 2, darken(coat, 0.2));
  model.paintExisting(-1, 13, 2, 0, 17, 2, 0xd8d0b8).paintExisting(-2, 13, 2, -2, 17, 2, darken(coat, 0.35)).paintExisting(1, 13, 2, 1, 17, 2, darken(coat, 0.35));
  model.set(0, 8, 3, 0xc8a03a).set(0, 10, 3, 0xc8a03a);
  model.set(-1, 12, 3, 0xffd23f, VOXEL_EMISSIVE).set(0, 12, 3, 0xffd23f, VOXEL_EMISSIVE);
  model.fill(-3, 0, -1, -2, 3, 0, 0xc84a4a).fill(1, 0, -1, 2, 3, 0, 0x4a7ac8);
  model.paintExisting(-6, 17, -1, -5, 17, 1, darken(coat, 0.3)).paintExisting(4, 17, -1, 5, 17, 1, darken(coat, 0.3));
  model.fill(-4, 18, 0, 3, 18, 0, 0xb0b0b0).fill(0, 19, 0, 0, 20, 0, 0x8a8a8a).fill(-2, 21, 0, 0, 21, 0, 0x8a8a8a).set(-2, 20, 0, 0x8a8a8a);
  return model;
};

const scrapMagpie = (): VoxelModel => {
  const black = 0x22222e;
  const model = new VoxelModel().fill(-2, 3, -3, 1, 7, 2, fur(black, 31)).fill(-1, 7, 1, 0, 9, 3, fur(black, 32));
  model.fill(-2, 3, -1, 1, 5, 2, 0xe8e8f0).fill(-2, 7, -2, -2, 7, 0, 0xe8e8f0).fill(1, 7, -2, 1, 7, 0, 0xe8e8f0);
  model.fill(-3, 4, -3, -3, 6, 1, 0x1e2a44).fill(2, 4, -3, 2, 6, 1, 0x1e2a44);
  model.fill(-1, 5, -6, 0, 6, -4, 0x2a3a6a).fill(-1, 6, -8, 0, 6, -7, 0x2a3a6a);
  model.set(-2, 8, 2, 0xd8a03a, VOXEL_EMISSIVE).set(1, 8, 2, 0xd8a03a, VOXEL_EMISSIVE);
  model.fill(-1, 8, 4, 0, 8, 5, 0x3a3a3a).fill(0, 7, 6, 0, 8, 6, 0xe8c84a, VOXEL_EMISSIVE);
  model.fill(-2, 0, 0, -2, 2, 0, 0x2a2a2a).fill(1, 0, 0, 1, 2, 0, 0x2a2a2a);
  return model;
};

const lamplighter = (): VoxelModel => {
  const body = 0x2c3c44;
  const claw = darken(body, 0.3);
  const lamp = 0x7fe8ff;
  const core = 0xe8fbff;
  const iron = 0x2a2e31;
  const model = new VoxelModel();
  for (let y = 0; y <= 41; y++) {
    const r = y < 6 ? 6 - y * 0.5 : y < 31 ? 3.5 : y < 33 ? 2 : 3;
    const rx = Math.round(r);
    const rz = Math.round(r * 0.7);
    model.fill(-rx, y, -rz, rx - 1, y, rz - 1, (x, yy, z) => jitter(body, 0.08, noise3(x, yy, z, 33)));
  }
  for (const x of [-3, -1, 2]) model.paintExisting(x, 6 + Math.floor(noise3(x, 0, 1, 34) * 14), 1, x, 26, 1, 0x3a5a60);
  model.fill(-2, 37, 2, 1, 37, 2, lamp, VOXEL_EMISSIVE);
  model.fill(-7, 28, -1, 6, 30, 0, body);
  model.fill(-7, 20, -1, -6, 27, 0, body).fill(-7, 19, -1, -6, 20, 4, body);
  model.fill(-7, 16, 4, -7, 18, 4, claw).fill(-6, 16, 4, -6, 18, 4, claw).set(-6, 16, 5, claw);
  model.fill(5, 20, -1, 6, 27, 0, body).fill(5, 19, -1, 6, 20, 5, body);
  model.fill(3, 9, 3, 8, 15, 8, 0x9fd6e6, VOXEL_GLASS).fill(4, 10, 4, 7, 14, 7, lamp, VOXEL_EMISSIVE).fill(5, 11, 5, 6, 13, 6, core, VOXEL_EMISSIVE).fill(3, 15, 3, 8, 15, 8, lamp, VOXEL_EMISSIVE);
  for (const x of [3, 8]) for (const z of [3, 8]) model.fill(x, 9, z, x, 15, z, iron);
  model.fill(3, 8, 3, 8, 8, 8, iron).fill(4, 16, 4, 7, 16, 7, iron).fill(5, 17, 5, 6, 18, 6, iron);
  model.fill(5, 6, 5, 5, 7, 5, 0x5a8a90);
  return model;
};

const mothLantern = (): VoxelModel => {
  const model = new VoxelModel().fill(-1, 10, -3, 0, 12, 2, fur(0x29334b, 41));
  model.fill(-2, 6, -2, 1, 9, 1, 0xef298c, VOXEL_EMISSIVE).fill(-1, 5, -1, 0, 5, 0, 0x24c3ec, VOXEL_EMISSIVE);
  model.fill(-1, 10, -8, 0, 11, -4, 0xef298c, VOXEL_EMISSIVE).fill(-1, 10, -9, 0, 10, -9, 0x24c3ec, VOXEL_EMISSIVE);
  for (const side of [-1, 1]) {
    for (let x = 1; x <= 7; x++) {
      const wx = side < 0 ? -1 - x : x;
      const y = 11 + Math.floor(x / 3);
      const tip = 3 - Math.floor(x / 2);
      model.fill(wx, 11 + Math.floor((x - 1) / 3), -4 + Math.floor(x / 3), wx, y, tip, x % 3 === 0 ? 0x24c3ec : 0x58389b);
      model.set(wx, y, tip, 0x24c3ec, VOXEL_EMISSIVE);
      model.fill(wx, y, -4, wx, y, -2, 0x482c77).set(wx, y, -4, 0xef298c, VOXEL_EMISSIVE);
    }
  }
  model.paintExisting(-6, 11, -1, -5, 13, 0, 0x15192d).paintExisting(5, 11, -1, 6, 13, 0, 0x15192d);
  model.paintExisting(-6, 11, 0, -6, 13, 0, 0xef298c, VOXEL_EMISSIVE).paintExisting(6, 11, 0, 6, 13, 0, 0xef298c, VOXEL_EMISSIVE);
  model.fill(-1, 10, 3, 0, 11, 3, 0x15192d);
  for (const [x, z] of [[-1, 3], [-2, 3], [-2, 4], [-3, 4], [-3, 5], [0, 3], [1, 3], [1, 4], [2, 4], [2, 5]] as const) model.set(x, 12, z, 0x18afda);
  return model;
};

const glassHound = (): VoxelModel => {
  const bone = 0x51487f;
  const model = canine(new VoxelModel(), 0xc4eef8, 0xe0f6fb, 0x9fcad6, VOXEL_GLASS, 0xe8a21c, VOXEL_EMISSIVE);
  for (const z of [-4, -2, 0]) model.fill(-2, 7, z, 1, 9, z, bone);
  for (const x of [-2, 1]) for (const z of [-6, 4]) model.fill(x, 1, z, x, 4, z, bone);
  model.fill(-1, 10, -6, 0, 10, 4, 0x8037eb, VOXEL_EMISSIVE).fill(-1, 8, 2, 0, 9, 3, 0xe8a21c, VOXEL_EMISSIVE);
  for (const z of [-4, -1, 2, 5]) {
    const top = z < 0 ? 11 : 13;
    model.fill(-2, 10, z, 1, top, z, 0x9f96fa, VOXEL_GLASS).fill(-1, top, z, 0, top, z, 0x9a45ee, VOXEL_EMISSIVE);
  }
  for (const x of [-3, 2]) {
    model.fill(x, 7, 3, x, 10, 5, bone).fill(x, 8, 4, x, 9, 4, 0xf48414, VOXEL_EMISSIVE);
    model.fill(x, 12, 7, x, 14, 8, 0x7b5cb9, VOXEL_GLASS).set(x, 14, 8, 0x21cbf8, VOXEL_EMISSIVE);
  }
  return model;
};

const HULL_HALF_WIDTH: Readonly<Record<number, number>> = { [-6]: 5, [-5]: 6, [-4]: 7, [-3]: 8, 4: 8, 5: 7, 6: 6 };

const hullKnocker = (): VoxelModel => {
  const shell = 0x4e626c;
  const dark = 0x2a3038;
  const paint = (x: number, y: number, z: number): number => jitter(shell, 0.08, noise3(x, y, z, 43));
  const width = (z: number): number => HULL_HALF_WIDTH[z] ?? 9;
  const model = new VoxelModel();
  for (let z = -6; z <= 6; z++) {
    const w = width(z);
    model.fill(-w, 6, z, w - 1, 9, z, paint);
    if (z >= -5 && z <= 5) model.fill(-w + 1, 10, z, w - 2, 10, z, paint);
    if (z >= -4 && z <= 3) model.fill(-w + 3, 11, z, w - 4, 11, z, paint);
  }
  for (let x = -5; x <= 4; x += 2) model.set(x, 9, 7, shell);
  model.fill(-7, 5, -4, 6, 5, 4, darken(shell, 0.3));
  model.paintExisting(-8, 10, -5, 7, 10, 5, (x) => (mod(x, 3) === 0 ? 0x8a4a2a : null));
  model.paintExisting(-6, 11, -4, 5, 11, 3, (x, y, z) => (noise3(x, y, z, 44) > 0.94 ? 0xc8c0a8 : null));
  model.paintExisting(-1, 11, -4, 0, 11, 3, darken(shell, 0.25));
  for (const x of [-4, 2]) model.fill(x, 10, 5, x + 1, 12, 6, dark).fill(x, 13, 5, x + 1, 14, 6, 0xc79bff, VOXEL_EMISSIVE);
  for (const side of [-1, 1]) {
    const at = (x: number): number => (side < 0 ? x : -1 - x);
    model.fill(at(-12), 6, 4, at(-9), 8, 7, dark).fill(at(-14), 5, 8, at(-10), 10, 10, paint);
    model.fill(at(-14), 8, 11, at(-11), 10, 13, paint).fill(at(-14), 5, 11, at(-11), 6, 13, paint);
    model.paintExisting(at(-14), 5, 13, at(-11), 10, 13, 0xc8c0a8);
    for (const z of [-6, -3, 0, 3]) model.fill(at(-12), 7, z, at(-width(z) - 1), 7, z, dark).fill(at(-13), 0, z, at(-13), 7, z, dark);
  }
  return model;
};

const tideWraith = (): VoxelModel => {
  const water = 0x48d5ea;
  const weed = 0x294054;
  const model = new VoxelModel();
  for (let y = 0; y <= 26; y++) {
    const r = y < 6 ? 1.5 : y < 12 ? 2.5 : y < 20 ? 3.5 : y === 20 ? 1.5 : 2.5;
    const hunch = y >= 21 ? 1 : 0;
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) {
      const d = Math.hypot(x, z);
      if (d > r) continue;
      const surface = d > r - 1;
      if (surface && y < 21 && noise3(x, y, z, 45) > 0.7) continue;
      if (y <= 6 || (surface && noise3(x, y, z, 47) > 0.5)) model.set(x, y, z + hunch, water, VOXEL_GLASS);
      else model.set(x, y, z + hunch, lighten(jitter(y < 10 ? 0x174367 : 0x473783, 0.12, noise3(x, 0, z, 46)), (y - 2) * 0.008));
    }
  }
  model.fill(-5, 8, 0, -4, 18, 0, 0x39446a).fill(4, 8, 0, 5, 18, 0, 0x39446a);
  model.fill(-5, 8, 0, -4, 9, 0, water, VOXEL_GLASS).fill(4, 8, 0, 5, 9, 0, water, VOXEL_GLASS);
  for (const [x, z, bottom] of [[-3, 1, 5], [2, -2, 7], [1, 3, 4], [-1, -3, 8]] as const) model.fill(x, bottom, z, x, 12, z, weed);
  for (const [x, z] of [[-2, 3], [3, 1], [-3, 1], [2, -1]] as const) model.fill(x, 18, z, x, 26, z, weed);
  model.fill(-2, 23, 4, -1, 23, 4, 0xb249ff, VOXEL_EMISSIVE).fill(1, 23, 4, 2, 23, 4, 0xb249ff, VOXEL_EMISSIVE);
  for (const side of [-1, 1]) {
    const x = side * 5;
    model.fill(x, 17, 0, x, 20, 0, 0x1d889e).fill(x, 19, 1, x, 20, 1, 0x08c8ca, VOXEL_EMISSIVE);
    model.fill(x, 5, 0, x, 9, 0, water, VOXEL_GLASS).set(x, 6, 0, 0x8132bb, VOXEL_EMISSIVE);
    model.fill(side, 10, 3, side, 17, 3, water, VOXEL_GLASS).set(side, 16, 3, 0x9741e7, VOXEL_EMISSIVE);
  }
  return model;
};

const redTwin = (): VoxelModel => {
  const skin = 0xd8d6cc;
  const paint = (x: number, y: number, z: number): number => jitter(skin, 0.03, noise3(x, y, z, 51));
  const model = new VoxelModel();
  for (const [cx, lean] of [[-5, 1], [4, -1]] as const) {
    model.fill(cx - 2, 0, -1, cx - 2, 11, 0, paint).fill(cx + 1, 0, -1, cx + 1, 11, 0, paint);
    model.fill(cx - 2, 12, -1, cx + 1, 21, 1, paint).fill(cx - 3, 20, -1, cx + 2, 21, 1, paint);
    model.fill(cx - 1, 22, 0, cx, 22, 0, paint).fill(cx - 2 + lean, 23, -1, cx + 1 + lean, 27, 2, paint);
  }
  model.fill(-8, 9, -1, -8, 19, 0, paint).fill(6, 9, -1, 6, 19, 0, paint);
  model.fill(-3, 13, -1, -3, 19, 0, paint).fill(1, 13, -1, 1, 19, 0, paint);
  const suit = 0x23263d;
  model.paintExisting(-8, 0, -1, 6, 21, 1, (_x, y) => y === 9 ? skin : suit);
  model.fill(-3, 16, -1, 1, 21, 1, suit).fill(-2, 13, -1, 0, 14, 0, 0xd8322a);
  for (const side of [-1, 1]) {
    const face = -1 + 3 * side;
    const jacket = face + side;
    model.fill(jacket, 17, 2, jacket, 21, 2, 0xb9234d).set(jacket, 21, 2, 0xff1d2c, VOXEL_EMISSIVE);
    model.fill(jacket + side, 20, 2, jacket + side, 21, 2, skin).set(jacket + 2 * side, 21, 2, skin);
    model.fill(face - 1, 24, 2, face, 24, 2, 0x722541).set(face - 2, 25, 2, 0x722541).set(face + 1, 25, 2, 0x722541);
  }
  model.set(-4, 25, 3, 0xd8322a, VOXEL_EMISSIVE).set(2, 25, 3, 0xd8322a, VOXEL_EMISSIVE);
  return model;
};

const cellBreaker = (): VoxelModel => {
  const hide = 0x52383a;
  const paint = (x: number, y: number, z: number): number => jitter(hide, 0.08, noise3(x, y, z, 53));
  const model = new VoxelModel().fill(-5, 0, -2, -2, 7, 1, darken(hide, 0.3)).fill(1, 0, -2, 4, 7, 1, darken(hide, 0.3));
  model.fill(-6, 8, -3, 5, 23, 2, paint).fill(-9, 20, -3, 8, 25, 2, paint);
  model.fill(-10, 10, -2, -7, 19, 1, darken(hide, 0.2)).fill(6, 10, -2, 9, 19, 1, darken(hide, 0.2));
  model.fill(-11, 6, -3, -7, 9, 3, 0xd8d6cc).fill(6, 6, -3, 10, 9, 3, 0xd8d6cc);
  model.paintExisting(-5, 10, 2, 4, 21, 2, (x, y) => (x === -5 || x === 4 || y === 10 || y === 21 ? darken(hide, 0.35) : null));
  model.paintExisting(-6, 11, 2, -6, 12, 2, 0x9a9a9a).paintExisting(-6, 18, 2, -6, 19, 2, 0x9a9a9a);
  model.fill(-1, 14, 3, 0, 16, 3, 0xd8d6cc).fill(-3, 23, 3, 2, 23, 3, 0xd8322a, VOXEL_EMISSIVE);
  model.paintExisting(-9, 25, -3, 8, 25, 2, (x, _y, z) => mod(x - z, 5) < 3 ? 0xe86a1c : 0x281932);
  for (const x of [-8, 7]) {
    model.fill(x - 1, 21, 3, x + 1, 24, 3, 0xd2d0cc);
    model.fill(x, 18, 2, x, 23, 3, 0x2c233e).set(x, 23, 3, 0xf72123, VOXEL_EMISSIVE);
  }
  return model;
};

const cordonStalker = (): VoxelModel => {
  const body = 0x3a3a46;
  const model = new VoxelModel();
  for (let y = 0; y <= 31; y++) {
    const inward = Math.min(3, Math.floor(y / 10));
    const color = y === 0 ? 0x2a2a2a : y === 9 || y === 19 ? 0xe86a1c : 0x5a6068;
    for (const [x0, x1] of [[-9 + inward, -8 + inward], [7 - inward, 8 - inward]] as const) {
      for (const [z0, z1] of [[-8 + inward, -7 + inward], [6 - inward, 7 - inward]] as const) model.fill(x0, y, z0, x1, y, z1, color);
    }
  }
  model.fill(-5, 30, -5, 4, 35, 4, (x, y, z) => jitter(body, 0.06, noise3(x, y, z, 55))).paintExisting(-5, 31, -5, 4, 31, 4, 0xe86a1c);
  model.paintExisting(-5, 35, -5, 4, 35, 4, (x, _y, z) => (mod(x + z, 4) < 2 ? 0xe86a1c : 0x2a2a2a));
  model.fill(-1, 35, 3, 0, 44, 4, body).fill(-2, 41, 5, 1, 46, 11, body);
  model.fill(-3, 42, 6, 2, 46, 10, 0xdadcd9).paintExisting(-3, 43, 6, 2, 43, 10, 0x17273d);
  model.paintExisting(-5, 32, -5, 4, 34, 4, 0xb1bdc5);
  model.fill(-3, 33, 5, 2, 33, 5, 0x17aabc, VOXEL_EMISSIVE);
  model.fill(-1, 44, 12, 0, 45, 12, 0xd8322a, VOXEL_EMISSIVE).fill(-1, 47, 9, 0, 47, 10, 0xd8322a, VOXEL_EMISSIVE);
  return model;
};

const vaultEcho = (): VoxelModel => {
  const model = new VoxelModel();
  const part = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, sparse = false): void => {
    for (let y = y0; y <= y1; y++) {
      const shift = (y >= 8 && y <= 10) || (y >= 22 && y <= 23) ? 1 : 0;
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        if (y % 4 === 0) model.set(x + shift, y, z, y % 12 === 0 ? 0x0bcaef : 0x943de8, VOXEL_EMISSIVE);
        else if (!sparse || noise3(x, y, z, 57) <= 0.7) model.set(x + shift, y, z, 0x3b397a);
      }
    }
  };
  part(-3, 0, -1, -2, 15, 1);
  part(1, 0, -1, 2, 15, 1);
  part(-3, 14, -1, 2, 15, 1);
  part(-4, 16, -2, 3, 27, 1, true);
  part(-6, 15, -1, -5, 27, 0);
  part(4, 15, -1, 5, 27, 0);
  part(-1, 28, -1, 0, 28, 0);
  part(-3, 29, -3, 2, 35, 2, true);
  for (const cell of model.cells()) {
    const { x, y, z } = cell;
    if (!model.has(x + 1, y, z) && !model.has(x - 1, y, z) && !model.has(x, y + 1, z) && !model.has(x, y - 1, z) && !model.has(x, y, z + 1) && !model.has(x, y, z - 1)) model.remove(x, y, z);
  }
  model.fill(-3, 31, 2, 2, 33, 2, 0x181731);
  model.fill(-1, 20, 2, 0, 26, 2, 0x24213f).set(0, 25, 2, 0xed2791, VOXEL_EMISSIVE);
  model.fill(-7, 24, 0, 7, 24, 0, 0x0bcaef, VOXEL_EMISSIVE);
  model.set(-2, 32, 3, 0xe8fbff, VOXEL_EMISSIVE).set(1, 32, 3, 0xe8fbff, VOXEL_EMISSIVE);
  return model;
};

const WARDEN_BANDS: ReadonlySet<number> = new Set([18, 23, 28]);

const warden = (): VoxelModel => {
  const plate = 0x24323f;
  const core = 0x20a8ef;
  const key = 0xd8322a;
  const gauntlet = darken(plate, 0.3);
  const model = new VoxelModel();
  const radii = (y: number): [number, number] => {
    const r = y < 8 ? 9 - y * 0.5 : y < 34 ? 6 + Math.sin(y * 0.25) * 2 : 5;
    return [Math.round(r), Math.round(r * 0.6)];
  };
  for (let y = 0; y <= 44; y++) {
    const [rx, rz] = radii(y);
    const glassy = y > 12 && y < 34;
    for (let x = -rx; x <= rx - 1; x++) for (let z = -rz; z <= rz - 1; z++) {
      const shell = x === -rx || x === rx - 1 || z === -rz || z === rz - 1;
      if (!shell) model.set(x, y, z, 0x0e1a26);
      else if (glassy && mod(x + rx - 1, 4) !== 0) {
        if (WARDEN_BANDS.has(y) && (z === rz - 1 || z === -rz)) model.set(x, y, z, core, VOXEL_EMISSIVE);
        else model.set(x, y, z, 0x2a4458, VOXEL_GLASS);
      } else model.set(x, y, z, jitter(plate, 0.08, noise3(x, y, z, 59)));
    }
  }
  model.fill(-2, 16, -1, 1, 30, 0, core, VOXEL_EMISSIVE);
  for (const y of [18, 23, 28]) {
    const [rx, rz] = radii(y);
    model.fill(-rx + 1, y, -rz + 1, rx - 2, y, rz - 2, core, VOXEL_EMISSIVE);
  }
  model.fill(-16, 28, -2, -8, 31, 1, plate).fill(7, 28, -2, 15, 31, 1, plate);
  model.fill(-17, 14, -2, -14, 31, 1, plate).fill(13, 14, -2, 16, 31, 1, plate);
  model.fill(-18, 20, -3, -13, 21, 2, plate).fill(12, 20, -3, 17, 21, 2, plate);
  model.fill(-18, 10, -3, -13, 16, 2, gauntlet).fill(12, 10, -3, 17, 16, 2, gauntlet);
  model.paintExisting(-18, 16, -3, -13, 16, 2, core, VOXEL_EMISSIVE).paintExisting(12, 16, -3, 17, 16, 2, core, VOXEL_EMISSIVE);
  model.fill(-18, 6, -3, -13, 9, 2, gauntlet).fill(12, 6, -3, 17, 10, 2, gauntlet);
  model.fill(14, 8, 3, 15, 9, 12, key, VOXEL_EMISSIVE).fill(14, 5, 10, 15, 7, 10, key, VOXEL_EMISSIVE).fill(14, 5, 12, 15, 7, 12, key, VOXEL_EMISSIVE);
  model.fill(13, 6, -6, 16, 10, -4, key, VOXEL_EMISSIVE);
  for (let x = 14; x <= 15; x++) for (let y = 7; y <= 9; y++) for (let z = -6; z <= -4; z++) model.remove(x, y, z);
  for (const side of [-1, 1]) {
    const x = side < 0 ? -15 : 14;
    const crown = side < 0 ? -10 : 9;
    model.fill(x - 2, 30, -3, x + 2, 34, 2, 0x565a85);
    model.fill(x - 2, 32, 2, x + 2, 32, 2, core, VOXEL_EMISSIVE);
    model.fill(crown, 31, -2, crown + side, 40, 0, plate);
    model.fill(crown, 34, 1, crown, 40, 1, 0xab36ea, VOXEL_EMISSIVE);
    for (let step = 0; step < 3; step++) {
      const y = 41 + step * 2;
      const edge = crown - step * 2 * side;
      model.fill(edge, y, -2, edge - side * 2, y + 1, 0, plate);
      model.fill(edge, y, 1, edge - side * 2, y, 1, 0xab36ea, VOXEL_EMISSIVE);
    }
  }
  model.fill(-3, 38, 3, 2, 40, 3, core, VOXEL_EMISSIVE).fill(-1, 45, -2, 0, 46, 1, core, VOXEL_EMISSIVE);
  for (let x = -6; x <= 5; x++) {
    if (x === 2 || x === 3) continue;
    for (let z = -3; z <= 2; z++) {
      if (Math.abs(z + 0.5) < 2 && Math.abs(x + 0.5) < 5) continue;
      const lift = x > 3 ? 1 : 0;
      model.fill(x, 41 + lift, z, x, 43 + lift, z, Math.floor((x + 6) / 2) % 2 === 0 ? 0xc99a1c : 0x17170f);
    }
  }
  return model;
};

const LOOKS: Readonly<Record<string, CreatureLook>> = {
  canalRat: { build: canalRat, gait: 'scurry' },
  pigeon: { build: pigeon, gait: 'hop' },
  strayDog: { build: strayDog, gait: 'trot' },
  trainingDrone: { build: trainingDrone, gait: 'hover', spin: true },
  crateWisp: { build: crateWisp, gait: 'drift', muzzle: [0, 9.5, 3], accent: 0x6ddb38 },
  gutterMite: { build: gutterMite, gait: 'scurry' },
  siltEel: { build: siltEel, gait: 'scurry' },
  scrapCrawler: { build: scrapCrawler, gait: 'scurry' },
  rustling: { build: rustling, gait: 'trot', scale: 1.25 },
  lineMimic: { build: lineMimic, gait: 'drift' },
  scrapMagpie: { build: scrapMagpie, gait: 'hop' },
  lamplighter: { build: lamplighter, gait: 'drift', muzzle: [5.5, 12, 5.5], accent: 0xffb35a },
  mothLantern: { build: mothLantern, gait: 'hover', muzzle: [-0.5, 6, 0], accent: 0xef298c },
  glassHound: { build: glassHound, gait: 'trot' },
  hullKnocker: { build: hullKnocker, gait: 'scurry', scale: 1.8 },
  tideWraith: { build: tideWraith, gait: 'drift', muzzle: [0, 23, 4], accent: 0xb249ff },
  redTwin: { build: redTwin, gait: 'drift', muzzle: [-1, 14, 1], accent: 0xd8322a },
  cellBreaker: { build: cellBreaker, gait: 'trot' },
  cordonStalker: { build: cordonStalker, gait: 'trot' },
  vaultEcho: { build: vaultEcho, gait: 'drift', muzzle: [-0.5, 32, 3], accent: 0x943de8 },
  warden: { build: warden, gait: 'loom', scale: 1.8, muzzle: [-0.5, 39, 3.5], accent: 0x20a8ef },
};

const TOP_SHEEN = 0.18;

const ORGANIC_ROUNDING = 1;
const built = new Map<string, VoxelModel>();

export const CREATURE_LOOK_KEYS: readonly string[] = Object.keys(LOOKS);

export function buildCreatureModel(key: string): VoxelModel {
  let model = built.get(key);
  if (!model) {
    const raw = (LOOKS[key] as CreatureLook).build();
    model = new VoxelModel().adoptShapes(raw).soften(ORGANIC_ROUNDING);
    for (const cell of raw.cells()) {
      const top = cell.kind === VOXEL_SOLID && !raw.has(cell.x, cell.y + 1, cell.z);
      model.set(cell.x, cell.y, cell.z, top ? lighten(cell.color, TOP_SHEEN) : cell.color, cell.kind);
    }
    built.set(key, model);
  }
  return model;
}

export const creatureLookScale = (key: string): number => (LOOKS[key] as CreatureLook).scale ?? 1;

export const creatureLookAirborne = (key: string): boolean => AIRBORNE.has((LOOKS[key] as CreatureLook).gait);

export const creatureLookAccent = (key: string): number | undefined => (LOOKS[key] as CreatureLook).accent;

const meshes = new Map<string, VoxelMeshes>();
const palettes = new Map<string, readonly number[]>();

const PALETTE_SAMPLES = 24;
const profiles = new Map<string, readonly (readonly [number, number])[]>();

function profileOf(key: string, look: CreatureLook): readonly (readonly [number, number])[] {
  let profile = profiles.get(key);
  if (!profile) {
    const lowest = new Map<number, number>();
    for (const cell of buildCreatureModel(key).cells()) lowest.set(cell.z, Math.min(lowest.get(cell.z) ?? Infinity, cell.y));
    const unit = CHARACTER_VOXEL_SIZE * (look.scale ?? 1);
    profile = [...lowest.entries()].flatMap(([z, y]) => [[z * unit, y * unit], [(z + 1) * unit, y * unit]] as const);
    profiles.set(key, profile);
  }
  return profile;
}

function paletteOf(key: string, look: CreatureLook): readonly number[] {
  let palette = palettes.get(key);
  if (!palette) {
    const cells = buildCreatureModel(key).cells();
    const stride = Math.max(1, Math.floor(cells.length / PALETTE_SAMPLES));
    palette = cells.filter((_cell, index) => index % stride === 0).slice(0, PALETTE_SAMPLES).map((cell) => cell.color);
    palettes.set(key, palette);
  }
  return palette;
}

class WardCreatureRig implements EntityRig {
  readonly root = new Group();
  readonly height: number;
  readonly airborne: boolean;
  readonly accent?: number;
  private readonly pivot = new Group();
  private readonly body: Group;
  private readonly look: CreatureLook;
  private readonly key: string;
  private readonly scale: number;

  constructor(key: string) {
    const look = LOOKS[key] as CreatureLook;
    this.look = look;
    this.key = key;
    this.height = ((buildCreatureModel(key).bounds?.max[1] ?? 1) * CHARACTER_VOXEL_SIZE) * (look.scale ?? 1);
    this.airborne = AIRBORNE.has(look.gait);
    if (look.accent !== undefined) this.accent = look.accent;
    let mesh = meshes.get(key);
    if (!mesh) {
      mesh = buildCreatureModel(key).mesh(CHARACTER_VOXEL_SIZE, [0, 0, 0]);
      meshes.set(key, mesh);
    }
    this.body = createVoxelObject(mesh, ACTOR_OPTIONS);
    this.scale = look.scale ?? 1;
    this.body.scale.setScalar(this.scale);
    this.pivot.position.y = this.height * 0.4;
    this.pivot.add(this.body);
    this.root.add(this.pivot);
  }

  palette(): readonly number[] {
    return paletteOf(this.key, this.look);
  }

  get spirit(): boolean {
    return SPIRITS.has(this.key);
  }

  muzzle(out: Vector3): boolean {
    const point = this.look.muzzle;
    if (!point) return false;
    this.root.updateMatrixWorld(true);
    this.body.localToWorld(out.set(point[0] * CHARACTER_VOXEL_SIZE, point[1] * CHARACTER_VOXEL_SIZE, point[2] * CHARACTER_VOXEL_SIZE));
    return true;
  }

  animate(pose: EntityPose): void {
    const strike = creatureStrike(pose.attackProgress);
    const reach = Math.max(0, strike);
    const hurt = swingCurve(pose.hurtProgress);
    const gait = this.look.gait;
    const step = pose.moving ? Math.abs(Math.sin(pose.walkPhase * GAIT_CADENCE[gait])) : 0;
    const fall = this.airborne ? (1 - (pose.dying ?? 0)) ** 2 : 1;
    const base = -this.height * 0.4;
    let lift = 0;
    let pitch = 0;
    let yaw = 0;
    let roll = 0;
    let pulse = 1;
    let forward = strike * 0.3 - hurt * 0.1;
    switch (gait) {
      case 'scurry':
        lift = step * 0.02 + reach * 0.06;
        pitch = reach * 0.18 - hurt * 0.18;
        yaw = pose.moving ? Math.sin(pose.walkPhase * GAIT_CADENCE.scurry * 2) * 0.12 : 0;
        forward = strike * 0.25 - hurt * 0.1;
        break;
      case 'trot':
        lift = step * 0.05 + reach * 0.06;
        pitch = reach * 0.18 - hurt * 0.18;
        forward = strike * 0.35 - hurt * 0.1;
        break;
      case 'hop':
        lift = step * 0.08 + reach * 0.04;
        pitch = reach * 0.4 - hurt * 0.18 + (pose.moving || pose.attackProgress !== null ? 0 : Math.max(0, Math.sin(pose.time * 3)) * 0.3);
        forward = strike * 0.2 - hurt * 0.1;
        break;
      case 'hover':
        lift = (0.05 + Math.sin(pose.time * 2.2) * 0.04) * fall;
        yaw = this.look.spin ? pose.time * 0.6 : Math.sin(pose.time * 0.6) * 0.35;
        pulse = 1 + reach * 0.12;
        break;
      case 'drift':
        lift = (0.08 + Math.sin(pose.time * 1.9) * 0.06) * fall;
        pulse = 1 + Math.sin(pose.time * 4) * 0.05 + hurt * 0.15 + reach * 0.12;
        break;
      case 'loom':
        lift = Math.sin(pose.time * 0.9) * 0.05;
        pitch = strike < 0 ? strike * 0.4 : strike * 0.08;
        roll = Math.sin(pose.time * 0.7) * 0.03 + (pose.moving ? Math.sin(pose.walkPhase * GAIT_CADENCE.loom * 2) * 0.05 : 0);
        forward = strike * 0.5 - hurt * 0.1;
        break;
    }
    const pivotHeight = this.height * 0.4;
    const cos = Math.cos(pitch);
    const sin = Math.sin(pitch);
    let dip = 0;
    if (pitch !== 0) for (const [z, y] of profileOf(this.key, this.look)) dip = Math.max(dip, -(pivotHeight + (y - pivotHeight) * cos - (z + forward) * sin));
    this.body.position.set(gait === 'drift' ? Math.sin(pose.time * 1.3) * 0.05 : 0, base + lift + (this.airborne ? 0 : dip), forward);
    this.pivot.rotation.set(pitch, yaw, roll);
    this.body.scale.setScalar(this.scale * pulse);
  }
}

export const WARD_CREATURE_FACTORIES = {
  canalRat: () => new WardCreatureRig('canalRat'),
  pigeon: () => new WardCreatureRig('pigeon'),
  strayDog: () => new WardCreatureRig('strayDog'),
  trainingDrone: () => new WardCreatureRig('trainingDrone'),
  crateWisp: () => new WardCreatureRig('crateWisp'),
  gutterMite: () => new WardCreatureRig('gutterMite'),
  siltEel: () => new WardCreatureRig('siltEel'),
  scrapCrawler: () => new WardCreatureRig('scrapCrawler'),
  rustling: () => new WardCreatureRig('rustling'),
  lineMimic: () => new WardCreatureRig('lineMimic'),
  scrapMagpie: () => new WardCreatureRig('scrapMagpie'),
  lamplighter: () => new WardCreatureRig('lamplighter'),
  mothLantern: () => new WardCreatureRig('mothLantern'),
  glassHound: () => new WardCreatureRig('glassHound'),
  hullKnocker: () => new WardCreatureRig('hullKnocker'),
  tideWraith: () => new WardCreatureRig('tideWraith'),
  redTwin: () => new WardCreatureRig('redTwin'),
  cellBreaker: () => new WardCreatureRig('cellBreaker'),
  cordonStalker: () => new WardCreatureRig('cordonStalker'),
  vaultEcho: () => new WardCreatureRig('vaultEcho'),
  warden: () => new WardCreatureRig('warden'),
} as const;
