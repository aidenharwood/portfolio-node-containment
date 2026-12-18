import type { GearForm } from '@containment/shared';
import { mix } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE } from '../voxel/voxelKinds.ts';
import type { VoxelModel } from '../voxel/voxelModel.ts';

export const TAPE = 0xa0a9af;
export const HAZARD = 0xff761b;
export const RUBBER = 0x141828;
export const ENAMEL = 0xe4e4d8;
export const LENS = 0x09101d;

export function unitPlate(model: VoxelModel, y: number, z: number, glow: number): void {
  model.fill(-2, y, z, 2, y + 3, z, (x, v) => (Math.abs(x) === 2 || v === y + 1 + Math.abs(x) ? ENAMEL : RUBBER));
  model.set(0, y + 1, z, glow, VOXEL_EMISSIVE);
}

export function visorDisplay(model: VoxelModel, form: GearForm, y: number, z: number, glow: number): void {
  const film = mix(LENS, glow, 0.23);
  if (form === 'duralloy') {
    model.fill(-1, y - 1, z, 1, y + 1, z, film);
    model.fill(0, y - 1, z, 0, y + 1, z, glow, VOXEL_EMISSIVE);
    return;
  }
  if (form === 'plasteel') {
    model.fill(-3, y, z, 3, y, z, LENS).fill(-2, y, z, 1, y, z, glow, VOXEL_EMISSIVE);
    return;
  }
  model.fill(-3, y - 1, z, 3, y + 1, z, (_x, v) => v === y - 1 ? film : LENS);
  if (form === 'scrap') {
    model.fill(-3, y, z, 0, y, z, glow, VOXEL_EMISSIVE);
    model.fill(1, y - 1, z, 2, y + 1, z, RUBBER).set(2, y, z, glow, VOXEL_EMISSIVE);
  } else if (form === 'ferro' || form === 'vaultGlass') {
    for (const side of [-1, 1]) {
      model.fill(side, y, z, side * 3, y, z, glow, VOXEL_EMISSIVE);
      if (form === 'vaultGlass') model.set(side, y - 1, z, glow, VOXEL_EMISSIVE);
    }
  } else model.fill(-3, y, z, 3, y, z, glow, VOXEL_EMISSIVE);
}

export function crownDisplay(model: VoxelModel, form: GearForm, y: number, z: number, glow: number): void {
  model.fill(-2, y - 2, z, 2, y + 1, z, LENS);
  if (form === 'sinter' || form === 'duralloy') {
    model.fill(0, y - 2, z, 0, y + 1, z, glow, VOXEL_EMISSIVE);
  } else {
    for (const x of [-2, 2]) model.set(x, y, z, glow, VOXEL_EMISSIVE).set(x / 2, y - 1, z, glow, VOXEL_EMISSIVE);
    model.set(0, y - 2, z, glow, VOXEL_EMISSIVE);
  }
}
