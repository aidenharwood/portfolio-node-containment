import type { EquipmentSlot, ItemDefinition, ItemIconShape } from '@containment/shared';
import { library } from '../cache/library.ts';
import { withInside } from './compose.ts';
import { itemSwaps } from './itemTint.ts';
import { recolour, type ModelData } from './model.ts';
import { wornModelOf } from './wardrobe.ts';

export type ItemView = 'front' | 'back' | 'swung' | 'aimed';

export interface ItemModel {
  readonly model: ModelData;
  readonly view: ItemView;
}

const PAIRED: ReadonlySet<string> = new Set(['hands', 'feet']);
const PAIR_GAP = 3;
const FIREARMS: ReadonlySet<ItemIconShape> = new Set(['pistol', 'needler', 'carbine', 'rifle', 'scattergun']);

function drawnTogether(model: ModelData): ModelData {
  const inner = model.x.reduce((nearest, x) => (x === 0 ? nearest : Math.min(nearest, Math.abs(x))), Infinity);
  const shift = Number.isFinite(inner) ? inner - PAIR_GAP : 0;
  return shift > 0 ? { ...model, x: model.x.map((x) => x - Math.sign(x) * shift) } : model;
}

function viewOf(slot: EquipmentSlot, icon: ItemIconShape): ItemView {
  if (slot === 'primary') return FIREARMS.has(icon) ? 'aimed' : 'swung';
  return slot === 'back' ? 'back' : 'front';
}

export function itemModel(item: ItemDefinition): ItemModel | null {
  const shape = library().named(`item/${item.icon}`);
  if (shape) return { model: recolour(shape, new Map(itemSwaps(...item.iconColors))), view: 'front' };
  const worn = wornModelOf(item.id);
  if (!worn) return null;
  const { slot, model } = worn;
  const empty = slot === 'primary' ? model : withInside(model);
  return { model: PAIRED.has(slot) ? drawnTogether(empty) : empty, view: viewOf(slot, item.icon) };
}
