import type { GameContent } from '../../../src/content/gameContent.ts';
import { buildLevelIndex, locate } from '../../../src/content/levelIndex.ts';
import { buildTramNetwork } from '../../../src/content/tramNetwork.ts';
import type { LevelDefinition, WorldLocation } from '../../../src/world/level.ts';
import type { DistrictDefinition } from '../../../src/world/district.ts';
import { FIXTURE_CREATURES } from './creatures.ts';
import { KIT_OBJECTS } from './furnishing.ts';
import { FIXTURE_LAYOUTS, FIXTURE_ARENA, FIXTURE_FIELD, FIXTURE_HUB, FIXTURE_HUB_ANCHORS, FIXTURE_ISLAND, FIXTURE_ISLAND_ANCHORS, FIXTURE_OUTPOST, FIXTURE_OUTPOST_ANCHORS } from './districts.ts';
import { FIXTURE_ITEMS } from './items.ts';
import { FIXTURE_CHARGES, FIXTURE_NOTICES, FIXTURE_TRACE_GRADES } from './notices.ts';
import { FIXTURE_ASSEMBLIES, FIXTURE_OBJECTS } from './objects.ts';
import { FIXTURE_DIALOGUES, FIXTURE_NPCS, FIXTURE_QUESTLINES, FIXTURE_QUESTS, FIXTURE_SHOPS } from './people.ts';
import { FIXTURE_RECIPES } from './recipes.ts';
import { amendedItems } from '../../../src/psionics/amendments.ts';
import { noticeOfKind } from '../../../src/psionics/notices.ts';

const indexById = <T extends { readonly id: string }>(entries: readonly T[]): ReadonlyMap<string, T> => new Map(entries.map((entry) => [entry.id, entry]));

const FLOOR_DISTRICTS: readonly DistrictDefinition[] = [FIXTURE_HUB, FIXTURE_FIELD, FIXTURE_OUTPOST, FIXTURE_ISLAND];

const DISTRICTS = indexById([...FLOOR_DISTRICTS, FIXTURE_ARENA]);

export const FIXTURE_FLOOR: LevelDefinition = {
  id: 'fx-floor',
  name: 'Test Floor',
  depth: 0,
  capacity: 50,
  spawn: { districtId: 'fx-hub', position: FIXTURE_HUB_ANCHORS.start },
  districts: [
    { districtId: 'fx-hub', origin: { x: 0, y: 0 } },
    { districtId: 'fx-field', origin: { x: 30, y: 0 } },
    { districtId: 'fx-outpost', origin: { x: 90, y: 0 } },
    { districtId: 'fx-island', origin: { x: 120, y: 0 } },
  ],
  connectors: [],
};

export const FIXTURE_DEPTHS: LevelDefinition = {
  id: 'fx-depths',
  name: 'Test Depths',
  depth: -1,
  capacity: 50,
  spawn: { districtId: 'fx-arena', position: { x: 6, y: 6 } },
  districts: [{ districtId: 'fx-arena', origin: { x: 0, y: 0 } }],
  connectors: [],
};

export const FIXTURE_LAYOUT_SOURCES: Readonly<Record<string, unknown>> = Object.fromEntries(FIXTURE_LAYOUTS);
const ASSEMBLIES = indexById(FIXTURE_ASSEMBLIES);
const LEVELS = buildLevelIndex([FIXTURE_FLOOR, FIXTURE_DEPTHS], DISTRICTS, ASSEMBLIES);

const placed = (districtId: string, position: { readonly x: number; readonly y: number }): WorldLocation => {
  const location = locate(LEVELS, districtId, position);
  if (!location) throw new Error(`Fixture district "${districtId}" is not placed.`);
  return location;
};

const STATIONS = [
  { id: 'hub-station', name: 'Hub Station', districtId: 'fx-hub', areaId: 'tram-terminal', platform: FIXTURE_HUB_ANCHORS.tramPlatform },
  { id: 'outpost-station', name: 'Outpost Station', districtId: 'fx-outpost', areaId: 'tram-terminal', platform: FIXTURE_OUTPOST_ANCHORS.tramPlatform },
  { id: 'island-station', name: 'Island Station', districtId: 'fx-island', areaId: 'tram-terminal', platform: FIXTURE_ISLAND_ANCHORS.tramPlatform },
];

const NOTICES = indexById(FIXTURE_NOTICES);

export const FIXTURE_CONTENT: GameContent = {
  items: indexById([...FIXTURE_ITEMS, ...amendedItems(noticeOfKind(NOTICES, 'amendment')!, FIXTURE_ITEMS)]),
  npcs: indexById(FIXTURE_NPCS),
  worldObjects: indexById([...FIXTURE_OBJECTS, ...KIT_OBJECTS]),
  assemblies: ASSEMBLIES,
  dialogues: indexById(FIXTURE_DIALOGUES),
  quests: indexById(FIXTURE_QUESTS),
  questlines: indexById(FIXTURE_QUESTLINES),
  districts: DISTRICTS,
  levels: LEVELS.levels,
  levelOfDistrict: LEVELS.levelOfDistrict,
  tram: buildTramNetwork(STATIONS, [{ id: 'test-line', name: 'Test Line', color: '#ff4fa8', stations: ['hub-station', 'outpost-station', 'island-station'] }], DISTRICTS, LEVELS),
  creatures: indexById(FIXTURE_CREATURES),
  shops: indexById(FIXTURE_SHOPS),
  recipes: indexById(FIXTURE_RECIPES),
  notices: NOTICES,
  charges: indexById(FIXTURE_CHARGES),
  traceGrades: FIXTURE_TRACE_GRADES,
  newCharacter: {
    startingLocation: placed('fx-hub', FIXTURE_HUB_ANCHORS.start),
    kit: { equipment: [], items: [] },
  },
};
