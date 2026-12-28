import type { DistrictId } from '../../../ids.ts';
import floodline from './floodline.json' with { type: 'json' };
import meridianCentral from './meridian-central.json' with { type: 'json' };
import theSpill from './the-spill.json' with { type: 'json' };
import floodline2 from './floodline-2.json' with { type: 'json' };
import meridianCentral2 from './meridian-central-2.json' with { type: 'json' };
import theSpill2 from './the-spill-2.json' with { type: 'json' };
import floodline3 from './floodline-3.json' with { type: 'json' };
import meridianCentral3 from './meridian-central-3.json' with { type: 'json' };
import theSpill3 from './the-spill-3.json' with { type: 'json' };
import floodline4 from './floodline-4.json' with { type: 'json' };
import theSpill4 from './the-spill-4.json' with { type: 'json' };
import floodline5 from './floodline-5.json' with { type: 'json' };
import theSpill5 from './the-spill-5.json' with { type: 'json' };
import floodline6 from './floodline-6.json' with { type: 'json' };
import floodline7 from './floodline-7.json' with { type: 'json' };
import c4Sleep from './c4-sleep.json' with { type: 'json' };
import stillwater from './stillwater.json' with { type: 'json' };
import reception from './reception.json' with { type: 'json' };

export const LAYOUT_SOURCES: Readonly<Record<DistrictId, unknown>> = {
  floodline,
  'meridian-central': meridianCentral,
  'the-spill': theSpill,
  'floodline-2': floodline2,
  'meridian-central-2': meridianCentral2,
  'the-spill-2': theSpill2,
  'floodline-3': floodline3,
  'meridian-central-3': meridianCentral3,
  'the-spill-3': theSpill3,
  'floodline-4': floodline4,
  'the-spill-4': theSpill4,
  'floodline-5': floodline5,
  'the-spill-5': theSpill5,
  'floodline-6': floodline6,
  'floodline-7': floodline7,
  'c4-sleep': c4Sleep,
  stillwater,
  reception,
};
