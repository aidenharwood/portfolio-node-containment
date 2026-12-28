import type { CharacterAppearance } from '../character/appearance.ts';
import type { BoostView } from '../character/boosts.ts';
import type { CombatProfile } from '../character/derivedStats.ts';
import type { CreatureId } from '../combat/creatures.ts';
import type { HazardKind, TelegraphShape } from '../combat/encounters.ts';
import type { CombatStyle, ProjectileKind, WeaponKind } from '../combat/weapons.ts';
import type { CraftingStation } from '../crafting/recipes.ts';
import type { CharacterSummary } from '../character/character.ts';
import type { PronounSetId } from '../character/pronouns.ts';
import type { SkillExperience } from '../character/skills.ts';
import type { EquipmentState } from '../gear/equipment.ts';
import type { InventoryState } from '../gear/inventory.ts';
import type { StorageState } from '../gear/storage.ts';
import type { GuidePrice } from '../economy/guidePrice.ts';
import type { MarketAccess, MarketOrder, MarketQuote } from '../economy/market.ts';
import type { FriendView } from '../social/friends.ts';
import type { PartyView } from '../social/party.ts';
import type { StatId } from '../gear/stats.ts';
import type { CharacterId, EntityId, ItemId, LevelId, NpcId, TramStationId, WorldObjectId } from '../ids.ts';
import type { ChunkKey } from '../world/chunks.ts';
import type { AddressBook } from '../psionics/addresses.ts';
import type { ChargeMark, OpenTrace, PressedCharge } from '../psionics/charges.ts';
import type { EntityMark, NoticeId } from '../psionics/notices.ts';
import type { QuestLog } from '../quests/questProgress.ts';
import type { SandboxSpawn } from '../sandbox/sandbox.ts';
import type { Heading, TilePoint } from '../world/geometry.ts';
import type { PlaceLockId } from '../world/placeLocks.ts';
import type { EntityActivity } from '../world/routine.ts';

export interface EntityVitals {
  readonly integrity: number;
  readonly maxIntegrity: number;
}

export interface EntityFocus {
  readonly targetId: EntityId;
}

export interface EntitySnapshot {
  readonly id: EntityId;
  readonly kind: 'player' | 'npc' | 'creature';
  readonly name: string;
  readonly title: string;
  readonly position: TilePoint;
  readonly heading: Heading;
  readonly appearance: CharacterAppearance | null;
  readonly gear: readonly ItemId[];
  readonly npcId?: NpcId;
  readonly creatureId?: CreatureId;
  readonly level?: number;
  readonly vitals?: EntityVitals;
  readonly phase?: number;
  readonly enraged?: boolean;
  readonly marks?: readonly EntityMark[];
  readonly focus?: EntityFocus;
  readonly activity?: EntityActivity;
}

export interface GroundItemSnapshot {
  readonly id: string;
  readonly itemId: ItemId;
  readonly quantity: number;
  readonly position: TilePoint;
  readonly owned: boolean;
}

export interface NodeCharge {
  readonly instanceId: string;
  readonly remaining: number;
}

export interface EntityMovement {
  readonly entityId: EntityId;
  readonly position: TilePoint;
  readonly heading: Heading;
  readonly ticks?: number;
}

export interface SelfState {
  readonly characterId: CharacterId;
  readonly name: string;
  readonly pronouns: PronounSetId;
  readonly skills: SkillExperience;
  readonly inventory: InventoryState;
  readonly storage: StorageState;
  readonly equipment: EquipmentState;
  readonly quests: QuestLog;
  readonly stats: Readonly<Record<StatId, number>>;
  readonly profile: CombatProfile;
  readonly boosts: readonly BoostView[];
  readonly addresses: AddressBook;
  readonly charge: PressedCharge | null;
  readonly openTrace: OpenTrace | null;
  readonly unlisted?: { readonly noticeId: NoticeId; readonly remainingMs: number; readonly durationMs: number };
  readonly relay?: { readonly signal: string; readonly next: number; readonly label: string; readonly remainingMs: number };
  readonly vitals: EntityVitals;
  readonly combatLevel: number;
  readonly discoveredStations: readonly TramStationId[];
  readonly openDoors: readonly WorldObjectId[];
  readonly openPassages: readonly WorldObjectId[];
  readonly closedPlaces: readonly PlaceLockId[];
  readonly usedObjects: readonly string[];
}

export interface DialogueView {
  readonly speakerName: string;
  readonly speakerTitle: string;
  readonly speaker: 'npc' | 'player';
  readonly text: string;
  readonly options: readonly { readonly index: number; readonly text: string }[] | null;
}

export interface PlayerActivityView {
  readonly label: string;
  readonly ticksPerAction: number;
  readonly remaining: number | null;
}

export type ChatChannel = 'local' | 'party' | 'site' | 'whisper' | 'system' | 'quest';

export type NoticeTone = 'info' | 'success' | 'warning';

export const ENTITY_CUES = ['levelUp', 'heal', 'work', 'serve'] as const;

export type EntityCue = (typeof ENTITY_CUES)[number];

