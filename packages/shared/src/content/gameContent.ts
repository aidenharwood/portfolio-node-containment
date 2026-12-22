import { HOTPOT, HOTPOT_RECIPE } from './span/hotpot.ts';
import { BLINK_QUEST, BLINK_DIALOGUES } from './span/quests/longBlink.ts';
import { PIN, LOOP, IMPLANT_RECIPES, WAKE_STRIP, WAKE_RECIPE, CLINIC_CREATURES } from './span/spill.ts';
import { FLOODLINE, SPILL, MERIDIAN_LEVELS, UNIT_THIRTEEN } from './span/meridian.ts';
import { WASH_QUEST, WASH_DIALOGUES, NIGHT_PATCH, NIGHT_PATCH_RECIPE } from './span/quests/rinseRow.ts';
import { CLIMB_OBJECTS } from './climbs.ts';
import { FLOODLINE_DIALOGUES, LAST_PASSENGER, meridianQuest, coastDialogue } from './span/quests/meridian.ts';
import { SHIPPED_CONTEXT } from './levels/shippedContext.ts';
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
import type { WorldLocation } from '../world/level.ts';
import type { ResolvedLevel } from '../world/levelLayout.ts';
import type { RegionDefinition } from '../world/region.ts';
import type { TramNetwork } from '../world/tram.ts';
import { ASSEMBLIES } from './assemblies.ts';
import { buildInstallations } from './installations.ts';
import { SHIPPED_LANDS } from './land/index.ts';
import { buildLevelIndex, locate, type LevelIndex } from './levelIndex.ts';
import { OVERWORLD, SPAWN_DISTRICT_ID } from './levels/overworld.ts';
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
import { SPAN_LIFTS, SPAN_RELICS } from './span/lifts.ts';
import { MEGASTRUCTURE_KIT } from './span/megastructures.ts';
import { SPAN_KIT } from './span/objects.ts';
import { WILD_DIALOGUES, WILD_KIT, WILD_NPCS } from './span/wilds.ts';
import { MERIDIAN_BASE_DIALOGUES, MERIDIAN_NPCS, MERIDIAN_SHOPS, SPAN_REGIONS } from './span/people.ts';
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

