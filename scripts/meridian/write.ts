import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DISTRICT_LAYOUT_SCHEMA } from '../../packages/shared/src/world/layoutSchema.ts';
import { printLayout } from '../../packages/shared/src/world/printLayout.ts';
import { MERIDIAN_LAYOUTS } from './layouts.ts';

const DIRECTORY = process.env.LAYOUT_OUT ?? join(import.meta.dirname, '../../packages/shared/src/content/districts/layouts');

const importName = (id: string): string => id.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
const keyOf = (id: string): string => (importName(id) === id ? id : `'${id}': ${importName(id)}`);

const ids = MERIDIAN_LAYOUTS.map(({ id }) => id);

for (const file of readdirSync(DIRECTORY)) if (file.endsWith('.json') && !ids.includes(file.slice(0, -'.json'.length))) rmSync(join(DIRECTORY, file));
for (const layout of MERIDIAN_LAYOUTS) writeFileSync(join(DIRECTORY, `${layout.id}.json`), printLayout(DISTRICT_LAYOUT_SCHEMA.parse(layout)));

writeFileSync(
  join(DIRECTORY, 'index.ts'),
  `import type { DistrictId } from '../../../ids.ts';
${ids.map((id) => `import ${importName(id)} from './${id}.json' with { type: 'json' };`).join('\n')}

export const LAYOUT_SOURCES: Readonly<Record<DistrictId, unknown>> = {
${ids.map((id) => `  ${keyOf(id)},`).join('\n')}
};
`,
);
