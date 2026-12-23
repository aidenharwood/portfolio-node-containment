import type { ShopId } from '../../economy/shop.ts';
import type { ObjectInteraction, WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import type { StreetStance } from '../furnishingCatalogue.ts';
import type { DressingTheme } from '../prefabs/types.ts';

export interface Fixture {
  readonly id: string;
  readonly model: WorldObjectModel;
  readonly name: string;
  readonly examine: string;
  readonly size?: readonly [width: number, height: number];
  readonly light?: WorldObjectDefinition['light'];
  readonly homes?: readonly DressingTheme[];
  readonly stands?: StreetStance;
  readonly interactions?: readonly ObjectInteraction[];
}

export const fixture = ({ size, homes = ['street'], stands, interactions = [], ...piece }: Fixture): WorldObjectDefinition => ({
  ...piece,
  ...(size ? { footprint: { width: size[0], height: size[1] } } : {}),
  blocksMovement: true,
  furnishing: { mount: 'free', homes, ...(stands ? { stands } : {}) },
  interactions,
});

export const read = (text: string, verb = 'Read'): ObjectInteraction => ({ verb, effects: [{ type: 'notify', text }] });

export const trade = (shopId: ShopId): ObjectInteraction => ({ verb: 'Trade', effects: [{ type: 'openShop', shopId }] });
