import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { bakedCache } from '../../contentCache.ts';
import { openCache } from '../../src/cache/library.ts';

openCache(new Uint8Array(inflateRawSync(readFileSync(bakedCache().file))));
