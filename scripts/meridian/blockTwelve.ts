import type { DressingTheme } from '../../packages/shared/src/content/prefabs/types.ts';
import type { Facing } from '../../packages/shared/src/world/geometry.ts';
import type { BuildingRoom, Piece, StoreyPlan } from './building.ts';
import type { Spot } from './drawing.ts';

export const BLOCK_TWELVE: Spot = [14, 25];

type Corner = readonly [across: 'west' | 'east', along: 'north' | 'south'];

interface Flat {
  readonly unit: number;
  readonly also?: readonly DressingTheme[];
  readonly light: BuildingRoom['light'];
  readonly pieces: readonly Piece[];
}

const CORNERS: readonly Corner[] = [['west', 'north'], ['east', 'north'], ['west', 'south'], ['east', 'south']];
const ACROSS: Readonly<Record<Facing, Facing>> = { north: 'north', south: 'south', east: 'west', west: 'east' };
const ALONG: Readonly<Record<Facing, Facing>> = { north: 'south', south: 'north', east: 'east', west: 'west' };
const LAST = 3;
const WIDE: ReadonlySet<string> = new Set(['fl-bike']);

function furnished({ pieces }: Flat, [across, along]: Corner): Piece[] {
  const [left, top] = [across === 'west' ? 1 : 9, along === 'north' ? 1 : 9];
  return pieces.map(([object, x, y, facing = 'south']): Piece => {
    const turned = across === 'west' ? facing : ACROSS[facing];
    return [
      object,
      left + (across === 'west' ? x : LAST - x - (WIDE.has(object) ? 1 : 0)),
      top + (along === 'north' ? y : LAST - y),
      along === 'north' ? turned : ALONG[turned],
    ];
  });
}

const roomOf = ({ unit, also, light }: Flat, [across, along]: Corner): BuildingRoom => ({
  id: `b12-unit-${unit}`,
  rect: [across === 'west' ? 1 : 9, along === 'north' ? 1 : 9, 4, 4],
  floor: 'boards',
  theme: 'home',
  ...(also ? { also } : {}),
  ...(light ? { light } : {}),
});

const WARM = ['#ffc48a', 0.9, 4.5] as const;
const COOL = ['#9fdcff', 0.8, 4.5] as const;
const ROSE = ['#ff7ab0', 0.8, 4.5] as const;
const FAILING = ['#ff6a4a', 0.55, 4] as const;

const COURIER: Flat = { unit: 1, light: COOL, pieces: [['bed', 0, 0], ['shelving', 1, 0], ['shelving', 2, 0], ['fl-bike', 0, 3], ['pot-plant', 0, 1]] };
const GROWER: Flat = {
  unit: 2,
  also: ['garden'],
  light: ['#c8ff9a', 0.9, 4.5],
  pieces: [['overgrown-planter', 0, 0], ['overgrown-planter', 1, 0], ['pot-plant', 2, 0], ['pot-plant', 0, 1], ['bed', 0, 3, 'north'], ['table', 1, 3], ['chair', 2, 3, 'west']],
};
const PLAYER: Flat = { unit: 3, also: ['shop', 'camp'], light: ROSE, pieces: [['arcade-cabinet', 0, 0], ['arcade-cabinet', 1, 0], ['bed', 0, 3, 'north'], ['trash-bags', 1, 3], ['table', 0, 2]] };
const FAMILY: Flat = {
  unit: 4,
  light: WARM,
  pieces: [['bed', 0, 0], ['bed', 1, 0], ['bed', 2, 0], ['sofa', 0, 2, 'east'], ['table', 1, 3], ['chair', 0, 3, 'east'], ['chair', 2, 3, 'west']],
};
const RADIO: Flat = { unit: 5, also: ['office'], light: COOL, pieces: [['radio-set', 0, 0], ['radio-set', 1, 0], ['desk', 1, 2], ['chair', 0, 2, 'east'], ['bed', 0, 3, 'north'], ['filing-cabinet', 2, 0]] };
const MEDIC: Flat = { unit: 6, also: ['lab'], light: ['#a8ffe0', 0.8, 4.5], pieces: [['lab-bench', 0, 0], ['lab-bench', 1, 0], ['shelving', 2, 0], ['bed', 0, 3, 'north'], ['pot-plant', 1, 3]] };
const COOK: Flat = { unit: 7, light: WARM, pieces: [['w1-oven', 0, 0], ['counter', 1, 0], ['shelving', 2, 0], ['table', 0, 2], ['chair', 0, 3, 'north'], ['bed', 1, 3, 'north']] };
const VIGIL: Flat = { unit: 8, light: ['#ffb36a', 0.8, 4], pieces: [['candle-stand', 0, 0], ['candle-stand', 1, 0], ['candle-stand', 2, 0], ['sofa', 0, 2, 'east'], ['bed', 0, 3, 'north']] };
const SOLDIER: Flat = { unit: 9, also: ['office', 'camp'], light: FAILING, pieces: [['weapon-rack', 0, 0], ['crate-stack', 1, 0], ['crate-stack', 0, 1], ['bed', 0, 3, 'north'], ['barricade', 2, 3]] };
const TO_LET: Flat = { unit: 10, light: FAILING, pieces: [['bed', 0, 0], ['notice-board', 2, 0]] };
const HOARDER: Flat = {
  unit: 11,
  also: ['office', 'camp'],
  light: FAILING,
  pieces: [['shelving', 0, 0], ['shelving', 1, 0], ['shelving', 2, 0], ['trash-bags', 0, 1], ['crate-stack', 0, 2], ['trash-bags', 0, 3], ['crate-stack', 1, 3]],
};
const DAMP: Flat = { unit: 12, light: FAILING, pieces: [['washer', 0, 0], ['bed', 1, 0], ['washing-line', 0, 2], ['washing-line', 1, 2], ['shelving', 0, 3, 'north']] };

