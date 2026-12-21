import { HOTPOT, HOTPOT_RECIPE } from './span/hotpot.ts';
import { BLINK_QUEST, BLINK_DIALOGUES } from './span/quests/longBlink.ts';
import { PIN, LOOP, IMPLANT_RECIPES, WAKE_STRIP, WAKE_RECIPE, CLINIC_CREATURES } from './span/spill.ts';
import { FLOODLINE, SPILL, MERIDIAN_LEVELS, UNIT_THIRTEEN } from './span/meridian.ts';
import { WASH_QUEST, WASH_DIALOGUES, NIGHT_PATCH, NIGHT_PATCH_RECIPE } from './span/quests/rinseRow.ts';
import { FLOODLINE_DIALOGUES, LAST_PASSENGER, meridianQuest, coastDialogue } from './span/quests/meridian.ts';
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
import { FLOODLINE_CREATURES, breachLife, meridianKit, siteGear, wellEcho } from './span/waterworks.ts';
import { BELOW_LEVELS } from './levels/below.ts';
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
import { MERIDIAN_DISTRICTS, SPAN_DISTRICTS } from './span/districts.ts';
import { liftsFor, SPAN_LIFTS, SPAN_RELICS } from './span/lifts.ts';
import { MEGASTRUCTURE_KIT } from './span/megastructures.ts';
import { SPAN_KIT } from './span/objects.ts';
import { WILD_DIALOGUES, WILD_KIT, WILD_NPCS } from './span/wilds.ts';
import { MERIDIAN_BASE_DIALOGUES, MERIDIAN_NPCS, MERIDIAN_SHOPS, SPAN_BASE_DIALOGUES, SPAN_NPCS, SPAN_REGIONS, SPAN_SHOPS } from './span/people.ts';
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

// The existing storage key keeps New Meridian on its own roster and market.
export type Realm = 'span' | 'breakwater';

function originalGeography() {
  const land = drawLand(parseLandPlan(originalLand));
  const squares = SQUARE_LAYOUT_IDS.map(id => buildDistrict(ORIGINAL_LAYOUTS[id] ?? LAYOUT_SOURCES[id], land));
  const districts = indexById([...squares, ...SPAN_BELOW]);
  const overworld = OVERWORLD_RECIPE({
    ...SHIPPED_CONTEXT, landOf: () => land, districtOf: id => districts.get(id)!,
  });
  const lifts = liftsFor((id, anchor) => districts.get(id)!.anchors![anchor]!);
  return { districts, overworld: { ...overworld, name: 'The Span' }, lifts, lands: new Map([[land.plan.id, land]]) };
}

// These are data-only catalogues shared with the original Span. Rebind
// references to the new tutorial and localise prose without changing save
// keys for persistent gear, NPCs, contracts or the original realm.
function corporateName(text: string): string {
  return text.replace(/(?:[Tt]he )?(?:Meridian )?Directorate/g, 'MCorp').replace(/DIRECTORATE/g, 'MCORP');
}

function meridianStory(value: unknown): unknown {
  if (value === TUTORIAL_QUEST_ID) return UNIT_THIRTEEN;
  if (typeof value === 'string') return corporateName(value);
  if (Array.isArray(value)) return value.map(meridianStory);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key,v]) => [key,meridianStory(v)]));
  return value;
}

