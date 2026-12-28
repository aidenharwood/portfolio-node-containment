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

export const RECEPTION = 'reception';
export const RECEPTION_START: TilePoint = { x: 4, y: 5 };
export const RIVERSIDE_STEPS: TilePoint = { x: 32, y: 66 };
export const RIVERSIDE_JETTY: TilePoint = { x: 25, y: 67 };

export const PROOF_OF_EXISTENCE = 'proof-of-existence';
export const ONE_PLACE_EXTRA = 'one-place-extra';
export const THIRTEEN_LEFT_SHOES = 'thirteen-left-shoes';
export const DELICATES = 'delicates';
export const PEA_SEASON = 'pea-season';
export const RETURN_TO_SENDER = 'return-to-sender';
export const BRING_BACK_THE_BOWL = 'bring-back-the-bowl';
export const THE_RIVER_COMES_IN = 'the-river-comes-in';
export const THE_LATE_MR_HALDEN = 'the-late-mr-halden';
export const GOOD_DOG = 'good-dog';
export const SOMETHING_ON_THE_BALCONY = 'something-on-the-balcony';
export const THE_THIRD_BOAT = 'the-third-boat';
export const SOMEBODY_ELSES_DREAM = 'somebody-elses-dream';
export const ONE_MORE_GO = 'one-more-go';
export const CLOCKING_OFF = 'clocking-off';
export const THE_FOURTH_TOOTHBRUSH = 'the-fourth-toothbrush';
export const BLOCK_SEVEN = 'block-seven';
export const COMPLAINTS_GO_TO_SIX = 'complaints-go-to-six';
export const VACANT_POSSESSION = 'vacant-possession';

export const WAKE_SIGNAL = 'c4:awake';

export const RELAYS = [
  { id: 'c4-pulse', model: 'pulseRelay', name: '1 · Pulse west', color: '#ff397a', text: 'You feel the sea, going in and out. The west ward goes dark. Carry the dream north to Voice within 45 seconds.' },
  { id: 'c4-voice', model: 'voiceRelay', name: '2 · Voice north', color: '#a97bff', text: 'Somebody is humming in a kitchen. The north ward goes dark. Carry the dream east to Sight within 45 seconds.' },
  { id: 'c4-sight', model: 'sightRelay', name: '3 · Sight east', color: '#67ffb0', text: 'A blue door, wet with salt. Three wards are dark, and Bed 08 is lit.' },
] as const;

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

export const MERIDIAN_LEVELS: readonly LevelDefinition[] = [NEW_MERIDIAN, ...MERIDIAN_STOREYS.map((plan) => storeyOver(NEW_MERIDIAN, plan)), site(CLINIC, 'C4 · Sleep Clinic', ADMISSIONS), site(WORKS, 'W1 · Stillwater Works', INTAKE), site(RECEPTION, 'MCorp Reception', RECEPTION_START)];
