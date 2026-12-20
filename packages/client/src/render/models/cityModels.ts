import { CALDER_BUILDERS } from "./calderModels.ts";
import { SITE_09_BUILDERS } from './site09Models.ts';
import type { WorldObjectModel } from '@containment/shared';
import type { Object3D } from 'three';
import { darken, jitter, lighten, noise3 } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE, VOXEL_GLASS, type VoxelKind } from '../voxel/voxelKinds.ts';
import { VoxelModel, type Paint } from '../voxel/voxelModel.ts';
import type { AnimatedPart, ObjectModelParts } from './objectModels.ts';
import type { MegaModel } from './megaModels.ts';
import type { NatureModel } from './natureModels.ts';
import type { TransitModel } from './transitModels.ts';
import type { QuestPropModel } from './questPropModels.ts';
import type { StreetModel } from './streetModels.ts';
import type { ContainmentModel } from './containmentModels.ts';
import { glyphCells, glyphInterior, glyphOutline, SYMBOLS, textCells, textWidth, type Glyph } from './glyphs.ts';
import { MODEL_VOXEL_SIZE } from '../world/worldScale.ts';

type CityModel = Exclude<WorldObjectModel, 'placeholder' | TransitModel | MegaModel | NatureModel | StreetModel | ContainmentModel | QuestPropModel>;
type Builder = (seed: number) => ObjectModelParts;

export const CITY = {
  iron: 0x192338,
  steel: 0x5a718b,
  darkSteel: 0x182133,
  concrete: 0x77736b,
  sodium: 0xffb35a,
  lamp: 0xffe2a8,
  composite: 0x4e5a5c,
  compositeDark: 0x2e3a3c,
  led: 0xfff0d8,
  cyan: 0x19e8ff,
  pink: 0xff287e,
  violet: 0xa46aff,
  graphite: 0x263149,
  panel: 0xe1e2db,
  panelJoint: 0x98a7b4,
  band: 0xff8227,
  ink: 0x0c1021,
  amber: 0xffaa22,
  red: 0xd8322a,
  green: 0x3fbf7f,
  glass: 0x9fd6e6,
  leaf: 0x355a34,
  leafLight: 0x4d7340,
  leafDark: 0x22402a,
  soil: 0x2e2418,
  paper: 0xd8d0b8,
  rubber: 0x0e1220,
} as const;

export const NEON = [CITY.pink, CITY.cyan, 0xb6ff4f, CITY.amber] as const;

export const grain = (color: number, amount = 0.03, salt = 0): Paint => (x, y, z) => jitter(color, amount, noise3(x, y, z, salt));

export const pick = <T>(options: readonly T[], seed: number, salt = 0): T => options[Math.floor(noise3(seed, salt, 11, 17) * options.length) % options.length] as T;

export const parts = (base: VoxelModel, heightVoxels: number, animated: AnimatedPart[] = []): ObjectModelParts => ({ base, animated, heightVoxels });

export function cylinder(model: VoxelModel, cx: number, cz: number, radius: number, y0: number, y1: number, paint: Paint, kind?: VoxelKind): VoxelModel {
  const reach = Math.ceil(radius);
  model.record({ type: 'cylinder', x: cx, z: cz, radius: radius + 0.15, bottom: Math.min(y0, y1), top: Math.max(y0, y1) + 1 });
  return model.quietly(() => {
    for (let x = cx - reach; x <= cx + reach; x++) {
      for (let z = cz - reach; z <= cz + reach; z++) {
        if (Math.hypot(x - cx + 0.5, z - cz + 0.5) <= radius) model.fill(x, y0, z, x, y1, z, paint, kind);
      }
    }
  });
}

function blob(model: VoxelModel, cx: number, cy: number, cz: number, radius: number, paint: Paint): VoxelModel {
  const reach = Math.ceil(radius);
  model.record({ type: 'ellipsoid', centre: [cx + 0.5, cy + 0.5, cz + 0.5], radii: [radius, radius / 1.2, radius], floor: -Infinity });
  for (let x = cx - reach; x <= cx + reach; x++) {
    for (let y = cy - reach; y <= cy + reach; y++) {
      for (let z = cz - reach; z <= cz + reach; z++) {
        const wobble = noise3(x, y, z, 29) * 1.4;
        if (Math.hypot(x - cx, (y - cy) * 1.2, z - cz) <= radius - wobble + 0.7) {
          const color = typeof paint === 'number' ? paint : paint(x, y, z);
          if (color !== null) model.set(x, y, z, color);
        }
      }
    }
  }
  return model;
}

export function ringAt(model: VoxelModel, cx: number, cz: number, radius: number, thickness: number, y: number, color: number, kind?: VoxelKind): VoxelModel {
  const reach = Math.ceil(radius);
  for (let x = cx - reach; x <= cx + reach; x++) {
    for (let z = cz - reach; z <= cz + reach; z++) {
      const d = Math.hypot(x - cx + 0.5, z - cz + 0.5);
      if (d <= radius && d >= radius - thickness) model.set(x, y, z, color, kind);
    }
  }
  return model;
}

export const blink = (rate: number, phase = 0) => (part: Object3D, time: number, seed: number) => {
  part.visible = Math.sin(time * rate + phase + seed) > -0.3;
};

export const spin = (rate: number) => (part: Object3D, time: number, seed: number) => {
  part.rotation.y = time * rate + seed;
};

const turn = (pivotX: number, pivotY: number, rate: number) => (part: Object3D, time: number, seed: number) => {
  const angle = time * rate + seed;
  const x = pivotX * MODEL_VOXEL_SIZE;
  const y = pivotY * MODEL_VOXEL_SIZE;
  part.rotation.z = angle;
  part.position.set(x - (x * Math.cos(angle) - y * Math.sin(angle)), y - (x * Math.sin(angle) + y * Math.cos(angle)), 0);
};

export const flicker = (part: Object3D, time: number, seed: number) => {
  const beat = Math.floor(time * 9 + seed * 3);
  part.visible = noise3(beat, seed, 0, 41) > 0.05;
};

export function badge(model: VoxelModel, x: number, y: number, z: number, color: number, kind?: VoxelKind): void {
  for (const cell of glyphCells(SYMBOLS.directorate!)) model.set(x + cell.x, y + cell.y, z, color, kind);
}

const streetLamp: Builder = (seed) => {
  const style = seed % 4;
  const top = style === 3 ? 46 : 40;
  const reach = style === 2 ? 7 : 4;
  const pole = CITY.graphite;
  const light = 0xdf126e;
  const model = new VoxelModel().fill(-3, 0, -3, 2, 0, 2, darken(CITY.darkSteel, 0.2));
  model.fill(-2, 1, -2, 1, 3, 1, (x, y, z) => (y === 3 ? lighten(CITY.darkSteel, 0.2) : jitter(CITY.darkSteel, 0.03, noise3(x, y, z, 5))));
  for (const [x, z] of [[-3, -3], [2, -3], [-3, 2], [2, 2]] as const) model.set(x, 1, z, CITY.steel);
  model.fill(-1, 4, -1, 0, top, 0, (x, y, z) => jitter(x + z > -1 ? lighten(pole, 0.08) : pole, 0.015, noise3(x, y, z, 9)));
  model.fill(-1, 6, 1, 0, 10, 1, CITY.darkSteel).set(0, 8, 1, CITY.steel);
  model.fill(-2, 13, -2, 1, 13, 1, CITY.band);
  model.fill(-2, 16, -2, 1, top - 5, 1, CITY.iron);
  for (const z of [-2, 1]) {
    model.fill(-1, 18, z, 0, top - 7, z, light, VOXEL_EMISSIVE);
    model.fill(-2, top - 5, z, 1, top - 4, z, CITY.panel);
  }
  model.fill(-2, 16, -2, 1, 16, 1, CITY.panelJoint);
  model.fill(-2, top - 1, -2, 1, top, 1, CITY.darkSteel);
  const head = (dir: 1 | -1): void => {
    const z = (value: number): number => value * dir;
    model.fill(-1, top + 1, z(1), 0, top + 1, z(2 + reach), pole);
    for (let k = 1; k <= 3; k++) model.fill(-1, top - 3 + k, z(k), 0, top - 3 + k, z(k), pole);
    model.fill(-3, top, z(3 + reach), 2, top + 1, z(8 + reach), (_x, y) => (y === top + 1 ? lighten(pole, 0.1) : pole));
    model.fill(-2, top + 2, z(4 + reach), 1, top + 2, z(7 + reach), lighten(pole, 0.05));
    model.fill(-3, top - 1, z(3 + reach), 2, top - 1, z(8 + reach), CITY.darkSteel);
    model.fill(-2, top - 1, z(4 + reach), 1, top - 1, z(7 + reach), light, VOXEL_EMISSIVE);
    model.fill(-2, top, z(9 + reach), 1, top + 1, z(9 + reach), light, VOXEL_EMISSIVE);
    for (const x of [-3, 2]) model.fill(x, top + 2, z(3 + reach), x, top + 2, z(8 + reach), CITY.panel);
    model.fill(-1, top + 2, z(4 + reach), 0, top + 2, z(7 + reach), light, VOXEL_EMISSIVE);
  };
  head(1);
  if (style === 1) head(-1);
  if (style === 3) {
    model.fill(-6, 28, 2, 5, 38, 2, CITY.ink);
    badge(model, -5, 30, 3, CITY.panel);
    model.fill(-6, 28, 3, 5, 28, 3, CITY.amber, VOXEL_EMISSIVE);
  }
  return parts(model, top + 3);
};

const pathLight: Builder = (seed) => {
  const style = seed % 4;
  const body = CITY.graphite;
  const lit: Paint = (x, y, z) => jitter(x + z > -1 ? lighten(body, 0.08) : body, 0.015, noise3(x, y, z, 9));
  const model = new VoxelModel().fill(-3, 0, -3, 2, 0, 2, darken(CITY.darkSteel, 0.2)).fill(-2, 1, -2, 1, 1, 1, CITY.darkSteel);
  if (style === 3) {
    model.fill(-3, 2, -1, -2, 13, 0, lit).fill(1, 2, -1, 2, 13, 0, lit);
    model.fill(-1, 10, -1, 0, 12, 0, (_x, y) => (y === 11 ? CITY.led : darken(CITY.led, 0.3)), VOXEL_EMISSIVE);
    model.fill(-3, 14, -1, 2, 14, 0, CITY.graphite).fill(-2, 15, -1, 1, 15, 0, lighten(body, 0.1)).fill(-3, 5, -1, -2, 5, 0, CITY.band).fill(1, 5, -1, 2, 5, 0, CITY.band);
    return parts(model, 16);
  }
  const top = style === 1 ? 14 : 10;
  cylinder(model, 0, 0, 1.6, 2, top - 5, lit);
  cylinder(model, 0, 0, 1.7, 5, 5, CITY.band);
  if (style === 2) {
    cylinder(model, 0, 0, 1.6, top - 4, top, lit);
    cylinder(model, 0, 0, 2.9, top + 1, top + 1, darken(body, 0.1));
    cylinder(model, 0, 0, 2.2, top, top, CITY.led, VOXEL_EMISSIVE);
    cylinder(model, 0, 0, 1.2, top + 1, top + 1, CITY.led, VOXEL_EMISSIVE);
    cylinder(model, 0, 0, 2.2, top + 2, top + 2, lighten(body, 0.1));
    return parts(model, top + 3);
  }
  for (let y = top - 4; y <= top; y++) cylinder(model, 0, 0, 1.6, y, y, y % 2 === 0 ? CITY.led : body, y % 2 === 0 ? VOXEL_EMISSIVE : undefined);
  cylinder(model, 0, 0, 2.2, top + 1, top + 1, body);
  cylinder(model, 0, 0, 1.2, top + 2, top + 2, lighten(body, 0.14));
  return parts(model, top + 3);
};

const bollard: Builder = (seed) => {
  const style = seed % 4;
  const model = new VoxelModel();
  const post = pick([CITY.darkSteel, 0x3a4248, 0x2f3a34], seed, 2);
  const lit = (color: number): Paint => (x, y, z) => jitter(x + z > 0 ? lighten(color, 0.08) : color, 0.025, noise3(x, y, z, 13));
  if (style === 1) {
    model.fill(-3, 0, -3, 2, 0, 2, darken(CITY.concrete, 0.3));
    model.fill(-3, 1, -3, 2, 7, 2, (x, y, z) => (y <= 2 ? jitter(darken(CITY.concrete, 0.16), 0.04, noise3(x, y, z, 3)) : jitter(CITY.concrete, 0.035, noise3(x, y, z, 3))));
    model.fill(-2, 8, -2, 1, 8, 1, lighten(CITY.concrete, 0.12));
    for (const [x, z] of [[-3, -3], [2, -3], [-3, 2], [2, 2]] as const) model.remove(x, 7, z);
    model.fill(-3, 5, -3, 2, 5, 2, (x, _y, z) => (Math.floor((x + z + 12) / 2) % 2 === 0 ? CITY.amber : CITY.ink));
    return parts(model, 10);
  }
  if (style === 2) {
    cylinder(model, 0, 0, 3.4, 0, 0, darken(post, 0.25));
    cylinder(model, 0, 0, 3, 1, 3, lit(post));
    cylinder(model, 0, 0, 2.6, 4, 4, CITY.amber);
    cylinder(model, 0, 0, 2, 5, 5, lit(post));
    cylinder(model, 0, 0, 1.2, 6, 6, lighten(post, 0.2));
    return parts(model, 7);
  }
  const top = style === 3 ? 12 : 9;
  const radius = style === 3 ? 1.6 : 2.2;
  cylinder(model, 0, 0, radius + 1, 0, 0, darken(post, 0.3));
  cylinder(model, 0, 0, radius, 1, top - 1, lit(post));
  cylinder(model, 0, 0, radius - 0.6, top, top, lighten(post, 0.14));
  if (style === 3) {
    cylinder(model, 0, 0, radius + 0.2, top - 3, top - 2, CITY.led, VOXEL_EMISSIVE);
    model.set(0, top + 1, 0, CITY.steel).set(-1, top + 1, -1, CITY.steel);
  } else {
    cylinder(model, 0, 0, radius + 0.15, top - 3, top - 3, CITY.amber);
    cylinder(model, 0, 0, radius + 0.15, top - 5, top - 5, CITY.amber);
    model.paintExisting(-3, 1, -3, 2, 2, 2, (x, y, z) => jitter(darken(post, 0.15), 0.05, noise3(x, y, z, 21)));
  }
  return parts(model, top + 2);
};

const streetBench: Builder = (seed) => {
  const style = seed % 4;
  const model = new VoxelModel();
  const right = style === 3 ? 2 : 6;
  for (const x of [-6, style === 3 ? 1 : 5]) model.fill(x, 0, -3, x, 6, 2, CITY.iron);
  model.fill(-7, 6, -3, right, 6, 3, (_x, _y, z) => (z % 2 === 0 ? CITY.composite : darken(CITY.composite, 0.2)));
  if (style !== 1) {
    for (const x of [-6, style === 3 ? 1 : 5]) model.fill(x, 7, -4, x, 14, -4, CITY.iron);
    model.fill(-7, 9, -5, right, 13, -5, (_x, y) => (y % 2 === 0 ? CITY.composite : null));
  }
  if (style === 2) for (const x of [-7, 6]) model.fill(x, 7, -3, x, 9, 2, CITY.iron).fill(x, 10, -3, x, 10, 2, CITY.composite);
  if (style === 3) {
    model.fill(3, 0, -4, 7, 7, 3, grain(CITY.concrete, 0.02)).fill(4, 8, -3, 6, 8, 2, CITY.soil);
    model.fill(4, 9, -2, 6, 12, 1, CITY.leaf).fill(5, 13, -1, 5, 14, 0, CITY.leafLight);
  }
  model.fill(-6, 5, 3, right - 1, 5, 3, darken(0x4fe3ff, 0.45), VOXEL_EMISSIVE);
  return parts(model, 15);
};

const litterBin: Builder = (seed) => {
  const body = pick([0x2f4a3a, 0x2a3a5a, 0x3a3e42, 0x5a2a24], seed);
  const model = cylinder(new VoxelModel(), 0, 0, 3.4, 0, 0, darken(body, 0.35));
  cylinder(model, 0, 0, 3.2, 1, 9, (x, y, z) => {
    if (y === 1) return darken(body, 0.25);
    const slat = (Math.round(Math.atan2(z + 0.5, x + 0.5) * 2.6) + 8) % 2 === 0;
    return jitter(slat ? lighten(body, 0.08) : darken(body, 0.12), 0.02, noise3(x, y, z, 3));
  });
  cylinder(model, 0, 0, 3.5, 10, 10, lighten(body, 0.12));
  cylinder(model, 0, 0, 3, 11, 11, body);
  cylinder(model, 0, 0, 1.8, 12, 12, lighten(body, 0.16));
  model.fill(-2, 10, 2, 1, 10, 2, CITY.ink).fill(-2, 11, 1, 1, 11, 2, CITY.ink);
  model.fill(-1, 4, 3, 0, 7, 3, CITY.paper).fill(-1, 5, 3, 0, 5, 3, body);
  return parts(model, 13);
};

const vendingMachine: Builder = (seed) => {
  const glow = pick(NEON, seed);
  const shell = pick([0x1e2830, 0x8a2a2a, 0xd8d6cc, 0x2a3a5a], seed, 2);
  const goods = [0xd8322a, 0x3fbf7f, 0xe8a21c, 0x4fe3ff, 0xd8d6cc, 0xff4fa8, 0x2f6ad8];
  const model = new VoxelModel().fill(-6, 0, -7, 5, 0, -1, CITY.ink);
  model.fill(-6, 1, -7, 5, 28, -1, (x, y, z) => (y === 28 ? lighten(shell, 0.1) : x === -6 || x === 5 ? darken(shell, 0.18) : jitter(shell, 0.02, noise3(x, y, z, 4))));
  model.fill(-6, 24, 0, 5, 31, 0, CITY.ink).fill(-6, 29, -7, 5, 31, -1, shell);
  for (const cell of textCells('POP')) model.set(cell.x - 6, 25 + cell.y, 1, glow, VOXEL_EMISSIVE);
  for (const x of [-7, 6]) {
    model.fill(x, 1, -6, x, 30, -1, CITY.graphite);
    model.fill(x, 6, -1, x, 22, -1, glow, VOXEL_EMISSIVE);
  }
  model.fill(-6, 5, 0, 2, 23, 0, darken(shell, 0.3));
  for (let y = 6; y <= 22; y++) {
    for (let x = -5; x <= 1; x++) {
      if (y % 4 === 1) model.set(x, y, -1, CITY.steel);
      else if (y === 22) model.set(x, y, -1, lighten(glow, 0.5), VOXEL_EMISSIVE);
      else model.set(x, y, -1, x % 2 === 0 ? 0x0e1216 : (goods[(Math.floor(y / 4) * 3 + x + 9 + seed) % goods.length] as number));
    }
  }
  model.fill(-5, 6, 0, 1, 22, 0, CITY.glass, VOXEL_GLASS);
  model.fill(3, 5, 0, 4, 23, 0, CITY.darkSteel);
  model.fill(3, 19, 0, 4, 20, 0, darken(CITY.green, 0.2), VOXEL_EMISSIVE);
  model.fill(3, 13, 0, 4, 17, 0, (x, y) => ((x + y) % 2 === 0 ? CITY.steel : CITY.iron)).set(4, 11, 0, CITY.amber).set(3, 11, 0, CITY.ink);
  model.fill(-5, 1, 0, 1, 4, 0, (_x, y) => (y === 4 ? CITY.steel : y === 1 ? CITY.ink : 0x0a0c0e)).fill(-6, 1, 0, -6, 4, 0, darken(shell, 0.3)).fill(2, 1, 0, 5, 4, 0, darken(shell, 0.3));
  model.fill(-6, 5, 1, 2, 5, 1, darken(shell, 0.4));
  return parts(model, 32);
};