export type ServerMessage =
  | { readonly type: 'auth.accepted'; readonly token: string; readonly username: string; readonly developer?: true }
  | { readonly type: 'auth.rejected'; readonly reason: string }
  | { readonly type: 'auth.loggedOut' }
  | { readonly type: 'character.roster'; readonly characters: readonly CharacterSummary[]; readonly maxCharacters: number }
  | { readonly type: 'character.rejected'; readonly errors: readonly string[] }
  | {
      readonly type: 'world.entered';
      readonly levelId: LevelId;
      readonly selfEntityId: EntityId;
      readonly entities: readonly EntitySnapshot[];
      readonly groundItems: readonly GroundItemSnapshot[];
      readonly depletedObjects: readonly string[];
      readonly nodeCharges: readonly NodeCharge[];
      readonly tickMs: number;
      readonly layer: number;
    }
  | { readonly type: 'world.entitySpawned'; readonly entity: EntitySnapshot }
  | { readonly type: 'world.entityDespawned'; readonly entityId: EntityId }
  | {
      readonly type: 'world.chunksEntered';
      readonly chunks: readonly ChunkKey[];
      readonly entities: readonly EntitySnapshot[];
      readonly groundItems: readonly GroundItemSnapshot[];
      readonly depletedObjects: readonly string[];
      readonly nodeCharges: readonly NodeCharge[];
    }
  | { readonly type: 'world.chunksLeft'; readonly chunks: readonly ChunkKey[] }
  | { readonly type: 'world.tick'; readonly movements: readonly EntityMovement[] }
  | { readonly type: 'world.entityFocus'; readonly entityId: EntityId; readonly heading: Heading; readonly focus: EntityFocus | null }
  | { readonly type: 'world.entityActivity'; readonly entityId: EntityId; readonly heading: Heading; readonly activity: EntityActivity | null }
  | { readonly type: 'world.entityGearChanged'; readonly entityId: EntityId; readonly gear: readonly ItemId[] }
  | { readonly type: 'world.entityMarks'; readonly entityId: EntityId; readonly marks: readonly EntityMark[] }
  | { readonly type: 'world.itemRepossessed'; readonly entityId: EntityId; readonly itemId: ItemId; readonly from: TilePoint }
  | { readonly type: 'world.speech'; readonly entityId: EntityId; readonly text: string }
  | { readonly type: 'player.state'; readonly self: SelfState }
  | { readonly type: 'player.vitals'; readonly vitals: EntityVitals; readonly targetId: EntityId | null }
  | {
      readonly type: 'combat.hit';
      readonly attackerId: EntityId;
      readonly targetId: EntityId;
      readonly outcome: 'hit' | 'miss';
      readonly damage: number;
      readonly style: CombatStyle;
      readonly weapon?: WeaponKind;
      readonly projectile?: ProjectileKind;
      readonly via?: EntityId;
      readonly charge?: ChargeMark;
      readonly drained?: number;
      readonly vitals: EntityVitals;
    }
  | { readonly type: 'combat.death'; readonly entityId: EntityId; readonly containedBy?: EntityId }
  | {
      readonly type: 'encounter.telegraph';
      readonly entityId: EntityId;
      readonly mechanicId: string;
      readonly shape: TelegraphShape;
      readonly style: CombatStyle;
      readonly tiles: readonly TilePoint[];
      readonly resolvesAtTick: number;
      readonly windupTicks: number;
    }
  | { readonly type: 'encounter.resolved'; readonly entityId: EntityId; readonly mechanicId: string }
  | { readonly type: 'encounter.hazard'; readonly entityId: EntityId; readonly mechanicId: string; readonly hazard: HazardKind; readonly tiles: readonly TilePoint[] }
  | { readonly type: 'encounter.phase'; readonly entityId: EntityId; readonly phase: number; readonly announce: string }
  | { readonly type: 'encounter.enraged'; readonly entityId: EntityId }
  | { readonly type: 'encounter.cleared'; readonly entityId: EntityId }
  | { readonly type: 'world.groundItemAdded'; readonly item: GroundItemSnapshot }
  | { readonly type: 'world.groundItemRemoved'; readonly id: string }
  | { readonly type: 'shop.opened'; readonly shopId: string }
  | { readonly type: 'shop.closed' }
  | { readonly type: 'crafting.opened'; readonly station: CraftingStation }
  | { readonly type: 'crafting.closed' }
  | { readonly type: 'storage.opened' }
  | { readonly type: 'storage.closed' }
  | { readonly type: 'market.opened'; readonly access: MarketAccess; readonly guides: readonly GuidePrice[] }
  | { readonly type: 'market.state'; readonly orders: readonly MarketOrder[]; readonly quotes: readonly MarketQuote[] }
  | { readonly type: 'market.closed' }
  | { readonly type: 'player.activity'; readonly activity: PlayerActivityView | null }
  | { readonly type: 'world.objectDepleted'; readonly instanceId: string; readonly depleted: boolean }
  | { readonly type: 'world.nodeCharge'; readonly instanceId: string; readonly remaining: number }
  | { readonly type: 'world.entityCue'; readonly entityId: EntityId; readonly cue: EntityCue; readonly instanceId?: string }
  | { readonly type: 'tram.mapOpened'; readonly stationId: TramStationId }
  | { readonly type: 'tram.departed'; readonly originStationId: TramStationId; readonly destinationStationId: TramStationId; readonly rideTicks: number }
  | { readonly type: 'tram.arrived'; readonly stationId: TramStationId }
  | { readonly type: 'dialogue.opened'; readonly view: DialogueView }
  | { readonly type: 'dialogue.closed' }
  | { readonly type: 'chat.message'; readonly channel: ChatChannel; readonly author?: string; readonly recipient?: string; readonly text: string }
  | { readonly type: 'party.invited'; readonly inviterId: CharacterId; readonly inviterName: string }
  | { readonly type: 'party.state'; readonly party: PartyView | null }
  | { readonly type: 'friends.state'; readonly friends: readonly FriendView[] }
  | { readonly type: 'sandbox.state'; readonly active: boolean; readonly spawns: readonly SandboxSpawn[] }
  | { readonly type: 'notice'; readonly tone: NoticeTone; readonly text: string }
  | { readonly type: 'error'; readonly message: string };

export type ServerMessageType = ServerMessage['type'];

export type ServerMessageOf<T extends ServerMessageType> = Extract<ServerMessage, { type: T }>;
