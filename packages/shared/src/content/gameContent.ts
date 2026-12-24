import type { StartingKit } from '../character/startingKit.ts';
import type { CreatureDefinition, CreatureId } from '../combat/creatures.ts';
import type { ContractDefinition, ContractId } from '../contracts/contract.ts';
import type { RecipeDefinition } from '../crafting/recipes.ts';
import type { DialogueDefinition } from '../dialogue/dialogue.ts';
import type { ShopDefinition, ShopId } from '../economy/shop.ts';
import type { ItemCatalog } from '../gear/items.ts';
import type { AreaId, AssemblyId, DialogueId, DistrictId, ItemId, LevelId, NpcId, QuestId, WorldObjectId } from '../ids.ts';
import type { QuestDefinition } from '../quests/questDefinition.ts';
import type { QuestlineDefinition, QuestlineId } from '../quests/questline.ts';
import type { AssemblyDefinition } from '../world/assemblies.ts';
import type { DistrictDefinition } from '../world/district.ts';
import type { NpcDefinition, WorldObjectDefinition } from '../world/entities.ts';
import type { WorldLocation } from '../world/level.ts';
import type { ResolvedLevel } from '../world/levelLayout.ts';
import type { TramNetwork } from '../world/tram.ts';
import { CITY_KIT_OBJECTS } from './catalog/cityKit.ts';
import { CURRENCY_ITEMS } from './catalog/currency.ts';
import { combineDialogues } from './catalog/dialogueKit.ts';
import { FIELD_KITS, LADDER_GEAR, MATERIALS, PROVISIONS, RENAMED_ITEMS, WORKSHOP_RECIPES } from './catalog/items.ts';
import { MASTERY_MANTLES } from './catalog/mastery.ts';
import { RESOURCE_SPOTS } from './catalog/nodes.ts';
import { STORAGE_LOCKER } from './catalog/services.ts';
import { STREET_KIT_OBJECTS } from './catalog/streetKit.ts';
import { TRANSIT_ASSEMBLIES, TRANSIT_OBJECTS } from './catalog/transit.ts';
import { CREATURE_UNIQUES, FIELD_GEAR, FIELD_GEAR_RECIPES } from './catalog/uniques.ts';
import { CLIMB_OBJECTS } from './climbs.ts';
import { CONTRACTS } from './contracts.ts';
import { buildLevelIndex, locate } from './levelIndex.ts';
import { CENTRAL_OBJECTS } from './meridian/central.ts';
import { MERIDIAN_CREATURES } from './meridian/creatures.ts';
import { MERIDIAN_DISTRICTS } from './meridian/districts.ts';
import { HOTPOT, HOTPOT_RECIPE } from './meridian/hotpot.ts';
import { FLOODLINE_OBJECTS } from './meridian/objects.ts';
import { MERIDIAN_NPCS, MERIDIAN_SMALL_TALK } from './meridian/people.ts';
import { CENTRAL, EXCHANGE_SQUARE, FLOODLINE, MERIDIAN_LEVELS, UNIT_THIRTEEN } from './meridian/places.ts';
import { MERIDIAN_QUEST_DIALOGUES, MERIDIAN_QUESTLINES, MERIDIAN_QUESTS } from './meridian/quests/index.ts';
import { NIGHT_PATCH, NIGHT_PATCH_RECIPE } from './meridian/quests/rinseRow.ts';
import { SECOND_COAT, SECOND_COAT_RECIPE } from './meridian/quests/twoEntries.ts';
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
  readonly contracts: ReadonlyMap<ContractId, ContractDefinition>;
  readonly centre?: { readonly districtId: DistrictId; readonly areaId: AreaId };
  readonly newCharacter: {
    readonly startingLocation: WorldLocation;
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
  const start = locate(levelIndex, FLOODLINE, anchorIn(districts, FLOODLINE, 'start'));
  if (!start) throw new Error(`District "${FLOODLINE}" is not placed on a level.`);
  const quests = indexById(MERIDIAN_QUESTS);
  return {
    items: indexById([
      ...CURRENCY_ITEMS,
      ...MATERIALS,
      ...PROVISIONS,
      HOTPOT,
      NIGHT_PATCH,
      SECOND_COAT,
      ...SPILL_ITEMS,
      ...FIELD_KITS,
      ...LADDER_GEAR,
      ...MASTERY_MANTLES,
      ...CREATURE_UNIQUES,
      ...FIELD_GEAR,
    ]),
    renamedItems: RENAMED_ITEMS,
    npcs: indexById(MERIDIAN_NPCS),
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
    recipes: indexById([...WORKSHOP_RECIPES, HOTPOT_RECIPE, NIGHT_PATCH_RECIPE, SECOND_COAT_RECIPE, ...SPILL_RECIPES, ...FIELD_GEAR_RECIPES]),
    contracts: indexById(CONTRACTS),
    centre: { districtId: CENTRAL, areaId: EXCHANGE_SQUARE },
    newCharacter: { startingLocation: start, startingQuestId: UNIT_THIRTEEN, kit: STANDARD_ISSUE_KIT },
  };
}

export const GAME_CONTENT = buildGameContent();
