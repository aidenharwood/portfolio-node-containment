import type { GearForm, WeaponKind } from '@containment/shared';
import { Euler, Vector3 } from 'three';
import type { Point } from '../../src/lowpoly/model.ts';
import { JOINT } from '../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { FOCI, ORBS, RESONATORS } from './arsenal/conduits.ts';
import { CARBINES, PISTOLS, RIFLES, SCATTERGUNS } from './arsenal/firearms.ts';
import { GREATBLADES, MAULS, POLEARMS } from './arsenal/heavies.ts';
import type { Forge } from './arsenal/kit.ts';
import { BATONS, BLADES, KNIVES } from './arsenal/sidearms.ts';
import { PLANTED_ROLL, RIFLE_TILT } from './figure.ts';
import type { Build, Tiered } from './forms.ts';
import type { Frame } from './frame.ts';
import { gripOf } from './plating.ts';

interface Hold {
  readonly pitch?: number;
  readonly roll?: number;
}

export interface Weapon {
  readonly forms: Tiered<Forge>;
  readonly hold: Hold;
  readonly tip: Point;
}

const SHAFT: Hold = {};
const GUN: Hold = { pitch: RIFLE_TILT };

export type ArsenalKind = Exclude<WeaponKind, 'unarmed'>;

export const ARSENAL: Readonly<Record<ArsenalKind, Weapon>> = {
  knife: { forms: KNIVES, hold: SHAFT, tip: [0, 0, 52] },
  baton: { forms: BATONS, hold: SHAFT, tip: [0, 0, 70] },
  blade: { forms: BLADES, hold: SHAFT, tip: [0, -9, 122] },
  maul: { forms: MAULS, hold: { roll: PLANTED_ROLL }, tip: [0, -27, 106] },
  greatblade: { forms: GREATBLADES, hold: { roll: PLANTED_ROLL }, tip: [0, -8, 118] },
  polearm: { forms: POLEARMS, hold: { roll: PLANTED_ROLL }, tip: [0, 0, 120] },
  pistol: { forms: PISTOLS, hold: GUN, tip: [0, 9, 46] },
  carbine: { forms: CARBINES, hold: GUN, tip: [0, 7.5, 59] },
  rifle: { forms: RIFLES, hold: GUN, tip: [0, 6, 73] },
  scattergun: { forms: SCATTERGUNS, hold: GUN, tip: [0, 8.6, 60] },
  focus: { forms: FOCI, hold: SHAFT, tip: [0, 0, 73] },
  orb: { forms: ORBS, hold: SHAFT, tip: [0, 0, 40] },
  resonator: { forms: RESONATORS, hold: { roll: PLANTED_ROLL }, tip: [0, 0, 88] },
};

export const held = (kind: ArsenalKind, forge: Forge): Build => (b: ModelBuilder, body: Frame): void => {
  const [x, y, z] = gripOf(body);
  b.part(JOINT.handR, () => b.at({ x, y, z, ...ARSENAL[kind].hold }, () => forge(b)));
  b.newSurface();
};

export const wield = (kind: ArsenalKind) => (form: GearForm): Build => held(kind, ARSENAL[kind].forms[form]);

const FIST_TIP: Point = [0, 0, 6];

export function tipOf(kind: ArsenalKind | null, body: Frame): Point {
  const { hold, tip } = kind ? ARSENAL[kind] : { hold: SHAFT, tip: FIST_TIP };
  const [x, y, z] = gripOf(body);
  const at = new Vector3(...tip).applyEuler(new Euler(hold.pitch ?? 0, 0, hold.roll ?? 0, 'YXZ'));
  return [x + at.x, y + at.y, z + at.z];
}
