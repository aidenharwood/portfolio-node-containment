import type { Uniform } from '@containment/shared';
import { darken, lighten } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE } from '../voxel/voxelKinds.ts';
import type { VoxelModel } from '../voxel/voxelModel.ts';

const RUBBER = 0x141828;
const GRAPHITE = 0x293449;
const ENAMEL = 0xe4e4d8;
const CYAN = 0x09cbe1;
const MAGENTA = 0xf72386;
const AMBER = 0xff981b;

interface Tailoring {
  readonly cloth: number;
  readonly panel: number;
  readonly light: number;
  readonly cut: 'jacket' | 'coat' | 'apron' | 'bomber' | 'armour';
}

const UNIFORMS: Readonly<Record<Uniform, Tailoring>> = {
  lightkeeper: { cloth: 0x10605f, panel: 0xffcd65, light: 0xff9b35, cut: 'coat' },
  rigger: { cloth: 0xffe4b0, panel: 0xb74325, light: 0xffbe52, cut: 'apron' },
  netter: { cloth: 0xd75e35, panel: 0x167579, light: 0xffd26a, cut: 'apron' },
  diver: { cloth: 0x124354, panel: 0x42b798, light: 0xffae2f, cut: 'jacket' },
  recruit: { cloth: 0x354866, panel: ENAMEL, light: CYAN, cut: 'jacket' },
  command: { cloth: GRAPHITE, panel: ENAMEL, light: AMBER, cut: 'armour' },
  security: { cloth: 0x134960, panel: 0x799aa8, light: CYAN, cut: 'armour' },
  records: { cloth: 0x253657, panel: ENAMEL, light: CYAN, cut: 'coat' },
  clinic: { cloth: ENAMEL, panel: 0x008e93, light: 0x24e7ac, cut: 'coat' },
  workshop: { cloth: 0xff9a19, panel: GRAPHITE, light: CYAN, cut: 'apron' },
  market: { cloth: 0xaf3e27, panel: 0xe9c58f, light: AMBER, cut: 'apron' },
  field: { cloth: 0x52836a, panel: 0xe5bb71, light: 0xadf143, cut: 'jacket' },
  street: { cloth: 0x512e88, panel: 0xf73c9e, light: CYAN, cut: 'bomber' },
  arcade: { cloth: 0x224568, panel: 0xa5d532, light: MAGENTA, cut: 'bomber' },
  courier: { cloth: 0x076f85, panel: 0x1fdadd, light: MAGENTA, cut: 'bomber' },
  choir: { cloth: 0x7460ac, panel: 0xf6c676, light: 0xc579ff, cut: 'coat' },
  salvage: { cloth: 0x87352c, panel: 0xf5971d, light: 0xfbb522, cut: 'bomber' },
  civic: { cloth: 0x346480, panel: 0xd5c2ae, light: AMBER, cut: 'coat' },
};