function buildGameContent(): GameContent {
  const districts = indexById([...SPAN_DISTRICTS.map((district) => ({ ...district, subtitle: corporateName(district.subtitle) })), ...MERIDIAN_DISTRICTS]);
  const kit = [STORAGE_LOCKER, ...CLIMB_OBJECTS, ...CITY_KIT_OBJECTS, ...LANDMARK_OBJECTS, ...TRANSIT_OBJECTS, ...SPAN_KIT.objects, ...WILD_KIT.objects, ...MEGASTRUCTURE_KIT.objects, ...SPAN_LIFTS, ...SPAN_RELICS, ...WARD_SPOTS, ...WARD_STATIONS, ...SPAN_QUEST_OBJECTS];
  const installed = buildInstallations(meridianKit(kit, districts.get(SPAWN_DISTRICT_ID)!.anchors!.start!));
  const assemblies: ReadonlyMap<AssemblyId, AssemblyDefinition> = indexById([...ASSEMBLIES, ...TRANSIT_ASSEMBLIES, ...installed.assemblies]);
  const levelIndex: LevelIndex = buildLevelIndex([OVERWORLD, ...BELOW_LEVELS, ...MERIDIAN_LEVELS.map((recipe) => recipe(SHIPPED_CONTEXT))], districts, assemblies);
  const start = locate(levelIndex, FLOODLINE, districts.get(FLOODLINE)!.anchors!.start!);
  if (!start) throw new Error(`District "${FLOODLINE}" is not placed on a level.`);

  const catalogue = <T extends { readonly id: string }>(entries: readonly T[]) => indexById<T>(meridianStory(entries) as T[]);
  const quests = [...SPAN_QUESTS.map(meridianQuest), LAST_PASSENGER, WASH_QUEST, BLINK_QUEST];
  const conversations = [...SPAN_QUEST_DIALOGUES.map(coastDialogue), ...FLOODLINE_DIALOGUES, ...WASH_DIALOGUES, ...BLINK_DIALOGUES];
  const coastQuestlines = SPAN_QUESTLINES.map((line) => (line.id === 'act-one-intake'
    ? { ...line, summary: 'Trace a stolen identity from Floodline’s water grid to a shipwreck in the Outer Reach.' } : line));

  return {
    items: catalogue([...CURRENCY_ITEMS, ...WARD_MATERIALS, ...WARD_FOOD, HOTPOT, NIGHT_PATCH, PIN, LOOP, WAKE_STRIP, ...WARD_KITS, ...WARD_GEAR.map(siteGear), ...WARD_UNIQUES, ...MASTERY_MANTLES, ...CREATURE_UNIQUES, ...FIELD_GEAR, ...SPAN_QUEST_ITEMS]),
    renamedItems: RENAMED_WARD_ITEMS,
    npcs: catalogue([...MERIDIAN_NPCS, ...WILD_NPCS, ...QUEST_FOLK_NPCS]),
    worldObjects: catalogue(installed.objects),
    assemblies,
    dialogues: catalogue<DialogueDefinition>(combineDialogues([...MERIDIAN_BASE_DIALOGUES, ...WILD_DIALOGUES, ...QUEST_FOLK_DIALOGUES, ...conversations], (questId) => quests.find((quest) => quest.id === questId)?.name ?? questId)),
    quests: catalogue<QuestDefinition>(quests),
    questlines: catalogue<QuestlineDefinition>([...coastQuestlines, {
      id: 'floodline-cases', name: 'Floodline', kind: 'side', summary: 'Investigate reports that MCorp deleted from the public record.',
      questIds: [LAST_PASSENGER.id, WASH_QUEST.id],
    }, {
      id: 'spill-cases', name: 'The Spill', kind: 'side', summary: 'Follow the trade in rented sleep under the tram line.',
      questIds: [BLINK_QUEST.id],
    }]),
    districts,
    levels: levelIndex.levels,
    levelOfDistrict: levelIndex.levelOfDistrict,
    lands: SHIPPED_LANDS,
    regions: catalogue(SPAN_REGIONS),
    tram: buildTramNetwork(
      [...SPAN_TRAM_STATIONS, {
        id: 'spill-station', name: 'The Spill', districtId: SPILL, areaId: 'tram-terminal',
        platform: districts.get(SPILL)!.anchors!.tramPlatform!,
      }, {
        id: 'floodline-station', name: 'Floodline', districtId: FLOODLINE, areaId: 'tram-terminal',
        platform: districts.get(FLOODLINE)!.anchors!.tramPlatform!, alwaysKnown: true,
      }],
      [...SPAN_TRAM_LINES, { id: 'night-express', name: 'Night Express', color: '#ff438e', stations: ['spill-station', 'floodline-station', 'kestrel-commons-station'] }],
      districts, levelIndex,
    ),
    creatures: catalogue<CreatureDefinition>([...SPAN_CREATURES.map(breachLife), ...FLOODLINE_CREATURES, ...CLINIC_CREATURES, wellEcho(SPAN_CREATURES.find((creature) => creature.id === 'sim-wisp')!)]),
    shops: catalogue(MERIDIAN_SHOPS),
    recipes: catalogue<RecipeDefinition>([...WARD_RECIPES, HOTPOT_RECIPE, NIGHT_PATCH_RECIPE, ...IMPLANT_RECIPES, WAKE_RECIPE, ...FIELD_GEAR_RECIPES, ...SPAN_QUEST_RECIPES]),
    contracts: catalogue<ContractDefinition>(CONTRACTS),
    newCharacter: { startingLocation: start, trainingLocation: start, startingQuestId: UNIT_THIRTEEN, kit: STANDARD_ISSUE_KIT },
  };
}

export const GAME_CONTENT = buildGameContent();
