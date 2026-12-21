import type { NpcStop } from '../../world/entities.ts';
import type { LevelRecipe } from '../../world/level.ts';

export const FLOODLINE = 'floodline';
export const SPILL = 'the-spill';
export const SPILL_WIDTH = 64;
export const CLINIC_DOOR = { x: 47, y: 20 };
export const CLINIC = 'c4-sleep';
export const ADMISSIONS = { x:23, y:38 };
export const LONG_BLINK = 'the-long-blink';
export const WAKE_SIGNAL = 'c4:awake';
export const RELAYS = [
  {id:'c4-pulse',model:'pulseRelay',name:'1 · Pulse west',color:'#ff9840',text:'A heartbeat. The west ward goes dark. Carry the beat north to Voice within 45 seconds.'},
  {id:'c4-voice',model:'voiceRelay',name:'2 · Voice north',color:'#a97bff',text:'“Morning, Nell!” The north ward goes dark. Take the voice east to Sight within 45 seconds.'},
  {id:'c4-sight',model:'sightRelay',name:'3 · Sight east',color:'#67ffb0',text:'A green pea hangs in the air. Three wards dark. Bed 08 is awake.'},
] as const;
export const WORKS = 'stillwater';
export const ARRIVAL = { x: 26, y: 44 };
export const HEADHOUSE = { x: 71, y: 21 };
export const INTAKE = { x: 26, y: 39 };
// Keep the persisted quest ID and step IDs across the surface replacement.
export const UNIT_THIRTEEN = 'the-thirteenth-stroke';

export const LOST_IN_THE_WASH = 'lost-in-the-wash';

// The first stop doubles as the spawn in the baked layout. Short pauses
// steer round corners, longer stops give people time to catch up and talk.
const stop = (x: number, y: number, waitTicks = 1): NpcStop => ({ x, y, waitTicks });
export const FLOODLINE_ROUTES = {
  // Collect aprons at EEL, take the west road to WASH and return via PATCH.
  'runner-pip': [stop(18,48,22), stop(12,48), stop(11,57), stop(9,62,24), stop(15,68,18), stop(22,67), stop(22,55), stop(20,49)],
  // Tea break between the clinic and the south doors of the station.
  'porter-gus': [stop(15,21,28), stop(21,21), stop(27,17,18), stop(27,21), stop(18,20,16)],
  // Meter checks along the east bank, away from the live perimeter.
  'reader-inez': [stop(65,29,18), stop(70,32), stop(74,40,24), stop(70,43), stop(64,41,14), stop(62,32)],
} satisfies Record<string, NpcStop[]>;

function floor(id: string, name: string, depth: number, position: typeof ARRIVAL): LevelRecipe {
  return () => ({
    id, name, kind: 'floor', depth, capacity: depth === 0 ? 240 : 120,
    spawn: { districtId: id, position },
    districts: [{ districtId: id, origin: { x: 0, y: 0 } }], connectors: [],
  });
}

export const MERIDIAN_LEVELS = [
  (): ReturnType<LevelRecipe> => ({
    id: FLOODLINE, name: 'New Meridian', kind: 'floor', depth: 0, capacity: 240,
    spawn: { districtId: FLOODLINE, position: ARRIVAL },
    districts: [
      { districtId: FLOODLINE, origin: { x: SPILL_WIDTH, y: 0 } },
      { districtId: SPILL, origin: { x: 0, y: 0 } },
    ], connectors: [],
  }),
  floor(CLINIC, 'C4 · Sleep Clinic', -1, ADMISSIONS),
  floor(WORKS, 'W1 · Stillwater Works', -1, INTAKE),
];