export function uniformTorso(model: VoxelModel, uniform: Uniform, hip: number, shoulder: number, front: (y: number, x: number) => number, showBack: boolean): void {
  const { cloth, panel, light, cut } = UNIFORMS[uniform];
  model.paintExisting(-shoulder, 14, -2, shoulder, 22, 3, cloth);
  for (let y = 14; y <= 22; y++) {
    const inset = y < 18 ? 0 : y < 21 ? 1 : 2;
    for (let x = -inset; x <= inset; x++) model.set(x, y, front(y, x), RUBBER);
    for (const x of [-inset - 1, inset + 1]) model.set(x, y, front(y, x) + 1, cut === 'coat' ? panel : lighten(cloth, 0.12));
  }
  if (cut === 'coat') {
    const hem = hip + 1;
    model.fill(-hem, 7, -3, hem, 13, 3, (x, y, z) => {
      if (Math.abs(x) < hem && z !== -3 && (z !== 3 || Math.abs(x) < 2)) return null;
      return y === 7 || (z === 3 && Math.abs(x) === 2) ? panel : cloth;
    });
    model.fill(-hip, 13, 3, hip, 14, 3, GRAPHITE).set(0, 14, 4, panel);
    model.fill(-1, 17, 3, 1, 21, 3, GRAPHITE);
    if (uniform === 'clinic') model.fill(-1, 20, 4, 1, 20, 4, light, VOXEL_EMISSIVE).fill(0, 19, 4, 0, 21, 4, light, VOXEL_EMISSIVE);
    else model.fill(0, 17, 4, 0, 20, 4, panel).set(0, 19, 5, light, VOXEL_EMISSIVE);
  } else if (cut === 'apron') {
    for (const x of [-2, 2]) model.fill(x, 19, -2, x, 22, 3, GRAPHITE);
    model.fill(-hip, 10, 3, hip, 16, 3, panel).fill(-2, 17, 3, 2, 20, 4, panel);
    model.fill(-hip, 13, 4, hip, 14, 4, RUBBER).fill(-hip, 11, 4, -1, 13, 4, darken(panel, 0.2));
    for (const x of [1, 3]) model.fill(x, 12, 5, x, 15, 5, 0x828d99).set(x, 15, 5, cloth);
    model.fill(-1, 19, 4, 1, 19, 4, light, VOXEL_EMISSIVE);
  } else {
    const padded = cut !== 'jacket';
    const collar = padded ? 4 : 3;
    for (const side of [-1, 1]) {
      const x = side * shoulder;
      model.fill(x - side, 20, -2, x, 22, 3, panel);
      model.fill(side * collar, 21, -3, side * collar, padded ? 24 : 22, 2, cloth);
      model.fill(side * collar, padded ? 24 : 22, -3, side * collar, padded ? 24 : 22, 2, light, VOXEL_EMISSIVE);
      model.fill(side * (hip - 1), 13, 3, side * hip, 15, 3, GRAPHITE);
    }
    if (cut === 'armour') {
      model.fill(1 - shoulder, 18, 3, shoulder - 1, 21, 4, (_x, y) => y === 18 ? GRAPHITE : panel);
      model.fill(-2, 15, 3, 2, 17, 3, (_x, y) => y === 16 ? RUBBER : 0x526078);
      model.fill(-2, 19, 4, 2, 20, 4, RUBBER).fill(-1, 20, 5, 1, 20, 5, light, VOXEL_EMISSIVE);
    } else if (cut === 'bomber') {
      for (let y = 14; y <= 21; y++) {
        const x = Math.floor((y - 18) / 2);
        model.fill(x - 1, y, 3, x + 1, y, 3, RUBBER).set(x, y, 4, light, VOXEL_EMISSIVE);
      }
      model.fill(-hip, 13, 3, hip, 14, 3, RUBBER);
    } else {
      model.fill(-2, 19, 4, -1, 20, 4, GRAPHITE).fill(-2, 20, 4, -1, 20, 4, light, VOXEL_EMISSIVE);
      model.fill(1, 18, 4, 2, 20, 4, panel).fill(1, 20, 4, 2, 20, 4, 0xf48f25);
    }
  }
  if (!showBack) return;
  if (uniform === 'command' || uniform === 'security' || uniform === 'recruit' || uniform === 'records') {
    model.fill(-3, 16, -3, 3, 22, -3, RUBBER);
    for (const x of [-2, 2]) model.fill(x, 17, -3, x, 21, -3, panel).set(x / 2, 20, -3, panel);
    model.set(0, 19, -3, panel).fill(-1, 16, -3, 1, 16, -3, light, VOXEL_EMISSIVE);
  } else if (cut === 'bomber' || cut === 'apron' || uniform === 'field') {
    model.fill(-3, 15, -4, 3, 21, -3, GRAPHITE).fill(-2, 16, -5, 2, 20, -5, panel);
    model.fill(-1, 19, -5, 1, 19, -5, light, VOXEL_EMISSIVE);
    if (uniform === 'courier') model.fill(3, 19, -5, 3, 26, -5, RUBBER).set(3, 26, -5, light, VOXEL_EMISSIVE);
  } else {
    model.fill(-2, 20, -3, 2, 21, -3, panel).fill(0, 14, -3, 0, 20, -3, light, VOXEL_EMISSIVE);
  }
}