const dumpster: Builder = (seed) => {
  const body = pick([0x2f5a3a, 0x2f4a6a, 0x6a3a22], seed);
  const lid = pick([CITY.ink, darken(body, 0.35), 0x2a2e31], seed, 1);
  const open = seed % 3 === 0;
  const model = new VoxelModel();
  for (const x of [-12, 11]) for (const z of [-5, 4]) model.set(x, 0, z, CITY.rubber).set(x, 1, z, CITY.iron);
  for (let y = 2; y <= 13; y++) {
    const front = y >= 8 ? 5 : 4;
    model.fill(-14, y, -6, 13, y, front, (x, vy, z) => {
      const face = z === front || z === -6 || x === -14 || x === 13;
      if (!face) return body;
      if ((x + 14) % 7 === 0 || x === 13) return darken(body, 0.28);
      if (vy === 13) return lighten(body, 0.14);
      if (vy <= 3 || (vy === 4 && noise3(x, z, 1, 5) > 0.5)) return darken(body, 0.22 + noise3(x, vy, z, 5) * 0.12);
      return jitter(body, 0.04, noise3(x, vy, z, 3));
    });
  }
  model.fill(-13, 7, 5, 12, 7, 5, darken(body, 0.3));
  for (const x of [-15, 14]) model.fill(x, 5, -5, x, 7, 4, CITY.iron).fill(x, 10, -1, x, 11, 0, CITY.steel);
  model.fill(-5, 9, 6, 4, 11, 6, CITY.paper).fill(-4, 10, 6, -1, 10, 6, CITY.ink).fill(1, 10, 6, 3, 10, 6, darken(CITY.paper, 0.3));
  const lidRow = (x0: number, x1: number, lift: number) => {
    for (let z = -7; z <= 6; z++) {
      const y = 14 + Math.round(((z + 7) * lift) / 13);
      model.fill(x0, y, z, x1, y, z, (x) => (z === 6 ? darken(lid, 0.2) : (x - x0) % 3 === 1 ? lighten(lid, 0.1) : lid));
    }
    model.fill(x0 + 1, 13, -7, x0 + 2, 13, -7, CITY.steel).fill(x1 - 2, 13, -7, x1 - 1, 13, -7, CITY.steel);
  };
  lidRow(-14, -1, 0);
  lidRow(0, 13, open ? 3 : 0);
  if (open) model.fill(2, 13, -4, 10, 13, 3, (x, _y, z) => (noise3(x, z, seed, 9) > 0.5 ? 0x1e2224 : 0x3a3e40)).fill(4, 14, -2, 7, 14, 1, 0x1e2224);
  return parts(model, open ? 19 : 16);
};

const streetTree: Builder = (seed) => {
  const model = new VoxelModel().fill(-5, 0, -5, 4, 4, 4, grain(CITY.concrete));
  model.fill(-4, 5, -4, 3, 5, 3, CITY.soil).fill(-5, 5, -5, 4, 5, -5, CITY.concrete).fill(-5, 5, 4, 4, 5, 4, CITY.concrete);
  model.fill(-5, 5, -5, -5, 5, 4, CITY.concrete).fill(4, 5, -5, 4, 5, 4, CITY.concrete);
  model.fill(-1, 5, -1, 0, 22, 0, grain(0x4a3420, 0.05));
  const leaf: Paint = (x, y, z) => {
    const shade = noise3(x, y, z, seed + 3);
    return shade > 0.8 ? CITY.leafLight : shade < 0.25 ? CITY.leafDark : CITY.leaf;
  };
  blob(model, 0, 27, 0, 7.5, leaf);
  blob(model, 3, 23, -2, 4.5, leaf);
  return parts(model, 35);
};

const utilityPole: Builder = () => {
  const model = new VoxelModel().fill(-2, 0, -2, 1, 2, 1, grain(CITY.concrete));
  model.fill(-1, 3, -1, 0, 50, 0, grain(CITY.steel, 0.02)).fill(-1, 22, -1, 0, 23, 0, CITY.band);
  model.fill(-1, 3, -2, 0, 44, -2, CITY.rubber);
  model.fill(-9, 45, -1, 8, 46, 0, CITY.darkSteel);
  for (const x of [-8, -3, 2, 7]) model.fill(x, 47, -1, x, 48, -1, 0x9aa2a6);
  model.fill(1, 30, -2, 4, 39, 1, grain(CITY.darkSteel, 0.02)).fill(1, 29, -1, 4, 29, 0, CITY.iron).fill(4, 36, -1, 4, 38, 0, CITY.amber);
  model.fill(-1, 12, 1, 0, 18, 1, CITY.paper).fill(-1, 14, 1, 0, 15, 1, CITY.red);
  const led = new VoxelModel().set(5, 33, 0, CITY.green, VOXEL_EMISSIVE);
  return parts(model, 51, [{ model: led, animate: blink(1.3) }]);
};

const precursorPylon: Builder = (seed) => {
  const plate = 0x1c2026;
  const seam = 0x7fe8ff;
  const model = new VoxelModel().fill(-3, 0, -3, 2, 1, 2, grain(0x2a2e34, 0.03));
  const bend = (y: number): number => Math.round(Math.sin(y / 13 + (seed % 7) * 0.6) * 2.4 * Math.min(1, y / 30));
  for (let y = 2; y <= 46; y++) cylinder(model, bend(y), 0, y < 8 ? 2.4 : 1.7, y, y, (x, yy, z) => jitter(plate, 0.05, noise3(x, yy, z, 19)));
  const top = bend(46);
  model.fill(top - 3, 47, -1, top + 2, 48, 0, plate);
  for (const x of [top - 3, top + 2]) model.fill(x, 49, -1, x, 58, 0, plate).set(x, 59, -1, seam, VOXEL_EMISSIVE).set(x, 59, 0, seam, VOXEL_EMISSIVE);
  const animated: AnimatedPart[] = [];
  for (let ring = 0; ring < 5; ring++) {
    const y = 10 + ring * 8;
    const glow = ringAt(new VoxelModel(), bend(y), 0, 2.6, 1, y, darken(seam, 0.25), VOXEL_EMISSIVE);
    animated.push({ model: glow, animate: blink(2.2, -ring * 0.9) });
  }
  return parts(model, 60, animated);
};

const parkedCar: Builder = (seed) => {
  const body = pick([0x8a2f2f, 0x2f4a6a, 0xb8b2a0, 0x3a3e42, 0xc99a1c, 0x4a5a3a], seed);
  const shade = darken(body, 0.3);
  const sheen = lighten(body, 0.14);
  const tint = 0x1c262e;
  const model = new VoxelModel().fill(-13, 1, -5, 12, 2, 4, CITY.iron);
  model.fill(-15, 3, -6, 14, 7, 5, (x, y, z) => (y === 3 ? shade : jitter(body, 0.025, noise3(x, y, z, 5))));
  model.fill(-15, 8, -6, 14, 8, 5, (x, _y, z) => (z === -6 || z === 5 ? body : x > 6 || x < -10 ? sheen : body));
  for (let y = 9; y <= 13; y++) {
    const rear = -10 + Math.round((y - 9) * 0.75);
    const front = 7 - (y - 9);
    model.fill(rear, y, -5, front, y, 4, (x, _y, z) => {
      const side = z === -5 || z === 4;
      if (y === 9) return body;
      if (side && (x === rear || x === front || x === -2 || x === -1)) return body;
      if (!side && (x === rear || x === front) && (z === -4 || z === 3)) return body;
      return y === 12 && (x + z) % 5 === 0 ? lighten(tint, 0.35) : tint;
    });
  }
  model.fill(-7, 14, -5, 3, 14, 4, (_x, _y, z) => (z === -5 || z === 4 ? body : sheen));
  for (const z of [-6, 5]) {
    for (const x of [-3, 5]) model.fill(x, 4, z, x, 8, z, shade);
    model.set(-5, 7, z, CITY.steel).set(3, 7, z, CITY.steel);
    for (const cx of [-10, 9]) {
      for (let x = cx - 4; x <= cx + 3; x++) for (let y = 3; y <= 6; y++) if (Math.hypot(x + 0.5 - cx, y - 2) <= 4) model.set(x, y, z, CITY.ink);
    }
  }
  for (const cx of [-10, 9]) {
    for (let x = cx - 3; x <= cx + 2; x++) {
      for (let y = 0; y <= 5; y++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 3);
        if (d > 3) continue;
        const color = d < 1 ? CITY.iron : d < 2 ? CITY.steel : CITY.rubber;
        model.set(x, y, -7, color).set(x, y, 6, color).set(x, y, -6, CITY.rubber).set(x, y, 5, CITY.rubber);
      }
    }
  }
  model.set(6, 9, -7, shade).set(6, 9, 6, shade);
  model.fill(14, 3, -6, 14, 4, 5, CITY.iron).fill(-15, 3, -6, -15, 4, 5, CITY.iron);
  model.fill(14, 5, -2, 14, 6, 1, (_x, y, z) => ((y + z) % 2 === 0 ? CITY.ink : CITY.iron));
  model.fill(14, 6, -5, 14, 7, -4, CITY.lamp, VOXEL_EMISSIVE).fill(14, 6, 3, 14, 7, 4, CITY.lamp, VOXEL_EMISSIVE);
  model.fill(-15, 6, -5, -15, 7, -4, CITY.red, VOXEL_EMISSIVE).fill(-15, 6, 3, -15, 7, 4, CITY.red, VOXEL_EMISSIVE);
  model.fill(-15, 5, -1, -15, 5, 0, CITY.paper);
  if (body === 0xc99a1c) model.fill(-4, 15, -2, -1, 15, 1, CITY.ink).fill(-4, 16, -2, -1, 16, 1, CITY.lamp, VOXEL_EMISSIVE);
  return parts(model, 17);
};

const foodStall: Builder = (seed) => {
  const stripe = pick(NEON, seed);
  const model = new VoxelModel().fill(-14, 0, -2, 13, 12, 5, grain(CITY.steel, 0.03));
  model.fill(-15, 13, -3, 14, 13, 6, lighten(CITY.steel, 0.25));
  model.fill(-14, 2, 6, 13, 3, 6, darken(CITY.steel, 0.3));
  for (const x of [-15, 14]) model.fill(x, 0, -7, x, 27, -7, CITY.iron);
  model.fill(-16, 28, -8, 15, 28, 7, (x) => (Math.floor((x + 16) / 4) % 2 === 0 ? darken(stripe, 0.25) : CITY.paper));
  model.fill(-16, 26, 7, 15, 27, 7, (x) => (Math.floor((x + 16) / 4) % 2 === 0 ? darken(stripe, 0.25) : CITY.paper));
  model.fill(-13, 29, -3, 12, 37, -2, CITY.ink);
  for (const cell of textCells('RAMEN')) model.set(cell.x - 10, 31 + cell.y, -1, CITY.pink, VOXEL_EMISSIVE);
  model.fill(-15, 25, 7, 14, 25, 7, stripe, VOXEL_EMISSIVE);
  for (const x of [-12, 11]) {
    model.fill(x, 18, 6, x, 26, 6, CITY.ink);
    model.fill(x - 1, 19, 6, x + 1, 23, 7, CITY.amber, VOXEL_EMISSIVE);
  }
  model.fill(-12, 4, 6, 11, 11, 6, CITY.ink);
  for (const cell of glyphCells(SYMBOLS.bowl!)) model.set(cell.x - 4, 5 + cell.y, 7, stripe, VOXEL_EMISSIVE);
  for (const x of [-11, 4]) model.fill(x, 7, 7, x + 6, 7, 7, CITY.pink, VOXEL_EMISSIVE);
  cylinder(model, -7, 1, 2.5, 14, 17, CITY.darkSteel);
  model.fill(4, 14, -1, 10, 14, 3, CITY.darkSteel).fill(5, 15, 0, 9, 15, 2, 0xff7a2a, VOXEL_EMISSIVE);
  const steam = new VoxelModel().fill(-8, 19, 0, -7, 21, 1, 0xc8ccd0).fill(-7, 23, 1, -6, 24, 2, 0xb8bcc0);
  return parts(model, 38, [{ model: steam, animate: rise(1.2, 0.35) }]);
};

export function rise(rate: number, reach: number) {
  return (part: Object3D, time: number, seed: number) => {
    const phase = (time * rate + seed * 0.13) % 1;
    part.position.y = phase * reach;
    part.scale.setScalar(1 - phase * 0.5);
    part.visible = phase < 0.85;
  };
}

const checkpointBarrier: Builder = () => {
  const model = new VoxelModel().fill(-8, 0, -2, -5, 14, 1, (x, y, z) => (y >= 11 && y <= 12 ? CITY.band : jitter(CITY.panel, 0.015, noise3(x, y, z, 0))));
  model.fill(-8, 15, -2, -5, 15, 1, CITY.ink);
  model.fill(-4, 12, -1, 7, 13, 0, (x) => (Math.floor((x + 4) / 3) % 2 === 0 ? CITY.red : CITY.panel));
  model.fill(7, 0, -1, 7, 11, 0, CITY.iron);
  const lamp = new VoxelModel().fill(-7, 16, -1, -6, 17, 0, CITY.red, VOXEL_EMISSIVE);
  return parts(model, 18, [{ model: lamp, animate: blink(3) }]);
};

const steamVent: Builder = () => {
  const model = new VoxelModel().fill(-6, 0, -6, 5, 0, 5, (x, _y, z) => (x === -6 || x === 5 || z === -6 || z === 5 ? CITY.steel : x % 2 === 0 ? CITY.darkSteel : 0x0c0e10));
  const steam = new VoxelModel();
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(noise3(i, 1, 0, 53) * 8) - 4;
    const z = Math.floor(noise3(i, 2, 0, 53) * 8) - 4;
    const y = 2 + Math.floor(noise3(i, 3, 0, 53) * 10);
    steam.fill(x, y, z, x + 1, y + 1, z + 1, i % 2 === 0 ? 0xc8ccd0 : 0xa8acb0);
  }
  return parts(model, 1, [{ model: steam, animate: rise(0.7, 0.6) }]);
};

interface SignDesign {
  readonly word?: string;
  readonly symbol?: string;
}

const NEON_DESIGNS: readonly SignDesign[] = [{ word: 'EAT' }, { symbol: 'bowl' }, { word: 'OPEN' }, { symbol: 'heart' }, { word: '24H' }, { symbol: 'eye' }];
const BAR_DESIGNS: readonly SignDesign[] = [{ word: 'BAR' }, { symbol: 'cup' }];
const SIGN_TRIM = [0xf4f0ff, 0xffb35a, 0xf4f0ff, 0x4fe3ff] as const;

const neonSignOf = (glow: number, designs: readonly SignDesign[] = NEON_DESIGNS): Builder => (seed) => {
  const design = designs[seed % designs.length] as SignDesign;
  const trim = SIGN_TRIM[seed % SIGN_TRIM.length] as number;
  const model = new VoxelModel();
  const lit = new VoxelModel();
  if (design.word) {
    const width = textWidth(design.word);
    const left = -Math.floor(width / 2);
    const right = left + width - 1;
    model.fill(left - 2, 17, -8, right + 2, 27, -7, CITY.ink);
    for (let x = left - 2; x <= right + 2; x++) for (const y of [17, 27]) lit.set(x, y, -6, darken(trim, 0.2), VOXEL_EMISSIVE);
    for (let y = 18; y <= 26; y++) for (const x of [left - 2, right + 2]) lit.set(x, y, -6, darken(trim, 0.2), VOXEL_EMISSIVE);
    for (const cell of textCells(design.word)) lit.set(left + cell.x, 20 + cell.y, -6, glow, VOXEL_EMISSIVE);
  } else {
    const glyph = SYMBOLS[design.symbol ?? 'heart'] as Glyph;
    const width = Math.max(...glyph.map((row) => row.length));
    model.fill(-1, 15, -8, 0, 16, -6, CITY.iron).fill(-6, 15, -6, 5, 15, -6, CITY.iron);
    const at = (cell: { x: number; y: number }, dx: number, dy: number): [number, number] => [-width + cell.x * 2 + dx, 17 + cell.y * 2 + dy];
    for (const cell of glyphOutline(glyph)) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) lit.set(...at(cell, dx, dy), -6, glow, VOXEL_EMISSIVE);
    for (const cell of glyphInterior(glyph)) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) model.set(...at(cell, dx, dy), -7, darken(glow, 0.7));
  }
  return parts(model, 30, [{ model: lit, animate: flicker }]);
};

const neonSign = neonSignOf(0xff4fa8);
const neonSignCyan = neonSignOf(0x4fe3ff);
const neonSignAcid = neonSignOf(0xb6ff4f);
const barSign = neonSignOf(0xff4fa8, BAR_DESIGNS);

const floodMast: Builder = (seed) => {
  const style = seed % 4;
  const top = style === 3 ? 33 : 43;
  const model = new VoxelModel().fill(-3, 0, -3, 2, 2, 2, (x, y, z) => (y === 2 ? lighten(CITY.concrete, 0.1) : jitter(CITY.concrete, 0.04, noise3(x, y, z, 3))));
  for (const [x, z] of [[-3, -3], [2, -3], [-3, 2], [2, 2]] as const) model.set(x, 3, z, CITY.steel);
  model.fill(-2, 3, -2, 1, 3, 1, CITY.darkSteel);
  model.fill(-1, 4, -1, 0, top, 0, (x, y, z) => jitter(x + z > -1 ? CITY.panel : darken(CITY.panel, 0.08), 0.015, noise3(x, y, z, 5)));
  model.fill(-1, 18, -1, 0, 21, 0, CITY.band);
  if (top > 33) model.fill(-1, 30, -1, 0, 31, 0, CITY.band);
  model.fill(-2, 8, 1, -2, top - 9, 1, CITY.iron).fill(1, 8, 1, 1, top - 9, 1, CITY.iron);
  for (let y = 9; y <= top - 10; y += 3) model.fill(-1, y, 1, 0, y, 1, CITY.steel);
  model.fill(-2, 5, -3, 1, 9, -2, CITY.darkSteel).fill(-1, 7, -4, 0, 8, -4, CITY.steel).set(0, 9, -4, CITY.green, VOXEL_EMISSIVE);
  const lamp = (x: number): void => {
    model.fill(x + 1, top - 2, -1, x + 3, top - 1, 0, CITY.iron);
    model.fill(x, top - 8, -3, x + 4, top - 3, 1, (_x, y) => (y === top - 3 ? lighten(CITY.darkSteel, 0.15) : CITY.darkSteel));
    for (let y = top - 7; y <= top - 4; y += 2) model.fill(x, y, -4, x + 4, y, -4, CITY.iron);
    model.fill(x, top - 8, 2, x + 4, top - 3, 2, CITY.iron);
    model.fill(x + 1, top - 7, 2, x + 3, top - 4, 2, (vx, vy) => ((vx + vy) % 2 === 0 ? 0xe8f4ff : 0xcfe8ff), VOXEL_EMISSIVE);
    model.fill(x, top - 3, 3, x + 4, top - 3, 3, CITY.darkSteel);
  };
  if (style === 1) {
    model.fill(-3, top - 1, -1, 2, top, 0, CITY.iron);
    lamp(-3);
  } else {
    model.fill(-7, top - 1, -1, 6, top, 0, CITY.iron);
    for (const x of [-7, 2]) lamp(x);
    if (style === 2) {
      model.fill(-7, top - 10, -1, 6, top - 9, 0, CITY.iron);
      for (const x of [-7, 2]) {
        model.fill(x, top - 15, -3, x + 4, top - 11, 1, CITY.darkSteel).fill(x, top - 15, 2, x + 4, top - 11, 2, CITY.iron);
        model.fill(x + 1, top - 14, 2, x + 3, top - 12, 2, 0xe8f4ff, VOXEL_EMISSIVE);
      }
    }
  }
  const beacon = new VoxelModel().fill(-1, top + 1, -1, 0, top + 2, 0, CITY.red, VOXEL_EMISSIVE);
  return parts(model, top + 3, [{ model: beacon, animate: blink(2) }]);
};

export const holoFrame = (index: number, count: number, period: number) => (part: Object3D, time: number, seed: number) => {
  const clock = time / period + seed * 0.37;
  const showing = Math.floor(clock) % count === index;
  const settling = clock - Math.floor(clock) < 0.06;
  part.visible = showing && (!settling || noise3(Math.floor(time * 30), seed, index, 83) > 0.5);
};