export function buildGameContent(realm: Realm): GameContent {
  const { districts: DISTRICTS, overworld, lifts, lands } = realm === 'span' ? originalGeography() : {
    districts: indexById([
      ...SPAN_DISTRICTS.map(d => ({ ...d, subtitle: corporateName(d.subtitle) })),
      ...MERIDIAN_DISTRICTS,
    ]),
    overworld: OVERWORLD, lifts: SPAN_LIFTS, lands: SHIPPED_LANDS,
  };
  const kit = [STORAGE_LOCKER, ...CITY_KIT_OBJECTS, ...LANDMARK_OBJECTS, ...TRANSIT_OBJECTS, ...SPAN_KIT.objects, ...WILD_KIT.objects, ...MEGASTRUCTURE_KIT.objects, ...lifts, ...SPAN_RELICS, ...WARD_SPOTS, ...WARD_STATIONS, ...SPAN_QUEST_OBJECTS];
  const meridian = realm === 'breakwater';
  const spawn = meridian ? FLOODLINE : SPAWN_DISTRICT_ID;
  const START = DISTRICTS.get(spawn)!.anchors!.start!;
  const INSTALLED = buildInstallations(meridian ? meridianKit(kit, DISTRICTS.get(SPAWN_DISTRICT_ID)!.anchors!.start!) : kit);
  const ASSEMBLY_INDEX: ReadonlyMap<AssemblyId, AssemblyDefinition> = indexById([...ASSEMBLIES, ...TRANSIT_ASSEMBLIES, ...INSTALLED.assemblies]);
  const LEVEL_INDEX: LevelIndex = buildLevelIndex([overworld, ...BELOW_LEVELS, ...(meridian ? MERIDIAN_LEVELS.map(recipe => recipe(SHIPPED_CONTEXT)) : [])], DISTRICTS, ASSEMBLY_INDEX);

  function placed(districtId: DistrictId, position: TilePoint): WorldLocation {
    const location = locate(LEVEL_INDEX, districtId, position);
    if (!location) throw new Error(`District "${districtId}" is not placed on a level.`);
    return location;
  }

  function catalogue<T extends { readonly id: string }>(entries: readonly T[]) {
    return indexById<T>(meridian ? meridianStory(entries) as T[] : entries);
  }
  const quests = realm === 'span' ? SPAN_QUESTS : [...SPAN_QUESTS.map(meridianQuest), LAST_PASSENGER, WASH_QUEST, BLINK_QUEST];
  const conversations = realm === 'span' ? SPAN_QUEST_DIALOGUES : [...SPAN_QUEST_DIALOGUES.map(coastDialogue), ...FLOODLINE_DIALOGUES, ...WASH_DIALOGUES, ...BLINK_DIALOGUES];
  const lines = realm === 'span' ? SPAN_QUESTLINES : SPAN_QUESTLINES.map(line => line.id === 'act-one-intake'
    ? { ...line, summary: 'Trace a stolen identity from Floodline’s water grid to a shipwreck in the Outer Reach.' } : line);

  return {
    items: catalogue([...CURRENCY_ITEMS, ...WARD_MATERIALS, ...WARD_FOOD, ...(meridian ? [HOTPOT, NIGHT_PATCH, PIN, LOOP, WAKE_STRIP] : []), ...WARD_KITS, ...(meridian ? WARD_GEAR.map(siteGear) : WARD_GEAR), ...WARD_UNIQUES, ...MASTERY_MANTLES, ...CREATURE_UNIQUES, ...FIELD_GEAR, ...SPAN_QUEST_ITEMS]),
    renamedItems: RENAMED_WARD_ITEMS,
    npcs: catalogue([...(meridian ? MERIDIAN_NPCS : SPAN_NPCS), ...WILD_NPCS, ...QUEST_FOLK_NPCS]),
    worldObjects: catalogue(INSTALLED.objects),
    assemblies: ASSEMBLY_INDEX,
    dialogues: catalogue<DialogueDefinition>(combineDialogues([...(meridian ? MERIDIAN_BASE_DIALOGUES : SPAN_BASE_DIALOGUES), ...WILD_DIALOGUES, ...QUEST_FOLK_DIALOGUES, ...conversations], (questId) => quests.find((quest) => quest.id === questId)?.name ?? questId)),
    quests: catalogue<QuestDefinition>(quests),
    questlines: catalogue<QuestlineDefinition>(meridian ? [...lines, {
      id: 'floodline-cases', name: 'Floodline', kind: 'side', summary: 'Investigate reports that MCorp deleted from the public record.',
      questIds: [LAST_PASSENGER.id, WASH_QUEST.id],
    }, {
      id:'spill-cases',name:'The Spill',kind:'side',summary:'Follow the trade in rented sleep under the tram line.',
      questIds:[BLINK_QUEST.id],
    }] : lines),
    districts: DISTRICTS,
    levels: LEVEL_INDEX.levels,
    levelOfDistrict: LEVEL_INDEX.levelOfDistrict,
    lands,
    regions: catalogue(SPAN_REGIONS),
    tram: buildTramNetwork(
      meridian ? [...SPAN_TRAM_STATIONS, { id:'spill-station', name:'The Spill', districtId:SPILL, areaId:'tram-terminal',
        platform:DISTRICTS.get(SPILL)!.anchors!.tramPlatform! }, { id:'floodline-station', name:'Floodline', districtId:FLOODLINE, areaId:'tram-terminal',
        platform:DISTRICTS.get(FLOODLINE)!.anchors!.tramPlatform!, alwaysKnown:true }] : SPAN_TRAM_STATIONS,
      meridian ? [...SPAN_TRAM_LINES, { id:'night-express', name:'Night Express', color:'#ff438e', stations:['spill-station','floodline-station','kestrel-commons-station'] }] : SPAN_TRAM_LINES,
      DISTRICTS, LEVEL_INDEX,
    ),
    creatures: catalogue<CreatureDefinition>(meridian ? [...SPAN_CREATURES.map(breachLife), ...FLOODLINE_CREATURES, ...CLINIC_CREATURES, wellEcho(SPAN_CREATURES.find(c => c.id === 'sim-wisp')!)] : SPAN_CREATURES),
    shops: catalogue(meridian ? MERIDIAN_SHOPS : SPAN_SHOPS),
    recipes: catalogue<RecipeDefinition>([...WARD_RECIPES, ...(meridian ? [HOTPOT_RECIPE, NIGHT_PATCH_RECIPE, ...IMPLANT_RECIPES, WAKE_RECIPE] : []), ...FIELD_GEAR_RECIPES, ...SPAN_QUEST_RECIPES]),
    contracts: catalogue<ContractDefinition>(CONTRACTS),
    newCharacter: {
      startingLocation: placed(spawn, START),
      trainingLocation: placed(spawn, START),
      startingQuestId: meridian ? UNIT_THIRTEEN : TUTORIAL_QUEST_ID,
      kit: STANDARD_ISSUE_KIT,
    },
  };
}

// Build only the selected level index in browsers. Module workers have their
// own URL, so their creator passes the same realm via WorkerOptions.name.
const runtime = globalThis as { location?: { search: string }; name?: string; document?: unknown };
export const CLIENT_REALM: Realm = !runtime.location || (runtime.document
  ? ['meridian','breakwater'].includes(new URLSearchParams(runtime.location.search).get('world') ?? '')
  : runtime.name === 'breakwater') ? 'breakwater' : 'span';

export const GAME_CONTENT = buildGameContent(CLIENT_REALM);
