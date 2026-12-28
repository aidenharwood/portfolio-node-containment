import {
  chunkKeyOf,
  chunkOf,
  climbLanding,
  footprintCentre,
  frontTileOf,
  headingBetween,
  samePoint,
  sharesStack,
  storeyFrom,
  walkableTilesNear,
  type AreaId,
  type EntityFocus,
  type GameContent,
  type Heading,
  type TilePoint,
  type DistrictId,
  type LevelId,
  type ResolvedLevel,
  type WorldLocation,
  type WorldObjectId,
} from '@containment/shared';
import type { Creature } from './creature.ts';
import type { Npc } from './npc.ts';
import type { Player } from './player.ts';
import { LevelInstance, type EntityMove } from './levelInstance.ts';
import { followRoutine, settle, streetOf } from './routineWalk.ts';

export interface WorldHooks {
  onAreaEntered(player: Player, districtId: DistrictId, areaId: AreaId): void;
  onPathCompleted(player: Player): void;
  onLevelEntered(player: Player, levelId: LevelId): void;
  openDoorsFor(player: Player): ReadonlySet<WorldObjectId>;
  partyMatesOf(player: Player): readonly Player[];
}

interface Walker {
  readonly entityId: string;
  readonly home: TilePoint;
  position: TilePoint;
  heading: Heading;
  path: TilePoint[];
}

export interface WorldOptions {
  readonly tickMs: number;
  readonly random?: () => number;
  readonly capacityOverride?: number;
  readonly safeAreas?: boolean;
}

export const DEFAULT_ZONE_CAPACITY = 50;
const EMPTY_LAYER_RETIREMENT_TICKS = 200;
const WALK_SNAP_ATTEMPTS = 8;

const NPC_WANDER_CHANCE_PER_TICK = 0.04;
const NPC_WANDER_SEARCH_LIMIT = 200;
const GREETING_TICKS = 12;

const sameFocus = (a: EntityFocus | null, b: EntityFocus | null): boolean => a?.targetId === b?.targetId;

export class World {
  readonly tickMs: number;
  private readonly content: GameContent;
  private readonly hooks: WorldHooks;
  private readonly random: () => number;
  private readonly capacityOverride: number | undefined;
  private readonly safeAreas: boolean;
  private readonly layers = new Map<LevelId, LevelInstance[]>();
  private readonly playerLayers = new Map<string, LevelInstance>();
  private tickCount = 0;

  constructor(content: GameContent, hooks: WorldHooks, options: WorldOptions) {
    this.content = content;
    this.hooks = hooks;
    this.tickMs = options.tickMs;
    this.random = options.random ?? Math.random;
    this.capacityOverride = options.capacityOverride;
    this.safeAreas = options.safeAreas ?? true;
    for (const definition of content.levels.values()) this.layers.set(definition.id, [new LevelInstance(definition, content, 1, this.safeAreas)]);
  }

  *instances(): Generator<LevelInstance> {
    for (const layers of this.layers.values()) yield* layers;
  }

  layersOf(levelId: LevelId): readonly LevelInstance[] {
    return this.layers.get(levelId) ?? [];
  }

  findLevelOf(player: Player): LevelInstance | undefined {
    return this.playerLayers.get(player.entityId);
  }

  districtOf(player: Player): DistrictId | undefined {
    return this.findLevelOf(player)?.layout.districtAt(player.position);
  }

  levelOf(player: Player): LevelInstance {
    const level = this.findLevelOf(player);
    if (!level) throw new Error(`Player ${player.entityId} is not in any level layer.`);
    return level;
  }

  capacityOf(definition: ResolvedLevel): number {
    return this.capacityOverride ?? definition.capacity ?? DEFAULT_ZONE_CAPACITY;
  }

  spawn(player: Player, besideLayer?: number): void {
    const level = this.chooseLayer(this.content.levels.has(player.levelId) ? player.levelId : this.fallbackLevelId(), this.hooks.partyMatesOf(player), besideLayer);
    player.relocate({ levelId: level.id, position: level.safeSpawnPoint(player.position) });
    level.players.set(player.entityId, player);
    this.playerLayers.set(player.entityId, level);
    player.interestChunk = chunkOf(player.position);
    const interest = level.interestOf(player);
    player.send({
      type: 'world.entered',
      levelId: level.id,
      selfEntityId: player.entityId,
      entities: level.entitySnapshotsIn(interest),
      groundItems: level.groundItemsVisibleIn(interest, player.entityId),
      depletedObjects: level.depletedObjectsIn(interest),
      nodeCharges: level.nodeChargesIn(interest),
      tickMs: this.tickMs,
      layer: level.layer,
    });
    for (const message of level.encounterMessagesIn(interest)) player.send(message);
    level.broadcastNear(player.position, { type: 'world.entitySpawned', entity: player.snapshot() }, player.entityId);
    this.hooks.onLevelEntered(player, level.id);
    this.refreshAreas(player, level);
  }

