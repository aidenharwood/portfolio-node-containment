import {
  chunkKeyOf,
  innermostArea,
  createObjectWalkabilityGrid,
  doorTilesOf,
  withOpenDoors,
  GAME_CONTENT,
  sizeOf,
  walkableTilesNear,
  type WalkabilityGrid,
  type ChunkKey,
  WEAPON_KIND_INFO,
  type EntityCue,
  type EntityFocus,
  type EntityId,
  type EntityVitals,
  type GroundItemSnapshot,
  type EntitySnapshot,
  headingBetween,
  type Heading,
  type EntityActivity,
  type EntityMark,
  type ChargeMark,
  type ItemId,
  type SelfState,
  type ServerMessageOf,
  type CreatureId,
  type TilePoint,
  type DistrictDefinition,
  type ResolvedLevel,
  type TileLayout,
  type ProjectileKind,
  type WeaponKind,
  type CombatStyle,
  type HazardKind,
  type LevelId,
  LIVE_WORLD,
  type ObjectPlacement,
  placedObjectsByLevel,
  type SandboxView,
} from '@containment/shared';
import type { GameConnection } from '../net/gameConnection.ts';
import { Motion, TickClock } from './motionPlayback.ts';
import { attackContactMs } from './attackTiming.ts';
import { deathStartsAt, despawnAt, VitalsSchedule } from './combatClock.ts';

export interface ClientEntity {
  readonly id: EntityId;
  readonly kind: EntitySnapshot['kind'];
  readonly name: string;
  readonly title: string;
  readonly npcId: string | undefined;
  readonly creatureId: CreatureId | undefined;
  readonly level: number | undefined;
  readonly appearance: EntitySnapshot['appearance'];
  vitals: EntityVitals | undefined;
  lastCombatAt: number;
  attackAt: number;
  attackWeapon: WeaponKind | null;
  hurtAt: number;
  dyingAt: number | null;
  contained: boolean;
  lastImpactAt: number;
  despawnAfter: number | null;
  gear: readonly ItemId[];
  heading: Heading;
  focus: EntityFocus | null;
  to: TilePoint;
  readonly motion: Motion;
  walkPhase: number;
  speech: { text: string; until: number } | null;
  phase: number;
  enraged: boolean;
  activity: EntityActivity | null;
  marks: ReadonlySet<EntityMark>;
}

export interface ClientTelegraph {
  readonly entityId: EntityId;
  readonly style: CombatStyle;
  readonly tiles: readonly TilePoint[];
  readonly startedAt: number;
  readonly resolvesAt: number;
}

export type WorldEffectEvent =
  | { readonly kind: 'telegraphResolved'; readonly telegraph: ClientTelegraph }
  | { readonly kind: 'depleted'; readonly instanceId: string }
  | { readonly kind: 'repossessed'; readonly entityId: EntityId; readonly from: TilePoint }
  | { readonly kind: 'cue'; readonly entityId: EntityId; readonly cue: EntityCue; readonly instanceId?: string };

export interface ClientHazard {
  readonly entityId: EntityId;
  readonly hazard: HazardKind;
  readonly tiles: readonly TilePoint[];
}

export interface ActiveZone {
  readonly definition: ResolvedLevel;
  readonly layout: TileLayout;
  readonly grid: WalkabilityGrid;
}

export type DrawnZone = Pick<ActiveZone, 'definition' | 'layout'>;

type WorldEvent = 'zoneChanged' | 'selfChanged' | 'vitalsChanged' | 'sandboxChanged';

export interface CombatHitEvent {
  readonly attackerId: EntityId;
  readonly targetId: EntityId;
  readonly outcome: 'hit' | 'miss';
  readonly damage: number;
  readonly style: CombatStyle;
  readonly weapon: WeaponKind | null;
  readonly projectile: ProjectileKind | null;
  readonly via?: EntityId;
  readonly charge?: ChargeMark;
  readonly drained?: number;
  readonly at: number;
  readonly releaseAt: number;
  readonly impactAt: number;
}