const holoBillboard: Builder = (seed) => {
  const model = new VoxelModel().fill(-3, 0, -3, 2, 2, 2, grain(CITY.concrete));
  model.fill(-1, 3, -1, 0, 25, 0, grain(CITY.darkSteel, 0.02)).fill(-1, 12, -1, 0, 13, 0, CITY.band);
  model.fill(-9, 24, -1, 8, 25, 0, CITY.iron).fill(-9, 41, -1, 8, 42, 0, CITY.iron);
  model.fill(-9, 25, 0, 8, 25, 0, 0x4fe3ff, VOXEL_EMISSIVE).fill(-9, 41, 0, 8, 41, 0, 0x4fe3ff, VOXEL_EMISSIVE);
  const palettes: readonly (readonly [number, number])[] = [[0xff4fa8, 0x8a1f5a], [0x4fe3ff, 0x1a5a7a], [0xb6ff4f, 0x3a6a1a]];
  const [hot, cool] = pick(palettes, seed);
  const mark = new VoxelModel();
  for (let y = 27; y <= 39; y++) {
    for (let x = -8; x <= 7; x++) {
      const r = Math.hypot(x + 0.5, y - 33);
      if ((r > 4.2 && r < 5.6) || (Math.abs(x + 0.5) < 1 && Math.abs(y - 33) < 3) || (y === 33 && Math.abs(x + 0.5) < 3)) mark.set(x, y, 1, hot, VOXEL_EMISSIVE);
      else if (y % 3 === 0 && noise3(x, y, seed, 87) < 0.25) mark.set(x, y, 1, cool, VOXEL_EMISSIVE);
    }
  }
  const copy = new VoxelModel();
  for (let row = 0; row < 4; row++) {
    const y = 37 - row * 3;
    const length = 6 + Math.floor(noise3(seed, row, 0, 89) * 10);
    for (let x = -8; x < -8 + length; x++) if (noise3(x, row, seed, 91) > 0.18) copy.set(x, y, 1, row === 0 ? hot : 0xe8f4ff, VOXEL_EMISSIVE);
  }
  copy.fill(-8, 27, 1, 7, 27, 1, (x) => (x % 2 === 0 ? cool : null), VOXEL_EMISSIVE);
  return parts(model, 43, [
    { model: mark, animate: holoFrame(0, 2, 4.5) },
    { model: copy, animate: holoFrame(1, 2, 4.5) },
  ]);
};

const burnBarrel: Builder = (seed) => {
  const drum = pick([0x34444c, 0x2f4a3a, 0x5a2a24, 0x3a3e44], seed);
  const model = new VoxelModel();
  for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) {
    const d = Math.hypot(x + 0.5, z + 0.5);
    if (d > 3.3 && d < 4.9 && noise3(x, z, seed, 3) > 0.45) model.set(x, 0, z, darken(0x4a4440, noise3(z, x, 1, 3) * 0.4));
  }
  cylinder(model, 0, 0, 3.2, 0, 9, (x, y, z) => {
    const rust = noise3(x >> 1, y >> 1, z >> 1, seed + 7) > 0.6;
    const base = rust ? 0x7a4424 : drum;
    return jitter(y <= 1 ? darken(base, 0.25) : y >= 8 ? darken(base, 0.2) : base, 0.05, noise3(x, y, z, 5));
  });
  for (const y of [3, 7]) shellRing(model, 3.7, 1, y, lighten(drum, 0.12));
  ringAt(model, 0, 0, 3.4, 1.2, 10, lighten(drum, 0.08));
  cylinder(model, 0, 0, 2.2, 9, 9, 0x2a1a12);
  for (let k = 0; k < 6; k++) {
    const a = k * 1.047 + seed;
    model.set(Math.round(Math.cos(a) * 2.9 - 0.5), 2 + (k % 2) * 3, Math.round(Math.sin(a) * 2.9 - 0.5), k % 2 === 0 ? 0xff7a2a : 0xd8501a, VOXEL_EMISSIVE);
  }
  const fire = cylinder(new VoxelModel(), 0, 0, 2.2, 10, 10, 0xff7a2a, VOXEL_EMISSIVE);
  fire.fill(-1, 11, -1, 0, 11, 0, 0xffa04a, VOXEL_EMISSIVE).set(0, 12, -1, 0xffd86a, VOXEL_EMISSIVE).set(-2, 11, 0, 0xff9a3a, VOXEL_EMISSIVE).set(1, 11, 1, 0xff8a3a, VOXEL_EMISSIVE).set(-1, 12, 0, 0xffc04f, VOXEL_EMISSIVE).set(0, 13, -1, 0xffe8a0, VOXEL_EMISSIVE);
  return parts(model, 14, [{ model: fire, animate: flicker }]);
};

const shopAwning: Builder = (seed) => {
  const glow = pick(NEON, seed);
  const model = new VoxelModel();
  for (let z = -8; z <= 0; z++) {
    const y = 26 - Math.floor((z + 8) / 2);
    model.fill(-8, y, z, 7, y, z, 0x9fc8d8, VOXEL_GLASS);
    for (const x of [-8, -4, 0, 4, 7]) model.set(x, y, z, CITY.steel);
  }
  model.fill(-8, 21, 1, 7, 22, 1, CITY.darkSteel).fill(-8, 20, 1, 7, 20, 1, darken(glow, 0.15), VOXEL_EMISSIVE);
  model.fill(-8, 23, -8, -8, 26, 0, CITY.iron).fill(7, 23, -8, 7, 26, 0, CITY.iron);
  return parts(model, 27);
};

const securityCamera: Builder = (seed) => {
  const housing = pick([CITY.panel, CITY.panelJoint, CITY.panel], seed);
  const model = new VoxelModel().fill(-2, 24, -8, 1, 29, -8, CITY.iron);
  model.set(-2, 24, -8, CITY.steel).set(1, 29, -8, CITY.steel);
  model.fill(-1, 27, -7, 0, 27, -5, CITY.darkSteel).fill(-1, 26, -5, 0, 26, -5, CITY.darkSteel);
  model.fill(-2, 23, -4, 1, 26, -1, (x, y, z) => (y === 26 ? lighten(housing, 0.1) : jitter(housing, 0.02, noise3(x, y, z, 4))));
  model.fill(-2, 22, 0, 1, 25, 1, (_x, y) => (y === 25 ? lighten(housing, 0.1) : housing));
  model.fill(-3, 27, -4, 2, 27, 0, darken(housing, 0.15)).fill(-3, 26, 1, 2, 26, 2, darken(housing, 0.15));
  model.fill(-2, 22, 2, 1, 25, 2, CITY.ink).fill(-1, 23, 2, 0, 24, 2, CITY.cyan, VOXEL_EMISSIVE);
  model.fill(-3, 27, -3, 2, 27, -2, CITY.band);
  model.fill(1, 22, -7, 1, 25, -7, CITY.ink).fill(1, 22, -6, 1, 22, -5, CITY.ink);
  const led = new VoxelModel().set(1, 25, 3, CITY.red, VOXEL_EMISSIVE);
  return parts(model, 30, [{ model: led, animate: blink(2.4) }]);
};

const noticeBoard: Builder = (seed) => {
  const frame = CITY.darkSteel;
  const board = pick([0x6a5844, 0x3a4a52, 0x58483a], seed);
  const model = new VoxelModel().fill(-7, 11, -8, 6, 25, -8, frame);
  model.fill(-6, 12, -7, 5, 23, -7, (x, y, z) => jitter(board, 0.06, noise3(x, y, z, 7)));
  model.fill(-7, 11, -7, -7, 25, -6, frame).fill(6, 11, -7, 6, 25, -6, frame).fill(-7, 11, -7, 6, 11, -6, frame).fill(-7, 24, -7, 6, 25, -6, frame);
  model.fill(-7, 11, -6, 6, 11, -6, lighten(frame, 0.12));
  model.fill(-5, 24, -6, 4, 24, -6, (x) => (x % 3 === 2 ? null : darken(0x4fe3ff, 0.35)), VOXEL_EMISSIVE);
  const papers = [CITY.paper, 0xe8e4d8, 0xe8d088, 0xbcd4e0];
  const pins = [CITY.red, 0x2f6ad8, CITY.amber, CITY.green];
  let slot = 0;
  for (const y of [18, 12]) {
    for (const x of [-6, -2, 2]) {
      slot++;
      if (noise3(seed, slot, 0, 71) < 0.18) continue;
      const w = 2 + (noise3(seed, slot, 1, 71) > 0.5 ? 1 : 0);
      const h = 4 + (noise3(seed, slot, 2, 71) > 0.5 ? 1 : 0);
      const dx = noise3(seed, slot, 3, 71) > 0.6 ? 1 : 0;
      const sheet = papers[(slot + seed) % papers.length] as number;
      const top = Math.min(22, y + h);
      model.fill(x + dx, y + 1, -6, x + dx + w, top, -6, (vx, vy) => (vy < top - 1 && vy % 2 === 0 && vx < x + dx + w ? darken(sheet, 0.32) : sheet));
      model.set(x + dx + 1, top, -6, pins[(slot * 3 + seed) % pins.length] as number);
    }
  }
  return parts(model, 26);
};

const directorateSign: Builder = () => {
  const model = new VoxelModel().fill(-7, 15, -8, 6, 28, -7, grain(CITY.panel, 0.015));
  model.fill(-7, 27, -6, 6, 28, -6, CITY.band);
  badge(model, -5, 18, -6, CITY.ink);
  return parts(model, 29);
};

const counter: Builder = (seed) => {
  const face = pick([CITY.compositeDark, CITY.graphite, 0x382446], seed);
  const top = pick([CITY.panelJoint, CITY.steel, CITY.panel], seed, 3);
  const model = new VoxelModel().fill(-8, 0, -4, 7, 1, 3, CITY.ink);
  model.fill(-8, 2, -5, 7, 13, 4, (x, y, z) => {
    if (z !== -5 && z !== 4) return face;
    const column = (x + 8) % 4;
    if (column === 0 || y === 2 || y === 13) return darken(face, 0.3);
    if (y >= 4 && y <= 11) return jitter(lighten(face, 0.07), 0.02, noise3(x, y, z, 7));
    return face;
  });
  model.fill(-8, 14, -6, 7, 14, 6, darken(top, 0.28));
  model.fill(-8, 15, -6, 7, 15, 6, (x, y, z) => (z === -6 || z === 6 ? lighten(top, 0.08) : jitter(top, 0.025, noise3(x, y, z, 9))));
  model.fill(-7, 13, 4, 6, 13, 4, CITY.cyan, VOXEL_EMISSIVE);
  const item = seed % 5;
  if (item === 0) model.fill(2, 16, -3, 5, 17, -1, CITY.darkSteel).fill(3, 18, -3, 5, 18, -3, CITY.iron).set(4, 17, -1, CITY.green, VOXEL_EMISSIVE);
  if (item === 1) model.fill(-6, 16, -2, -3, 16, 1, CITY.paper).fill(-5, 17, -1, -2, 17, 1, darken(CITY.paper, 0.08));
  if (item === 2) model.fill(-2, 16, -3, 2, 16, 0, CITY.steel).fill(-1, 17, -2, 0, 17, -1, 0xb8642a);
  return parts(model, 19);
};

const shelving: Builder = (seed) => {
  const model = new VoxelModel();
  for (const x of [-7, 6]) model.fill(x, 0, -7, x, 28, -2, CITY.steel);
  const goods = [0xc8553a, 0x3a7ac8, 0xd8c26a, 0x5aa86a, 0xd8d0b8, 0x8a5ac8];
  for (const y of [1, 8, 15, 22]) {
    model.fill(-6, y, -7, 5, y, -2, darken(CITY.steel, 0.2));
    for (let x = -6; x <= 5; x += 3) {
      if (noise3(seed, x, y, 79) < 0.2) continue;
      const height = 2 + Math.floor(noise3(seed, x, y, 83) * 4);
      model.fill(x, y + 1, -6, x + 1, y + height, -3, goods[Math.floor(noise3(seed, x, y, 89) * goods.length)] as number);
    }
  }
  model.fill(-7, 28, -7, 6, 28, -2, darken(CITY.steel, 0.2));
  return parts(model, 29);
};

const table: Builder = (seed) => {
  const top = pick([CITY.composite, 0x8a857b, 0x3a4248, 0x6a4a32], seed);
  const model = new VoxelModel().fill(-6, 11, -6, 5, 11, 5, darken(top, 0.3));
  model.fill(-6, 12, -6, 5, 12, 5, (x, y, z) => (x === -6 || x === 5 || z === -6 || z === 5 ? lighten(top, 0.06) : jitter(top, 0.025, noise3(x, y, z, 4))));
  model.fill(-5, 9, -5, 4, 10, 4, (x, _y, z) => (x === -5 || x === 4 || z === -5 || z === 4 ? CITY.iron : null));
  for (const x of [-5, 3]) for (const z of [-5, 3]) model.fill(x, 1, z, x + 1, 8, z + 1, CITY.graphite).fill(x, 0, z, x + 1, 0, z + 1, CITY.iron);
  const item = seed % 4;
  if (item === 0) model.fill(1, 13, 0, 2, 14, 1, 0xd8d6cc).set(3, 14, 0, 0xd8d6cc).set(1, 14, 0, 0x3a2418);
  if (item === 1) model.fill(-4, 13, -3, -1, 13, 0, CITY.paper).fill(-3, 13, -1, 0, 13, 1, darken(CITY.paper, 0.08));
  if (item === 2) model.fill(-2, 13, -2, 1, 13, 1, 0xd8d6cc).fill(-1, 14, -1, 0, 14, 0, 0xb8642a);
  return parts(model, 15);
};

const chair: Builder = (seed) => {
  const seat = pick([0x8a2f2f, 0x2f4a6a, CITY.composite, 0x3a3e42], seed);
  const model = new VoxelModel().fill(-3, 5, -3, 2, 5, 2, CITY.iron);
  model.fill(-3, 6, -3, 2, 7, 2, (x, y, z) => (y === 7 && x > -3 && x < 2 && z > -3 && z < 2 ? lighten(seat, 0.1) : seat));
  for (const x of [-3, 2]) model.fill(x, 6, -4, x, 15, -4, CITY.iron).fill(x, 2, -2, x, 2, 1, CITY.darkSteel);
  model.fill(-2, 9, -4, 1, 14, -4, (x, y) => (y === 9 || y === 14 ? darken(seat, 0.2) : jitter(seat, 0.03, noise3(x, y, 0, 6))));
  model.fill(-3, 15, -4, 2, 15, -4, CITY.iron);
  for (const x of [-3, 2]) for (const z of [-3, 2]) model.fill(x, 0, z, x, 4, z, CITY.iron);
  return parts(model, 16);
};

const bed: Builder = (seed) => {
  const blanket = pick([0x6a3a4a, 0x3a5a6a, 0x5a6a3a, 0x4a4a5a], seed);
  const frame = pick([CITY.darkSteel, 0x4a3a2e, 0x3a4248], seed, 2);
  const model = new VoxelModel();
  for (const x of [-6, 5]) for (const z of [-7, 7]) model.fill(x, 0, z, x, 1, z, darken(frame, 0.2));
  model.fill(-6, 2, -7, 5, 3, 7, (_x, y) => (y === 2 ? darken(frame, 0.15) : frame));
  model.fill(-6, 4, -7, 5, 5, 6, (x, y, z) => (y === 4 ? darken(0xd8d4c6, 0.12) : jitter(0xd8d4c6, 0.02, noise3(x, y, z, 2))));
  model.fill(-6, 6, -2, 5, 6, 6, (x, y, z) => (z === -2 ? lighten(blanket, 0.18) : jitter(blanket, 0.04, noise3(x, y, z, 4))));
  model.fill(-6, 4, -2, -6, 5, 6, darken(blanket, 0.18)).fill(5, 4, -2, 5, 5, 6, darken(blanket, 0.18)).fill(-6, 4, 6, 5, 5, 6, darken(blanket, 0.18));
  model.fill(-6, 6, -1, 5, 6, -1, CITY.paper);
  model.fill(-5, 6, -6, 4, 6, -4, (x) => (x === -1 || x === 0 ? darken(CITY.paper, 0.12) : CITY.paper)).fill(-4, 7, -6, 3, 7, -5, lighten(CITY.paper, 0.05));
  model.fill(-6, 2, -8, 5, 12, -8, (x, y) => (x === -6 || x === 5 || y === 12 || y <= 3 ? frame : (x + y) % 3 === 0 ? darken(lighten(frame, 0.18), 0.12) : lighten(frame, 0.18)));
  model.fill(-6, 2, 7, 5, 6, 7, (x, y) => (x === -6 || x === 5 || y === 6 ? frame : lighten(frame, 0.1)));
  return parts(model, 13);
};

const storageLocker: Builder = () => {
  const body = CITY.graphite;
  const model = new VoxelModel().fill(-6, 0, -8, 5, 28, -3, grain(body, 0.02));
  model.fill(-6, 28, -8, 5, 28, -3, lighten(body, 0.15));
  model.paintExisting(-6, 0, -3, 5, 28, -3, (x, y) => (x === -2 || x === 2 ? darken(body, 0.35) : y >= 23 && y <= 26 && y % 2 === 1 ? darken(body, 0.5) : null));
  for (const x of [-3, 1, 5]) model.fill(x, 12, -2, x, 15, -2, CITY.steel);
  for (const x of [-5, -1, 3]) model.fill(x, 19, -2, x + 1, 20, -2, CITY.paper);
  model.fill(-7, 22, -3, 6, 29, -2, CITY.ink);
  for (const cell of textCells('KIT')) model.set(cell.x - 6, cell.y + 24, -1, CITY.cyan, VOXEL_EMISSIVE);
  for (const x of [-6, -2, 2]) {
    model.fill(x, 1, -2, x + 2, 9, -2, CITY.panelJoint);
    model.fill(x, 10, -2, x + 2, 10, -2, CITY.amber, VOXEL_EMISSIVE);
  }
  return parts(model, 30);
};

const barBack: Builder = (seed) => {
  const wood = pick([0x4a3220, 0x3a2a22, 0x2e3a3c], seed);
  const model = new VoxelModel().fill(-8, 0, -8, 7, 11, -3, grain(wood, 0.03));
  model.fill(-8, 12, -8, 7, 12, -2, grain(0x8a857b, 0.02));
  model.fill(-8, 13, -8, 7, 29, -8, 0x1c2228).fill(-7, 14, -8, 6, 27, -8, darken(CITY.glass, 0.5), VOXEL_GLASS);
  for (const x of [-8, 7]) model.fill(x, 13, -8, x, 29, -5, grain(wood, 0.03));
  model.fill(-8, 29, -8, 7, 29, -5, grain(wood, 0.03)).fill(-7, 28, -6, 6, 28, -6, 0xffb35a, VOXEL_EMISSIVE);
  const bottles = [0x3f8f4f, 0x8a3a2a, 0xd8b04a, 0x4a7ac8, 0xc8c8c0, 0x6a2a6a];
  for (const y of [15, 21]) {
    model.fill(-7, y - 1, -7, 6, y - 1, -5, darken(wood, 0.2));
    for (let x = -6; x <= 5; x += 2) {
      if (noise3(seed, x, y, 31) < 0.15) continue;
      const tall = 3 + Math.floor(noise3(seed, x, y, 37) * 3);
      const color = bottles[Math.floor(noise3(seed, x, y, 41) * bottles.length) % bottles.length] as number;
      model.fill(x, y, -6, x, y + tall - 1, -6, color, VOXEL_GLASS).set(x, y + tall, -6, darken(color, 0.4));
    }
  }
  model.fill(-6, 3, -2, 5, 8, -2, darken(wood, 0.25));
  return parts(model, 30);
};

const barStool: Builder = (seed) => {
  const seat = pick([0x8a2f2f, 0x2f4a6a, 0x3a3e42, 0x6a4a30], seed);
  const back = seed % 3 === 0;
  const model = cylinder(new VoxelModel(), 0, 0, 3, 0, 0, CITY.steel);
  cylinder(model, 0, 0, 2, 1, 1, lighten(CITY.steel, 0.15));
  model.fill(-1, 2, -1, 0, 9, 0, lighten(CITY.steel, 0.1));
  ringAt(model, 0, 0, 3, 1, 4, CITY.steel);
  model.fill(-2, 4, -1, 1, 4, 0, CITY.steel).fill(-1, 4, -2, 0, 4, 1, CITY.steel);
  cylinder(model, 0, 0, 2.2, 10, 10, CITY.darkSteel);
  cylinder(model, 0, 0, 3.3, 11, 12, (x, y, z) => {
    const d = Math.hypot(x + 0.5, z + 0.5);
    return d > 2.8 ? darken(seat, 0.22) : y === 12 && d < 2 ? lighten(seat, 0.12) : seat;
  });
  if (back) model.fill(-1, 13, -3, 0, 15, -3, CITY.steel).fill(-3, 16, -4, 2, 18, -3, (_x, y) => (y === 18 ? lighten(seat, 0.1) : seat));
  return parts(model, back ? 19 : 13);
};

