import type { ItemIconShape } from './items.ts';

export const EQUIPMENT_SLOTS = [
  'head',
  'eyes',
  'torso',
  'hands',
  'legs',
  'feet',
  'back',
  'primary',
  'secondary',
  'implant',
  'utility',
] as const;

export type EquipmentSlot = (typeof EQUIPMENT_SLOTS)[number];

export const EQUIPMENT_SHAPES = {
  head: ['helmet', 'hood', 'cowl'],
  eyes: ['visor', 'respirator'],
  torso: ['jumpsuit', 'vest', 'coat', 'plate'],
  hands: ['gloves'],
  legs: ['trousers'],
  feet: ['boots'],
  back: ['pack', 'cape', 'shield'],
  primary: ['knife', 'baton', 'blade', 'maul', 'polearm', 'cleaver', 'pistol', 'needler', 'carbine', 'rifle', 'scattergun', 'focus', 'resonator', 'antenna'],
  secondary: ['datapad', 'scanner', 'buckler', 'spotter'],
  implant: ['implant'],
  utility: ['badge', 'lantern', 'key', 'collar'],
} as const satisfies Readonly<Record<EquipmentSlot, readonly ItemIconShape[]>>;

export const isShapeForSlot = (slot: EquipmentSlot, shape: ItemIconShape): boolean =>
  (EQUIPMENT_SHAPES[slot] as readonly ItemIconShape[]).includes(shape);

export const EQUIPMENT_SLOT_LABELS: Readonly<Record<EquipmentSlot, string>> = {
  head: 'Head',
  eyes: 'Eyes',
  torso: 'Torso',
  hands: 'Hands',
  legs: 'Legs',
  feet: 'Feet',
  back: 'Back',
  primary: 'Primary',
  secondary: 'Secondary',
  implant: 'Implant',
  utility: 'Utility',
};
