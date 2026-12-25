import { buildLevelIndex, type DistrictDefinition, type Facing, type GameContent, type LevelDefinition, type NpcDefinition, type NpcPlacement, type Routine, type WorldObjectDefinition } from '../../src/index.ts';
import { FIXTURE_CONTENT } from './world/index.ts';

const seat = (id: string, backless: boolean): WorldObjectDefinition => ({
  id,
  name: id,
  examine: id,
  model: 'placeholder',
  blocksMovement: true,
  furnishing: { mount: 'seat', homes: ['street'], seatsAt: 'view', ...(backless ? { backless } : {}) },
  interactions: [],
});

const stall: WorldObjectDefinition = { id: 'street-stall', name: 'Stall', examine: 'Stall', model: 'placeholder', blocksMovement: true, interactions: [] };

const passerBy: NpcDefinition = {
  ...FIXTURE_CONTENT.npcs.get('wanderer')!,
  id: 'passer-by',
  name: 'Passer-by',
  wanderRadius: 0,
  greetings: ['Morning.', 'Evening.'],
};

const MAP = [
  'CCCCCCCCCCCCCCCC',
  'CPPPPPPPPPPPPPPC',
  'CPPPPPPPPPPPPPPC',
  'CPPPPPPPPPPPPPPC',
  'CPPPPPPPPPPPPPPC',
  'CPPPPPPPPPPPPPPC',
  'CCCCCCCCCCCCCCCC',
  'CPPPPPPPPPPPPPPC',
  'CCCCCCCCCCCCCCCC',
];

export const STREET_BENCH = { x: 6, y: 2 };
export const STREET_STOOL = { x: 9, y: 2 };
export const STREET_STALL = { x: 12, y: 1 };
export const STREET_SPAWN = { x: 1, y: 5 };
export const BEHIND_THE_WALL = { x: 4, y: 7 };

const placedAt = (id: string, objectId: string, position: { readonly x: number; readonly y: number }, facing?: Facing) => ({ instanceId: id, objectId, position, ...(facing ? { facing } : {}) });

export const walker = (instanceId: string, routine: Routine): NpcPlacement => ({ instanceId, npcId: 'passer-by', position: { x: routine[0]!.x, y: routine[0]!.y }, routine });

export function streetContent(npcs: readonly NpcPlacement[], extras: Partial<DistrictDefinition> = {}): GameContent {
  const district: DistrictDefinition = {
    id: 'test-street',
    name: 'Test Street',
    subtitle: '',
    map: MAP,
    ambience: { darkness: 0.4, tint: '#000000', fog: '#000000' },
    areas: [{ id: 'street', name: 'Street', safe: true, rect: { x: 0, y: 0, width: MAP[0]!.length, height: MAP.length } }],
    npcs,
    objects: [placedAt('bench', 'test-bench', STREET_BENCH), placedAt('stool', 'test-stool', STREET_STOOL, 'north'), placedAt('stall', 'street-stall', STREET_STALL)],
    lights: [],
    ...extras,
  };
  const level: LevelDefinition = {
    id: 'test-street-level',
    name: 'Test Street',
    depth: 0,
    districts: [{ districtId: district.id, origin: { x: 0, y: 0 } }],
    connectors: [],
    spawn: { districtId: district.id, position: STREET_SPAWN },
  };
  const index = buildLevelIndex([level], new Map([[district.id, district]]));
  return {
    ...FIXTURE_CONTENT,
    npcs: new Map([...FIXTURE_CONTENT.npcs, [passerBy.id, passerBy]]),
    districts: new Map([...FIXTURE_CONTENT.districts, [district.id, district]]),
    levels: new Map([...FIXTURE_CONTENT.levels, ...index.levels]),
    levelOfDistrict: new Map([...FIXTURE_CONTENT.levelOfDistrict, ...index.levelOfDistrict]),
    worldObjects: new Map([...FIXTURE_CONTENT.worldObjects, ...[seat('test-bench', false), seat('test-stool', true), stall].map((object) => [object.id, object] as const)]),
  };
}