const arcadeCabinet: Builder = (seed) => {
  const body = pick([0x1a1a2a, 0x2a1030, 0x102a30], seed);
  const glow = NEON[seed % NEON.length] as number;
  const model = new VoxelModel().fill(-6, 0, -8, 5, 27, -2, grain(body, 0.03));
  model.fill(-6, 0, -1, 5, 11, 0, grain(body, 0.03)).fill(-6, 12, -1, 5, 13, 2, darken(body, 0.2));
  for (const [x, color] of [[-3, CITY.red], [-1, 0xffe14f], [1, CITY.cyan], [3, CITY.green]] as const) model.set(x, 14, 1, color, VOXEL_EMISSIVE);
  model.fill(-4, 14, 0, -4, 16, 0, CITY.ink).set(-4, 17, 0, CITY.red);
  model.fill(-6, 14, -1, 5, 24, -1, CITY.ink).fill(-5, 15, -1, 4, 23, -1, (x, y) => ((x * 3 + y + seed) % 7 === 0 ? 0xffffff : (y + seed) % 4 === 0 ? lighten(glow, 0.35) : darken(glow, 0.15)), VOXEL_EMISSIVE);
  model.fill(-6, 24, -1, 5, 27, 0, darken(glow, 0.1), VOXEL_EMISSIVE);
  for (const x of [-6, 5]) model.fill(x, 2, -7, x, 22, -7, darken(glow, 0.3), VOXEL_EMISSIVE);
  model.fill(-1, 6, 1, 0, 8, 1, CITY.amber);
  return parts(model, 28);
};

const breadOven: Builder = () => {
  const brick: Paint = (x, y, z) => (y % 3 === 0 || (x + (Math.floor(y / 3) % 2) * 2 + z) % 4 === 0 ? 0x6a3a2a : jitter(0x9a5a3a, 0.04, noise3(x, y, z, 5)));
  const model = new VoxelModel().fill(-7, 0, -8, 6, 17, 3, brick).fill(-6, 18, -7, 5, 20, 2, brick).fill(-4, 21, -6, 3, 22, 1, brick);
  model.fill(-4, 4, 3, 3, 11, 3, 0x1a0e08).fill(-3, 5, 3, 2, 8, 3, 0xff8a2a, VOXEL_EMISSIVE).fill(-2, 5, 3, 1, 6, 3, 0xffd27a, VOXEL_EMISSIVE);
  model.fill(-5, 12, 3, 4, 12, 4, CITY.steel);
  model.fill(-2, 23, -5, 1, 31, -2, CITY.darkSteel);
  return parts(model, 32);
};

const breadRack: Builder = (seed) => {
  const frame = 0x6a4a30;
  const model = new VoxelModel();
  for (const x of [-7, 6]) model.fill(x, 0, -7, x, 24, -2, frame);
  const loaves = [0xc88a4a, 0xa86a3a, 0xd8a85a, 0x8a5a2a];
  for (const y of [2, 9, 16]) {
    model.fill(-6, y, -7, 5, y, -2, 0x8a6440);
    for (let x = -6; x <= 4; x += 3) {
      if (noise3(seed, x, y, 13) < 0.15) continue;
      const color = loaves[Math.floor(noise3(seed, x, y, 17) * loaves.length) % loaves.length] as number;
      model.fill(x, y + 1, -6, x + 1, y + 2, -3, color).fill(x, y + 3, -5, x + 1, y + 3, -4, lighten(color, 0.12));
    }
  }
  model.fill(-7, 24, -7, 6, 24, -2, frame).fill(-5, 25, -6, 4, 27, -3, (x, y) => ((x + y) % 2 === 0 ? 0xb89a5a : 0x9a7a4a));
  return parts(model, 28);
};

const filingCabinet: Builder = (seed) => {
  const body = pick([0x5d666c, 0x4a5458, 0x6a6a5a], seed);
  const model = new VoxelModel().fill(-6, 0, -8, 5, 23, -1, grain(body, 0.02));
  for (const y of [5, 11, 17]) model.fill(-6, y, -1, 5, y, -1, darken(body, 0.35));
  for (const y of [2, 8, 14, 20]) model.fill(-2, y, 0, 1, y, 0, CITY.steel).fill(-1, y + 1, -1, 0, y + 2, -1, y === 20 && seed % 3 === 0 ? CITY.red : CITY.paper);
  if (seed % 2 === 0) model.fill(-4, 24, -6, 0, 24, -3, CITY.paper).fill(-3, 25, -5, 1, 25, -4, 0xe8e4d8);
  return parts(model, 26);
};

const desk: Builder = (seed) => {
  const top = pick([CITY.graphite, CITY.steel, CITY.panelJoint], seed);
  const model = new VoxelModel().fill(-7, 11, -6, 6, 12, 5, grain(top, 0.02));
  for (const x of [-7, 6]) for (const z of [-6, 5]) model.fill(x, 0, z, x, 10, z, CITY.iron);
  model.fill(-6, 7, 5, 5, 10, 5, darken(top, 0.3)).fill(2, 4, -5, 5, 10, 4, darken(top, 0.2)).fill(3, 5, -5, 4, 5, -5, CITY.steel).fill(3, 8, -5, 4, 8, -5, CITY.steel);
  model.fill(-2, 13, 2, 1, 13, 3, CITY.iron).fill(-4, 14, 3, 3, 20, 3, CITY.graphite).fill(-3, 15, 2, 2, 19, 2, (x, y) => ((x + y) % 3 === 0 ? 0x8ad8ff : 0x2a7a9a), VOXEL_EMISSIVE);
  model.fill(-3, 13, -2, 2, 13, -1, CITY.darkSteel);
  model.fill(-4, 19, 4, 3, 19, 4, CITY.panel);
  model.fill(-3, 16, 4, 2, 16, 4, CITY.cyan, VOXEL_EMISSIVE);
  model.fill(-5, 10, 5, 4, 10, 5, CITY.cyan, VOXEL_EMISSIVE);
  model.fill(3, 13, -4, 5, 13, -1, CITY.paper).fill(4, 14, -3, 5, 14, -2, 0xe8e4d8);
  if (seed % 2 === 1) model.fill(-6, 13, -4, -5, 15, -3, pick([CITY.red, CITY.cyan, CITY.amber], seed, 3));
  return parts(model, 21);
};

const pew: Builder = (seed) => {
  const wood = pick([0x6a4a30, 0x5a3a24, 0x7a5a3a], seed);
  const model = new VoxelModel().fill(-7, 6, -3, 6, 7, 3, grain(wood, 0.03));
  for (const x of [-8, 7]) model.fill(x, 0, -4, x, 9, 3, grain(darken(wood, 0.15), 0.03)).fill(x, 10, -5, x, 19, -4, grain(darken(wood, 0.15), 0.03));
  model.fill(-7, 8, -5, 6, 19, -4, grain(wood, 0.03)).fill(-8, 20, -5, 7, 20, -4, lighten(wood, 0.12));
  model.fill(-7, 12, -3, 6, 12, -3, darken(wood, 0.2));
  return parts(model, 21);
};

const altar: Builder = () => {
  const model = new VoxelModel().fill(-7, 0, -7, 6, 11, 1, grain(0xd8d0b8, 0.02));
  model.fill(-7, 12, -7, 6, 12, 2, 0xf0ece0).fill(-2, 3, 2, 1, 12, 2, 0x8a2f2f).fill(-2, 3, 2, 1, 3, 2, 0xffd27a);
  model.fill(-8, 13, -8, 7, 31, -8, grain(0x3a3040, 0.03));
  for (let y = 15; y <= 30; y++) {
    for (let x = -8; x <= 7; x++) {
      const d = Math.hypot(x + 0.5, y - 22.5);
      if (d >= 4.2 && d < 5.6) model.set(x, y, -7, 0xffd27a, VOXEL_EMISSIVE);
    }
  }
  for (const x of [-5, 4]) model.fill(x, 13, -3, x, 17, -3, 0xf0ece0).set(x, 18, -3, 0xffc46a, VOXEL_EMISSIVE);
  return parts(model, 32);
};

const candleStand: Builder = (seed) => {
  const brass = 0x8a6a3a;
  const model = new VoxelModel().fill(-3, 0, -3, 2, 1, 2, CITY.iron).fill(-1, 2, -1, 0, 11, 0, brass).fill(-5, 12, -5, 4, 12, 4, brass);
  const flames = new VoxelModel();
  for (let i = 0; i < 9; i++) {
    const x = -4 + Math.floor(noise3(seed, i, 0, 43) * 9);
    const z = -4 + Math.floor(noise3(seed, i, 1, 43) * 9);
    const tall = 1 + Math.floor(noise3(seed, i, 2, 43) * 4);
    model.fill(x, 13, z, x, 12 + tall, z, 0xe8e0c8);
    flames.set(x, 13 + tall, z, i % 3 === 0 ? 0xffe2a8 : 0xffb04a, VOXEL_EMISSIVE);
  }
  return parts(model, 18, [{ model: flames, animate: flicker }]);
};

const mapTable: Builder = (seed) => {
  const model = new VoxelModel().fill(-7, 0, -7, 6, 10, 6, grain(CITY.darkSteel, 0.02));
  model.fill(-8, 11, -8, 7, 11, 7, CITY.iron);
  model.fill(-7, 12, -7, 6, 12, 6, (x, _y, z) => {
    if (x % 4 === 0 || z % 4 === 0) return 0x1f5a4a;
    return noise3(Math.floor(x / 3), 0, Math.floor(z / 3), seed + 7) > 0.45 ? 0x2f8f5f : 0x0c2a2a;
  }, VOXEL_EMISSIVE);
  model.set(-2, 13, 1, CITY.red).set(3, 13, -3, CITY.red).set(-5, 13, -4, CITY.amber).set(4, 13, 4, 0xe8e4d8);
  return parts(model, 14);
};

const radioSet: Builder = (seed) => {
  const body = pick([0x3a4a3a, 0x2e3a3c, 0x4a4a3a], seed);
  const model = new VoxelModel().fill(-7, 0, -8, 6, 9, -2, grain(darken(body, 0.25), 0.02));
  model.fill(-7, 10, -8, 6, 23, -4, grain(body, 0.02));
  model.fill(-6, 12, -3, -1, 16, -3, (x, y) => ((x + y) % 2 === 0 ? CITY.ink : darken(body, 0.4)));
  model.fill(1, 12, -3, 5, 15, -3, 0xd8c27a, VOXEL_EMISSIVE).fill(3, 13, -3, 3, 15, -3, CITY.ink);
  for (const x of [-5, -2, 1, 4]) model.set(x, 19, -3, x === 1 ? CITY.red : CITY.amber, VOXEL_EMISSIVE).set(x, 21, -3, CITY.steel);
  model.fill(-5, 10, -3, -2, 10, -2, CITY.ink).fill(2, 10, -3, 4, 10, -2, CITY.paper);
  model.fill(5, 24, -7, 5, 34, -7, CITY.steel).set(5, 35, -7, CITY.red, VOXEL_EMISSIVE);
  return parts(model, 36);
};

const weaponRack: Builder = (seed) => {
  const model = new VoxelModel().fill(-7, 0, -8, 6, 1, -3, CITY.darkSteel).fill(-7, 2, -8, 6, 26, -8, grain(CITY.darkSteel, 0.02));
  model.fill(-7, 18, -7, 6, 18, -5, CITY.steel).fill(-7, 26, -8, 6, 27, -7, CITY.band);
  for (const x of [-5, -2, 1, 4]) {
    if (noise3(seed, x, 0, 61) < 0.15) continue;
    model.fill(x, 2, -6, x, 23, -6, CITY.ink).fill(x, 3, -5, x, 8, -5, 0x3a3020).fill(x, 13, -5, x, 15, -5, CITY.iron).fill(x, 20, -5, x, 20, -5, CITY.steel);
  }
  return parts(model, 28);
};

const sofa: Builder = (seed) => {
  const fabric = pick([0x6a3a4a, 0x2f4a6a, 0x4a5a3a, 0x5a4a6a], seed);
  const model = new VoxelModel();
  for (const x of [-8, 7]) for (const z of [-6, 5]) model.set(x, 0, z, CITY.iron);
  model.fill(-8, 1, -6, 7, 6, 5, grain(darken(fabric, 0.15), 0.03));
  model.fill(-8, 7, -6, 7, 14, -4, grain(fabric, 0.03));
  model.fill(-8, 7, -3, -7, 10, 5, grain(fabric, 0.03)).fill(6, 7, -3, 7, 10, 5, grain(fabric, 0.03));
  model.fill(-6, 7, -3, -1, 7, 4, lighten(fabric, 0.08)).fill(0, 7, -3, 5, 7, 4, lighten(fabric, 0.05));
  return parts(model, 15);
};

const potPlant: Builder = (seed) => {
  const pot = pick([0xb8643a, 0xd8d0b8, 0x3a3e42], seed);
  const style = seed % 3;
  const model = cylinder(new VoxelModel(), 0, 0, 2.6, 0, 0, darken(pot, 0.3));
  for (let y = 1; y <= 6; y++) cylinder(model, 0, 0, 2.6 + y * 0.15, y, y, (x, vy, z) => jitter(vy === 6 ? lighten(pot, 0.08) : pot, 0.03, noise3(x, vy, z, 5)));
  cylinder(model, 0, 0, 3.8, 7, 7, lighten(pot, 0.12));
  cylinder(model, 0, 0, 3, 7, 7, CITY.soil);
  const leaf = (i: number, s: number): number => (s === 0 ? CITY.leafDark : (i + s) % 3 === 0 ? CITY.leafLight : CITY.leaf);
  if (style === 0) {
    model.fill(0, 8, 0, 0, 17, 0, 0x4a3a28);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996 + seed;
      const h = 10 + i;
      for (let s = 1; s <= 4; s++) {
        const x = Math.round(Math.cos(a) * s);
        const z = Math.round(Math.sin(a) * s);
        const y = h - (s > 2 ? s - 2 : 0);
        model.set(x, y, z, leaf(i, s));
        if (s > 1 && s < 4) model.set(x + Math.round(-Math.sin(a)), y, z + Math.round(Math.cos(a)), leaf(i + 1, s));
      }
    }
    model.fill(0, 18, 0, 0, 19, 0, CITY.leafLight);
  } else if (style === 1) {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996 + seed;
      const r = i === 0 ? 0 : 1 + (i % 2);
      const bx = Math.round(Math.cos(a) * r);
      const bz = Math.round(Math.sin(a) * r);
      const h = 14 + ((i * 5 + seed) % 7);
      for (let y = 8; y <= h; y++) model.set(bx + (y > h - 3 ? Math.round(Math.cos(a)) : 0), y, bz + (y > h - 3 ? Math.round(Math.sin(a)) : 0), y === h ? 0x9ab05a : y % 3 === 0 ? 0x6a8a3a : CITY.leafDark);
    }
  } else {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.8976 + seed;
      for (let s = 0; s <= 6; s++) {
        const x = Math.round(Math.cos(a) * s);
        const z = Math.round(Math.sin(a) * s);
        const y = Math.round(9 + s * 1.9 - s * s * 0.3);
        model.set(x, y, z, s === 0 ? CITY.leafDark : CITY.leaf);
        if (s > 1) model.set(x + Math.round(Math.sin(a) * (s % 2 === 0 ? 1 : -1)), y - 1, z - Math.round(Math.cos(a) * (s % 2 === 0 ? 1 : -1)), s % 2 === 0 ? CITY.leafLight : CITY.leaf);
      }
    }
  }
  const top = model.bounds?.max[1] ?? 20;
  return parts(model, Math.max(top + 1, 12));
};

const parcelShelf: Builder = (seed) => {
  const model = new VoxelModel();
  for (const x of [-7, 6]) model.fill(x, 0, -7, x, 28, -2, CITY.steel);
  const paper = [0xa8865a, 0x8a6a44, 0xc8a878, 0xb89868];
  for (const y of [1, 10, 19]) {
    model.fill(-6, y, -7, 5, y, -2, darken(CITY.steel, 0.2));
    for (let x = -6; x <= 4;) {
      const wide = 2 + Math.floor(noise3(seed, x, y, 101) * 3);
      const tall = 3 + Math.floor(noise3(seed, x, y, 103) * 5);
      const color = paper[Math.floor(noise3(seed, x, y, 107) * paper.length) % paper.length] as number;
      const right = Math.min(5, x + wide - 1);
      model.fill(x, y + 1, -6, right, y + tall, -3, color).fill(x, y + 2, -2, Math.min(right, x + 1), y + 3, -2, noise3(seed, x, y, 109) < 0.3 ? CITY.red : CITY.paper);
      x = right + 2;
    }
  }
  model.fill(-7, 28, -7, 6, 28, -2, darken(CITY.steel, 0.2));
  return parts(model, 29);
};

const crateStack: Builder = (seed) => {
  const model = new VoxelModel();
  const crate = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: number): void => {
    model.fill(x0, y0, z0, x1, y1, z1, (x, y, z) => ((x === x0 || x === x1) && (y === y0 || y === y1 || z === z0 || z === z1)) || ((y === y0 || y === y1) && (z === z0 || z === z1)) ? darken(color, 0.3) : jitter(color, 0.04, noise3(x, y, z, 9)));
  };
  const wood = pick([0x7a5a3a, 0x6a5038, 0x5e5240], seed);
  crate(-7, 0, -7, 6, 10, 6, wood);
  crate(-6, 11, -6, 3, 18, 3, pick([0xa8865a, 0x8a6a44, 0x6a5a40], seed, 5));
  if (seed % 2 === 0) crate(-1, 19, -4, 4, 23, 1, wood);
  model.fill(-3, 4, 7, 2, 6, 7, CITY.paper);
  return parts(model, seed % 2 === 0 ? 24 : 19);
};

const cellModel = (warning: number, heavy: boolean): ObjectModelParts => {
  const model = new VoxelModel().fill(-16, 0, -16, 15, 2, 15, grain(0x2a2e31, 0.02));
  model.paintExisting(-16, 2, -16, 15, 2, 15, (x, _y, z) => {
    const edge = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5));
    if (edge < 15) return null;
    return (x + z + 64) % 4 < 2 ? warning : CITY.ink;
  });
  model.fill(-14, 3, -14, 13, 3, 13, 0x3a4044);
  const glassFrom = heavy ? 16 : 4;
  for (const x of [-14, 13]) for (const z of [-14, 13]) model.fill(x, 3, z, x, 30, z, grain(CITY.panel, 0.015));
  for (let along = -13; along <= 12; along++) {
    for (const edge of [-14, 13]) {
      if (heavy) {
        model.fill(along, 4, edge, along, glassFrom - 1, edge, grain(CITY.darkSteel, 0.03));
        model.fill(edge, 4, along, edge, glassFrom - 1, along, grain(CITY.darkSteel, 0.03));
      }
      model.fill(along, glassFrom, edge, along, 28, edge, CITY.glass, VOXEL_GLASS);
      model.fill(edge, glassFrom, along, edge, 28, along, CITY.glass, VOXEL_GLASS);
      model.set(along, 3, edge, warning, VOXEL_EMISSIVE).set(edge, 3, along, warning, VOXEL_EMISSIVE);
    }
  }
  model.fill(-5, 4, 13, 4, 28, 13, grain(CITY.darkSteel, 0.02));
  model.fill(-2, 20, 13, 1, 21, 13, CITY.ink);
  model.fill(-4, 23, 14, 3, 26, 14, 0xe8e4d8).fill(-3, 24, 14, 2, 25, 14, CITY.ink);
  model.set(3, 12, 14, warning, VOXEL_EMISSIVE);
  model.fill(-14, 29, -14, 13, 30, 13, (x, _y, z) => (Math.abs(x + 0.5) > 12 || Math.abs(z + 0.5) > 12 ? warning : CITY.panel));
  const signal = heavy ? CITY.violet : CITY.cyan;
  model.fill(-12, 29, -12, 11, 30, 11, CITY.ink);
  for (const x of [-12, 10]) for (const z of [-12, 10]) model.fill(x, 29, z, x + 1, 30, z + 1, CITY.panel);
  ringAt(model, 0, 0, 10, 1.5, 30, signal, VOXEL_EMISSIVE);
  for (let x = -7; x <= 6; x++) for (let z = -7; z <= 6; z++) {
    const ring = Math.abs(x + 0.5) + Math.abs(z + 0.5);
    if (ring === 7 || ring === 3) model.set(x, 30, z, signal, VOXEL_EMISSIVE);
    else if (ring < 7) model.fill(x, 29, z, x, 30, z, CITY.glass, VOXEL_GLASS);
  }
  for (const x of [-14, 12]) for (const z of [-14, 12]) {
    model.fill(x, 4, z, x + 1, 28, z + 1, CITY.graphite);
    model.fill(x, 21, z, x + 1, 25, z + 1, signal, VOXEL_EMISSIVE);
  }
  for (const x of [-5, 4]) model.fill(x, 5, 14, x, 21, 14, signal, VOXEL_EMISSIVE);
  if (!heavy) {
    const shade = 0x1a1e24;
    model.fill(-2, 4, -3, 1, 14, -1, shade).fill(-2, 15, -3, 1, 19, -1, shade).fill(-1, 20, -3, 0, 21, -2, shade);
    model.set(-1, 18, -1, 0xffd84f, VOXEL_EMISSIVE).set(0, 18, -1, 0xffd84f, VOXEL_EMISSIVE);
  }
  return parts(model, 31);
};

