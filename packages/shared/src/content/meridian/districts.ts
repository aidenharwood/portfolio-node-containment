import type { DistrictDefinition } from '../../world/district.ts';
import { buildDistrict } from '../../world/layout.ts';
import { CITY_KIT } from '../catalog/cityKit.ts';
import { STREET_KIT } from '../catalog/streetKit.ts';
import { LAYOUT_SOURCES } from '../districts/layouts/index.ts';
import { registerFurnishingKit } from '../furnishingKit.ts';
import { CENTRAL_OBJECTS, CENTRAL_SIGNATURES } from './central.ts';
import { FLOODLINE_OBJECTS, FLOODLINE_SIGNATURES } from './objects.ts';
import { QUEST_OBJECTS, QUEST_SIGNATURES } from './questObjects.ts';
import { RECEPTION_OBJECTS } from './reception.ts';
import { SPILL_OBJECTS, SPILL_SIGNATURES } from './spill.ts';

registerFurnishingKit(CITY_KIT);
registerFurnishingKit(STREET_KIT);
registerFurnishingKit({ objects: [...FLOODLINE_OBJECTS, ...CENTRAL_OBJECTS, ...SPILL_OBJECTS, ...QUEST_OBJECTS, ...RECEPTION_OBJECTS], signatures: { street: [...FLOODLINE_SIGNATURES, ...CENTRAL_SIGNATURES, ...SPILL_SIGNATURES, ...QUEST_SIGNATURES], home: ['capsule-bunk'], ward: ['c4-pod'], shop: ['arcade-cabinet'] } });

export const MERIDIAN_DISTRICTS: readonly DistrictDefinition[] = Object.values(LAYOUT_SOURCES).map((layout) => buildDistrict(layout));
