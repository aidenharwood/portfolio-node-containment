import type { DistrictId } from '../../../ids.ts';
import floodline from './floodline.json' with { type: 'json' };
import floodline2 from './floodline-2.json' with { type: 'json' };
import floodline3 from './floodline-3.json' with { type: 'json' };
import floodline4 from './floodline-4.json' with { type: 'json' };
import floodline5 from './floodline-5.json' with { type: 'json' };
import floodline6 from './floodline-6.json' with { type: 'json' };
import floodline7 from './floodline-7.json' with { type: 'json' };
import theSpill from './the-spill.json' with { type: 'json' };
import c4Sleep from './c4-sleep.json' with { type: 'json' };
import stillwater from './stillwater.json' with { type: 'json' };

export const LAYOUT_SOURCES: Readonly<Record<DistrictId, unknown>> = {
  floodline,
  'floodline-2': floodline2,
  'floodline-3': floodline3,
  'floodline-4': floodline4,
  'floodline-5': floodline5,
  'floodline-6': floodline6,
  'floodline-7': floodline7,
  'the-spill': theSpill,
  'c4-sleep': c4Sleep,
  stillwater,
};
