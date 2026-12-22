import type { NpcStop } from '../../world/entities.ts';
import type { TilePoint } from '../../world/geometry.ts';
import type { LevelDefinition } from '../../world/level.ts';
import { storeyLevelId, storeyOver, type StoreyPlan } from '../../world/storeys.ts';

export const FLOODLINE = 'floodline';
export const SPILL = 'the-spill';
export const WORKS = 'stillwater';
export const CLINIC = 'c4-sleep';

export const SPILL_WIDTH = 64;

export const ARRIVAL: TilePoint = { x: 26, y: 44 };
export const HEADHOUSE: TilePoint = { x: 71, y: 21 };
export const INTAKE: TilePoint = { x: 26, y: 39 };
export const CLINIC_DOOR: TilePoint = { x: 47, y: 20 };
export const ADMISSIONS: TilePoint = { x: 23, y: 38 };
export const RINSE_ROW_LANDING: TilePoint = { x: 25, y: 70 };
export const OUTFALL_LANDING: TilePoint = { x: 61, y: 63 };

export const UNIT_THIRTEEN = 'the-thirteenth-stroke';
export const LAST_PASSENGER = 'the-last-passenger';
export const LOST_IN_THE_WASH = 'lost-in-the-wash';
export const LONG_BLINK = 'the-long-blink';

export const WAKE_SIGNAL = 'c4:awake';

export const RELAYS = [
  { id: 'c4-pulse', model: 'pulseRelay', name: '1 · Pulse west', color: '#ff9840', text: 'A heartbeat. The west ward goes dark. Carry the beat north to Voice within 45 seconds.' },
  { id: 'c4-voice', model: 'voiceRelay', name: '2 · Voice north', color: '#a97bff', text: '“Morning, Nell!” The north ward goes dark. Take the voice east to Sight within 45 seconds.' },
  { id: 'c4-sight', model: 'sightRelay', name: '3 · Sight east', color: '#67ffb0', text: 'A green pea hangs in the air. Three wards dark. Bed 08 is awake.' },
] as const;

const stop = (x: number, y: number, waitTicks = 1): NpcStop => ({ x, y, waitTicks });

export const FLOODLINE_ROUTES = {
  'runner-pip': [stop(18, 48, 22), stop(12, 48), stop(11, 57), stop(9, 62, 24), stop(15, 68, 18), stop(22, 67), stop(22, 55), stop(20, 49)],
  'porter-gus': [stop(15, 21, 28), stop(21, 21), stop(27, 17, 18), stop(27, 21), stop(18, 20, 16)],
  'reader-inez': [stop(65, 29, 18), stop(70, 32), stop(74, 40, 24), stop(70, 43), stop(64, 41, 14), stop(62, 32)],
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
  spawn: { districtId: FLOODLINE, position: ARRIVAL },
  districts: [
    { districtId: FLOODLINE, origin: { x: SPILL_WIDTH, y: 0 } },
    { districtId: SPILL, origin: { x: 0, y: 0 } },
  ],
  connectors: [],
};

const BLOCK_TWELVE_LANDING: TilePoint = { x: 18, y: 31 };
const HIGHEST = 4;

export const FLOODLINE_STOREYS: readonly StoreyPlan[] = Array.from({ length: HIGHEST }, (_, floor) => {
  const index = floor + 1;
  const districtId = storeyLevelId(FLOODLINE, index);
  return { index, districts: { [FLOODLINE]: districtId }, spawn: { districtId, position: BLOCK_TWELVE_LANDING } };
});

export const MERIDIAN_LEVELS: readonly LevelDefinition[] = [NEW_MERIDIAN, ...FLOODLINE_STOREYS.map((plan) => storeyOver(NEW_MERIDIAN, plan)), site(CLINIC, 'C4 · Sleep Clinic', ADMISSIONS), site(WORKS, 'W1 · Stillwater Works', INTAKE)];
