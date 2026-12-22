import type { WorldObjectModel } from '@containment/shared';
import { HOUSING } from './housing.ts';
import type { PropDesign } from './kit.ts';
import { STALLS } from './stalls.ts';
import { STILLWATER } from './stillwater.ts';
import { STREETSIDE } from './streetside.ts';
import { TRAM } from './tram.ts';
import { WARD } from './ward.ts';
import { WORKS } from './works.ts';

const DESIGNS = { ...STREETSIDE, ...STALLS, ...STILLWATER, ...WARD, ...TRAM, ...HOUSING, ...WORKS } as const satisfies Partial<Readonly<Record<WorldObjectModel, PropDesign>>>;

export type DesignedModel = keyof typeof DESIGNS;

export const PROPS: Partial<Readonly<Record<WorldObjectModel, PropDesign>>> = DESIGNS;