const SPEECH_DURATION_MS = 4500;
export const DRAIN_FLIGHT_MS = 360;
const PROJECTILE_BASE_FLIGHT_MS = 120;
const PROJECTILE_FLIGHT_MS_PER_TILE = 70;

const PROJECTILE_FLIGHT_SCALE: Readonly<Record<ProjectileKind, number>> = {
  dart: 0.9,
  bolt: 1,
  tracer: 0.35,
  pellets: 0.6,
  spit: 1.25,
  pulse: 1.1,
  wave: 1.4,
};

export const projectileFlightMs = (kind: ProjectileKind, from: TilePoint, to: TilePoint): number =>
  (PROJECTILE_BASE_FLIGHT_MS + Math.hypot(to.x - from.x, to.y - from.y) * PROJECTILE_FLIGHT_MS_PER_TILE) * PROJECTILE_FLIGHT_SCALE[kind];

export const projectileOf = (style: CombatStyle, weapon: WeaponKind | null, override?: ProjectileKind): ProjectileKind | null => {
  if (style === 'melee') return null;
  if (override) return override;
  const fallback: ProjectileKind = style === 'psionic' ? 'pulse' : 'spit';
  return weapon ? (WEAPON_KIND_INFO[weapon].projectile ?? fallback) : fallback;
};

const WHOLE_DISTRICT = 'district';
const NOTHING_PLACED: readonly ObjectPlacement[] = [];

export class WorldState {
  zone: ActiveZone | null = null;
  selfEntityId: EntityId | null = null;
  tickMs = 300;
  private readonly tickClock = new TickClock(this.tickMs);
  layer = 1;
  self: SelfState | null = null;
  usedObjects: ReadonlySet<string> = new Set();
  sandbox: SandboxView = LIVE_WORLD;
  private placed: ReadonlyMap<LevelId, readonly ObjectPlacement[]> = new Map();
  selfVitals: EntityVitals | null = null;
  combatTargetId: EntityId | null = null;
  private readonly hitListeners = new Set<(event: CombatHitEvent) => void>();
  private readonly vitalsSchedule = new VitalsSchedule<EntityId>();
  private readonly effectListeners = new Set<(event: WorldEffectEvent) => void>();
  readonly entities = new Map<EntityId, ClientEntity>();
  readonly groundItems = new Map<string, GroundItemSnapshot>();
  readonly depletedObjects = new Set<string>();
  readonly nodeCharges = new Map<string, number>();
  readonly workedObjects = new Map<string, number>();
  readonly telegraphs = new Map<string, ClientTelegraph>();
  readonly hazards = new Map<string, ClientHazard>();
  private readonly listeners = new Map<WorldEvent, Set<() => void>>();
  private readonly unsubscribers: (() => void)[] = [];

