import type { DistrictId } from '../../ids.ts';
import type { TilePoint } from '../../world/geometry.ts';
import type { TramLineDefinition, TramStationDefinition } from '../../world/tram.ts';
import { CENTRAL, FLOODLINE, SPILL } from './places.ts';

export const stationsOf = (platformOf: (districtId: DistrictId) => TilePoint): TramStationDefinition[] => [
  { id: 'spill-station', name: 'The Spill', districtId: SPILL, areaId: 'tram-terminal', platform: platformOf(SPILL) },
  { id: 'central-station', name: 'Meridian Central', districtId: CENTRAL, areaId: 'tram-terminal', platform: platformOf(CENTRAL), alwaysKnown: true },
  { id: 'floodline-station', name: 'Floodline', districtId: FLOODLINE, areaId: 'tram-terminal', platform: platformOf(FLOODLINE), alwaysKnown: true },
];

export const NIGHT_EXPRESS: TramLineDefinition = { id: 'night-express', name: 'Night Express', color: '#ff438e', stations: ['spill-station', 'central-station', 'floodline-station'] };
