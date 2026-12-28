import type { StartingKit } from '../character/startingKit.ts';
import type { CreatureDefinition, CreatureId } from '../combat/creatures.ts';
import type { RecipeDefinition } from '../crafting/recipes.ts';
import type { DialogueDefinition } from '../dialogue/dialogue.ts';
import type { ShopDefinition, ShopId } from '../economy/shop.ts';
import type { ItemCatalog, ItemDefinition } from '../gear/items.ts';
import type { AreaId, AssemblyId, DialogueId, DistrictId, ItemId, LevelId, NpcId, QuestId, WorldObjectId } from '../ids.ts';
import { amendedItems } from '../psionics/amendments.ts';
import type { ChargeCatalog, TraceGrade } from '../psionics/charges.ts';
import { noticeOfKind, type NoticeCatalog } from '../psionics/notices.ts';
import type { QuestDefinition } from '../quests/questDefinition.ts';
import type { QuestlineDefinition, QuestlineId } from '../quests/questline.ts';
import type { AssemblyDefinition } from '../world/assemblies.ts';
import type { DistrictDefinition } from '../world/district.ts';
import type { NpcDefinition, WorldObjectDefinition } from '../world/entities.ts';
import type { WorldLocation } from '../world/level.ts';
import type { ResolvedLevel } from '../world/levelLayout.ts';
import type { PlaceLock } from '../world/placeLocks.ts';
import type { TramNetwork } from '../world/tram.ts';
import { CITY_KIT_OBJECTS } from './catalog/cityKit.ts';
import { CURRENCY_ITEMS } from './catalog/currency.ts';
import { combineDialogues } from './catalog/dialogueKit.ts';
import { FIELD_KITS, LADDER_GEAR, MATERIALS, PROVISIONS, RENAMED_ITEMS, WORKSHOP_RECIPES } from './catalog/items.ts';
import { MASTERY_MANTLES } from './catalog/mastery.ts';
import { RESOURCE_SPOTS } from './catalog/nodes.ts';
import { PSIONIC_CHARGES, TRACE_GRADES } from './catalog/charges.ts';
import { PSIONIC_NOTICES } from './catalog/notices.ts';
import { STORAGE_LOCKER } from './catalog/services.ts';
import { STREET_KIT_OBJECTS } from './catalog/streetKit.ts';
import { TRANSIT_ASSEMBLIES, TRANSIT_OBJECTS } from './catalog/transit.ts';
import { SPECIALIST_GEAR, SPECIALIST_RECIPES, SPECIALIST_UNIQUES } from './catalog/specialistGear.ts';
import { CREATURE_UNIQUES, FIELD_GEAR, FIELD_GEAR_RECIPES } from './catalog/uniques.ts';
import { CLIMB_OBJECTS } from './climbs.ts';
import { buildLevelIndex, locate } from './levelIndex.ts';
import { CENTRAL_OBJECTS } from './meridian/central.ts';
import { MERIDIAN_CREATURES } from './meridian/creatures.ts';
import { MERIDIAN_DISTRICTS } from './meridian/districts.ts';
import { HOTPOT, HOTPOT_RECIPE } from './meridian/hotpot.ts';
import { FLOODLINE_OBJECTS } from './meridian/objects.ts';
import { CITY_CROWD } from './meridian/crowd.ts';
import { MERIDIAN_NPCS, MERIDIAN_SMALL_TALK } from './meridian/people.ts';
import { PLACE_LOCKS } from './meridian/locks.ts';
import { CENTRAL, EXCHANGE_SQUARE, MERIDIAN_LEVELS, PROOF_OF_EXISTENCE, RECEPTION, RIVERSIDE_STEPS } from './meridian/places.ts';
import { QUEST_ITEMS } from './meridian/questItems.ts';
import { QUEST_OBJECTS } from './meridian/questObjects.ts';
import { MERIDIAN_QUEST_DIALOGUES, MERIDIAN_QUESTLINES, MERIDIAN_QUESTS } from './meridian/quests/index.ts';
import { NIGHT_SHIFT_LAMP } from './meridian/quests/clockingOff.ts';
import { VISITORS_BADGE } from './meridian/quests/complaintsGoToSix.ts';
import { WAKE_AERIAL } from './meridian/quests/somebodyElsesDream.ts';
import { NIGHT_PATCH, NIGHT_PATCH_RECIPE } from './meridian/quests/delicates.ts';
import { HIGH_SCORE } from './meridian/quests/oneMoreGo.ts';
import { ODD_BOOT } from './meridian/quests/thirteenLeftShoes.ts';
import { FRONT_DOOR_KEY } from './meridian/quests/vacantPossession.ts';
import { RECEPTION_OBJECTS } from './meridian/reception.ts';
import { SECOND_COAT, SECOND_COAT_RECIPE } from './meridian/secondCoat.ts';
import { MERIDIAN_SHOPS } from './meridian/shops.ts';
import { SPILL_ITEMS, SPILL_OBJECTS, SPILL_RECIPES } from './meridian/spill.ts';
import { NIGHT_EXPRESS, stationsOf } from './meridian/transit.ts';
import { buildTramNetwork } from './tramNetwork.ts';