  constructor(connection: GameConnection) {
    this.unsubscribers.push(
      connection.on('world.entered', (message) => this.enterZone(message)),
      connection.on('world.entitySpawned', ({ entity }) => this.entities.set(entity.id, toClientEntity(entity))),
      connection.on('world.entityDespawned', ({ entityId }) => {
        const entity = this.entities.get(entityId);
        const now = performance.now();
        const at = despawnAt(now, entity?.dyingAt ?? null);
        if (entity && at > now) entity.despawnAfter = at;
        else this.removeEntity(entityId);
      }),
      connection.on('encounter.telegraph', ({ entityId, mechanicId, style, tiles, windupTicks }) => {
        const startedAt = performance.now();
        this.telegraphs.set(`${entityId}/${mechanicId}`, { entityId, style, tiles, startedAt, resolvesAt: startedAt + windupTicks * this.tickMs });
      }),
      connection.on('encounter.resolved', ({ entityId, mechanicId }) => {
        const key = `${entityId}/${mechanicId}`;
        const telegraph = this.telegraphs.get(key);
        this.telegraphs.delete(key);
        if (telegraph) this.emitEffect({ kind: 'telegraphResolved', telegraph });
      }),
      connection.on('world.entityCue', ({ entityId, cue, instanceId }) => {
        if (cue === 'work' && instanceId) this.workedObjects.set(instanceId, performance.now());
        if (cue === 'serve') this.raiseHand(entityId);
        this.emitEffect({ kind: 'cue', entityId, cue, ...(instanceId ? { instanceId } : {}) });
      }),
      connection.on('encounter.hazard', ({ entityId, mechanicId, hazard, tiles }) => this.hazards.set(`${entityId}/${mechanicId}`, { entityId, hazard, tiles })),
      connection.on('encounter.phase', ({ entityId, phase }) => {
        const entity = this.entities.get(entityId);
        if (entity) entity.phase = phase;
      }),
      connection.on('encounter.enraged', ({ entityId }) => {
        const entity = this.entities.get(entityId);
        if (entity) entity.enraged = true;
      }),
      connection.on('encounter.cleared', ({ entityId }) => {
        this.clearEncounter(entityId);
        const entity = this.entities.get(entityId);
        if (entity) {
          entity.phase = 0;
          entity.enraged = false;
        }
      }),
      connection.on('world.tick', (message) => this.applyMovements(message)),
      connection.on('world.entityFocus', ({ entityId, heading, focus }) => {
        const entity = this.entities.get(entityId);
        if (!entity) return;
        entity.heading = heading;
        entity.focus = focus;
      }),
      connection.on('world.entityActivity', ({ entityId, heading, activity }) => {
        const entity = this.entities.get(entityId);
        if (!entity) return;
        entity.heading = heading;
        entity.activity = activity;
      }),
      connection.on('world.entityMarks', ({ entityId, marks }) => {
        const entity = this.entities.get(entityId);
        if (entity) entity.marks = new Set(marks);
      }),
      connection.on('world.itemRepossessed', ({ entityId, from }) => this.emitEffect({ kind: 'repossessed', entityId, from })),
      connection.on('world.chunksEntered', (message) => this.enterChunks(message)),
      connection.on('world.chunksLeft', ({ chunks }) => this.leaveChunks(new Set(chunks))),
      connection.on('world.entityGearChanged', ({ entityId, gear }) => {
        const entity = this.entities.get(entityId);
        if (entity) entity.gear = gear;
      }),
      connection.on('world.speech', ({ entityId, text }) => {
        const entity = this.entities.get(entityId);
        if (entity) entity.speech = { text, until: performance.now() + SPEECH_DURATION_MS };
      }),
      connection.on('player.state', ({ self }) => {
        this.self = self;
        this.usedObjects = new Set(self.usedObjects);
        this.emit('selfChanged');
        if (this.selfEntityId) this.applyVitalsAt(this.selfEntityId, self.vitals, 0);
        else {
          this.selfVitals = self.vitals;
          this.emit('vitalsChanged');
        }
      }),
      connection.on('player.vitals', ({ vitals, targetId }) => {
        this.combatTargetId = targetId;
        if (this.selfEntityId) this.applyVitalsAt(this.selfEntityId, vitals, 0);
        else {
          this.selfVitals = vitals;
          this.emit('vitalsChanged');
        }
      }),
      connection.on('combat.hit', (message) => this.applyHit(message)),
      connection.on('world.groundItemAdded', ({ item }) => this.groundItems.set(item.id, item)),
      connection.on('world.groundItemRemoved', ({ id }) => this.groundItems.delete(id)),
      connection.on('world.objectDepleted', ({ instanceId, depleted }) => {
        if (depleted && !this.depletedObjects.has(instanceId)) this.emitEffect({ kind: 'depleted', instanceId });
        if (depleted) this.depletedObjects.add(instanceId);
        else this.depletedObjects.delete(instanceId);
        this.nodeCharges.delete(instanceId);
      }),
      connection.on('sandbox.state', ({ active, spawns }) => {
        this.sandbox = { active, spawns };
        this.placed = placedObjectsByLevel(spawns);
        if (this.zone) this.zone = { ...this.zone, grid: this.gridOf(this.zone.definition) };
        this.emit('sandboxChanged');
      }),
      connection.on('world.nodeCharge', ({ instanceId, remaining }) => this.nodeCharges.set(instanceId, remaining)),
      connection.on('combat.death', ({ entityId, containedBy }) => {
        const entity = this.entities.get(entityId);
        if (entity) {
          entity.dyingAt = deathStartsAt(performance.now(), entity.lastImpactAt);
          entity.contained = containedBy !== undefined;
        }
        if (entityId === this.combatTargetId) this.combatTargetId = null;
      }),
    );
  }

