import type { WeaponKind } from '@containment/shared';

export const GRIPS = ['none', 'blade', 'heavy', 'staff', 'rifle'] as const;
export type Grip = (typeof GRIPS)[number];

export const FAMILIES = ['none', 'light', 'pistol', 'focus', 'rifle', 'heavy', 'staff'] as const;
export type Family = (typeof FAMILIES)[number];

export const FAMILY_OF: Readonly<Record<WeaponKind, Family>> = {
  unarmed: 'none',
  knife: 'light',
  baton: 'light',
  blade: 'light',
  maul: 'heavy',
  polearm: 'staff',
  cleaver: 'heavy',
  pistol: 'pistol',
  needler: 'pistol',
  carbine: 'rifle',
  rifle: 'rifle',
  scattergun: 'rifle',
  focus: 'focus',
  resonator: 'staff',
  antenna: 'staff',
};

export const WALK_CYCLE_TILES = 0.92;
export const RUN_CYCLE_TILES = 1.9;