const STAIRS: readonly [x: number, y: number, facing: Facing] = [1, 6, 'east'];
const LIFT: readonly [x: number, y: number, facing: Facing] = [11, 6, 'west'];

const PLAN = [
  'CCCCCCCCCCCCCC',
  'C----C..C----C',
  'C----C..C----C',
  'C----D..D----C',
  'C----C..C----C',
  'CCCCCC..CCCCCC',
  'C............C',
  'C............C',
  'CCCCCC..CCCCCC',
  'C----C..C----C',
  'C----D..D----C',
  'C----C..C----C',
  'C----C..C----C',
] as const;

const BACK_WALL = ['CCCCCCCCCCCCCC'] as const;
const BALCONY = ['CCCCCCDDCCCCCC', '   |======|   ', '   |======|   ', '   ||||||||   '] as const;

interface Floor {
  readonly level: number;
  readonly flats: readonly [Flat, Flat, Flat, Flat];
  readonly balcony: boolean;
  readonly hostile?: boolean;
  readonly landing: readonly Piece[];
  readonly people?: StoreyPlan['people'];
  readonly enemies?: StoreyPlan['enemies'];
}

function floorOf({ level, flats, balcony, hostile = false, landing, people, enemies }: Floor): StoreyPlan {
  const hall = PLAN.map((row) => row.replaceAll('.', hostile ? '.' : '_'));
  return {
    rows: [...hall, ...(balcony ? BALCONY : BACK_WALL)],
    rooms: [
      { id: `b12-level-${level}`, rect: [1, 1, 12, 12], floor: hostile ? 'plating' : 'carpet', theme: 'home', also: ['civic'], name: `Block 12 · Level ${level}`, hostile, light: hostile ? ['#ff5a3a', 0.6, 5] : ['#bfe9ff', 0.8, 6] },
      ...(balcony ? [{ id: `b12-balcony-${level}`, rect: [4, 14, 6, 2], floor: 'grate', theme: 'street', also: ['home'] } as const] : []),
      ...flats.map((flat, corner) => roomOf(flat, CORNERS[corner]!)),
    ],
    pieces: [['stairs', ...STAIRS], [`lift-${level}-of-4`, ...LIFT], ...landing, ...flats.flatMap((flat, corner) => furnished(flat, CORNERS[corner]!))],
    ...(people ? { people } : {}),
    ...(enemies ? { enemies } : {}),
  };
}

