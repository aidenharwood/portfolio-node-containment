import {
  boostedLevels,
  deriveCombatProfile,
  equipmentStats,
  equippedItemIds,
  FACING_STEP,
  storeBoosts,
  type ActiveBoost,
  type CombatProfile,
  type ItemCatalog,
  type StatId,
  maxIntegrityFor,
  type EntityVitals,
  type AreaId,
  type CharacterRecord,
  type CraftingStation,
  type DialogueId,
  type EntityActivity,
  type EntityFocus,
  type EntityId,
  type EntitySnapshot,
  type Heading,
  type ClientMessageOf,
  type InstanceId,
  type CreatureNotice,
  type EntityMark,
  type NoticeId,
  type ServerMessage,
  type TilePoint,
  type ChunkCoord,
  type LevelId,
  type WorldLocation,
  type TramStationId,
} from '@containment/shared';

export interface MessageSink {
  send(message: ServerMessage): void;
  detach(reason: string): void;
}

export interface PendingInteraction {
  readonly kind: 'npc' | 'object' | 'groundItem';
  readonly instanceId: InstanceId;
  readonly interactionIndex: number;
  readonly repathAttempts: number;
}

export type PlayerActivity =
  | { readonly kind: 'gather'; readonly instanceId: InstanceId; readonly interactionIndex: number; readonly nextTick: number }
  | { readonly kind: 'craft'; readonly recipeId: string; readonly remaining: number; readonly nextTick: number }
  | { readonly kind: 'notice'; readonly noticeId: string; readonly order: ClientMessageOf<'psionics.serve'>['on']; readonly dueTick: number }
  | {
      readonly kind: 'tram';
      readonly stage: 'boarding' | 'riding';
      readonly originStationId: TramStationId;
      readonly destinationStationId: TramStationId;
      readonly rideTicks: number;
      readonly dueTick: number;
    };

export interface CreatureOrder {
  readonly targetId: EntityId;
  readonly notice: CreatureNotice;
  readonly fighting: boolean;
}

export interface Unlisted {
  readonly noticeId: NoticeId;
  readonly startedAtTick: number;
  readonly expiresAtTick: number;
}

export interface DialogueSession {
  readonly dialogueId: DialogueId;
  readonly nodeId: string;
  readonly npcInstanceId: InstanceId;
}

export const playerEntityId = (characterId: string): EntityId => `player:${characterId}`;

export class Player {
  readonly entityId: EntityId;
  readonly sink: MessageSink;
  record: CharacterRecord;
  position: TilePoint;
  heading: Heading = FACING_STEP.south;
  sharedFocus: EntityFocus | null = null;
  sharedOccupation: EntityActivity | null = null;
  path: TilePoint[] = [];
  pendingInteraction: PendingInteraction | null = null;
  dialogue: DialogueSession | null = null;
  occupiedAreas = new Set<AreaId>();
  combatTargetId: EntityId | null = null;
  containTargetId: EntityId | null = null;
  finishingTargetId: EntityId | null = null;
  heldFireOn: EntityId | null = null;
  noticeOrder: CreatureOrder | null = null;
  unlisted: Unlisted | null = null;
  nextServeTick = 0;
  outOfTrace = false;
  shopSession: { readonly shopId: string; readonly vendorInstanceId: InstanceId | null } | null = null;
  activity: PlayerActivity | null = null;
  craftingStation: CraftingStation | null = null;
  storageOpen = false;
  lastWhisperFrom: string | null = null;
  engagedWith: EntityId | null = null;
  engagedUntilTick = 0;
  nextAttackTick = 0;
  nextConsumableTick = 0;
  boosts: ActiveBoost[] = [];
  boostTick = 0;
  // A relay is a single uninterrupted run. Quest steps before and after it
  // persist normally, but leaving the floor drops a live signal.
  relay: { signal: string; next: number; label: string; expires: number; restart: string } | null = null;
  lastCombatTick = -Infinity;
  lastChaseTarget: TilePoint | null = null;
  incapacitatedAtTick: number | null = null;
  interestChunk: ChunkCoord | null = null;
  private stateDirty = true;

  constructor(record: CharacterRecord, sink: MessageSink) {
    this.entityId = playerEntityId(record.id);
    this.record = record;
    this.sink = sink;
    this.position = record.location.position;
  }

  get levelId(): LevelId {
    return this.record.location.levelId;
  }

  send(message: ServerMessage): void {
    this.sink.send(message);
  }

  update(changes: Partial<CharacterRecord>): void {
    this.record = { ...this.record, ...changes };
    this.stateDirty = true;
  }

  relocate(location: WorldLocation): void {
    if (this.relay) {
      this.relay = null;
      this.markStateDirty();
    }
    this.record = { ...this.record, location };
    this.position = location.position;
    this.path = [];
    this.pendingInteraction = null;
    this.occupiedAreas = new Set();
  }

  markStateDirty(): void {
    this.stateDirty = true;
  }

  gearStats(items: ItemCatalog): Readonly<Record<StatId, number>> {
    return equipmentStats(this.record.equipment, items);
  }

  combatProfile(items: ItemCatalog): CombatProfile {
    return deriveCombatProfile(this.record.skills, this.gearStats(items), boostedLevels(this.boosts));
  }

  consumeStateDirty(): boolean {
    const wasDirty = this.stateDirty;
    this.stateDirty = false;
    return wasDirty;
  }

  get maxIntegrity(): number {
    return maxIntegrityFor(this.record.skills, boostedLevels(this.boosts));
  }

  get integrity(): number {
    return Math.min(this.record.vitals.integrity, this.maxIntegrity);
  }

  get isIncapacitated(): boolean {
    return this.integrity <= 0;
  }

  get focus(): EntityFocus | null {
    return this.combatTargetId ? { targetId: this.combatTargetId } : null;
  }

  get occupation(): EntityActivity | null {
    return this.activity?.kind === 'gather' || this.activity?.kind === 'craft' ? 'work' : null;
  }

  get marks(): EntityMark[] {
    return this.unlisted ? ['unlisted'] : [];
  }

  get isRidingTram(): boolean {
    return this.activity?.kind === 'tram' && this.activity.stage === 'riding';
  }

  addFlag(flag: string): boolean {
    if (this.hasFlag(flag)) return false;
    this.update({ flags: [...this.record.flags, flag] });
    return true;
  }

  vitals(): EntityVitals {
    return { integrity: this.integrity, maxIntegrity: this.maxIntegrity };
  }

  setIntegrity(value: number): void {
    const integrity = Math.max(0, Math.min(this.maxIntegrity, Math.round(value)));
    this.record = { ...this.record, vitals: { integrity } };
    this.sendVitals();
  }

  sendVitals(): void {
    this.send({ type: 'player.vitals', vitals: this.vitals(), targetId: this.combatTargetId });
  }

  hasFlag(flag: string): boolean {
    return this.record.flags.includes(flag);
  }

  persistableRecord(): CharacterRecord {
    return { ...this.record, boosts: storeBoosts(this.boosts, this.boostTick), location: { levelId: this.levelId, position: this.position } };
  }

  snapshot(): EntitySnapshot {
    const { focus, occupation } = this;
    return {
      id: this.entityId,
      kind: 'player',
      name: this.record.name,
      title: '',
      position: this.position,
      heading: this.heading,
      appearance: this.record.appearance,
      gear: equippedItemIds(this.record.equipment),
      vitals: this.vitals(),
      ...(focus ? { focus } : {}),
      ...(occupation ? { activity: occupation } : {}),
      ...(this.unlisted ? { marks: this.marks } : {}),
    };
  }
}