export function uniformSleeve(model: VoxelModel, uniform: Uniform, x0: number, x1: number, side: number, showCuff: boolean): void {
  const { cloth, panel, light, cut } = UNIFORMS[uniform];
  const outer = side < 0 ? x0 - 1 : x1 + 1;
  const inner = side < 0 ? x1 : x0;
  const padded = cut === 'armour' || cut === 'bomber';
  model.fill(x0, 14, -1, x1, 22, 0, cloth);
  model.fill(inner, 18, -2, outer, padded ? 23 : 22, 1, (_x, y) => y === 18 ? RUBBER : y === 19 || (padded && y >= 21) ? panel : cloth);
  if (padded) model.fill(outer, 22, -1, inner, 22, 1, light, VOXEL_EMISSIVE);
  if (showCuff) {
    model.fill(x0, 14, -2, x1, 16, 1, (_x, y) => y === 14 ? RUBBER : cloth);
    if (side < 0) model.fill(outer, 14, -1, outer, 16, 1, GRAPHITE).fill(outer, 15, -1, outer, 15, 1, light, VOXEL_EMISSIVE);
  }
}

export function uniformTrousers(model: VoxelModel, uniform: Uniform, x0: number, x1: number, outside: number): void {
  const { cloth, cut, panel } = UNIFORMS[uniform];
  model.paintExisting(x0, 5, -1, x1, 12, 1, (_x, y) => y === 9 ? RUBBER : GRAPHITE);
  if (cut === 'coat') return;
  model.fill(x0, 6, 2, x1, 8, 2, (_x, y) => y === 6 ? RUBBER : lighten(GRAPHITE, 0.12));
  if (outside > 0) model.fill(outside, 9, -1, outside, 12, 1, (_x, y) => y === 12 ? panel : darken(cloth, 0.3));
}

export function uniformBoots(model: VoxelModel, uniform: Uniform, x0: number, x1: number): void {
  const { panel, cut } = UNIFORMS[uniform];
  model.fill(x0, 0, -1, x1, 4, 1, (_x, y) => y === 4 ? GRAPHITE : RUBBER);
  model.fill(x0, 0, 2, x1, 1, 2, (_x, y) => y === 0 ? RUBBER : GRAPHITE);
  model.fill(x0, 3, -1, x1, 3, 1, cut === 'bomber' ? panel : 0x505f73);
}

export function uniformHead(model: VoxelModel, uniform: Uniform): void {
  const { panel, light, cut } = UNIFORMS[uniform];
  if (uniform === 'lightkeeper' || uniform === 'netter') {
    const lacquer = uniform === 'lightkeeper' ? 0x126061 : 0xd88132;
    for (let y=31; y<=36; y++) {
      const radius = y===31 ? 7 : y===36 ? 3 : 5;
      for (let x=-radius; x<=radius; x++) for (let z=-radius; z<=radius; z++) {
        if (x*x+z*z <= radius*radius) model.set(x,y,z, y===32 ? 0xf4af47 : lacquer);
      }
    }
    model.fill(-1,32,5,1,34,5,0xffedba).set(0,33,6,light,VOXEL_EMISSIVE);
  }
  if (uniform === 'diver' || uniform === 'rigger') {
    model.fill(-4,29,-4,4,30,4,0x693825);
    for (const x of [-2,2]) model.fill(x-1,28,4,x+1,31,5,0xe99434).fill(x-1,29,6,x+1,30,6,0x12485c).set(x,30,6,0x70ead1);
  }
  if (uniform === 'command') {
    model.fill(-4, 31, -4, 4, 33, 4, (_x, y) => y === 32 ? GRAPHITE : RUBBER);
    model.fill(-3, 31, 5, 3, 31, 6, GRAPHITE).fill(-1, 32, 4, 1, 32, 4, panel).set(0, 33, 4, light, VOXEL_EMISSIVE);
  }
  if (uniform === 'security' || uniform === 'workshop' || cut === 'bomber') {
    for (const x of [-4, 4]) {
      model.fill(x, 26, -2, x, 29, 1, RUBBER).fill(Math.sign(x) * 5, 27, -1, Math.sign(x) * 5, 28, 0, panel);
      model.set(Math.sign(x) * 5, 28, 0, light, VOXEL_EMISSIVE);
    }
    if (uniform === 'workshop') model.fill(-4, 29, 3, 4, 30, 4, RUBBER).fill(-3, 30, 4, 3, 30, 4, (x) => x ? light : null, VOXEL_EMISSIVE);
    if (uniform === 'security') model.fill(-4, 26, 2, -4, 26, 4, GRAPHITE).fill(-4, 26, 4, -2, 26, 4, GRAPHITE);
  }
}
