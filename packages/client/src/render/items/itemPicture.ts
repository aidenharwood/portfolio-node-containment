import type { ItemDefinition } from '@containment/shared';
import { Box3, type Group, Vector3 } from 'three';
import { itemModel, type ItemView } from '../../lowpoly/items/index.ts';
import type { PlainModelOptions } from '../plainModel.ts';
import { plainModel } from '../plainModel.ts';

export interface ItemPicture {
  readonly object: Group;
  readonly view: ItemView;
  readonly size: Vector3;
}

export function itemPicture(item: ItemDefinition, options?: PlainModelOptions): ItemPicture | null {
  const built = itemModel(item);
  if (!built) return null;
  const object = plainModel(built.model, options);
  return { object, view: built.view, size: new Box3().setFromObject(object).getSize(new Vector3()) };
}