const containmentCell: Builder = () => cellModel(CITY.amber, false);

const secureCell: Builder = () => cellModel(CITY.red, true);

const keycardReader: Builder = () => {
  const model = new VoxelModel().fill(-2, 13, -8, 1, 19, -6, grain(CITY.panel, 0.015));
  model.fill(-1, 15, -5, 0, 17, -5, CITY.ink);
  const led = new VoxelModel().set(-1, 18, -5, CITY.red, VOXEL_EMISSIVE).set(0, 18, -5, CITY.green, VOXEL_EMISSIVE);
  return parts(model, 20, [{ model: led, animate: blink(1.6) }]);
};

const onTowerFaces = (model: VoxelModel, u: number, y: number, color: number, kind?: VoxelKind): VoxelModel =>
  model.set(u, y, 10, color, kind).set(-1 - u, y, -11, color, kind).set(10, y, -1 - u, color, kind).set(-11, y, u, color, kind);

const READOUTS = [0x4fe3ff, 0xffb35a, 0xff4fa8] as const;

const clockTower: Builder = (seed) => {
  const ring = pick([darken(0x4fe3ff, 0.1), darken(0xffb35a, 0.1), darken(0x4fe3ff, 0.1)], seed);
  const model = new VoxelModel().fill(-14, 0, -14, 13, 3, 13, grain(CITY.concrete));
  model.fill(-10, 4, -10, 9, 58, 9, (x, y, z) => (y % 9 === 4 || ((x === -10 || x === 9) && (z === -10 || z === 9)) ? CITY.panelJoint : jitter(CITY.panel, 0.015, noise3(x, y, z, 5))));
  model.fill(-10, 4, -10, 9, 6, 9, grain(CITY.darkSteel, 0.02));
  model.fill(-11, 16, -11, 10, 17, 10, CITY.band).fill(-11, 39, -11, 10, 40, 10, CITY.darkSteel).fill(-11, 57, -11, 10, 58, 10, CITY.darkSteel);
  for (let u = -8; u <= 7; u++) {
    for (let y = 41; y <= 56; y++) {
      const d = Math.hypot(u + 0.5, y - 48.5);
      if (d > 7.6) continue;
      if (d >= 6.6) onTowerFaces(model, u, y, ring, VOXEL_EMISSIVE);
      else onTowerFaces(model, u, y, CITY.ink);
    }
  }
  READOUTS.forEach((color, row) => {
    for (let u = -4; u <= 3; u++) if ((u + 4) % 3 !== 2) onTowerFaces(model, u, 51 - row * 3, color, VOXEL_EMISSIVE);
  });
  const crown = seed % 4;
  let peak = 76;
  if (crown === 0) {
    for (let step = 0; step < 4; step++) model.fill(-9 + step * 2, 59 + step * 2, -9 + step * 2, 8 - step * 2, 60 + step * 2, 8 - step * 2, grain(CITY.darkSteel, 0.02));
    model.fill(-1, 67, -1, 0, 76, 0, CITY.iron);
  } else if (crown === 1) {
    model.fill(-10, 59, -10, 9, 59, 9, grain(CITY.darkSteel, 0.02)).fill(-10, 60, -10, 9, 61, 9, (x, _y, z) => (x === -10 || x === 9 || z === -10 || z === 9 ? CITY.iron : null));
    model.fill(-6, 60, -6, -5, 70, -5, CITY.iron).fill(4, 60, 3, 5, 66, 4, CITY.iron).fill(-7, 66, -7, -4, 66, -4, CITY.steel);
    peak = 70;
  } else if (crown === 2) {
    for (const [x, z] of [[-8, -8], [7, -8], [-8, 7], [7, 7]] as const) model.fill(x, 59, z, x, 68, z, CITY.darkSteel);
    model.fill(-9, 69, -9, 8, 70, 8, grain(CITY.darkSteel, 0.02)).fill(-3, 61, -3, 2, 66, 2, 0xffe2a8, VOXEL_GLASS);
    model.fill(-1, 71, -1, 0, 76, 0, CITY.iron);
  } else {
    for (let y = 59; y <= 70; y++) cylinder(model, 0, 0, Math.max(1, 9 - ((y - 59) * (y - 59)) / 16), y, y, grain(CITY.panel, 0.015));
    model.fill(-1, 71, -1, 0, 76, 0, CITY.iron);
  }
  model.fill(-4, 4, 10, 3, 13, 10, CITY.steel).fill(-3, 4, 10, 2, 12, 10, CITY.darkSteel).fill(-1, 4, 10, -1, 12, 10, CITY.ink).set(3, 9, 11, CITY.green, VOXEL_EMISSIVE);
  const beacon = new VoxelModel().fill(-1, peak + 1, -1, 0, peak + 1, 0, CITY.red, VOXEL_EMISSIVE);
  return parts(model, peak + 2, [{ model: beacon, animate: blink(2) }]);
};

const washingLine: Builder = (seed) => {
  const model = new VoxelModel();
  for (const x of [-7, 6]) model.fill(x, 0, 0, x, 34, 0, CITY.iron).fill(x, 34, -1, x, 34, 1, CITY.iron);
  model.fill(-6, 33, 0, 5, 33, 0, CITY.paper);
  for (const x of [-4, 0, 4]) model.set(x, 34, 0, CITY.lamp, VOXEL_EMISSIVE);
  const cloth = [0xc84a4a, 0x4a7ac8, CITY.paper, 0xd8b84a, 0x5aa86a, 0x8a5ab8];
  let x = -5;
  for (let i = 0; x < 5; i++) {
    const width = 2 + Math.floor(noise3(seed, i, 0, 13) * 3);
    const drop = 8 + Math.floor(noise3(seed, i, 1, 13) * 7);
    model.fill(x, 33 - drop, 0, Math.min(5, x + width - 1), 32, 0, cloth[Math.floor(noise3(seed, i, 2, 13) * cloth.length) % cloth.length] as number);
    x += width + 1;
  }
  return parts(model, 35);
};

const exchangePost: Builder = () => {
  const body = 0x1f4a4a;
  const model = cylinder(new VoxelModel(), 0, 0, 4.2, 0, 1, CITY.iron);
  cylinder(model, 0, 0, 3.6, 2, 18, grain(body, 0.03));
  cylinder(model, 0, 0, 4.2, 19, 20, lighten(body, 0.15));
  model.fill(-2, 14, 3, 1, 14, 3, CITY.ink);
  model.fill(-2, 7, 3, 1, 11, 3, CITY.cyan, VOXEL_EMISSIVE);
  model.fill(-1, 21, -1, 0, 22, 0, CITY.graphite);
  model.fill(-7, 23, -1, 6, 32, 0, CITY.ink);
  for (const z of [-2, 1]) {
    for (let x = -5; x < 5; x++) {
      model.set(x, 25 + (x < 0 ? -1 - x : x), z, CITY.pink, VOXEL_EMISSIVE);
      model.set(x, 30, z, CITY.pink, VOXEL_EMISSIVE);
    }
    for (const x of [-5, 4]) model.fill(x, 25, z, x, 30, z, CITY.pink, VOXEL_EMISSIVE);
    model.fill(-5, 24, z, 4, 24, z, CITY.pink, VOXEL_EMISSIVE);
  }
  model.fill(-3, 16, 3, 2, 17, 3, CITY.band);
  return parts(model, 33);
};

const contractBoard: Builder = (seed) => {
  const model = new VoxelModel().fill(-7, 10, -8, 6, 27, -7, grain(CITY.panel, 0.015));
  model.fill(-7, 10, -6, 6, 31, -6, CITY.ink);
  model.fill(-7, 24, -7, 6, 31, -7, CITY.panel);
  badge(model, -5, 24, -5, CITY.amber, VOXEL_EMISSIVE);
  for (let i = 0; i < 6; i++) {
    const x = -6 + (i % 3) * 4;
    const y = 12 + Math.floor(i / 3) * 6;
    const tag = noise3(seed, i, 0, 31) > 0.6 ? CITY.red : CITY.amber;
    model.fill(x, y, -6, x + 2, y + 4, -6, CITY.paper).fill(x, y + 4, -5, x + 2, y + 4, -5, tag);
  }
  return parts(model, 32);
};

const marketStall: Builder = (seed) => {
  const glow = pick(NEON, seed);
  const canopy = pick([0x2a3a4a, 0x3a2a44, 0x23403f, 0x3a3e44], seed, 1);
  const model = new VoxelModel().fill(-15, 0, -6, 14, 11, 3, grain(CITY.steel, 0.03));
  model.fill(-15, 0, 4, 14, 1, 4, CITY.ink).fill(-15, 10, 4, 14, 10, 4, darken(glow, 0.2), VOXEL_EMISSIVE);
  model.fill(-15, 12, -7, 14, 13, 4, grain(CITY.darkSteel, 0.02));
  const goods = [0xd8a03a, 0x8ab84a, 0xc84a4a, CITY.paper, 0xe8d88a, 0x6a8ab8];
  for (let i = 0; i < 7; i++) {
    const x = -14 + i * 4;
    const color = goods[Math.floor(noise3(seed, i, 0, 23) * goods.length) % goods.length] as number;
    model.fill(x, 14, -5, x + 2, 15 + Math.floor(noise3(seed, i, 1, 23) * 3), 2, color);
  }
  for (const x of [-15, 14]) for (const z of [-7, 4]) model.fill(x, 0, z, x, 30, z, CITY.iron);
  model.fill(-16, 30, -8, 15, 31, 6, grain(canopy, 0.03)).fill(-16, 29, 6, 15, 29, 6, glow, VOXEL_EMISSIVE);
  const tags = new VoxelModel();
  for (const x of [-12, -1, 9]) tags.fill(x, 19, 3, x + 3, 21, 3, lighten(glow, 0.3), VOXEL_EMISSIVE);
  return parts(model, 32, [{ model: tags, animate: flicker }]);
};

// A suspended bronze diving bell. A single reinforced porthole faces the jetty.
const shipRadio: Builder = () => {
  const radio = new VoxelModel();
  radio.fill(-7, 0, -5, 7, 2, 5, CITY.darkSteel);
  radio.fill(-4, 3, -3, 4, 9, 3, grain(0x267379));
  radio.fill(-7, 10, -4, 7, 21, 4, grain(0xd56919));
  radio.fill(-6, 11, 5, 6, 20, 5, CITY.iron);
  radio.fill(-5, 16, 6, 2, 19, 6, CITY.cyan, VOXEL_EMISSIVE);
  radio.fill(-2, 16, 7, -2, 19, 7, CITY.led, VOXEL_EMISSIVE);
  for (let x = -5; x <= 1; x += 2) radio.fill(x, 12, 6, x, 14, 6, CITY.steel);
  for (const y of [12, 17]) radio.fill(4, y, 6, 5, y + 1, 7, CITY.lamp);
  radio.fill(-7, 22, -1, 7, 23, 1, CITY.ink);
  for (const x of [-6, 4]) radio.fill(x, 21, -2, x + 2, 24, 2, CITY.graphite);
  radio.fill(6, 20, -4, 6, 32, -4, CITY.steel);
  radio.fill(5, 32, -5, 7, 34, -3, CITY.red, VOXEL_EMISSIVE);
  return parts(radio, 35);
};

// Twin raked stacks flank the old tug's wheelhouse. The painted white
// chevrons mark the waterline when the wreck is lying on its side.
const shipFunnel: Builder = (seed) => {
  const model = new VoxelModel();
  const enamel = grain(0xb13228, 0.11);
  const salt = grain(0xffedbc, 0.08);
  const iron = grain(0x253842, 0.12);
  const top = 50 + seed % 4;
  model.fill(-8, 0, -8, 7, 3, 7, iron);
  for (let y = 4; y <= top; y++) {
    const z = Math.floor((y - 4) / 12) - 2;
    const rim = y < 8 || y === 14 || y === 38 || y >= top - 4;
    cylinder(model, 0, z, rim ? 7.5 : 6.5, y, y, rim ? iron : y < 15 ? CITY.composite : enamel);
    if (y >= 20 && y < 30) {
      for (let x = -5; x <= 5; x++) {
        const edge = Math.round(Math.sqrt(42 - x*x));
        const stripe = y - Math.abs(x);
        if (stripe >= 20 && stripe < 25) model.fill(x, y, z + edge, x, y, z + edge, salt);
      }
    }
  }
  cylinder(model, 0, 1, 5, top, top, CITY.ink);
  for (const x of [-4, 0, 4]) model.fill(x, 9, 5, x+1, 12, 5, CITY.band, VOXEL_EMISSIVE);
  for (let y = 5; y < 37; y += 4) model.fill(-2, y, -8, 2, y, -8, CITY.steel);
  for (const x of [-2, 2]) model.fill(x, 4, -8, x, 38, -8, CITY.iron);
  return parts(model, top + 1);
};

const tideBell: Builder = () => {
  const model = new VoxelModel();
  const bronze = grain(0xba7135, 0.08);
  const salt = grain(0x478777, 0.09);
  for (const x of [-8, 6]) {
    model.fill(x, 0, -4, x + 1, 2, 4, CITY.iron);
    model.fill(x, 3, -1, x + 1, 24, 1, grain(0x704435));
    for (const y of [5, 19, 22]) model.fill(x, y, -2, x + 1, y, 2, salt);
  }
  model.fill(-8, 23, -2, 7, 25, 2, CITY.darkSteel);
  cylinder(model, 0, 0, 1.5, 16, 22, CITY.iron);
  for (const [y, r] of [6, 6, 5, 5, 5, 5, 5, 5, 4, 4, 3, 2].entries()) {
    cylinder(model, 0, 0, r, y + 6, y + 6, y === 2 || y === 7 ? salt : bronze);
  }
  model.fill(-2, 9, 4, 1, 12, 5, CITY.iron).fill(-1, 10, 6, 0, 11, 6, CITY.lamp, VOXEL_EMISSIVE);
  model.fill(-1, 3, -1, 0, 5, 0, CITY.sodium);
  return parts(model, 26);
};

const quayLantern: Builder = (seed) => {
  const model = new VoxelModel();
  const top = 18 + seed % 4;
  cylinder(model, 0, 0, 2.3, 0, top, grain(0x774e39, 0.08));
  for (const y of [3, 5, top - 1]) cylinder(model, 0, 0, 2.9, y, y, 0xcca876);
  cylinder(model, 0, 0, 4, top, top + 1, CITY.darkSteel);
  cylinder(model, 0, 0, 3, top + 2, top + 7, CITY.sodium, VOXEL_EMISSIVE);
  for (const x of [-3, 2]) for (const z of [-3, 2]) model.fill(x, top + 2, z, x, top + 7, z, CITY.iron);
  for (let i = 0; i < 4; i++) cylinder(model, 0, 0, 4.5 - i, top + 8 + i, top + 8 + i, grain(0x28665d));
  return parts(model, top + 12);
};

const headframe: Builder = (seed) => {
  const steel = pick([CITY.panel, CITY.panelJoint, CITY.panel], seed);
  const top = seed % 2 === 0 ? 80 : 70;
  const model = new VoxelModel().fill(-15, 0, -15, 14, 2, 14, grain(CITY.concrete));
  for (const x of [-12, 11]) for (const z of [-12, 11]) {
    for (let y = 3; y <= top; y++) {
      const lean = Math.floor((y - 3) / 11);
      const px = x < 0 ? x + lean : x - lean;
      const pz = z < 0 ? z + lean : z - lean;
      model.fill(px, y, pz, px + (x < 0 ? 1 : -1), y, pz + (z < 0 ? 1 : -1), steel);
    }
  }
  for (let y = 14; y <= top - 6; y += 15) {
    const inset = Math.floor((y - 3) / 11);
    const lo = -12 + inset;
    const hi = 11 - inset;
    model.fill(lo, y, lo, hi, y, lo, steel).fill(lo, y, hi, hi, y, hi, steel).fill(lo, y, lo, lo, y, hi, steel).fill(hi, y, lo, hi, y, hi, steel);
  }
  model.fill(-6, top, -6, 5, top + 1, 5, CITY.band);
  model.fill(-7, top - 3, -7, 6, top - 1, 6, CITY.graphite);
  for (const z of [-9, 8]) {
    model.fill(-7, top - 15, z, 6, top - 2, z, CITY.ink);
    badge(model, -5, top - 12, z, CITY.cyan, VOXEL_EMISSIVE);
    model.fill(-7, top - 3, z, 6, top - 3, z, CITY.panel);
  }
  for (const x of [-3, 2]) model.fill(x, 3, 0, x, top - 3, 0, CITY.cyan, VOXEL_EMISSIVE);
  const twin = seed % 4 >= 2;
  const radius = twin ? 6 : 7;
  for (const wx of twin ? [-5, 4] : [-1]) {
    for (let a = 0; a < 48; a++) {
      const angle = (a / 48) * Math.PI * 2;
      const y = Math.round(top + 8 + Math.sin(angle) * radius);
      const z = Math.round(Math.cos(angle) * radius);
      model.set(wx, y, z, CITY.amber, VOXEL_EMISSIVE).set(wx + 1, y, z, CITY.amber, VOXEL_EMISSIVE);
    }
    model.fill(wx, top + 2, 0, wx + 1, top + 8, 0, CITY.darkSteel);
  }
  if (seed % 3 === 1) model.fill(-5, top + 2, -6, 4, top + 7, -2, grain(CITY.panel, 0.015)).fill(-5, top + 4, -1, 4, top + 5, -1, 0x4fe3ff, VOXEL_EMISSIVE);
  model.fill(-1, top + 9 + radius, -1, 0, top + 9 + radius, 0, CITY.red, VOXEL_EMISSIVE);
  if (seed % 3 !== 2) model.fill(-14, 3, 14, 13, 8, 14, (x) => (Math.floor((x + 14) / 3) % 2 === 0 ? CITY.amber : CITY.ink));
  return parts(model, top + 10 + radius);
};

const mooringPost: Builder = () => {
  const model = cylinder(new VoxelModel(), 0, 0, 2.6, 0, 6, grain(CITY.iron, 0.03));
  cylinder(model, 0, 0, 3.4, 7, 8, CITY.iron);
  model.fill(-3, 4, -3, 2, 4, 2, (x, _y, z) => ((x + z) % 2 === 0 ? 0x9aa2a6 : null));
  return parts(model, 9);
};

const liftDoor: Builder = () => {
  const model = new VoxelModel().fill(-8, 0, -8, 7, 31, -7, grain(CITY.panel, 0.015));
  model.fill(-6, 0, -6, 5, 26, -6, CITY.darkSteel).fill(0, 0, -5, 0, 26, -5, CITY.ink);
  model.fill(-8, 24, -6, 7, 31, -6, CITY.ink);
  for (const cell of textCells('LIFT')) model.set(-8 + cell.x, 25 + cell.y, -5, CITY.amber, VOXEL_EMISSIVE);
  for (const x of [-6, 5]) model.fill(x, 2, -5, x, 21, -5, CITY.cyan, VOXEL_EMISSIVE);
  for (let i = 0; i < 4; i++) {
    model.fill(i - 4, 9 - i, -5, i - 4, 10 - i, -5, CITY.panel);
    model.fill(3 - i, 9 - i, -5, 3 - i, 10 - i, -5, CITY.panel);
    model.fill(i - 4, 13 + i, -5, i - 4, 14 + i, -5, CITY.panel);
    model.fill(3 - i, 13 + i, -5, 3 - i, 14 + i, -5, CITY.panel);
  }
  model.fill(6, 12, -5, 6, 15, -5, CITY.amber, VOXEL_EMISSIVE);
  return parts(model, 32);
};

