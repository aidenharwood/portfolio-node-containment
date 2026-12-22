import type { DistrictId } from '../../ids.ts';
import type { TilePoint } from '../../world/geometry.ts';
import type { TramLineDefinition, TramStationDefinition } from '../../world/tram.ts';
import { FLOODLINE, SPILL } from './places.ts';

export const stationsOf = (platformOf: (districtId: DistrictId) => TilePoint): TramStationDefinition[] => [
  { id: 'spill-station', name: 'The Spill', districtId: SPILL, areaId: 'tram-terminal', platform: platformOf(SPILL) },
  { id: 'floodline-station', name: 'Floodline', districtId: FLOODLINE, areaId: 'tram-terminal', platform: platformOf(FLOODLINE), alwaysKnown: true },
];

export const NIGHT_EXPRESS: TramLineDefinition = { id: 'night-express', name: 'Night Express', color: '#ff438e', stations: ['spill-station', 'floodline-station'] };
