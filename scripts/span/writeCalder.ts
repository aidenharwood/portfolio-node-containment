import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { printLayout } from '../../packages/shared/src/world/printLayout.ts';
import { DISTRICT_LAYOUT_SCHEMA } from '../../packages/shared/src/world/layoutSchema.ts';
import { CALDER_LAYOUTS } from './calder.ts';

const directory = process.env.SPAN_LAYOUT_OUT ?? join(import.meta.dirname, '../../packages/shared/src/content/districts/layouts');
for (const layout of CALDER_LAYOUTS) {
  writeFileSync(join(directory, layout.id + '.json'), printLayout(DISTRICT_LAYOUT_SCHEMA.parse(layout)));
}
