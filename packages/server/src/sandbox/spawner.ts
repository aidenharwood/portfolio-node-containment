import {
  FACING_STEP,
  failure,
  footprintTiles,
  objectFootprintTiles,
  samePoint,
  SANDBOX_SPAWN_LIMIT,
  success,
  type Facing,
  type GameContent,
  type InstanceId,
  type Result,
  type SandboxSpawn,
  type SpawnKind,
  type TilePoint,
} from '@containment/shared';
import type { Gameplay } from '../gameplay/gameplay.ts';
import { Creature } from '../world/creature.ts';
import type { LevelInstance } from '../world/levelInstance.ts';
import { Npc } from '../world/npc.ts';
import type { Player } from '../world/player.ts';

export interface SpawnRequest {
  readonly kind: SpawnKind;
  readonly definitionId: string;
  readonly position: TilePoint;
  readonly facing: Facing;
}

const OUT_OF_REACH = 'That spot is too far away.';
const UNKNOWN = 'There is nothing by that name to place.';
const BLOCKED = 'There is no room for that there.';

export class Spawner {
  private readonly content: GameContent;
  private readonly gameplay: Gameplay;
  private readonly placed = new Map<InstanceId, { readonly spawn: SandboxSpawn; readonly level: LevelInstance }>();
  private nextId = 1;

  constructor(content: GameContent, gameplay: Gameplay) {
    this.content = content;
    this.gameplay = gameplay;
  }

  get spawns(): SandboxSpawn[] {
    return [...this.placed.values()].map(({ spawn }) => spawn);
  }

  spawn(player: Player, request: SpawnRequest): string | null {
    if (this.placed.size >= SANDBOX_SPAWN_LIMIT) return `The sandbox holds at most ${SANDBOX_SPAWN_LIMIT} placed things. Remove some first.`;
    const level = this.gameplay.world.levelOf(player);
    if (!level.isInterestOf(player, request.position)) return OUT_OF_REACH;
    const instanceId = `sandbox-${this.nextId}`;
    const placed = this.place(level, instanceId, request);
    if (!placed.ok) return placed.error;
    this.nextId++;
    this.placed.set(instanceId, { spawn: { ...request, instanceId, levelId: level.id, position: placed.value }, level });
    return null;
  }

  remove(instanceId: InstanceId): void {
    const entry = this.placed.get(instanceId);
    if (!entry) return;
    this.placed.delete(instanceId);
    const { level, spawn } = entry;
    switch (spawn.kind) {
      case 'npc':
        return this.gameplay.dismissNpc(level, instanceId);
      case 'creature':
        return this.gameplay.dismissCreature(level, instanceId);
      case 'object':
        return level.removeObject(instanceId);
    }
  }

  clear(): void {
    for (const instanceId of [...this.placed.keys()]) this.remove(instanceId);
  }

  private place(level: LevelInstance, instanceId: InstanceId, request: SpawnRequest): Result<TilePoint> {
    switch (request.kind) {
      case 'npc':
        return this.placeNpc(level, instanceId, request);
      case 'creature':
        return this.placeCreature(level, instanceId, request);
      case 'object':
        return this.placeObject(level, instanceId, request);
    }
  }

  private placeNpc(level: LevelInstance, instanceId: InstanceId, { definitionId, position, facing }: SpawnRequest): Result<TilePoint> {
    const definition = this.content.npcs.get(definitionId);
    if (!definition) return failure(UNKNOWN);
    if (!level.grid.isWalkable(position)) return failure(BLOCKED);
    const { route: _route, ...standing } = definition;
    const npc = new Npc({ instanceId, npcId: definitionId, position }, standing);
    npc.heading = FACING_STEP[facing];
    level.addNpc(npc);
    return success(position);
  }

  private placeCreature(level: LevelInstance, instanceId: InstanceId, { definitionId, position, facing }: SpawnRequest): Result<TilePoint> {
    const definition = this.content.creatures.get(definitionId);
    if (!definition) return failure(UNKNOWN);
    const clicked = new Creature({ instanceId, creatureId: definitionId, position }, definition);
    const home = level.freeAnchorNear(clicked, position);
    if (!level.creatureGridFor(clicked.size).isWalkable(home) || !level.isBodyFree(home, clicked.size, clicked.entityId)) return failure(BLOCKED);
    const creature = new Creature({ instanceId, creatureId: definitionId, position: home }, definition);
    creature.heading = FACING_STEP[facing];
    level.addCreature(creature);
    return success(home);
  }

  private placeObject(level: LevelInstance, instanceId: InstanceId, { definitionId, position, facing }: SpawnRequest): Result<TilePoint> {
    const definition = this.content.worldObjects.get(definitionId);
    if (!definition) return failure(UNKNOWN);
    const placement = { instanceId, objectId: definitionId, position, facing };
    const tiles = objectFootprintTiles(definition, placement);
    if (!tiles.every((tile) => level.grid.isWalkable(tile))) return failure(BLOCKED);
    if (definition.blocksMovement && tiles.some((tile) => this.isOccupied(level, tile))) return failure(BLOCKED);
    level.addObject(placement, definition);
    return success(position);
  }

  private isOccupied(level: LevelInstance, tile: TilePoint): boolean {
    return (
      [...level.players.values(), ...level.npcs.values()].some(({ position }) => samePoint(position, tile)) ||
      [...level.creatures.values()].some((creature) => creature.isAlive && footprintTiles(creature.position, creature.size).some((covered) => samePoint(covered, tile)))
    );
  }
}
