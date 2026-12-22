import { resolveLevel, type DistrictDefinition, type GameContent } from '@containment/shared';
import { FIXTURE_CONTENT } from '@containment/shared/fixtures';
import { zoneOfLevel } from '../../src/editor/previewLevel.ts';
import type { ActiveZone } from '../../src/state/worldState.ts';

export interface Field {
  readonly content: GameContent;
  readonly zone: ActiveZone;
}

export function openField(width: number, height: number): Field {
  const { heights: _heights, ...hub } = FIXTURE_CONTENT.districts.get('fx-hub') as DistrictDefinition;
  const district: DistrictDefinition = {
    ...hub,
    id: 'open-field',
    map: Array.from({ length: height }, () => '"'.repeat(width)),
    objects: [],
    npcs: [],
    creatures: [],
    lights: [],
    decals: [],
    areas: [],
    rooms: {},
    exits: {},
    anchors: {},
  };
  const districts = new Map([...FIXTURE_CONTENT.districts, [district.id, district]]);
  const level = resolveLevel(
    {
      id: 'open-field',
      name: 'Open Field',
      depth: 0,
      districts: [{ districtId: district.id, origin: { x: 0, y: 0 } }],
      connectors: [],
      spawn: { districtId: district.id, position: { x: Math.floor(width / 2), y: Math.floor(height / 2) } },
    },
    districts,
    FIXTURE_CONTENT.assemblies,
  );
  const content = { ...FIXTURE_CONTENT, districts };
  return { content, zone: zoneOfLevel(content, level) };
}
