import { HOTPOT, HOTPOT_RECIPE, ROWS_OBJECTS, TABLE_ZERO } from './span/lowRows.ts';
import { CALDER_STOPS, CALDER_LINES, CITY_LEVEL, CITY_BASEMENTS } from './span/calder.ts';
import { CALDER_DIALOGUES, CALDER_NPCS, CALDER_OBJECTS, CROSS_TALK, LAST_SERVICE } from './span/calderCases.ts';
import { FACILITY_CREATURES, FACILITY_DIALOGUES, FACILITY_QUESTS, FACILITY_STAFF } from './span/facility.ts';
import { SITE_DIALOGUES, secondSkin, siteDialogue } from './span/quests/breakwater.ts';
import { drawLand } from '../world/landPlan.ts';
import { parseLandPlan } from '../world/landSchema.ts';
import { buildDistrict } from '../world/layout.ts';
import { LAYOUT_SOURCES, SQUARE_LAYOUT_IDS } from './districts/layouts/index.ts';
import { SHIPPED_CONTEXT } from './levels/shippedContext.ts';
import { ORIGINAL_LAYOUTS } from './original/index.ts';
import originalLand from './original/land.json' with { type: 'json' };
import { SPAN_BELOW } from './span/districts.ts';
import type { StartingKit } from '../character/startingKit.ts';
import type { CreatureDefinition, CreatureId } from '../combat/creatures.ts';
import type { ContractDefinition, ContractId } from '../contracts/contract.ts';
import type { RecipeDefinition } from '../crafting/recipes.ts';
import type { DialogueDefinition } from '../dialogue/dialogue.ts';
import type { ShopDefinition, ShopId } from '../economy/shop.ts';
import type { ItemCatalog } from '../gear/items.ts';
import type { AssemblyId, DialogueId, DistrictId, ItemId, LevelId, NpcId, QuestId, RegionId, WorldObjectId } from '../ids.ts';
import type { QuestDefinition } from '../quests/questDefinition.ts';
import type { QuestlineDefinition, QuestlineId } from '../quests/questline.ts';
import type { AssemblyDefinition } from '../world/assemblies.ts';
import type { DistrictDefinition } from '../world/district.ts';
import type { LandMap } from '../world/landPlan.ts';
import type { NpcDefinition, WorldObjectDefinition } from '../world/entities.ts';
import type { TilePoint } from '../world/geometry.ts';
import type { WorldLocation } from '../world/level.ts';
import type { ResolvedLevel } from '../world/levelLayout.ts';
import type { RegionDefinition } from '../world/region.ts';
import type { TramNetwork } from '../world/tram.ts';
import { ASSEMBLIES } from './assemblies.ts';
import { buildInstallations } from './installations.ts';
import { SHIPPED_LANDS } from './land/index.ts';
import { buildLevelIndex, locate, type LevelIndex } from './levelIndex.ts';
import { OVERWORLD, OVERWORLD_RECIPE, SPAWN_DISTRICT_ID } from './levels/overworld.ts';
import { breachLife, site09Kit, siteGear } from './span/site09.ts';
import { BELOW_LEVELS, SITE_09_RECIPE } from './levels/below.ts';
import { CURRENCY_ITEMS } from './catalog/currency.ts';
import { CREATURE_UNIQUES, FIELD_GEAR, FIELD_GEAR_RECIPES } from './catalog/uniques.ts';
import { MASTERY_MANTLES } from './catalog/mastery.ts';
import { RENAMED_WARD_ITEMS, WARD_FOOD, WARD_GEAR, WARD_KITS, WARD_MATERIALS, WARD_RECIPES, WARD_UNIQUES } from './catalog/items.ts';
import { WARD_SPOTS, WARD_STATIONS } from './catalog/nodes.ts';
import { CITY_KIT_OBJECTS } from './catalog/cityKit.ts';
import { LANDMARK_OBJECTS } from './catalog/landmarks.ts';
import { STORAGE_LOCKER } from './catalog/services.ts';
import { TRANSIT_ASSEMBLIES, TRANSIT_OBJECTS } from './catalog/transit.ts';
import { combineDialogues } from './catalog/dialogueKit.ts';
import { SPAN_CREATURES } from './span/creatures.ts';
import { CALDER_DISTRICTS, SPAN_DISTRICTS } from './span/districts.ts';
import { liftsFor, SPAN_LIFTS, SPAN_RELICS } from './span/lifts.ts';
import { MEGASTRUCTURE_KIT } from './span/megastructures.ts';
import { SPAN_KIT } from './span/objects.ts';
import { WILD_DIALOGUES, WILD_KIT, WILD_NPCS } from './span/wilds.ts';
import { SPAN_BASE_DIALOGUES, SPAN_NPCS, SPAN_REGIONS, SPAN_SHOPS } from './span/people.ts';
import { QUEST_FOLK_DIALOGUES, QUEST_FOLK_NPCS } from './span/questFolk.ts';
import { SPAN_QUESTS, SPAN_QUESTLINES, SPAN_QUEST_DIALOGUES, SPAN_QUEST_ITEMS, SPAN_QUEST_OBJECTS, SPAN_QUEST_RECIPES, TUTORIAL_QUEST_ID } from './span/quests/index.ts';
import { CONTRACTS } from './contracts.ts';
import { buildTramNetwork } from './tramNetwork.ts';
import { SPAN_TRAM_LINES, SPAN_TRAM_STATIONS } from './span/transit.ts';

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
  readonly lands: ReadonlyMap<string, LandMap>;
  readonly regions: ReadonlyMap<RegionId, RegionDefinition>;
  readonly tram: TramNetwork;
  readonly creatures: ReadonlyMap<CreatureId, CreatureDefinition>;
  readonly shops: ReadonlyMap<ShopId, ShopDefinition>;
  readonly recipes: ReadonlyMap<string, RecipeDefinition>;
  readonly contracts: ReadonlyMap<ContractId, ContractDefinition>;
  readonly newCharacter: {
    readonly startingLocation: WorldLocation;
    readonly trainingLocation: WorldLocation;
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

export type Realm = 'span' | 'breakwater';

function originalGeography() {
  const land = drawLand(parseLandPlan(originalLand));
  const squares = SQUARE_LAYOUT_IDS.map(id => buildDistrict(ORIGINAL_LAYOUTS[id] ?? LAYOUT_SOURCES[id], land));
  const districts = indexById([...squares, ...SPAN_BELOW.filter(d => d.id !== 'site-09')]);
  const overworld = OVERWORLD_RECIPE({
    ...SHIPPED_CONTEXT, landOf: () => land, districtOf: id => districts.get(id)!,
  });
  const lifts = liftsFor((id, anchor) => districts.get(id)!.anchors![anchor]!);
  return { districts, overworld: { ...overworld, name: 'The Span' }, lifts, lands: new Map([[land.plan.id, land]]) };
}

export function buildGameContent(realm: Realm): GameContent {
  const { districts: DISTRICTS, overworld, lifts, lands } = realm === 'span' ? originalGeography() : {
    districts: indexById([...SPAN_DISTRICTS, ...CALDER_DISTRICTS]), overworld: OVERWORLD, lifts: SPAN_LIFTS, lands: SHIPPED_LANDS,
  };
  const kit = [STORAGE_LOCKER, ...CITY_KIT_OBJECTS, ...LANDMARK_OBJECTS, ...TRANSIT_OBJECTS, ...SPAN_KIT.objects, ...WILD_KIT.objects, ...MEGASTRUCTURE_KIT.objects, ...lifts, ...SPAN_RELICS, ...WARD_SPOTS, ...WARD_STATIONS, ...SPAN_QUEST_OBJECTS];
  const siteEnabled = realm === 'breakwater';
  const spawn = siteEnabled ? 'site-09' : SPAWN_DISTRICT_ID;
  const START = DISTRICTS.get(spawn)!.anchors!.start!;
  const INSTALLED = buildInstallations(siteEnabled ? site09Kit([...kit, ...CALDER_OBJECTS, ...ROWS_OBJECTS], DISTRICTS.get(SPAWN_DISTRICT_ID)!.anchors!.start!, START) : kit);
  const ASSEMBLY_INDEX: ReadonlyMap<AssemblyId, AssemblyDefinition> = indexById([...ASSEMBLIES, ...TRANSIT_ASSEMBLIES, ...INSTALLED.assemblies]);
  const LEVEL_INDEX: LevelIndex = buildLevelIndex([overworld, ...BELOW_LEVELS, ...(siteEnabled ? [SITE_09_RECIPE, CITY_LEVEL, ...CITY_BASEMENTS].map(recipe => recipe(SHIPPED_CONTEXT)) : [])], DISTRICTS, ASSEMBLY_INDEX);

  function placed(districtId: DistrictId, position: TilePoint): WorldLocation {
    const location = locate(LEVEL_INDEX, districtId, position);
    if (!location) throw new Error(`District "${districtId}" is not placed on a level.`);
    return location;
  }

  const quests = realm === 'span' ? SPAN_QUESTS : [...SPAN_QUESTS.map(secondSkin), ...FACILITY_QUESTS, TABLE_ZERO, CROSS_TALK, LAST_SERVICE];
  const conversations = realm === 'span' ? SPAN_QUEST_DIALOGUES : [...SPAN_QUEST_DIALOGUES.map(siteDialogue), ...SITE_DIALOGUES, ...FACILITY_DIALOGUES, ...CALDER_DIALOGUES];
  const lines = realm === 'span' ? SPAN_QUESTLINES : SPAN_QUESTLINES.map(line => line.id === 'act-one-intake'
    ? { ...line, summary: 'Site 09 detects two live operatives sharing a single identity.' } : line);


  return {
    items: indexById([...CURRENCY_ITEMS, ...WARD_MATERIALS, ...WARD_FOOD, ...(siteEnabled ? [HOTPOT] : []), ...WARD_KITS, ...(siteEnabled ? WARD_GEAR.map(siteGear) : WARD_GEAR), ...WARD_UNIQUES, ...MASTERY_MANTLES, ...CREATURE_UNIQUES, ...FIELD_GEAR, ...SPAN_QUEST_ITEMS]),
    renamedItems: RENAMED_WARD_ITEMS,
    npcs: indexById([...SPAN_NPCS, ...WILD_NPCS, ...QUEST_FOLK_NPCS, ...(siteEnabled ? [...FACILITY_STAFF, ...CALDER_NPCS] : [])]),
    worldObjects: indexById(INSTALLED.objects),
    assemblies: ASSEMBLY_INDEX,
    dialogues: indexById<DialogueDefinition>(combineDialogues([...SPAN_BASE_DIALOGUES, ...WILD_DIALOGUES, ...QUEST_FOLK_DIALOGUES, ...conversations], (questId) => quests.find((quest) => quest.id === questId)?.name ?? questId)),
    quests: indexById<QuestDefinition>(quests),
    questlines: indexById<QuestlineDefinition>(siteEnabled ? [...lines, {
      id:'s09-night-shift', name:'Night Shift', kind:'side', summary:'Trace the missing patients from the wards of Site 09 to the streets of Calder.',
      questIds:[...FACILITY_QUESTS.map(quest => quest.id), TABLE_ZERO.id, CROSS_TALK.id, LAST_SERVICE.id],
    }] : lines),
    districts: DISTRICTS,
    levels: LEVEL_INDEX.levels,
    levelOfDistrict: LEVEL_INDEX.levelOfDistrict,
    lands,
    regions: indexById(SPAN_REGIONS),
    tram: buildTramNetwork(siteEnabled ? [...SPAN_TRAM_STATIONS, ...CALDER_STOPS] : SPAN_TRAM_STATIONS,
      siteEnabled ? [...SPAN_TRAM_LINES, ...CALDER_LINES] : SPAN_TRAM_LINES, DISTRICTS, LEVEL_INDEX),
    creatures: indexById<CreatureDefinition>(siteEnabled ? [...SPAN_CREATURES.map(breachLife), ...FACILITY_CREATURES] : SPAN_CREATURES),
    shops: indexById(SPAN_SHOPS),
    recipes: indexById<RecipeDefinition>([...WARD_RECIPES, ...(siteEnabled ? [HOTPOT_RECIPE] : []), ...FIELD_GEAR_RECIPES, ...SPAN_QUEST_RECIPES]),
    contracts: indexById<ContractDefinition>(CONTRACTS),
    newCharacter: {
      startingLocation: placed(spawn, START),
      trainingLocation: placed(spawn, START),
      startingQuestId: TUTORIAL_QUEST_ID,
      kit: STANDARD_ISSUE_KIT,
    },
  };
}

// Build only the selected level index in browsers. Module workers have their
// own URL, so their creator passes the same realm via WorkerOptions.name.
const runtime = globalThis as { location?: { search: string }; name?: string; document?: unknown };
export const CLIENT_REALM: Realm = !runtime.location || (runtime.document
  ? runtime.location.search.split(/[?&]/).includes('world=breakwater')
  : runtime.name === 'breakwater') ? 'breakwater' : 'span';

export const GAME_CONTENT = buildGameContent(CLIENT_REALM);
