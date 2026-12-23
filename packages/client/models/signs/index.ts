import type { BuildingSign } from '@containment/shared';
import { CENTRAL_SIGNS } from './central.ts';
import { FLOODLINE_SIGNS } from './floodline.ts';
import type { SignParts } from './kit.ts';
import { SPILL_SIGNS } from './spill.ts';
import { STATION_SIGNS } from './stations.ts';

export const SIGNS: Readonly<Record<BuildingSign, SignParts>> = { ...STATION_SIGNS, ...SPILL_SIGNS, ...CENTRAL_SIGNS, ...FLOODLINE_SIGNS };
