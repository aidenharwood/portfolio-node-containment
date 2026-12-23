import type { ItemIconShape } from './items.ts';

export const EQUIPMENT_SLOTS = [
  'head',
  'eyes',
  'shoulders',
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
  eyes: ['visor', 'respirator', 'lens'],
  shoulders: ['pauldrons'],
  torso: ['jumpsuit', 'vest', 'coat', 'plate'],
  hands: ['gloves'],
  legs: ['trousers'],
  feet: ['boots'],
  back: ['pack', 'cape', 'shield', 'board'],
  primary: ['knife', 'baton', 'blade', 'maul', 'greatblade', 'polearm', 'pistol', 'carbine', 'rifle', 'scattergun', 'focus', 'orb', 'resonator'],
  secondary: ['datapad', 'scanner', 'buckler', 'targeter', 'reliquary'],
  implant: ['implant'],
  utility: ['badge', 'lantern', 'key', 'collar', 'companion'],
} as const satisfies Readonly<Record<EquipmentSlot, readonly ItemIconShape[]>>;

export const isShapeForSlot = (slot: EquipmentSlot, shape: ItemIconShape): boolean =>
  (EQUIPMENT_SHAPES[slot] as readonly ItemIconShape[]).includes(shape);

export const EQUIPMENT_SLOT_LABELS: Readonly<Record<EquipmentSlot, string>> = {
  head: 'Head',
  eyes: 'Eyes',
  shoulders: 'Shoulders',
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