  despawn(player: Player): void {
    const level = this.playerLayers.get(player.entityId);
    this.playerLayers.delete(player.entityId);
    if (!level?.players.delete(player.entityId)) return;
    player.interestChunk = null;
    level.broadcastNear(player.position, { type: 'world.entityDespawned', entityId: player.entityId });
    for (const npc of level.npcs.values()) {
      npc.listeners.delete(player.entityId);
    }
    for (const creature of level.creatures.values()) {
      if (creature.targetId !== player.entityId) continue;
      creature.targetId = null;
      creature.returningHome = true;
    }
    player.combatTargetId = null;
  }

  transfer(player: Player, location: WorldLocation): void {
    const current = this.findLevelOf(player);
    if (current?.id === location.levelId) {
      this.moveWithin(player, current, location.position);
      return;
    }
    const destination = this.content.levels.get(location.levelId);
    const besideLayer = current && destination && sharesStack(current.definition, destination) ? current.layer : undefined;
    this.despawn(player);
    player.relocate(location);
    this.spawn(player, besideLayer);
  }

  landingOf(player: Player, storeys: number, objectInstanceId?: string): WorldLocation | null {
    const level = this.levelOf(player);
    const storey = storeyFrom(this.content.levels, level.definition, storeys);
    const grid = storey && this.layersOf(storey.id)[0]?.grid;
    if (!storey || !grid) return null;
    const climbed = objectInstanceId === undefined ? undefined : level.objects.get(objectInstanceId);
    const front = climbed ? frontTileOf(climbed.definition, climbed.placement) : player.position;
    return { levelId: storey.id, position: climbLanding(grid, player.position, front) };
  }

  private moveWithin(player: Player, level: LevelInstance, target: TilePoint): void {
    const from = player.position;
    const interestBefore = new Map([...level.players.values()].map((other) => [other.entityId, level.interestOf(other)] as const));
    player.relocate({ levelId: level.id, position: level.safeSpawnPoint(target) });
    level.syncInterest(player);
    const fromKey = chunkKeyOf(from);
    const snapshot = player.snapshot();
    player.send({ type: 'world.entitySpawned', entity: snapshot });
    for (const observer of level.players.values()) {
      if (observer === player) continue;
      if (level.isInterestOf(observer, player.position)) observer.send({ type: 'world.entitySpawned', entity: snapshot });
      else if (interestBefore.get(observer.entityId)?.has(fromKey)) observer.send({ type: 'world.entityDespawned', entityId: player.entityId });
    }
    this.refreshAreas(player, level);
  }

  walk(player: Player, target: TilePoint): boolean {
    const level = this.levelOf(player);
    if (!level.isInterestOf(player, target)) return false;
    const openDoors = this.hooks.openDoorsFor(player);
    const candidates = walkableTilesNear(level.gridWithDoors(openDoors), target, player.position).slice(0, WALK_SNAP_ATTEMPTS);
    for (const candidate of candidates) {
      if (!level.isInterestOf(player, candidate)) continue;
      const path = level.pathBetween(player.position, candidate, false, undefined, openDoors);
      if (!path) continue;
      player.path = path;
      return true;
    }
    return false;
  }

  approach(player: Player, target: TilePoint): boolean {
    const path = this.levelOf(player).pathBetween(player.position, target, true, undefined, this.hooks.openDoorsFor(player));
    if (!path) return false;
    player.path = path;
    return true;
  }

  approachBody(player: Player, body: { readonly entityId: string; readonly position: TilePoint; readonly size: number }): boolean {
    const path = this.levelOf(player).pathToBody(player.position, body, this.hooks.openDoorsFor(player));
    if (!path) return false;
    player.path = path;
    return true;
  }

  face(player: Player, target: TilePoint): void {
    player.heading = headingBetween(player.position, target, player.heading);
    this.levelOf(player).broadcastNear(player.position, {
      type: 'world.tick',
      movements: [{ entityId: player.entityId, position: player.position, heading: player.heading }],
    });
  }

  faceBody(player: Player, { position, size }: Creature): void {
    this.face(player, footprintCentre(position, size));
  }