const allotmentBed: Builder = (seed) => {
  const crop = pick([0x4d7340, 0x6a8a3a, 0x3a6a4a, 0x8a7a3a], seed);
  const model = new VoxelModel().fill(-15, 0, -7, 14, 3, 6, grain(CITY.compositeDark, 0.03));
  model.fill(-15, 3, -7, 14, 3, -7, CITY.steel).fill(-15, 3, 6, 14, 3, 6, CITY.steel);
  model.fill(-14, 3, -6, 13, 3, 5, CITY.soil);
  for (let x = -13; x <= 12; x += 3) {
    for (let z = -5; z <= 4; z += 3) {
      const height = 2 + Math.floor(noise3(seed, x, z, 7) * 4);
      model.fill(x, 4, z, x + 1, 3 + height, z + 1, jitter(crop, 0.08, noise3(x, z, seed, 9)));
    }
  }
  model.fill(-15, 4, 6, 14, 4, 6, 0x2a3a44).set(14, 5, 6, 0x4fe3ff, VOXEL_EMISSIVE);
  return parts(model, 10);
};

const washer: Builder = (seed) => {
  const body = pick([0xd8d6cc, 0xb8c8c8, 0xc8b898], seed);
  const model = new VoxelModel().fill(-5, 0, -6, 4, 0, 2, CITY.ink);
  model.fill(-6, 1, -7, 5, 14, 3, (x, y, z) => (y === 14 ? lighten(body, 0.08) : y === 11 && z === 3 ? darken(body, 0.2) : jitter(body, 0.015, noise3(x, y, z, 3))));
  model.fill(-5, 12, 4, 4, 13, 4, darken(body, 0.14)).fill(-4, 12, 4, -3, 13, 4, CITY.steel).fill(-1, 12, 4, 1, 12, 4, CITY.iron);
  model.set(3, 13, 4, CITY.green, VOXEL_EMISSIVE);
  const load = pick([0x6a3a4a, 0x3a5a7a, 0x7a6a3a], seed, 2);
  for (let x = -5; x <= 4; x++) {
    for (let y = 1; y <= 10; y++) {
      const d = Math.hypot(x + 0.5, y - 5.5);
      if (d > 4.6) continue;
      const color = d > 3.4 ? (d > 4.1 ? darken(body, 0.25) : CITY.steel) : y <= 4 ? load : x - y > -6 && x - y < -3 ? 0x7a9aa6 : 0x2a3a44;
      model.set(x, y, 4, color);
    }
  }
  model.fill(3, 5, 4, 3, 6, 4, CITY.iron);
  return parts(model, 15);
};

const chimney: Builder = (seed) => {
  const plate = darken(CITY.steel, 0.12);
  const height = seed % 3 === 0 ? 92 : seed % 3 === 1 ? 78 : 104;
  const radius = seed % 2 === 0 ? 5.2 : 4.4;
  const model = new VoxelModel().fill(-7, 0, -7, 6, 4, 6, grain(CITY.concrete));
  cylinder(model, 0, 0, radius, 5, height, (x, y, z) => (y % 12 === 0 ? darken(plate, 0.3) : (x * 3 + z + y * 5) % 11 === 0 ? lighten(plate, 0.15) : jitter(plate, 0.04, noise3(x, y, z, 3))));
  for (const y of [20, 21, 44, 45, 68, 69]) if (y < height - 6) shellRing(model, radius + 1, 1.2, y, CITY.darkSteel);
  const flared = seed % 4 >= 2;
  for (let y = height - 5; y <= height - 2; y++) shellRing(model, radius + 1 + (flared ? (y - height + 5) * 0.6 : 0), 1.2, y, CITY.darkSteel);
  cylinder(model, 0, 0, radius - 1.6, height, height, CITY.ink);
  for (let y = 8; y <= height - 8; y += 3) model.fill(-1, y, Math.round(radius), 0, y, Math.round(radius), CITY.iron);
  model.fill(-3, 30, Math.round(radius), 2, 33, Math.round(radius), (x) => (x % 2 === 0 ? CITY.amber : CITY.ink));
  const r = Math.round(radius);
  const strobe = new VoxelModel().set(-1, height - 1, r, CITY.red, VOXEL_EMISSIVE).set(0, height - 1, -r - 1, CITY.red, VOXEL_EMISSIVE).set(r, height - 1, 0, CITY.red, VOXEL_EMISSIVE).set(-r - 1, height - 1, -1, CITY.red, VOXEL_EMISSIVE);
  return parts(model, height + 1, [{ model: strobe, animate: blink(2.2) }]);
};

const scrapHeap: Builder = (seed) => {
  const metals = [0x6a4a3a, 0x5d666c, 0x8a5a3a, 0x3a4a52, 0x7a6a5a, 0x2f4a6a];
  const model = new VoxelModel();
  for (let i = 0; i < 26; i++) {
    const x = Math.floor((noise3(seed, i, 0, 3) - 0.5) * 24);
    const z = Math.floor((noise3(seed, i, 1, 3) - 0.5) * 24);
    const lift = Math.max(0, 14 - Math.floor(Math.hypot(x, z) * 0.9));
    const w = 2 + Math.floor(noise3(seed, i, 2, 3) * 5);
    const h = 2 + Math.floor(noise3(seed, i, 3, 3) * 4);
    model.fill(x, Math.floor(lift * noise3(seed, i, 4, 3)), z, x + w, Math.floor(lift * noise3(seed, i, 4, 3)) + h, z + 2, grain(metals[i % metals.length] as number, 0.06, i));
  }
  model.fill(-3, 0, 6, 2, 6, 9, CITY.rubber);
  return parts(model, 22);
};

const magnetCrane: Builder = (seed) => {
  const yellow = pick([0xd8a03a, 0xd86a2a, 0x8a9a9e], seed);
  const mast = seed % 2 === 0 ? 70 : 60;
  const reach = seed % 4 < 2 ? 30 : 22;
  const back = seed % 3 === 2 ? -30 : -40;
  const model = new VoxelModel().fill(-14, 0, -14, 13, 6, 13, grain(CITY.darkSteel, 0.03));
  model.fill(-10, 7, -10, 9, 18, 9, grain(yellow, 0.03)).fill(-8, 12, 10, 7, 16, 10, CITY.glass, VOXEL_GLASS);
  model.fill(-3, 19, -3, 2, mast, 2, (x, y) => ((y + x) % 6 < 3 ? yellow : darken(yellow, 0.3)));
  model.fill(-2, mast - 4, back, 1, mast, reach, (_x, y, z) => ((z + y) % 6 < 3 ? yellow : darken(yellow, 0.3)));
  model.fill(-4, mast - 10, back, 3, mast - 4, back + 6, CITY.concrete);
  if (seed % 3 === 1) {
    model.fill(-1, mast + 1, -1, 0, mast + 8, 0, CITY.iron);
    for (let z = back + 2; z <= reach - 2; z++) model.set(0, mast + 8 - Math.round((Math.abs(z) * 7) / Math.max(-back, reach)), z, CITY.iron);
  }
  const hook = mast - 36 - (seed % 4) * 4;
  model.fill(0, hook + 6, reach - 3, 0, mast - 5, reach - 3, CITY.iron);
  if (seed % 4 === 3) model.fill(-4, hook, reach - 7, 3, hook + 5, reach + 1, grain(0x6a4a3a, 0.04)).fill(-4, hook + 5, reach - 7, 3, hook + 5, reach + 1, lighten(0x6a4a3a, 0.1));
  else cylinder(model, 0, reach - 3, 6, hook, hook + 5, CITY.darkSteel);
  model.fill(-1, mast + 2, -1, 0, mast + 2, 0, CITY.red, VOXEL_EMISSIVE);
  return parts(model, mast + 3 + (seed % 3 === 1 ? 6 : 0));
};

const beachedHull: Builder = (seed) => {
  const paint = pick([0x6a2a22, 0x2a3a4a, 0x3a4a3a], seed);
  const model = new VoxelModel();
  for (let x = -46; x <= 45; x++) {
    const taper = x > 20 ? (x - 20) * 0.8 : x < -40 ? (-40 - x) * 2.5 : 0;
    const half = Math.max(2, 21 - taper);
    for (let y = 0; y <= 32; y++) {
      const width = half * (0.5 + 0.5 * Math.min(1, y / 16));
      const edge = Math.round(width);
      for (let z = -edge; z <= edge; z++) {
        const shell = Math.abs(z) >= edge - 1 || y <= 1 || (y === 32 && Math.abs(z) < edge);
        if (!shell) continue;
        const hole = y > 8 && y < 24 && x > -12 && x < 6 && z > 0 && noise3(x, y, 1, 13) > 0.3;
        if (hole) continue;
        const rust = (y < 14 && noise3(Math.floor(x / 6), Math.floor(y / 5), 0, seed + 5) > 0.6) || (y < 28 && y > 4 && noise3(x, 0, 0, seed + 7) > 0.9);
        model.set(x, y, z, rust ? 0x8a4a2a : y > 27 ? CITY.paper : jitter(paint, 0.05, noise3(x, y, z, 2)));
      }
    }
  }
  model.fill(-34, 33, -10, -16, 52, 9, grain(CITY.paper, 0.04)).fill(-32, 44, 10, -18, 48, 10, CITY.ink);
  model.fill(-26, 53, -1, -25, 72, 0, CITY.iron).fill(10, 33, -1, 11, 64, 0, CITY.iron).fill(10, 60, -14, 11, 61, 13, CITY.iron);
  return parts(model, 73);
};

const lockGate: Builder = () => {
  const model = new VoxelModel().fill(-6, 0, -6, 5, 3, 5, grain(CITY.concrete));
  model.fill(-1, 4, -1, 0, 12, 0, CITY.iron);
  model.fill(-2, 12, -14, 1, 12, 13, CITY.steel).fill(-2, 15, -14, 1, 15, 13, CITY.steel);
  model.fill(-1, 13, -14, 0, 14, 13, (_x, _y, z) => (Math.floor((z + 14) / 3) % 2 === 0 ? CITY.amber : CITY.ink));
  model.fill(-2, 16, 10, 1, 16, 12, CITY.band);
  return parts(model, 17);
};

const cordonGate: Builder = () => {
  const model = new VoxelModel().fill(-32, 0, -8, 31, 4, 7, grain(CITY.concrete));
  for (const x of [-32, 24]) model.fill(x, 5, -8, x + 7, 72, 7, grain(CITY.panel, 0.015));
  model.fill(-24, 5, -3, 23, 60, 2, (x, y) => (y % 6 === 0 ? darken(CITY.darkSteel, 0.2) : x % 8 === 0 ? lighten(CITY.darkSteel, 0.1) : CITY.darkSteel));
  model.fill(-32, 60, -8, 31, 72, 7, grain(CITY.panel, 0.015));
  model.fill(-32, 62, 8, 31, 66, 8, CITY.band);
  model.fill(-6, 40, 3, 5, 50, 3, CITY.ink).fill(-4, 42, 4, 3, 48, 4, CITY.red, VOXEL_EMISSIVE);
  for (const x of [-28, 27]) model.fill(x, 70, 8, x, 72, 8, CITY.red, VOXEL_EMISSIVE);
  model.fill(-24, 5, 3, 23, 8, 3, (x) => (Math.floor((x + 24) / 4) % 2 === 0 ? CITY.amber : CITY.ink));
  return parts(model, 73);
};

const labBench: Builder = (seed) => {
  const cab = 0xc8ccc6;
  const model = new VoxelModel().fill(-7, 0, -5, 6, 1, 3, CITY.ink);
  model.fill(-8, 2, -6, 7, 11, 5, (x, y, z) => {
    if (z !== -6 && z !== 5) return cab;
    if ((x + 8) % 8 === 0 || x === 7 || y === 8) return darken(cab, 0.22);
    if ((y === 10 && (x + 8) % 8 === 4) || (y === 6 && ((x + 8) % 8 === 1 || (x + 8) % 8 === 7))) return CITY.steel;
    return jitter(cab, 0.012, noise3(x, y, z, 5));
  });
  model.fill(-8, 12, -7, 7, 12, 6, CITY.iron).fill(-8, 13, -7, 7, 13, 6, (x, y, z) => jitter(0x343a3e, 0.03, noise3(x, y, z, 8)));
  for (const x of [-8, 7]) model.fill(x, 14, -7, x, 18, -7, CITY.steel);
  model.fill(-8, 18, -7, 7, 18, -6, CITY.steel);
  const reagents = [0x8ac8a0, 0xd8b85a, 0xa88ad8, 0x9fd6e6];
  for (let x = -7; x <= 6; x += 2) if (noise3(seed, x, 0, 61) > 0.3) model.fill(x, 19, -7, x, 19 + (x % 3 === 0 ? 1 : 0), -7, reagents[(x + 8 + seed) % reagents.length] as number);
  const style = seed % 3;
  if (style === 0) {
    model.fill(2, 14, -5, 5, 14, -4, CITY.darkSteel).fill(1, 15, -5, 6, 19, -5, CITY.iron);
    model.fill(2, 16, -4, 5, 18, -4, (x, y) => (y === 17 && x < 5 ? darken(0x4fe3ff, 0.35) : darken(0x4fe3ff, 0.6)), VOXEL_EMISSIVE);
  }
  if (style === 1) {
    cylinder(model, 4, -2, 2.4, 14, 16, CITY.panel);
    cylinder(model, 4, -2, 2.4, 17, 17, darken(CITY.panel, 0.2));
    model.set(3, 16, 1, CITY.green, VOXEL_EMISSIVE);
  }
  if (style === 2) {
    model.fill(2, 14, -4, 6, 14, -2, CITY.darkSteel).fill(3, 15, -3, 3, 20, -3, CITY.steel).fill(3, 20, -3, 5, 20, -3, CITY.steel);
    model.fill(5, 15, -3, 5, 16, -3, CITY.darkSteel);
  }
  if (seed % 2 === 0) {
    model.fill(-6, 14, -3, -4, 17, -1, CITY.glass, VOXEL_GLASS).fill(-5, 18, -2, -5, 19, -2, CITY.glass, VOXEL_GLASS);
    model.fill(-6, 14, -3, -4, 14, -1, pick([CITY.green, CITY.amber, 0x4fe3ff], seed), VOXEL_EMISSIVE);
  }
  model.fill(-2, 14, 0, 1, 14, 2, CITY.paper);
  model.fill(-7, 18, -6, 6, 18, -6, CITY.cyan, VOXEL_EMISSIVE);
  model.fill(-6, 12, 6, 5, 12, 6, CITY.cyan, VOXEL_EMISSIVE);
  return parts(model, 21);
};

const barricade: Builder = (seed) => {
  const style = seed % 4;
  const model = new VoxelModel();
  if (style === 0) {
    const sand = pick([0x8a7a5a, 0x7a6e52, 0x6a6a4e], seed);
    for (let row = 0; row < 3; row++) {
      const offset = row % 2 === 0 ? 0 : 2;
      for (let x = -7 + offset; x <= 3; x += 4) {
        const tone = jitter(row === 2 ? lighten(sand, 0.06) : sand, 0.05, noise3(x, row, seed, 13));
        const y0 = row * 3;
        const z0 = -3 + row;
        const z1 = 1 + row - (row === 2 ? 1 : 0);
        model.fill(x, y0, z0, x + 3, y0 + 2, z1, (vx, vy) => (vy === y0 + 2 ? lighten(tone, 0.1) : vy === y0 ? darken(tone, 0.18) : vx === x || vx === x + 3 ? darken(tone, 0.1) : tone));
        for (const z of [z0, z1]) model.remove(x, y0 + 2, z).remove(x + 3, y0 + 2, z);
        model.set(x + 3, y0 + 1, z1, darken(tone, 0.3));
      }
    }
    return parts(model, 10);
  }
  if (style === 1) {
    model.fill(-7, 0, -2, 4, 11, -1, grain(0x6a5a46, 0.03)).fill(-7, 5, -1, 4, 5, -1, darken(0x6a5a46, 0.25));
    model.fill(-7, 0, 0, -6, 6, 0, CITY.iron).fill(3, 0, 0, 4, 6, 0, CITY.iron);
    model.fill(1, 0, 1, 6, 5, 5, grain(0x8a5a3a, 0.04)).fill(1, 5, 1, 6, 5, 5, lighten(0x8a5a3a, 0.1));
    model.fill(-5, 0, 2, -2, 0, 6, CITY.composite);
    return parts(model, 12);
  }
  if (style === 2) {
    model.fill(-7, 0, -3, 6, 6, 2, grain(CITY.concrete, 0.02));
    model.fill(-7, 7, -2, 6, 13, -2, (x) => (x % 3 === 0 ? darken(0x6a7076, 0.2) : 0x6a7076));
    model.fill(-6, 7, -1, -6, 12, -1, CITY.iron).fill(5, 7, -1, 5, 12, -1, CITY.iron);
    model.fill(-7, 4, 3, 6, 4, 3, (x) => (Math.floor((x + 7) / 2) % 2 === 0 ? CITY.amber : CITY.ink));
    return parts(model, 14);
  }
  const frame = pick([CITY.darkSteel, CITY.composite, 0x4a3a2e], seed);
  for (const x of [-6, 5]) {
    for (let y = 0; y <= 11; y++) {
      const spread = Math.round((11 - y) * 0.28);
      const below = Math.round((12 - y) * 0.28);
      model.fill(x, y, -1 - below, x, y, -1 - spread, frame).fill(x, y, spread, x, y, below, frame);
    }
    model.fill(x, 4, -2, x, 4, 1, darken(frame, 0.2));
  }
  model.fill(-7, 9, -1, 6, 11, 0, (x, y) => (Math.floor((x - y + 30) / 2) % 2 === 0 ? CITY.amber : CITY.ink));
  if (seed % 8 >= 4) model.fill(-6, 3, -1, 5, 4, 0, (x) => (Math.floor((x + 7) / 3) % 2 === 0 ? CITY.panel : CITY.red));
  model.set(5, 12, -1, CITY.amber, VOXEL_EMISSIVE);
  return parts(model, 14);
};

const scrapPile: Builder = (seed) => {
  const metals = [0x6a4a3a, 0x5d666c, 0x8a5a3a, 0x3a4a52];
  const base = metals[seed % metals.length] as number;
  const junk = [base, darken(base, 0.22), 0x8a4a24, 0x5d666c, 0x3a3e42];
  const long = seed % 2 === 1;
  const model = new VoxelModel();
  for (let x = -7; x <= 6; x++) for (let z = -6; z <= 5; z++) {
    const reach = Math.hypot((x + 0.5) / (long ? 1 : 0.8), (z + 0.5) / (long ? 0.7 : 0.8));
    const height = Math.round(6 - reach * 0.9 - noise3(x >> 2, 0, z >> 2, seed + 9) * 2);
    if (height < 0) continue;
    model.fill(x, 0, z, x, height, z, (vx, vy, vz) => {
      const n = noise3(vx >> 1, vy, vz >> 1, seed + 3);
      const tone = junk[Math.floor(n * junk.length) % junk.length] as number;
      return vy === height ? lighten(tone, 0.1) : vy === 0 ? darken(tone, 0.2) : tone;
    });
  }
  const style = seed % 4;
  if (style === 0 || style === 2) {
    for (let y = 2; y <= 8; y++) model.fill(-5, y, -1 + Math.floor((y - 2) / 3), 1, y, -1 + Math.floor((y - 2) / 3), (x) => (x % 2 === 0 ? CITY.steel : darken(CITY.steel, 0.28)));
  }
  if (style === 1 || style === 2) {
    for (let x = -1; x <= 5; x++) for (let y = 4; y <= 7; y++) for (let z = -4; z <= -1; z++) {
      const d = Math.hypot(y + 0.5 - 6, z + 0.5 - -2.5);
      if (d <= 1.9) model.set(x, y, z, x === -1 || x === 5 ? (d < 1 ? CITY.ink : darken(CITY.steel, 0.2)) : d > 1.4 ? lighten(CITY.steel, 0.08) : CITY.steel);
    }
  }
  if (style === 3) model.fill(-3, 5, -3, 2, 9, -3, 0xb8bcb6).fill(-3, 5, -2, 2, 5, -2, darken(0xb8bcb6, 0.3)).fill(1, 7, -4, 1, 8, -4, CITY.iron);
  if (seed >= 4) {
    for (let a = 0; a < 20; a++) {
      const x = Math.round(-4 + Math.cos(a / 3.2) * 3);
      const y = Math.round(6 + Math.sin(a / 3.2) * 3);
      model.set(x, y, 2, a % 2 === 0 ? 0x2a2a2e : 0x3a3a3f).set(x, y, 3, 0x2a2a2e);
    }
  }
  model.fill(-1, 7, -1, 1, 7, 0, CITY.amber);
  return parts(model, 13);
};