export interface GameContent {
  readonly items: ItemCatalog;
  readonly renamedItems?: ReadonlyMap<ItemId, ItemId>;
  readonly npcs: ReadonlyMap<NpcId, NpcDefinition>;
  readonly worldObjects: ReadonlyMap<WorldObjectId, WorldObjectDefinition>;
  readonly assemblies: ReadonlyMap<AssemblyId, AssemblyDefinition>;
  readonly dialogues: ReadonlyMap<DialogueId, DialogueDefinition>;
  readonly quests: ReadonlyMap<QuestId, QuestDefinition>;
  readonly questlines: ReadonlyMap<QuestlineId, QuestlineDefinition>;
  readonly districts: ReadonlyMap<DistrictId, DistrictDefinition>;
  readonly levels: ReadonlyMap<LevelId, ResolvedLevel>;
  readonly levelOfDistrict: ReadonlyMap<DistrictId, LevelId>;
  readonly tram: TramNetwork;
  readonly creatures: ReadonlyMap<CreatureId, CreatureDefinition>;
  readonly shops: ReadonlyMap<ShopId, ShopDefinition>;
  readonly recipes: ReadonlyMap<string, RecipeDefinition>;
  readonly notices: NoticeCatalog;
  readonly charges: ChargeCatalog;
  readonly traceGrades: readonly TraceGrade[];
  readonly placeLocks?: readonly PlaceLock[];
  readonly centre?: { readonly districtId: DistrictId; readonly areaId: AreaId };
  readonly newCharacter: {
    readonly startingLocation: WorldLocation;
    readonly releaseLocation?: WorldLocation;
    readonly startingQuestId?: QuestId;
    readonly kit: StartingKit;
  };
}

const STANDARD_ISSUE_KIT: StartingKit = {
  equipment: [],
  items: [],
};

function indexById<T extends { readonly id: string }>(entries: readonly T[]): ReadonlyMap<string, T> {
  const index = new Map<string, T>();
  for (const entry of entries) {
    if (index.has(entry.id)) throw new Error(`Duplicate content id "${entry.id}".`);
    index.set(entry.id, entry);
  }
  return index;
}

function anchorIn(districts: ReadonlyMap<DistrictId, DistrictDefinition>, districtId: DistrictId, name: string) {
  const point = districts.get(districtId)?.anchors?.[name];
  if (!point) throw new Error(`District "${districtId}" has no anchor "${name}".`);
  return point;
}

function buildGameContent(): GameContent {
  const districts = indexById(MERIDIAN_DISTRICTS);
  const assemblies = indexById(TRANSIT_ASSEMBLIES);
  const levelIndex = buildLevelIndex(MERIDIAN_LEVELS, districts, assemblies);
  const start = locate(levelIndex, RECEPTION, anchorIn(districts, RECEPTION, 'start'));
  const release = locate(levelIndex, CENTRAL, RIVERSIDE_STEPS);
  if (!start || !release) throw new Error('New characters have nowhere to start or nowhere to go.');
  const quests = indexById(MERIDIAN_QUESTS);
  const notices = indexById(PSIONIC_NOTICES);
  const amendment = noticeOfKind(notices, 'amendment');
  const items: readonly ItemDefinition[] = [
    ...CURRENCY_ITEMS,
    ...MATERIALS,
    ...PROVISIONS,
    HOTPOT,
    NIGHT_PATCH,
    SECOND_COAT,
    ...SPILL_ITEMS,
    ...FIELD_KITS,
    ...LADDER_GEAR,
    ...SPECIALIST_GEAR,
    ...SPECIALIST_UNIQUES,
    ...MASTERY_MANTLES,
    ...CREATURE_UNIQUES,
    ...FIELD_GEAR,
    ODD_BOOT,
    HIGH_SCORE,
    WAKE_AERIAL,
    NIGHT_SHIFT_LAMP,
    VISITORS_BADGE,
    FRONT_DOOR_KEY,
    ...QUEST_ITEMS,
  ];
  return {
    items: indexById([...items, ...(amendment ? amendedItems(amendment, items) : [])]),
    renamedItems: RENAMED_ITEMS,
    npcs: indexById([...MERIDIAN_NPCS, ...CITY_CROWD]),
    worldObjects: indexById([
      STORAGE_LOCKER,
      ...CLIMB_OBJECTS,
      ...CITY_KIT_OBJECTS,
      ...STREET_KIT_OBJECTS,
      ...TRANSIT_OBJECTS,
      ...RESOURCE_SPOTS,
      ...FLOODLINE_OBJECTS,
      ...CENTRAL_OBJECTS,
      ...SPILL_OBJECTS,
      ...QUEST_OBJECTS,
      ...RECEPTION_OBJECTS,
    ]),
    assemblies,
    dialogues: indexById(combineDialogues([...MERIDIAN_SMALL_TALK, ...MERIDIAN_QUEST_DIALOGUES], (questId) => quests.get(questId)?.name ?? questId)),
    quests,
    questlines: indexById(MERIDIAN_QUESTLINES),
    districts,
    levels: levelIndex.levels,
    levelOfDistrict: levelIndex.levelOfDistrict,
    tram: buildTramNetwork(stationsOf((districtId) => anchorIn(districts, districtId, 'tramPlatform')), [NIGHT_EXPRESS], districts, levelIndex),
    creatures: indexById(MERIDIAN_CREATURES),
    shops: indexById(MERIDIAN_SHOPS),
    recipes: indexById([...WORKSHOP_RECIPES, HOTPOT_RECIPE, NIGHT_PATCH_RECIPE, SECOND_COAT_RECIPE, ...SPILL_RECIPES, ...FIELD_GEAR_RECIPES, ...SPECIALIST_RECIPES]),
    notices,
    charges: indexById(PSIONIC_CHARGES),
    traceGrades: TRACE_GRADES,
    placeLocks: PLACE_LOCKS,
    centre: { districtId: CENTRAL, areaId: EXCHANGE_SQUARE },
    newCharacter: { startingLocation: start, releaseLocation: release, startingQuestId: PROOF_OF_EXISTENCE, kit: STANDARD_ISSUE_KIT },
  };
}

export const GAME_CONTENT = buildGameContent();