  get openDoors(): ReadonlySet<string> {
    return new Set(this.self?.openDoors ?? []);
  }

  get selfEntity(): ClientEntity | undefined {
    return this.selfEntityId ? this.entities.get(this.selfEntityId) : undefined;
  }

  placedObjectsIn(levelId: LevelId): readonly ObjectPlacement[] {
    return this.placed.get(levelId) ?? NOTHING_PLACED;
  }

  private gridOf(definition: ResolvedLevel): WalkabilityGrid {
    const definitionOf = (objectId: string) => GAME_CONTENT.worldObjects.get(objectId);
    const objects = [...definition.objects, ...this.placedObjectsIn(definition.id)];
    return withOpenDoors(createObjectWalkabilityGrid(definition.layout, objects, definitionOf), definition.layout, doorTilesOf(objects, definitionOf), (objectId) => this.openDoors.has(objectId));
  }

  currentSector() {
    const level = this.zone?.definition;
    const position = this.selfEntity?.to;
    if (!position || !level) return undefined;
    const area = innermostArea(level.areas, position);
    return area?.id === WHOLE_DISTRICT ? undefined : area;
  }

  currentDistrict(): DistrictDefinition | undefined {
    const position = this.selfEntity?.to;
    const districtId = position && this.zone?.definition.layout.districtAt(position);
    return districtId ? GAME_CONTENT.districts.get(districtId) : undefined;
  }

  on(event: WorldEvent, listener: () => void): () => void {
    const bucket = this.listeners.get(event) ?? new Set();
    bucket.add(listener);
    this.listeners.set(event, bucket);
    return () => bucket.delete(listener);
  }

  onEffect(listener: (event: WorldEffectEvent) => void): () => void {
    this.effectListeners.add(listener);
    return () => this.effectListeners.delete(listener);
  }

  private emitEffect(event: WorldEffectEvent): void {
    for (const listener of this.effectListeners) listener(event);
  }

  onCombatHit(listener: (event: CombatHitEvent) => void): () => void {
    this.hitListeners.add(listener);
    return () => this.hitListeners.delete(listener);
  }

  dispose(): void {
    for (const unsubscribe of this.unsubscribers) unsubscribe();
    this.listeners.clear();
  }

  renderPosition(entity: ClientEntity, now: number): TilePoint {
    const playbackAt = this.playbackTime(now);
    entity.motion.advance(playbackAt, this.tickMs);
    return entity.motion.positionAt(playbackAt, this.tickMs);
  }

  bodySize(entity: ClientEntity): number {
    const creature = entity.creatureId ? GAME_CONTENT.creatures.get(entity.creatureId) : undefined;
    return creature ? sizeOf(creature) : 1;
  }

  bodyPosition(entity: ClientEntity, now: number): TilePoint {
    const position = this.renderPosition(entity, now);
    const offset = (this.bodySize(entity) - 1) / 2;
    return { x: position.x + offset, y: position.y + offset };
  }

  isMoving(entity: ClientEntity, now: number): boolean {
    const playbackAt = this.playbackTime(now);
    entity.motion.advance(playbackAt, this.tickMs);
    return entity.motion.isMoving(playbackAt, this.tickMs);
  }

  focusTarget(entity: ClientEntity): ClientEntity | undefined {
    return entity.focus ? this.entities.get(entity.focus.targetId) : undefined;
  }