const dredgeWinch: Builder = () => {
  const cable = 0x9aa2a6;
  const model = new VoxelModel().fill(-4, 0, -6, 3, 1, -1, grain(CITY.concrete));
  model.fill(-4, 1, -1, 3, 1, -1, (x) => (x % 2 === 0 ? CITY.amber : CITY.ink));
  for (const x of [-4, 3]) {
    model.fill(x, 2, -6, x, 4, -2, CITY.darkSteel).fill(x, 5, -5, x, 9, -3, CITY.darkSteel).fill(x, 10, -5, x, 11, -4, CITY.darkSteel);
    model.set(x, 4, -4, CITY.amber).set(x, 8, -4, CITY.steel);
  }
  for (let x = -3; x <= 2; x++) {
    for (let y = 5; y <= 11; y++) {
      for (let z = -6; z <= -1; z++) {
        const d = Math.hypot(y + 0.5 - 8, z + 0.5 - -4);
        if (x === -3 || x === 2) {
          if (d <= 3.1) model.set(x, y, z, d < 1 ? CITY.steel : CITY.iron);
        } else if (d <= 2.2) model.set(x, y, z, d > 1.5 ? ((x + y + z) % 2 === 0 ? cable : darken(cable, 0.25)) : CITY.iron);
      }
    }
  }
  model.fill(-1, 12, -5, 0, 12, 6, CITY.iron).fill(-1, 11, 6, 0, 11, 6, CITY.darkSteel);
  model.fill(0, 10, -2, 0, 11, 5, cable).fill(0, 3, 6, 0, 10, 6, cable);
  model.fill(-1, 1, 6, 1, 2, 7, CITY.darkSteel).set(0, 2, 7, CITY.amber);
  model.set(-1, 13, -5, CITY.amber, VOXEL_EMISSIVE);
  return parts(model, 14);
};

const eelTrap: Builder = (seed) => {
  const float = seed % 2 === 0 ? CITY.band : CITY.amber;
  const wire = 0x7a8a90;
  const hoop = 0x9aa2a6;
  const model = new VoxelModel().fill(-3, 0, -7, 1, 1, -4, (x, y, z) => jitter(CITY.concrete, 0.05, noise3(x, y, z, 5)));
  model.fill(-2, 2, -6, 0, 2, -5, CITY.iron);
  model.fill(-2, 3, -6, -1, 17, -5, (x, y, z) => jitter(CITY.steel, 0.03, noise3(x, y, z, 3)));
  model.fill(-2, 18, -6, -1, 18, -4, CITY.steel).fill(-2, 18, -3, -1, 18, 1, CITY.steel).fill(-2, 17, 2, -1, 18, 2, CITY.iron);
  model.fill(-1, 11, -4, -1, 16, -4, CITY.iron).set(-1, 10, -4, CITY.iron);
  model.fill(-1, 15, 2, -1, 16, 2, 0x3a3428).fill(-1, 12, 2, -1, 14, 2, 0x4a4234);
  for (let z = -2; z <= 6; z++) {
    const r = z <= -1 ? 1.2 : z >= 5 ? 2.6 : 3;
    for (let x = -4; x <= 3; x++) for (let y = 0; y <= 6; y++) {
      const d = Math.hypot(x + 0.5, y - 3.5);
      if (d > r + 0.4 || d < r - 0.6) continue;
      const ring = z === 1 || z === 4 || z === 6;
      if (!ring && (x + y + z) % 2 !== 0) continue;
      model.set(x, y, z, ring ? hoop : wire);
    }
  }
  for (let y = 7; y <= 11; y++) model.set(-1, y, 2, 0x4a4234);
  for (let x = -2; x <= 1; x++) for (let y = 1; y <= 4; y++) if (Math.hypot(x + 0.5, y - 2.5) < 1.6) model.set(x, y, 6, 0x1a1e20);
  model.set(-1, 3, 6, 0x6a8a5a).set(0, 2, 5, 0x5a7a4a);
  model.fill(2, 0, -6, 4, 1, -4, float).fill(3, 2, -5, 3, 2, -5, lighten(float, 0.2));
  model.fill(-6, 0, -7, -4, 0, -5, (x, _y, z) => ((x + z) % 2 === 0 ? 0x6a5a3a : 0x4a4028)).set(-5, 1, -6, 0x6a5a3a);
  model.set(-1, 6, 6, CITY.amber, VOXEL_EMISSIVE);
  return parts(model, 19);
};

const reedBed: Builder = (seed) => {
  const model = new VoxelModel();
  for (let i = 0; i < 22; i++) {
    const x = Math.floor((noise3(seed, i, 0, 4) - 0.5) * 12);
    const z = Math.floor((noise3(seed, i, 1, 4) - 0.5) * 12);
    const h = 10 + Math.floor(noise3(seed, i, 2, 4) * 10);
    model.fill(x, 0, z, x, h, z, i % 3 === 0 ? 0x8a7a3a : 0x5a7a3a);
    if (i % 4 === 0) model.fill(x, h + 1, z, x, h + 3, z, 0x5a3a20);
  }
  return parts(model, 24);
};

const anomalyTrace: Builder = (seed) => {
  const glow = pick([0xb6ff4f, 0x4fe3ff, 0xc79bff], seed);
  const model = new VoxelModel();
  for (let i = 0; i < 10; i++) {
    const x = Math.floor((noise3(seed, i, 0, 6) - 0.5) * 10);
    const z = Math.floor((noise3(seed, i, 1, 6) - 0.5) * 10);
    model.set(x, 0, z, darken(glow, 0.4), VOXEL_EMISSIVE);
  }
  const motes = new VoxelModel();
  for (let i = 0; i < 5; i++) motes.set(Math.floor((noise3(seed, i, 3, 6) - 0.5) * 6), 3 + i * 2, Math.floor((noise3(seed, i, 4, 6) - 0.5) * 6), glow, VOXEL_EMISSIVE);
  return parts(model, 1, [{ model: motes, animate: rise(0.3, 0.4) }]);
};

const refinery: Builder = () => {
  const model = new VoxelModel().fill(-7, 0, -7, 6, 2, 4, grain(CITY.darkSteel, 0.02));
  model.fill(-6, 3, -6, 5, 15, 3, (x, y, z) => (y % 4 === 0 ? darken(CITY.steel, 0.25) : jitter(CITY.steel, 0.03, noise3(x, y, z, 2))));
  model.fill(-6, 11, 4, 5, 12, 4, (x) => (Math.floor((x + 6) / 2) % 2 === 0 ? CITY.amber : CITY.ink));
  model.fill(-4, 3, 4, 3, 9, 4, CITY.ink).fill(-3, 4, 4, 2, 8, 4, 0xffc890, VOXEL_GLASS).fill(-3, 4, 3, 2, 7, 3, 0xff7a2a, VOXEL_EMISSIVE);
  model.fill(-7, 16, -7, 6, 18, 4, grain(CITY.darkSteel, 0.02)).fill(-5, 19, -5, 4, 20, 2, grain(CITY.panel, 0.015));
  cylinder(model, 0, -3, 2.2, 21, 31, grain(CITY.steel, 0.03));
  for (const y of [24, 29]) ringAt(model, 0, -3, 2.8, 1, y, CITY.darkSteel);
  model.fill(6, 6, -2, 6, 8, 1, 0x0e1216).set(6, 7, -1, 0x4fe3ff, VOXEL_EMISSIVE).set(6, 7, 0, CITY.green, VOXEL_EMISSIVE);
  return parts(model, 32);
};

const fabricator: Builder = () => {
  const model = new VoxelModel().fill(-7, 0, -6, 6, 11, 5, grain(CITY.darkSteel, 0.02));
  model.fill(-7, 12, -6, 6, 13, 5, grain(CITY.panelJoint, 0.02));
  model.fill(4, 14, -5, 5, 26, -4, CITY.iron).fill(-2, 24, -5, 5, 25, -4, CITY.iron).fill(-2, 19, -5, -1, 24, -4, CITY.band);
  model.fill(-6, 14, -2, -2, 16, 1, CITY.steel).fill(-5, 6, 6, 4, 9, 6, 0x0e1216).set(-4, 7, 6, 0x4fe3ff, VOXEL_EMISSIVE);
  model.fill(-3, 24, -6, 5, 26, -3, CITY.panel);
  model.fill(-3, 18, -5, 0, 18, -3, CITY.cyan, VOXEL_EMISSIVE);
  model.fill(-2, 14, -4, -1, 17, -4, CITY.cyan, VOXEL_GLASS);
  model.fill(-5, 15, 0, -3, 16, 1, CITY.cyan, VOXEL_EMISSIVE);
  model.fill(-6, 11, 6, 5, 11, 6, CITY.cyan, VOXEL_EMISSIVE);
  for (const x of [-7, 4]) model.fill(x, 0, 5, x + 2, 4, 6, CITY.panelJoint);
  return parts(model, 27);
};

const synthesiser: Builder = (seed) => {
  const fluid = pick([CITY.violet, CITY.pink, CITY.cyan], seed);
  const model = new VoxelModel().fill(-7, 0, -7, 6, 6, 6, grain(CITY.panel, 0.015));
  for (const x of [-4, 3]) {
    cylinder(model, x, 0, 2.6, 7, 20, CITY.glass, VOXEL_GLASS);
    cylinder(model, x, 0, 2, 7, x < 0 ? 14 : 11, fluid, VOXEL_EMISSIVE);
    ringAt(model, x, 0, 3, 1, 7, CITY.iron);
    ringAt(model, x, 0, 3, 1, 20, fluid, VOXEL_EMISSIVE);
    cylinder(model, x, 0, 2.8, 21, 22, CITY.steel);
  }
  model.fill(-4, 22, 0, 3, 23, 0, CITY.steel).fill(-2, 3, 7, 1, 5, 7, CITY.ink).set(0, 4, 7, CITY.green, VOXEL_EMISSIVE);
  return parts(model, 24);
};

const cooker: Builder = () => {
  const model = new VoxelModel().fill(-7, 0, -6, 6, 11, 5, grain(CITY.steel, 0.03));
  model.fill(-7, 12, -6, 6, 12, 5, CITY.iron).fill(-7, 13, -7, 6, 22, -6, grain(CITY.darkSteel, 0.02)).fill(-7, 20, -7, 6, 20, -6, CITY.band);
  for (const [x, z] of [[-4, -2], [3, -2], [-4, 3]] as const) {
    for (let a = -2; a <= 1; a++) for (let b = -2; b <= 1; b++) if (Math.abs(a + 0.5) + Math.abs(b + 0.5) >= 2) model.set(x + a, 13, z + b, 0x4f9bff, VOXEL_EMISSIVE);
  }
  cylinder(model, 3, -2, 3, 13, 19, grain(0x8a9098, 0.02)).fill(1, 19, -4, 4, 19, -1, 0xd8c08a);
  model.fill(-6, 14, 1, -2, 14, 5, CITY.iron).fill(-7, 15, 0, -1, 15, 0, CITY.iron).fill(-7, 15, 6, -1, 15, 6, CITY.iron).fill(-1, 15, 2, 1, 15, 2, CITY.compositeDark);
  model.fill(-6, 2, 6, 5, 8, 6, CITY.iron).fill(-5, 3, 6, 4, 7, 6, 0x3a1c10).fill(-4, 4, 6, 3, 4, 6, 0xff7a2a, VOXEL_EMISSIVE);
  for (const x of [-5, -2, 1, 4]) model.set(x, 10, 6, CITY.paper);
  return parts(model, 23);
};

const cat: Builder = () => {
  const grey = 0x6a6a72;
  const model = new VoxelModel().fill(-2, 1, -4, 1, 4, 2, grain(grey, 0.06)).fill(-2, 3, 3, 1, 6, 5, grain(grey, 0.06));
  model.set(-2, 7, 4, grey).set(1, 7, 4, darken(grey, 0.3)).set(-1, 5, 6, 0xb6ff4f, VOXEL_EMISSIVE).set(0, 5, 6, 0xb6ff4f, VOXEL_EMISSIVE);
  model.fill(0, 3, -8, 0, 4, -5, grey);
  for (const x of [-2, 1]) for (const z of [-3, 1]) model.set(x, 0, z, darken(grey, 0.2));
  return parts(model, 8);
};

const hatch: Builder = (seed) => {
  const style = seed % 4;
  const model = new VoxelModel();
  const lid = pick([0x4a5258, 0x3e4a44, 0x55504a], seed, 3);
  const tread: Paint = (x, _y, z) => ((x + z + 12) % 3 === 0 && (x - z + 12) % 3 === 0 ? lighten(lid, 0.14) : lid);
  if (style === 1) {
    cylinder(model, 0, 0, 6.2, 0, 1, (x, y, z) => jitter(CITY.concrete, 0.05, noise3(x, y, z, 7)));
    cylinder(model, 0, 0, 5, 2, 2, CITY.iron);
    cylinder(model, 0, 0, 4.4, 2, 3, (x, _y, z) => {
      const r = Math.hypot(x + 0.5, z + 0.5);
      if (r > 3.9) return CITY.steel;
      if (Math.abs(r - 2.4) < 0.5) return darken(lid, 0.3);
      return (x + z) % 2 === 0 ? lighten(lid, 0.1) : lid;
    });
    model.fill(-1, 4, -1, 0, 4, 0, CITY.steel).set(-4, 3, 0, CITY.ink).set(3, 3, -1, CITY.ink);
    if (seed % 8 === 5) model.fill(-2, 4, 2, 1, 4, 2, 0xd8d0b8).fill(-1, 4, 1, -1, 4, 3, 0xd8d0b8);
    return parts(model, 5);
  }
  model.fill(-7, 0, -7, 6, 1, 6, (x, y, z) => jitter(CITY.concrete, 0.05, noise3(x, y, z, 7)));
  model.fill(-6, 2, -6, 5, 2, 5, (x, _y, z) => (Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) > 5 ? (style === 2 ? (Math.floor((x + z + 12) / 2) % 2 === 0 ? CITY.amber : CITY.ink) : CITY.iron) : null));
  model.fill(-5, 2, -5, 4, 3, 4, (x, y, z) => (y === 2 ? darken(lid, 0.3) : x === -5 || x === 4 || z === -5 || z === 4 ? darken(lid, 0.12) : tread(x, y, z)));
  for (const x of [-4, 2]) model.fill(x, 3, -6, x + 1, 4, -5, CITY.steel).fill(x, 4, -6, x + 1, 4, -6, CITY.iron);
  model.fill(-2, 4, 3, 1, 4, 3, CITY.steel).set(-2, 4, 2, CITY.steel).set(1, 4, 2, CITY.steel);
  model.fill(-1, 2, 5, 0, 3, 5, CITY.iron).fill(-1, 1, 6, 0, 3, 6, CITY.steel);
  if (style === 3) {
    model.fill(-1, 1, 7, 0, 2, 7, CITY.amber).set(-1, 3, 7, CITY.steel).set(0, 3, 7, CITY.steel);
    for (let i = 0; i < 4; i++) model.set(2 + i, 4, -1 + (i % 2), i % 2 === 0 ? CITY.steel : darken(CITY.steel, 0.2));
  }
  if (seed % 8 === 6) model.fill(-3, 4, -2, -3, 4, 1, 0xd8d0b8).fill(-4, 4, -1, -1, 4, -1, 0xd8d0b8);
  if (style === 0) model.paintExisting(-5, 3, -5, 4, 3, 4, (x, _y, z) => (noise3(x, z, seed, 19) > 0.82 ? 0x6a4a32 : null));
  return parts(model, 5);
};

const sluiceValve: Builder = () => {
  const model = new VoxelModel().fill(-3, 0, -3, 2, 3, 2, grain(CITY.concrete));
  model.fill(-1, 4, -1, 0, 12, 0, CITY.iron);
  for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) {
    const d = Math.hypot(x + 0.5, z + 0.5);
    if (d <= 5 && d >= 3.6) model.set(x, 13, z, CITY.red);
  }
  model.fill(-5, 13, 0, 4, 13, 0, CITY.red).fill(0, 13, -5, 0, 13, 4, CITY.red);
  return parts(model, 14);
};

export function shellRing(model: VoxelModel, radius: number, thickness: number, y: number, paint: Paint, kind?: VoxelKind, keep: (angle: number) => boolean = () => true): void {
  const reach = Math.ceil(radius);
  for (let x = -reach; x <= reach; x++) {
    for (let z = -reach; z <= reach; z++) {
      const d = Math.hypot(x + 0.5, z + 0.5);
      if (d <= radius && d >= radius - thickness && keep(Math.atan2(z + 0.5, x + 0.5))) model.set(x, y, z, typeof paint === 'number' ? paint : (paint(x, y, z) ?? CITY.concrete), kind);
    }
  }
}

function squareShell(model: VoxelModel, half: number, y0: number, y1: number, paint: Paint): VoxelModel {
  return model.fill(-half, y0, -half, half - 1, y1, -half, paint).fill(-half, y0, half - 1, half - 1, y1, half - 1, paint).fill(-half, y0, -half, -half, y1, half - 1, paint).fill(half - 1, y0, -half, half - 1, y1, half - 1, paint);
}

const gateLeaf: Builder = () => {
  const model = new VoxelModel().fill(-8, 0, -3, 7, 47, 2, (x, y) => (y % 8 === 0 ? darken(CITY.darkSteel, 0.25) : x === -8 || x === 7 ? lighten(CITY.darkSteel, 0.08) : CITY.darkSteel));
  model.fill(-8, 43, 3, 7, 46, 3, CITY.band);
  model.fill(-8, 3, 3, 7, 5, 3, (x) => (Math.floor((x + 8) / 4) % 2 === 0 ? CITY.amber : CITY.ink));
  model.fill(-2, 34, 3, 1, 37, 3, CITY.red, VOXEL_EMISSIVE);
  return parts(model, 48);
};

const gantryCrane: Builder = (seed) => {
  const tone = pick([0xd8a03a, 0xd86a2a, 0x5e8a9a], seed);
  const yellow = grain(tone, 0.04);
  const beam = seed % 2 === 0 ? 44 : 62;
  const trolley = ((seed % 4) - 1.5) * 8;
  const model = new VoxelModel();
  for (const x of [-23, 19]) {
    model.fill(x, 0, -23, x + 3, 2, 22, grain(CITY.concrete));
    for (const z of [-21, 17]) model.fill(x, 3, z, x + 3, 98, z + 3, yellow);
    model.fill(x, beam, -21, x + 3, beam + 3, 20, yellow);
    if (seed % 3 === 2) for (let y = 6; y < beam - 2; y++) model.set(x + 1, y, Math.round(-21 + ((y - 6) / (beam - 8)) * 40), tone);
  }
  model.fill(-23, 99, -22, 22, 105, -17, yellow).fill(-23, 99, 16, 22, 105, 21, yellow);
  const tx = Math.round(trolley);
  model.fill(tx - 7, 106, -22, tx + 6, 114, 21, grain(0x8a4a2a, 0.05));
  model.fill(tx - 5, 108, 22, tx + 4, 112, 22, CITY.glass, VOXEL_GLASS);
  const hook = beam - 8;
  model.fill(tx - 1, hook + 8, -1, tx, 105, 0, CITY.iron);
  model.fill(tx - 4, hook, -3, tx + 3, hook + 7, 2, CITY.darkSteel);
  model.fill(tx - 1, 115, -1, tx, 116, 0, CITY.red, VOXEL_EMISSIVE);
  return parts(model, 117);
};

