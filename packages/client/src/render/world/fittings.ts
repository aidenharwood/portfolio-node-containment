import type { Facing, GameContent, ResolvedLevel, TilePoint } from '@containment/shared';
import { objectFootprintSize } from '@containment/shared';
import { groundAt } from './ground.ts';
import { objectSeed, objectVariant } from './objectMeshes.ts';
import type { Fitting, OwnedLayout } from './ownedLayout.ts';

const TURN: Readonly<Record<Facing, Fitting['turn']>> = { south: 0, east: 1, north: 2, west: 3 };

export function fittingsOf({ objects }: ResolvedLevel, layout: OwnedLayout, { worldObjects }: Pick<GameContent, 'worldObjects'>): readonly Fitting[] {
  const outdoors = (point: TilePoint): boolean => layout.tileAt(point) !== 'void' && !layout.interiorAt?.(point);
  return objects.flatMap((placement, index): Fitting[] => {
    const definition = worldObjects.get(placement.objectId);
    const { position: tile, facing = 'south' } = placement;
    if (!definition || definition.door || definition.modelScale !== undefined || !outdoors(tile)) return [];
    const { width, height } = objectFootprintSize(definition, facing);
    return [{
      model: definition.model,
      variant: objectVariant(objectSeed(placement, index)),
      tile,
      x: tile.x + (width - 1) / 2,
      y: groundAt(layout, tile.x, tile.y),
      z: tile.y + (height - 1) / 2,
      turn: TURN[facing],
    }];
  });
}