  headingOf(entity: ClientEntity, now: number): Heading {
    if (this.isMoving(entity, now)) return headingBetween(entity.motion.from, entity.motion.to, entity.heading);
    const target = this.focusTarget(entity);
    return target ? headingBetween(this.bodyPosition(entity, now), this.bodyPosition(target, now), entity.heading) : entity.heading;
  }

  motionEndsAt(entity: ClientEntity): number {
    return entity.motion.endsAt(this.tickMs) + this.tickClock.delayMs;
  }

  private playbackTime(now: number): number {
    return now - this.tickClock.delayMs;
  }

  private raiseHand(entityId: EntityId): void {
    const entity = this.entities.get(entityId);
    if (!entity) return;
    entity.attackAt = performance.now();
    entity.attackWeapon = 'focus';
  }

  private applyHit(message: ServerMessageOf<'combat.hit'>): void {
    const now = performance.now();
    const attacker = this.entities.get(message.attackerId);
    const target = this.entities.get(message.targetId);
    const weapon = message.weapon ?? null;
    const source = message.via ? this.entities.get(message.via) : attacker;
    const lingering = message.via === message.targetId;
    const projectile = lingering ? null : message.via ? 'pulse' : projectileOf(message.style, weapon, message.projectile);
    if (attacker && !message.via) {
      attacker.attackAt = now;
      attacker.attackWeapon = weapon;
      attacker.lastCombatAt = now;
    }
    const contactAt = now + (attacker?.kind === 'creature' ? attackContactMs(null) : attackContactMs(WEAPON_KIND_INFO[weapon ?? 'unarmed'].motion));
    const releaseAt = lingering ? now : message.via ? Math.max(now, source?.lastImpactAt ?? now) : contactAt;
    const impactAt = projectile && source && target ? releaseAt + projectileFlightMs(projectile, source.to, target.to) : releaseAt;
    if (target) {
      target.lastCombatAt = now;
      target.lastImpactAt = Math.max(target.lastImpactAt, impactAt);
      if (message.outcome === 'hit') target.hurtAt = impactAt;
    }
    this.applyVitalsAt(message.targetId, message.vitals, impactAt - now);
    const event: CombatHitEvent = { ...message, weapon, projectile, at: now, releaseAt, impactAt };
    for (const listener of this.hitListeners) listener(event);
  }

  settle(now: number): void {
    for (const [id, entity] of this.entities) if (entity.despawnAfter !== null && now >= entity.despawnAfter) this.removeEntity(id);
  }

  private removeEntity(entityId: EntityId): void {
    this.entities.delete(entityId);
    this.vitalsSchedule.forget(entityId);
    this.clearEncounter(entityId);
  }

  private applyVitalsAt(entityId: EntityId, vitals: EntityVitals, delayMs: number): void {
    const now = performance.now();
    const slot = this.vitalsSchedule.slot(entityId, now + delayMs);
    const apply = () => {
      const entity = this.entities.get(entityId);
      if (entity) entity.vitals = vitals;
      if (entityId === this.selfEntityId) {
        this.selfVitals = vitals;
        this.emit('vitalsChanged');
      }
    };
    if (slot <= now) apply();
    else setTimeout(apply, slot - now);
  }

  walkTargetFor(tile: TilePoint): TilePoint | null {
    if (!this.zone) return null;
    const from = this.selfEntity?.to ?? tile;
    return walkableTilesNear(this.zone.grid, tile, from)[0] ?? null;
  }

  private clearEncounter(entityId: EntityId): void {
    for (const [key, telegraph] of this.telegraphs) if (telegraph.entityId === entityId) this.telegraphs.delete(key);
    for (const [key, hazard] of this.hazards) if (hazard.entityId === entityId) this.hazards.delete(key);
  }

