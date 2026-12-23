import type { EquipmentSlot, GearForm, GearMotif, WeaponKind } from '@containment/shared';
import type { Covered } from '../../src/lowpoly/wearing.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import type { Frame } from './frame.ts';

export type Build = (b: ModelBuilder, body: Frame) => void;
export type Tiered<T = Build> = Readonly<Record<GearForm, T>>;

export interface GearPiece {
  readonly key: string;
  readonly motif?: GearMotif;
  readonly form?: GearForm;
  readonly slot: EquipmentSlot;
  readonly weapon?: WeaponKind;
  readonly hides: readonly Covered[];
  readonly build: Build;
}

const FORMS: readonly GearForm[] = ['scrap', 'ferro', 'plasteel', 'duralloy', 'sinter', 'vaultGlass'];

export const inEveryForm = (piece: Omit<GearPiece, 'form' | 'build'>, builds: Tiered): GearPiece[] => FORMS.map((form) => ({ ...piece, key: `${piece.key} ${form}`, form, build: builds[form] }));

export const perForm = <T>(make: (form: GearForm) => T): Tiered<T> => ({ scrap: make('scrap'), ferro: make('ferro'), plasteel: make('plasteel'), duralloy: make('duralloy'), sinter: make('sinter'), vaultGlass: make('vaultGlass') });