const GROUND: StoreyPlan = {
  rows: [
    'CCCCCCCCCCCCCC',
    'C......C;;;;;C',
    'C......C;;;;;C',
    'C......C;;;;;C',
    'C......C;;;;;C',
    'CCCCCDCCCDCCCC',
    'C;;;;;;;;;;;;C',
    'C;;;;;;;;;;;;C',
    'C;;;;;;;;;;;;C',
    'C;;;;;;;;;;;;C',
    'C;;;;;;;;;;;;C',
    'C;;;;;;;;;;;;C',
    'C;;;;;;;;;;;;C',
    'CCWWWCDDCWWWCC',
  ],
  rooms: [
    { id: 'b12-lobby', rect: [1, 6, 12, 7], floor: 'terrazzo', theme: 'civic', also: ['post'], name: 'Block 12', light: ['#d8f0ff', 1, 8] },
    { id: 'b12-meters', rect: [1, 1, 6, 4], floor: 'plating', theme: 'works', light: ['#ffb45a', 0.8, 5] },
    { id: 'b12-laundry', rect: [8, 1, 5, 4], floor: 'terrazzo', theme: 'wet', also: ['home'], light: ['#9fdcff', 0.9, 5] },
  ],
  pieces: [
    ['stairs-up', ...STAIRS],
    ['lift-1-of-4', ...LIFT],
    ['counter', 3, 10, 'east'],
    ['counter', 3, 11, 'east'],
    ['parcel-shelf', 1, 9, 'east'],
    ['parcel-shelf', 1, 10, 'east'],
    ['filing-cabinet', 1, 11, 'east'],
    ['notice-board', 7, 6],
    ['security-camera', 1, 8, 'east'],
    ['litter-bin', 12, 8],
    ['vending-machine', 12, 9, 'west'],
    ['pot-plant', 12, 10],
    ['sofa', 12, 11, 'west'],
    ['sofa', 12, 12, 'west'],
    ['w1-rack', 1, 1],
    ['w1-rack', 2, 1],
    ['w1-rack', 3, 1],
    ['shelving', 6, 1, 'west'],
    ['shelving', 6, 2, 'west'],
    ['crate-stack', 1, 4],
    ['table', 2, 3],
    ['washer', 8, 1],
    ['washer', 9, 1],
    ['washer', 10, 1],
    ['washer', 11, 1],
    ['sofa', 12, 3, 'west'],
    ['pot-plant', 12, 4],
  ],
  people: [['keeper-odile', 2, 10]],
};

const ROOF: StoreyPlan = {
  rows: [
    'BBBBBBBCCCCCCC',
    'B,,,,,,C-----C',
    'B,,,,,,C-----C',
    'B,,,,,,C-----C',
    'B,,,,,,D-----C',
    'B,,,,,,C-----C',
    'B,,,,,,C-----C',
    'B,,,,,,C-----C',
    'B,,,,,,CCCCCCC',
    'B,,,,,,,,,,,,B',
    'B,,,,,,,,,,,,B',
    'B,,,,,,,,,,,,B',
    'B,,,,,,,,,,,,B',
    'BBBBBBBBBBBBBB',
  ],
  rooms: [
    { id: 'b12-roof', rect: [1, 1, 12, 12], floor: 'concrete', theme: 'garden', also: ['street', 'home'], name: 'Block 12 · Roof', hostile: true },
    { id: 'b12-unit-13', rect: [8, 1, 5, 7], floor: 'boards', theme: 'home', also: ['office'], name: 'Unit 13', hostile: true, light: ['#ff4f7a', 0.9, 5] },
  ],
  pieces: [
    ['stairs-down', ...STAIRS],
    ['b12-weld', 11, 6, 'west'],
    ['bed', 12, 1],
    ['desk', 9, 1],
    ['chair', 10, 1, 'west'],
    ['candle-stand', 12, 3],
    ['b12-lease', 8, 7],
    ['w1-culture', 2, 9],
    ['w1-culture', 2, 11],
    ['w1-culture', 4, 9],
    ['w1-culture', 4, 11],
    ['overgrown-planter', 1, 1],
    ['overgrown-planter', 2, 1],
    ['pot-plant', 1, 2],
    ['washing-line', 8, 10],
    ['washing-line', 9, 10],
    ['washing-line', 10, 10],
    ['burn-barrel', 6, 11],
    ['utility-pole', 12, 12],
    ['utility-pole', 1, 4],
  ],
  enemies: [['patch-jay', 10, 12]],
};

export const BLOCK_TWELVE_STOREYS: readonly StoreyPlan[] = [
  GROUND,
  floorOf({ level: 2, flats: [COURIER, GROWER, PLAYER, FAMILY], balcony: false, landing: [['pot-plant', 6, 1], ['notice-board', 7, 1], ['sofa', 6, 12, 'north']], people: [['grower-tam', 10, 3]] }),
  floorOf({ level: 3, flats: [RADIO, MEDIC, COOK, VIGIL], balcony: true, landing: [['pot-plant', 7, 1], ['sofa', 6, 1]], people: [['cook-ren', 3, 11]] }),
  floorOf({ level: 4, flats: [SOLDIER, TO_LET, HOARDER, DAMP], balcony: true, hostile: true, landing: [['barricade', 6, 1], ['barricade', 7, 1]], enemies: [['wire-crawler', 7, 4]] }),
  ROOF,
];
