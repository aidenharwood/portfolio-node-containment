import { writeFileSync } from 'node:fs';
import { constants, deflateRawSync } from 'node:zlib';
import { bakeCache } from './bake/index.ts';

const [, , file] = process.argv;
if (!file) throw new Error('Name the file to write the content cache to.');
writeFileSync(file, deflateRawSync(bakeCache(), { level: constants.Z_BEST_COMPRESSION }));
