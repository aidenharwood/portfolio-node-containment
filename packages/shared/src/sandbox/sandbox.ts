import type { InstanceId, LevelId } from '../ids.ts';
import type { ObjectPlacement } from '../world/district.ts';
import type { Facing, TilePoint } from '../world/geometry.ts';

export const SPAWN_KINDS = ['npc', 'creature', 'object'] as const;

export type SpawnKind = (typeof SPAWN_KINDS)[number];

export const SANDBOX_SPAWN_LIMIT = 100;

export const SANDBOX_ITEM_LIMIT = 1_000_000;

export interface SandboxSpawn {
  readonly instanceId: InstanceId;
  readonly kind: SpawnKind;
  readonly definitionId: string;
  readonly levelId: LevelId;
  readonly position: TilePoint;
  readonly facing: Facing;
}

export interface SandboxView {
  readonly active: boolean;
  readonly spawns: readonly SandboxSpawn[];
}

export const LIVE_WORLD: SandboxView = { active: false, spawns: [] };

export function placedObjectsByLevel(spawns: readonly SandboxSpawn[]): ReadonlyMap<LevelId, readonly ObjectPlacement[]> {
  const placed = new Map<LevelId, ObjectPlacement[]>();
  for (const { kind, instanceId, definitionId, levelId, position, facing } of spawns) {
    if (kind !== 'object') continue;
    const inLevel = placed.get(levelId) ?? [];
    inLevel.push({ instanceId, objectId: definitionId, position, facing });
    placed.set(levelId, inLevel);
  }
  return placed;
}