  shareFocus(): void {
    for (const level of this.instances()) {
      for (const player of level.players.values()) {
        const { focus } = player;
        const target = focus && level.creatures.get(focus.targetId);
        if (target && player.path.length === 0) player.heading = headingBetween(player.position, footprintCentre(target.position, target.size), player.heading);
        if (sameFocus(focus, player.sharedFocus)) continue;
        player.sharedFocus = focus;
        level.broadcastNear(player.position, { type: 'world.entityFocus', entityId: player.entityId, heading: player.heading, focus });
      }
    }
  }

  shareOccupations(): void {
    for (const level of this.instances()) {
      for (const player of level.players.values()) {
        const { occupation } = player;
        if (occupation === player.sharedOccupation) continue;
        player.sharedOccupation = occupation;
        level.broadcastNear(player.position, { type: 'world.entityActivity', entityId: player.entityId, heading: player.heading, activity: occupation });
      }
    }
  }

  faceNpc(npc: Walker, target: TilePoint, level: LevelInstance, size = 1): void {
    npc.heading = headingBetween(footprintCentre(npc.position, size), target, npc.heading);
    npc.path = [];
    level.broadcastNear(npc.position, { type: 'world.tick', movements: [{ entityId: npc.entityId, position: npc.position, heading: npc.heading }] });
  }

  heed(npc: Npc, player: Player): void {
    const level = this.levelOf(player);
    npc.path = [];
    if (npc.seat) {
      settle(npc, level, npc.seat);
      return;
    }
    if (npc.activity === null) {
      this.faceNpc(npc, player.position, level);
      return;
    }
    npc.activity = null;
    npc.heading = headingBetween(npc.position, player.position, npc.heading);
    level.broadcastNear(npc.position, { type: 'world.entityActivity', entityId: npc.entityId, heading: npc.heading, activity: null });
  }

  greet(npc: Npc, player: Player): void {
    const { greetings = [] } = npc.definition;
    if (greetings.length === 0 || npc.heedTicks > 0) return;
    npc.heedTicks = GREETING_TICKS;
    this.heed(npc, player);
    this.levelOf(player).broadcastNear(npc.position, { type: 'world.speech', entityId: npc.entityId, text: greetings[npc.greetingsGiven++ % greetings.length]! });
  }

  tick(): void {
    this.tickCount++;
    this.retireEmptyLayers();
    for (const level of this.instances()) {
      if (level.players.size === 0) continue;
      const moves: EntityMove[] = [];
      const watched = level.watchedChunks();
      level.rebuildBodies();
      const street = streetOf(level);
      for (const npc of level.npcs.values()) {
        if (npc.routine.length > 0) followRoutine(npc, level, street, moves);
        else if (npc.listeners.size === 0 && watched.has(chunkKeyOf(npc.position))) this.advanceWalker(npc, npc.definition.wanderRadius, level, moves);
      }
      for (const creature of level.creatures.values()) {
        if (watched.has(chunkKeyOf(creature.position))) this.advanceCreature(creature, level, moves);
      }

      const arrived: Player[] = [];
      for (const player of [...level.players.values()]) {
        const next = player.path.shift();
        if (next) {
          const from = player.position;
          player.heading = headingBetween(player.position, next, player.heading);
          player.position = next;
          player.sharedOccupation = null;
          moves.push({ from, movement: { entityId: player.entityId, position: next, heading: player.heading } });
          this.refreshAreas(player, level);
        }
        if (player.path.length === 0 && player.pendingInteraction) arrived.push(player);
      }

      const interestBefore = new Map([...level.players.values()].map((player) => [player.entityId, level.interestOf(player)] as const));
      const changes = new Map([...level.players.values()].map((player) => [player.entityId, level.syncInterest(player)] as const));
      level.publishMoves(moves, interestBefore, changes);
      for (const player of arrived) {
        if (level.players.has(player.entityId)) this.hooks.onPathCompleted(player);
      }
    }
  }

  private advanceCreature(creature: Creature, level: LevelInstance, moves: EntityMove[]): void {
    if (!creature.isAlive || creature.isStayed) return;
    if (creature.path.length === 0 && creature.canWander && this.random() < NPC_WANDER_CHANCE_PER_TICK) {
      creature.path = this.creatureWanderPath(creature, level);
    }
    const next = creature.path[0];
    if (!next) return;
    if (!level.isBodyFree(next, creature.size, creature.entityId)) {
      creature.blockedStep = true;
      if (creature.targetId === null) creature.path = this.detour(creature, level);
      return;
    }
    creature.path.shift();
    const from = creature.position;
    creature.heading = headingBetween(creature.position, next, creature.heading);
    level.moveBody(creature, next);
    moves.push({ from, movement: { entityId: creature.entityId, position: next, heading: creature.heading } });
  }

