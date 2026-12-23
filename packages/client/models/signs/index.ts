import type { BuildingSign } from '@containment/shared';
import { PAIRED_SIGNS } from './both.ts';
import type { SignParts } from './kit.ts';
import { NEON_SIGNS } from './neon.ts';
import { OBJECT_SIGNS } from './objects.ts';

export const SIGNS: Readonly<Record<BuildingSign, SignParts>> = { ...OBJECT_SIGNS, ...NEON_SIGNS, ...PAIRED_SIGNS };
