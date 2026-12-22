import { buildLevelIndex, storeyOver, type DistrictDefinition, type GameContent, type LevelDefinition, type ObjectPlacement, type WorldObjectDefinition } from '../../src/index.ts';
import { FIXTURE_CONTENT } from './world/index.ts';

const stairs = (id: string, ways: readonly (readonly [string, number])[]): WorldObjectDefinition => ({
  id,
  name: 'Stairs',
  examine: 'Concrete steps.',
  model: 'placeholder',
  blocksMovement: true,
  footprint: { width: 2, height: 2 },
  interactions: ways.map(([verb, storeys]) => ({ verb, effects: [{ type: 'climb', storeys }] })),
});

export const STAIRS = [stairs('tower-stairs-up', [['Climb up', 1]]), stairs('tower-stairs', [['Climb up', 1], ['Climb down', -1]]), stairs('tower-stairs-down', [['Climb down', -1]])];

const district = (id: string, map: readonly string[], stairsId: string, extras: Partial<DistrictDefinition> = {}): DistrictDefinition => ({
  id,
  name: id,
  subtitle: '',
  tier: 1,
  region: 'meridian-core',
  map,
  ambience: { darkness: 0.4, tint: '#000000', fog: '#000000' },
  areas: [],
  npcs: [],
  objects: [{ instanceId: `${id}-stairs`, objectId: stairsId, position: { x: 3, y: 2 } }],
  lights: [],
  ...extras,
});

const STREET = [
  'PPPPPPPPPPPP',
  'PCCCCCCCCPPP',
  'PC------CPPP',
  'PC------CPPP',
  'PC------CPPP',
  'PC------CPPP',
  'PCCCDCCCCPPP',
  'PPPPPPPPPPPP',
];

const UPPER = [
  '            ',
  ' CCCCCCCCBBB',
  ' C------CPPB',
  ' C------DPPB',
  ' C------CPPB',
  ' C------CBBB',
  ' CCCCCCCC   ',
  '            ',
];

const ROOF = [
  '            ',
  ' BBBBBBBB   ',
  ' BPPPPPPB   ',
  ' BPPPPPPB   ',
  ' BPPPPPPB   ',
  ' BPPPPPPB   ',
  ' BBBBBBBB   ',
  '            ',
];

const street: LevelDefinition = {
  id: 'tower',
  name: 'Tower Street',
  kind: 'floor',
  depth: 0,
  districts: [{ districtId: 'tower-street', origin: { x: 4, y: 3 } }],
  connectors: [],
  spawn: { districtId: 'tower-street', position: { x: 0, y: 7 } },
};

export interface StoreyFixture {
  readonly upper?: readonly string[];
  readonly roof?: readonly string[];
  readonly upperStairs?: string;
  readonly roofObjects?: readonly ObjectPlacement[];
  readonly ground?: readonly string[];
}

export function storeyContent(fixture: StoreyFixture = {}): GameContent {
  const districts = new Map(
    [
      district('tower-street', STREET, 'tower-stairs-up', fixture.ground ? { heights: fixture.ground } : {}),
      district('tower-upper', fixture.upper ?? UPPER, fixture.upperStairs ?? 'tower-stairs'),
      district('tower-roof', fixture.roof ?? ROOF, 'tower-stairs-down', fixture.roofObjects ? { objects: fixture.roofObjects } : {}),
    ].map((entry) => [entry.id, entry]),
  );
  const levels = [
    storeyOver(street, { index: 2, districts: { 'tower-street': 'tower-roof' }, spawn: { districtId: 'tower-roof', position: { x: 3, y: 4 } } }),
    street,
    storeyOver(street, { index: 1, districts: { 'tower-street': 'tower-upper' }, spawn: { districtId: 'tower-upper', position: { x: 3, y: 4 } } }),
  ];
  const index = buildLevelIndex(levels, districts);
  return {
    ...FIXTURE_CONTENT,
    districts: new Map([...FIXTURE_CONTENT.districts, ...districts]),
    levels: new Map([...FIXTURE_CONTENT.levels, ...index.levels]),
    levelOfDistrict: new Map([...FIXTURE_CONTENT.levelOfDistrict, ...index.levelOfDistrict]),
    worldObjects: new Map([...FIXTURE_CONTENT.worldObjects, ...STAIRS.map((entry) => [entry.id, entry] as const)]),
  };
}
