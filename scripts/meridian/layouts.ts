import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { clinic } from './clinic.ts';
import { FLOODLINE_STOREYS } from '../../packages/shared/src/content/meridian/places.ts';
import { floodline, floodlineStorey } from './floodline.ts';
import { spill } from './spill.ts';
import { stillwater } from './stillwater.ts';

export const MERIDIAN_LAYOUTS: readonly DistrictLayout[] = [floodline(), ...FLOODLINE_STOREYS.map(({ index }) => floodlineStorey(index)), spill(), clinic(), stillwater()];