  private detour(creature: Creature, level: LevelInstance): TilePoint[] {
    const destination = creature.path.at(-1);
    if (!destination) return [];
    return level.creaturePathBetween(creature, destination, false, NPC_WANDER_SEARCH_LIMIT, true) ?? [];
  }

  private creatureWanderPath(creature: Creature, level: LevelInstance): TilePoint[] {
    const radius = creature.definition.wanderRadius;
    if (radius <= 0) return [];
    const target = {
      x: creature.home.x + Math.round((this.random() * 2 - 1) * radius),
      y: creature.home.y + Math.round((this.random() * 2 - 1) * radius),
    };
    if (!level.isWanderDestination(creature, target)) return [];
    return level.creaturePathBetween(creature, target, false, NPC_WANDER_SEARCH_LIMIT) ?? [];
  }

  private advanceWalker(walker: Walker, wanderRadius: number, level: LevelInstance, moves: EntityMove[]): void {
    if (walker.path.length === 0 && wanderRadius > 0 && this.random() < NPC_WANDER_CHANCE_PER_TICK) {
      walker.path = this.wanderPath(walker, wanderRadius, level);
    }
    const next = walker.path.shift();
    if (!next) return;
    const from = walker.position;
    walker.heading = headingBetween(walker.position, next, walker.heading);
    walker.position = next;
    moves.push({ from, movement: { entityId: walker.entityId, position: next, heading: walker.heading } });
  }

  private wanderPath(walker: Walker, radius: number, level: LevelInstance): TilePoint[] {
    const target = {
      x: walker.home.x + Math.round((this.random() * 2 - 1) * radius),
      y: walker.home.y + Math.round((this.random() * 2 - 1) * radius),
    };
    if (!level.grid.isWalkable(target)) return [];
    return level.pathBetween(walker.position, target, false, NPC_WANDER_SEARCH_LIMIT) ?? [];
  }

  private refreshAreas(player: Player, level: LevelInstance): void {
    const areas = level.areasAt(player.position);
    const current = new Set(areas.map((area) => `${area.districtId}/${area.id}`));
    const entered = areas.filter((area) => !player.occupiedAreas.has(`${area.districtId}/${area.id}`));
    player.occupiedAreas = current;
    for (const area of entered) this.hooks.onAreaEntered(player, area.districtId, area.id);
  }

  private chooseLayer(levelId: LevelId, companions: readonly Player[], besideLayer?: number): LevelInstance {
    const layers = this.layers.get(levelId) ?? [];
    const definition = this.content.levels.get(levelId) as ResolvedLevel;
    const capacity = this.capacityOf(definition);
    const beside = layers.find((layer) => layer.layer === besideLayer);
    if (beside && beside.players.size < capacity) return beside;
    if (!beside && besideLayer !== undefined && definition.definition.storey) return this.openLayer(definition, besideLayer);
    const companionsIn = (layer: LevelInstance) => companions.filter((companion) => layer.players.get(companion.entityId) === companion).length;
    const open = layers
      .filter((layer) => layer.players.size < capacity)
      .sort((a, b) => companionsIn(b) - companionsIn(a) || b.players.size - a.players.size || a.layer - b.layer)[0];
    if (open) return open;
    const used = new Set(layers.map((layer) => layer.layer));
    let next = 1;
    while (used.has(next)) next++;
    return this.openLayer(definition, next);
  }

  private openLayer(definition: ResolvedLevel, layer: number): LevelInstance {
    const created = new LevelInstance(definition, this.content, layer, this.safeAreas);
    this.layers.set(definition.id, [...this.layersOf(definition.id), created].sort((a, b) => a.layer - b.layer));
    return created;
  }

  private retireEmptyLayers(): void {
    for (const [levelId, layers] of this.layers) {
      const keep = layers.filter((layer) => {
        if (layer.layer === 1 || layer.players.size > 0) {
          layer.emptySinceTick = null;
          return true;
        }
        layer.emptySinceTick ??= this.tickCount;
        return this.tickCount - layer.emptySinceTick < EMPTY_LAYER_RETIREMENT_TICKS;
      });
      if (keep.length !== layers.length) this.layers.set(levelId, keep);
    }
  }

  private fallbackLevelId(): LevelId {
    const first = this.layers.keys().next().value;
    if (!first) throw new Error('The world has no levels.');
    return first;
  }
}
