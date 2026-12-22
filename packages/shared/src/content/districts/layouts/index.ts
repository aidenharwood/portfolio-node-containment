import type { DistrictId } from '../../../ids.ts';
import floodline from './floodline.json' with { type: 'json' };
import theSpill from './the-spill.json' with { type: 'json' };
import c4Sleep from './c4-sleep.json' with { type: 'json' };
import stillwater from './stillwater.json' with { type: 'json' };

export const LAYOUT_SOURCES: Readonly<Record<DistrictId, unknown>> = {
  floodline,
  'the-spill': theSpill,
  'c4-sleep': c4Sleep,
  stillwater,
};
