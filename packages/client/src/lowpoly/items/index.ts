import type { EquipmentSlot, ItemDefinition, ItemIconShape } from '@containment/shared';
import { ModelBuilder } from '../builder.ts';
import type { ModelData } from '../model.ts';
import { wornModelOf } from '../wardrobe.ts';
import { ITEM_SHAPES, tintOf } from './shapes.ts';

export type ItemView = 'front' | 'back' | 'swung' | 'aimed';

export interface ItemModel {
  readonly model: ModelData;
  readonly view: ItemView;
}

const PAIRED: ReadonlySet<string> = new Set(['hands', 'feet']);
const PAIR_GAP = 3;
const FIREARMS: ReadonlySet<ItemIconShape> = new Set(['pistol', 'carbine', 'rifle', 'scattergun']);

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
  const shape = ITEM_SHAPES[item.icon];
  if (shape) {
    const b = new ModelBuilder();
    shape(b, tintOf(...item.iconColors));
    return { model: b.build(), view: 'front' };
  }
  const worn = wornModelOf(item.id);
  if (!worn) return null;
  const { slot, model } = worn;
  return { model: PAIRED.has(slot) ? drawnTogether(model) : model, view: viewOf(slot, item.icon) };
}
