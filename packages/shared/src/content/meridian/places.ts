import type { NpcStop } from '../../world/entities.ts';
import type { TilePoint } from '../../world/geometry.ts';
import type { LevelDefinition } from '../../world/level.ts';
import { storeyLevelId, storeyOver, type StoreyPlan } from '../../world/storeys.ts';

export const FLOODLINE = 'floodline';
export const SPILL = 'the-spill';
export const CENTRAL = 'meridian-central';
export const WORKS = 'stillwater';
export const CLINIC = 'c4-sleep';

export const SPILL_WIDTH = 64;
export const CENTRAL_WIDTH = 64;
export const CENTRAL_X = SPILL_WIDTH;
export const FLOODLINE_X = CENTRAL_X + CENTRAL_WIDTH;

export const EXCHANGE_SQUARE = 'exchange-square';
export const CROSSING_AT: TilePoint = { x: 32, y: 44 };
export const FRAME_AT: TilePoint = { x: 32, y: 50 };
export const TALLY_AT: TilePoint = { x: 32, y: 42 };
export const SQUARE_RECOVERY: TilePoint = { x: 32, y: 52 };
export const BLOCK_TWELVE_GATE: TilePoint = { x: 26, y: 44 };
export const HEADHOUSE: TilePoint = { x: 71, y: 21 };
export const INTAKE: TilePoint = { x: 26, y: 39 };
export const CLINIC_DOOR: TilePoint = { x: 47, y: 20 };
export const ADMISSIONS: TilePoint = { x: 23, y: 38 };
export const RINSE_ROW_LANDING: TilePoint = { x: 25, y: 70 };
export const PIER_END: TilePoint = { x: 28, y: 74 };
export const OUTFALL_LANDING: TilePoint = { x: 61, y: 63 };
export const UNIT_THIRTEEN_ROOM: TilePoint = { x: 23, y: 29 };
export const BLOCK_TWELVE_LOBBY: TilePoint = { x: 20, y: 35 };

export const UNIT_THIRTEEN = 'the-thirteenth-stroke';
export const LAST_PASSENGER = 'the-last-passenger';
export const LOST_IN_THE_WASH = 'lost-in-the-wash';
export const LONG_BLINK = 'the-long-blink';
export const ABOVE_THE_WELD = 'above-the-weld';
export const TWO_ENTRIES = 'two-entries';
export const GOING_DOWN = 'going-down';

export const ARRIVED_KEPT = 'two-entries:arrived';
export const HOME_KEPT = 'two-entries:home';

export const WAKE_SIGNAL = 'c4:awake';

export const RELAYS = [
  { id: 'c4-pulse', model: 'pulseRelay', name: '1 · Pulse west', color: '#ff9840', text: 'A heartbeat. The west ward goes dark. Carry the beat north to Voice within 45 seconds.' },
  { id: 'c4-voice', model: 'voiceRelay', name: '2 · Voice north', color: '#a97bff', text: '“Morning, Nell!” The north ward goes dark. Take the voice east to Sight within 45 seconds.' },
  { id: 'c4-sight', model: 'sightRelay', name: '3 · Sight east', color: '#67ffb0', text: 'A green pea hangs in the air. Three wards dark. Bed 08 is awake.' },
] as const;

const stop = (x: number, y: number, waitTicks = 1): NpcStop => ({ x, y, waitTicks });

export const FLOODLINE_ROUTES = {
  'runner-pip': [stop(18, 47, 22), stop(11, 47), stop(11, 57), stop(11, 64, 24), stop(15, 68, 18), stop(22, 67), stop(24, 55), stop(24, 47)],
  'porter-gus': [stop(15, 21, 28), stop(21, 21), stop(27, 17, 18), stop(27, 21), stop(18, 20, 16)],
  'reader-inez': [stop(70, 26, 18), stop(70, 32), stop(74, 40, 24), stop(70, 43), stop(64, 41, 14), stop(60, 32)],
} satisfies Record<string, NpcStop[]>;

export const CENTRAL_ROUTES = {
  'sweeper-jo': [stop(25, 47, 14), stop(25, 58), stop(31, 60, 20), stop(39, 58), stop(39, 47, 16), stop(32, 47), stop(32, 28, 12), stop(32, 47)],
} satisfies Record<string, NpcStop[]>;

const site = (id: string, name: string, spawn: TilePoint): LevelDefinition => ({
  id,
  name,
  depth: -1,
  capacity: 120,
  spawn: { districtId: id, position: spawn },
  districts: [{ districtId: id, origin: { x: 0, y: 0 } }],
  connectors: [],
});

export const NEW_MERIDIAN: LevelDefinition = {
  id: FLOODLINE,
  name: 'New Meridian',
  depth: 0,
  capacity: 240,
  spawn: { districtId: CENTRAL, position: SQUARE_RECOVERY },
  districts: [
    { districtId: FLOODLINE, origin: { x: FLOODLINE_X, y: 0 } },
    { districtId: CENTRAL, origin: { x: CENTRAL_X, y: 0 } },
    { districtId: SPILL, origin: { x: 0, y: 0 } },
  ],
  connectors: [],
};

const RELAY_LANDING: TilePoint = { x: 7, y: 31 };
const HIGHEST: Readonly<Record<string, number>> = { [FLOODLINE]: 6, [CENTRAL]: 2, [SPILL]: 4 };

export const MERIDIAN_STOREYS: readonly StoreyPlan[] = Array.from({ length: Math.max(...Object.values(HIGHEST)) }, (_, floor) => {
  const index = floor + 1;
  const built = Object.keys(HIGHEST).filter((district) => HIGHEST[district]! >= index);
  return {
    index,
    districts: Object.fromEntries(built.map((district) => [district, storeyLevelId(district, index)])),
    spawn: { districtId: storeyLevelId(FLOODLINE, index), position: RELAY_LANDING },
  };
});

export const MERIDIAN_LEVELS: readonly LevelDefinition[] = [NEW_MERIDIAN, ...MERIDIAN_STOREYS.map((plan) => storeyOver(NEW_MERIDIAN, plan)), site(CLINIC, 'C4 · Sleep Clinic', ADMISSIONS), site(WORKS, 'W1 · Stillwater Works', INTAKE)];
