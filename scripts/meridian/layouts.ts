import { CENTRAL, MERIDIAN_STOREYS, SPILL } from '../../packages/shared/src/content/meridian/places.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { central, centralStorey } from './central.ts';
import { clinic } from './clinic.ts';
import { floodline, floodlineStorey } from './floodline.ts';
import { reception } from './reception.ts';
import { spill, spillStorey } from './spill.ts';
import { stillwater } from './stillwater.ts';

const storeys = MERIDIAN_STOREYS.flatMap(({ index, districts }) => [floodlineStorey(index), ...(districts[CENTRAL] ? [centralStorey(index)] : []), ...(districts[SPILL] ? [spillStorey(index)] : [])]);

export const MERIDIAN_LAYOUTS: readonly DistrictLayout[] = [floodline(), central(), spill(), ...storeys, clinic(), stillwater(), reception()];