  private enterZone(message: ServerMessageOf<'world.entered'>): void {
    this.telegraphs.clear();
    this.hazards.clear();
    const definition = GAME_CONTENT.levels.get(message.levelId);
    if (!definition) return;
    this.zone = { definition, layout: definition.layout, grid: this.gridOf(definition) };
    this.selfEntityId = message.selfEntityId;
    this.tickMs = message.tickMs;
    this.tickClock.reset(message.tickMs);
    this.layer = message.layer;
    this.entities.clear();
    this.combatTargetId = null;
    for (const entity of message.entities) this.entities.set(entity.id, toClientEntity(entity));
    this.groundItems.clear();
    for (const item of message.groundItems) this.groundItems.set(item.id, item);
    this.depletedObjects.clear();
    for (const instanceId of message.depletedObjects) this.depletedObjects.add(instanceId);
    this.nodeCharges.clear();
    this.workedObjects.clear();
    for (const { instanceId, remaining } of message.nodeCharges) this.nodeCharges.set(instanceId, remaining);
    this.emit('zoneChanged');
  }

  private enterChunks(message: ServerMessageOf<'world.chunksEntered'>): void {
    for (const entity of message.entities) this.entities.set(entity.id, toClientEntity(entity));
    for (const item of message.groundItems) this.groundItems.set(item.id, item);
    for (const instanceId of message.depletedObjects) this.depletedObjects.add(instanceId);
    for (const { instanceId, remaining } of message.nodeCharges) this.nodeCharges.set(instanceId, remaining);
  }

  private leaveChunks(chunks: ReadonlySet<ChunkKey>): void {
    for (const [id, entity] of this.entities) {
      if (id !== this.selfEntityId && chunks.has(chunkKeyOf(entity.to))) this.entities.delete(id);
    }
    for (const [id, item] of this.groundItems) {
      if (chunks.has(chunkKeyOf(item.position))) this.groundItems.delete(id);
    }
    const level = this.zone?.definition;
    for (const placement of level ? [...level.objects, ...this.placedObjectsIn(level.id)] : []) {
      if (!chunks.has(chunkKeyOf(placement.position))) continue;
      this.depletedObjects.delete(placement.instanceId);
      this.nodeCharges.delete(placement.instanceId);
      this.workedObjects.delete(placement.instanceId);
    }
  }

  private applyMovements(message: ServerMessageOf<'world.tick'>): void {
    const now = performance.now();
    const moved = message.movements.filter((movement) => {
      const entity = this.entities.get(movement.entityId);
      if (!entity) return false;
      entity.heading = movement.heading;
      return entity.to.x !== movement.position.x || entity.to.y !== movement.position.y;
    });
    if (moved.length === 0) return;
    const startAt = this.tickClock.observe(now);
    const playbackAt = this.playbackTime(now);
    for (const movement of moved) {
      const entity = this.entities.get(movement.entityId);
      if (!entity) continue;
      entity.to = movement.position;
      entity.activity = null;
      entity.motion.push(movement.position, startAt, playbackAt, movement.ticks);
    }
  }

  private emit(event: WorldEvent): void {
    for (const listener of this.listeners.get(event) ?? []) listener();
  }
}

function toClientEntity(snapshot: EntitySnapshot): ClientEntity {
  return {
    id: snapshot.id,
    kind: snapshot.kind,
    name: snapshot.name,
    title: snapshot.title,
    npcId: snapshot.npcId,
    creatureId: snapshot.creatureId,
    level: snapshot.level,
    appearance: snapshot.appearance,
    vitals: snapshot.vitals,
    lastCombatAt: -Infinity,
    attackAt: -Infinity,
    attackWeapon: null,
    hurtAt: -Infinity,
    dyingAt: null,
    contained: false,
    lastImpactAt: -Infinity,
    despawnAfter: null,
    gear: snapshot.gear,
    heading: snapshot.heading,
    focus: snapshot.focus ?? null,
    to: snapshot.position,
    motion: new Motion(snapshot.position),
    walkPhase: 0,
    speech: null,
    phase: snapshot.phase ?? 0,
    enraged: snapshot.enraged ?? false,
    marks: new Set(snapshot.marks),
    activity: snapshot.activity ?? null,
  };
}
