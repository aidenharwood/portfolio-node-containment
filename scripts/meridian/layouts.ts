import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { clinic } from './clinic.ts';
import { floodline } from './floodline.ts';
import { spill } from './spill.ts';
import { stillwater } from './stillwater.ts';

export const MERIDIAN_LAYOUTS: readonly DistrictLayout[] = [floodline(), spill(), clinic(), stillwater()];