const windpump: Builder = (seed) => {
  const shell = CITY.panel;
  const height = seed % 2 === 0 ? 77 : 67;
  const blades = seed % 4 < 2 ? 3 : 4;
  const hubY = height + 4;
  const model = new VoxelModel().fill(-14, 0, -14, 13, 2, 13, grain(CITY.concrete));
  for (let y = 3; y <= height; y++) cylinder(model, 0, 0, 3.6 - (y / height) * 1.4, y, y, (x, yy, z) => (yy % 16 === 0 ? CITY.panelJoint : jitter(shell, 0.015, noise3(x, yy, z, 71))));
  for (const y of [12, 13]) shellRing(model, 3.7, 1, y, CITY.band);
  model.fill(-1, 3, 3, 0, 9, 3, CITY.darkSteel);
  model.fill(-3, height + 1, -6, 2, height + 7, 5, grain(shell, 0.015)).fill(-3, height + 1, -6, 2, height + 1, 5, CITY.panelJoint).fill(-3, height + 4, -6, 2, height + 4, -6, CITY.band);
  if (seed % 3 !== 0) model.fill(-1, height + 2, -14, 0, height + 10, -7, (_x, y, z) => (y - height - 2 <= (z + 14) * 1.2 ? (z === -14 ? CITY.band : shell) : null));
  if (seed % 3 === 2) {
    cylinder(model, 9, 9, 4, 3, 14, grain(0x6a7076, 0.02));
    for (const [x, z] of [[6, 6], [11, 6], [6, 11], [11, 11]] as const) model.fill(x, 0, z, x, 2, z, CITY.iron);
  }
  const hub = new VoxelModel();
  for (let z = 6; z <= 8; z++) {
    for (let x = -2; x <= 2; x++) for (let y = hubY - 2; y <= hubY + 2; y++) if (Math.hypot(x, y - hubY) <= 2.4 - (z - 6) * 0.6) hub.set(x, y, z, z === 8 ? CITY.panelJoint : shell);
  }
  for (let blade = 0; blade < blades; blade++) {
    const angle = Math.PI / 2 + (blade / blades) * Math.PI * 2;
    for (let r = 2; r <= 26; r++) {
      const width = r < 6 ? 1.4 : Math.max(0.5, 1.6 - r * 0.04);
      for (let w = -width; w <= width; w += 0.5) {
        const x = Math.round(Math.cos(angle) * r - Math.sin(angle) * w);
        const y = hubY + Math.round(Math.sin(angle) * r + Math.cos(angle) * w);
        hub.set(x, y, 7, r > 23 ? CITY.red : shell);
      }
    }
  }
  const strobe = new VoxelModel().fill(-1, height + 8, 0, 0, height + 8, 1, CITY.red, VOXEL_EMISSIVE);
  return parts(model, height + 31, [
    { model: hub, animate: turn(0.5, hubY + 0.5, 0.8) },
    { model: strobe, animate: blink(1.4) },
  ]);
};

const directorateSpire: Builder = () => {
  const model = new VoxelModel().fill(-24, 0, -24, 23, 3, 23, grain(CITY.concrete));
  const tiers = [
    { half: 21, top: 72 },
    { half: 16, top: 128 },
    { half: 10, top: 166 },
  ];
  let bottom = 4;
  for (const tier of tiers) {
    squareShell(model, tier.half, bottom, tier.top, grain(CITY.panel, 0.015));
    for (let y = bottom + 3; y < tier.top - 3; y += 6) {
      for (let along = -tier.half + 2; along < tier.half - 2; along += 4) {
        model.fill(along, y, tier.half - 1, along + 1, y + 1, tier.half - 1, CITY.lamp, VOXEL_EMISSIVE).fill(along, y, -tier.half, along + 1, y + 1, -tier.half, CITY.lamp, VOXEL_EMISSIVE);
        model.fill(tier.half - 1, y, along, tier.half - 1, y + 1, along + 1, CITY.lamp, VOXEL_EMISSIVE).fill(-tier.half, y, along, -tier.half, y + 1, along + 1, CITY.lamp, VOXEL_EMISSIVE);
      }
    }
    model.fill(-tier.half, tier.top - 2, -tier.half, tier.half - 1, tier.top, tier.half - 1, CITY.panelJoint);
    squareShell(model, tier.half + 1, tier.top - 5, tier.top - 4, CITY.band);
    bottom = tier.top + 1;
  }
  model.fill(-1, 167, -1, 0, 190, 0, CITY.iron).fill(-2, 191, -2, 1, 192, 1, CITY.red, VOXEL_EMISSIVE);
  model.fill(-5, 4, 21, 4, 18, 21, CITY.ink).fill(-4, 20, 21, 3, 24, 21, CITY.band);
  return parts(model, 193);
};

const RIB = darken(0x4fe3ff, 0.3);

const bellTower: Builder = () => {
  const plate = 0x2a3036;
  const model = new VoxelModel().fill(-15, 0, -15, 14, 3, 14, grain(CITY.concrete));
  model.paintExisting(-15, 3, -15, 14, 3, 14, (x, _y, z) => (Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) > 13.5 ? ((x + z) % 4 < 2 ? CITY.amber : CITY.ink) : null));
  for (const x of [-13, 12]) for (const z of [-13, 12]) {
    for (let y = 4; y <= 120; y++) {
      const lean = Math.floor((y - 4) / 16);
      const px = x < 0 ? x + lean : x - lean;
      const pz = z < 0 ? z + lean : z - lean;
      model.fill(px, y, pz, px + (x < 0 ? 1 : -1), y, pz + (z < 0 ? 1 : -1), plate);
      if (y % 10 > 1) model.set(px, y, pz, RIB, VOXEL_EMISSIVE);
    }
  }
  for (let y = 20; y <= 116; y += 16) {
    const inset = Math.floor((y - 4) / 16);
    const lo = -13 + inset;
    const hi = 12 - inset;
    model.fill(lo, y, lo, hi, y, lo, CITY.steel).fill(lo, y, hi, hi, y, hi, CITY.steel).fill(lo, y, lo, lo, y, hi, CITY.steel).fill(hi, y, lo, hi, y, hi, CITY.steel);
  }
  model.fill(-9, 84, -9, 8, 85, 8, grain(CITY.darkSteel, 0.02));
  model.fill(-1, 66, -1, 0, 83, 0, CITY.iron);
  for (const y of [70, 71, 72]) shellRing(model, 6.6, 1.2, y, CITY.darkSteel);
  shellRing(model, 4, 1, 66, CITY.darkSteel);
  model.fill(-7, 117, -7, 6, 119, 6, CITY.band).fill(-7, 120, -7, 6, 121, 6, grain(CITY.darkSteel, 0.02));
  model.fill(-1, 122, -1, 0, 140, 0, CITY.iron);
  model.fill(-6, 28, 11, 5, 45, 11, CITY.ink).fill(-6, 46, 11, 5, 46, 11, CITY.band);
  for (let y = 30; y <= 43; y += 2) {
    if (y === 36) continue;
    const length = 4 + Math.floor(noise3(y, 3, 0, 113) * 7);
    model.fill(-5, y, 12, -6 + length, y, 12, darken(0xbfefff, 0.25), VOXEL_EMISSIVE);
  }
  const resonator = new VoxelModel();
  for (const y of [70, 72]) shellRing(resonator, 5.2, 1, y, 0x7fe8ff, VOXEL_EMISSIVE);
  shellRing(resonator, 2.9, 1, 66, 0x7fe8ff, VOXEL_EMISSIVE);
  const beacon = new VoxelModel().fill(-1, 141, -1, 0, 141, 0, CITY.red, VOXEL_EMISSIVE);
  return parts(model, 142, [
    { model: resonator, animate: blink(1.1) },
    { model: beacon, animate: blink(2) },
  ]);
};

const hexReach = (x: number, z: number): number => {
  const px = x + 0.5;
  const pz = z + 0.5;
  return Math.max(Math.abs(px), Math.abs(px * 0.5 + pz * 0.866), Math.abs(px * 0.5 - pz * 0.866));
};

const hexCorner = (x: number, z: number): boolean => {
  const turn = (Math.atan2(z + 0.5, x + 0.5) / (Math.PI / 3) + 6) % 1;
  return turn < 0.14 || turn > 0.86;
};

const glassBell: Builder = () => {
  const glass = 0x5a3f9a;
  const seam = darken(0xc79bff, 0.15);
  const plate = 0x1e1a26;
  const model = cylinder(new VoxelModel(), 0, 0, 14.5, 0, 3, grain(plate, 0.03));
  for (let y = 4; y <= 110; y++) {
    const r = 10.5 - ((y - 4) / 106) * 5;
    const open = y >= 70 && y <= 86;
    for (let x = -11; x <= 10; x++) {
      for (let z = -11; z <= 10; z++) {
        const reach = hexReach(x, z);
        if (reach > r || (reach < r - 1.4 && y !== 110)) continue;
        if (y === 110) model.set(x, y, z, plate);
        else if (hexCorner(x, z)) model.set(x, y, z, seam, VOXEL_EMISSIVE);
        else if (y % 14 === 4 || y === 69 || y === 87) model.set(x, y, z, plate);
        else if (!open) model.set(x, y, z, jitter(glass, 0.04, noise3(x, y, z, 131)), VOXEL_GLASS);
      }
    }
  }
  for (let y = 111; y <= 132; y++) cylinder(model, 0, 0, Math.max(0.8, 3 - (y - 111) * 0.11), y, y, y > 128 ? 0xe8d8ff : glass, y > 128 ? VOXEL_EMISSIVE : VOXEL_GLASS);
  model.fill(-1, 72, -1, 0, 73, 0, 0xd8c8ff, VOXEL_GLASS).fill(-1, 81, -1, 0, 86, 0, 0xd8c8ff, VOXEL_GLASS);
  const resonator = new VoxelModel();
  for (const y of [76, 78]) shellRing(resonator, 4.2, 1, y, 0xc79bff, VOXEL_EMISSIVE);
  resonator.fill(-1, 74, -1, 0, 80, 0, 0xe8d8ff, VOXEL_EMISSIVE);
  return parts(model, 133, [{ model: resonator, animate: blink(0.8) }]);
};

const coolingTower: Builder = (seed) => {
  const model = new VoxelModel();
  const height = seed % 3 === 0 ? 92 : seed % 3 === 1 ? 80 : 100;
  const waist = seed % 2 === 0 ? 15 : 13;
  const banded = seed % 4 >= 2;
  for (let y = 0; y <= height; y++) {
    const t = y / height;
    const radius = waist + (8 * (t - 0.68) ** 2) / 0.46;
    const band = banded && (y > height - 14 && y < height - 9);
    const stain = (x: number, yy: number, z: number) => (band ? (Math.floor(Math.atan2(z, x) * 4) % 2 === 0 ? CITY.red : CITY.panel) : jitter(yy > height - 12 ? darken(CITY.concrete, 0.25) : noise3(x, 0, z, 41) > 0.85 ? darken(CITY.concrete, 0.18) : CITY.concrete, 0.03, noise3(x, yy, z, 43)));
    shellRing(model, radius, 2, y, stain, undefined, (angle) => y > 5 || Math.floor(((angle + Math.PI) / (Math.PI * 2)) * 24) % 2 === 0);
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.floor((noise3(i, 1, 0, 47) - 0.5) * 22);
    const z = Math.floor((noise3(i, 2, 0, 47) - 0.5) * 22);
    const y = height + 1 + Math.floor(noise3(i, 3, 0, 47) * 22);
    model.fill(x, y, z, x + 2, y + 2, z + 2, 0xd8dce0, VOXEL_GLASS);
  }
  return parts(model, height + 24);
};

const divingBell: Builder = () => {
  const model = new VoxelModel().fill(-15, 0, -15, 14, 2, 14, grain(CITY.concrete));
  for (const z of [-13, 11]) {
    for (let y = 3; y <= 78; y++) {
      const lean = Math.floor(((y - 3) * 12) / 75);
      model.fill(-14 + lean, y, z, -13 + lean, y, z + 1, CITY.steel).fill(12 - lean, y, z, 13 - lean, y, z + 1, CITY.steel);
    }
  }
  model.fill(-2, 79, -13, 1, 82, 12, CITY.steel);
  model.fill(0, 47, -1, 0, 78, 0, CITY.iron);
  for (let y = 18; y <= 46; y++) {
    const radius = 11 - ((y - 18) / 28) * 5 - (y > 40 ? (y - 40) * 0.8 : 0);
    shellRing(model, radius, 2, y, (x, yy, z) => (yy % 6 === 0 && (x + z) % 3 === 0 ? lighten(CITY.steel, 0.2) : jitter(CITY.steel, 0.04, noise3(x, yy, z, 53))));
  }
  shellRing(model, 12, 3, 18, CITY.darkSteel);
  for (let x = -3; x <= 2; x++) for (let y = 27; y <= 32; y++) if (Math.hypot(x + 0.5, y - 29.5) <= 3) model.set(x, y, 10, 0x4fe3ff, VOXEL_EMISSIVE);
  return parts(model, 83);
};

const lighthouse: Builder = () => {
  const model = new VoxelModel().fill(-23, 0, -23, 22, 3, 22, grain(CITY.concrete));
  model.paintExisting(-23, 3, -23, 22, 3, 22, (x, _y, z) => (Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) > 21.5 ? ((x + z) % 4 < 2 ? CITY.amber : CITY.ink) : null));
  for (let y = 4; y <= 110; y++) {
    const radius = 13 - ((y - 4) / 106) * 5;
    const hazard = (y >= 20 && y <= 23) || (y >= 92 && y <= 95);
    shellRing(model, radius, 2, y, (x, yy, z) => (hazard ? ((x + z + yy) % 6 < 3 ? CITY.amber : CITY.ink) : yy === 60 || yy === 61 ? CITY.band : yy % 10 === 0 ? CITY.panelJoint : jitter(CITY.panel, 0.015, noise3(x, yy, z, 59))));
  }
  for (let y = 32; y <= 100; y += 12) {
    const face = Math.round(13 - ((y - 4) / 106) * 5) - 1;
    model.fill(-1, y, face, 0, y + 1, face, darken(0xe8f4ff, 0.2), VOXEL_EMISSIVE);
  }
  model.fill(-4, 4, 12, 3, 15, 12, CITY.steel).fill(-3, 4, 12, 2, 14, 12, CITY.darkSteel).fill(-1, 4, 12, -1, 14, 12, CITY.ink).set(3, 16, 12, CITY.amber, VOXEL_EMISSIVE);
  for (let y = 111; y <= 112; y++) shellRing(model, 15, 15, y, CITY.darkSteel);
  shellRing(model, 15, 1, 113, CITY.iron);
  shellRing(model, 15, 1, 115, (x, _y, z) => ((x + z) % 4 < 2 ? CITY.amber : CITY.ink));
  cylinder(model, 0, 0, 3, 113, 115, CITY.iron);
  const head = new VoxelModel().fill(-5, 116, -5, 4, 124, 4, grain(CITY.darkSteel, 0.02));
  head.fill(-4, 117, 5, 3, 123, 5, 0xe8f4ff, VOXEL_EMISSIVE).fill(-5, 116, 5, 4, 116, 5, CITY.iron).fill(-5, 124, 5, 4, 124, 5, CITY.iron);
  head.fill(-3, 118, -6, 2, 122, -6, CITY.band).fill(-4, 125, -4, 3, 126, 3, CITY.panel).fill(-1, 127, -1, 0, 134, 0, CITY.iron);
  const beacon = new VoxelModel().fill(-1, 135, -1, 0, 136, 0, CITY.red, VOXEL_EMISSIVE);
  return parts(model, 137, [
    { model: head, animate: spin(0.9) },
    { model: beacon, animate: blink(2) },
  ]);
};

const precursorNeedle: Builder = () => {
  const glass = 0x141820;
  const seam = 0x7fd8ff;
  const model = cylinder(new VoxelModel(), 0, 0, 20, 0, 3, grain(0x20242c, 0.03));
  shellRing(model, 18.5, 1, 3, darken(seam, 0.4), VOXEL_EMISSIVE);
  for (let y = 4; y <= 150; y++) {
    const radius = 1.2 + 15 * Math.pow(1 - (y - 4) / 147, 0.85);
    const reach = Math.ceil(radius);
    for (let x = -reach; x <= reach; x++) {
      for (let z = -reach; z <= reach; z++) {
        const d = Math.hypot(x + 0.5, z + 0.5);
        if (d > radius || d < radius - 2) continue;
        const turn = (Math.atan2(z + 0.5, x + 0.5) / (Math.PI * 2) + 1) * 3 + y / 44;
        if (turn % 1 < 0.05) model.set(x, y, z, darken(seam, 0.1), VOXEL_EMISSIVE);
        else model.set(x, y, z, jitter(glass, 0.06, noise3(x, y, z, 137)));
      }
    }
  }
  cylinder(model, 0, 0, 1.4, 151, 160, 0xd8f4ff, VOXEL_EMISSIVE);
  const halo = new VoxelModel();
  for (const y of [148, 154]) shellRing(halo, 3.4, 1, y, seam, VOXEL_EMISSIVE);
  return parts(model, 161, [{ model: halo, animate: blink(0.6) }]);
};

export const SPINDLE_HEIGHT_VOXELS = 481;
export const SPINDLE_CROWN = 440;
export const SPINDLE_COLLARS: readonly number[] = [96, 192, 288, 384];
const SPINDLE_FOOT = 4;

export const spindleRadius = (y: number): number => {
  const along = Math.min(1, Math.max(0, (y - SPINDLE_FOOT) / (SPINDLE_CROWN - SPINDLE_FOOT)));
  return 2.4 + 8 * (1 - along) ** 2;
};

const spindleNeedle: Builder = () => {
  const glass = 0x141820;
  const seam = 0x7fd8ff;
  const plating = 0x2a2f38;
  const core = 0xd8f4ff;
  const model = cylinder(new VoxelModel(), 0, 0, 12, 0, 2, grain(0x20242c, 0.03));
  shellRing(model, 11.5, 1, 3, darken(seam, 0.4), VOXEL_EMISSIVE);
  for (let y = 3; y <= SPINDLE_CROWN; y++) {
    const radius = spindleRadius(y);
    const reach = Math.ceil(radius);
    for (let x = -reach; x <= reach; x++) {
      for (let z = -reach; z <= reach; z++) {
        const d = Math.hypot(x + 0.5, z + 0.5);
        if (d > radius) continue;
        if (d < radius - 1.5) model.set(x, y, z, glass);
        else if (((Math.atan2(z + 0.5, x + 0.5) / (Math.PI * 2) + 1) * 3 + y / 72) % 1 < 0.07) model.set(x, y, z, darken(seam, 0.1), VOXEL_EMISSIVE);
        else model.set(x, y, z, jitter(glass, 0.06, noise3(x, y, z, 137)));
      }
    }
  }
  for (const y of SPINDLE_COLLARS) {
    const radius = spindleRadius(y) + 1.2;
    for (let lift = 0; lift < 3; lift++) shellRing(model, radius, 2, y + lift, lift === 1 ? seam : plating, lift === 1 ? VOXEL_EMISSIVE : undefined);
  }
  cylinder(model, 0, 0, 3.6, SPINDLE_CROWN - 2, SPINDLE_CROWN, plating);
  cylinder(model, 0, 0, 1.6, SPINDLE_CROWN + 1, 472, core, VOXEL_EMISSIVE);
  cylinder(model, 0, 0, 0.8, 473, SPINDLE_HEIGHT_VOXELS - 1, core, VOXEL_EMISSIVE);
  const halo = new VoxelModel();
  for (const y of [448, 460]) shellRing(halo, 4.4, 1, y, seam, VOXEL_EMISSIVE);
  return parts(model, SPINDLE_HEIGHT_VOXELS, [{ model: halo, animate: blink(0.6) }]);
};

export const CITY_BUILDERS: Readonly<Record<CityModel, Builder>> = {
  ...SITE_09_BUILDERS,
  ...CALDER_BUILDERS,
  streetLamp,
  pathLight,
  bollard,
  streetBench,
  litterBin,
  vendingMachine,
  dumpster,
  streetTree,
  utilityPole,
  precursorPylon,
  parkedCar,
  foodStall,
  checkpointBarrier,
  steamVent,
  neonSign,
  neonSignCyan,
  neonSignAcid,
  floodMast,
  holoBillboard,
  burnBarrel,
  shopAwning,
  securityCamera,
  noticeBoard,
  directorateSign,
  counter,
  shelving,
  table,
  chair,
  bed,
  barBack,
  barStool,
  barSign,
  arcadeCabinet,
  breadOven,
  breadRack,
  filingCabinet,
  desk,
  pew,
  altar,
  candleStand,
  mapTable,
  radioSet,
  weaponRack,
  sofa,
  potPlant,
  parcelShelf,
  crateStack,
  storageLocker,
  containmentCell,
  keycardReader,
  clockTower,
  washingLine,
  exchangePost,
  contractBoard,
  marketStall,
  headframe,
  shipRadio,
  shipFunnel,
  tideBell,
  quayLantern,
  mooringPost,
  liftDoor,
  allotmentBed,
  washer,
  chimney,
  scrapHeap,
  magnetCrane,
  beachedHull,
  lockGate,
  cordonGate,
  secureCell,
  labBench,
  barricade,
  scrapPile,
  dredgeWinch,
  eelTrap,
  reedBed,
  anomalyTrace,
  refinery,
  fabricator,
  synthesiser,
  cooker,
  cat,
  hatch,
  sluiceValve,
  gateLeaf,
  gantryCrane,
  windpump,
  directorateSpire,
  bellTower,
  glassBell,
  coolingTower,
  divingBell,
  lighthouse,
  precursorNeedle,
  spindleNeedle,
};
