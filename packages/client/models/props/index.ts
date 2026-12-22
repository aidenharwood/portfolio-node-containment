import type { WorldObjectModel } from '@containment/shared';
import { CLIMBS } from './climbs.ts';
import { FINDS } from './finds.ts';
import { GROWTH } from './growth.ts';
import { HOUSING } from './housing.ts';
import { INTERIORS } from './interiors.ts';
import type { PropDesign } from './kit.ts';
import { PLACEHOLDER } from './placeholder.ts';
import { ROADSIDE } from './roadside.ts';
import { ROOMS } from './rooms.ts';
import { SITES } from './sites.ts';
import { STALLS } from './stalls.ts';
import { STILLWATER } from './stillwater.ts';
import { STREETSIDE } from './streetside.ts';
import { TRAM } from './tram.ts';
import { WARD } from './ward.ts';
import { WORKS } from './works.ts';

export const PROPS: Readonly<Record<WorldObjectModel, PropDesign>> = {
  ...STREETSIDE, ...STALLS, ...STILLWATER, ...WARD, ...TRAM, ...HOUSING, ...WORKS, ...GROWTH, ...ROADSIDE, ...ROOMS, ...INTERIORS, ...SITES, ...FINDS, ...CLIMBS, ...PLACEHOLDER,
};
