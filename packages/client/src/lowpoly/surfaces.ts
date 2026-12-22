import { colourOf } from './colour.ts';
import type { TextureDefinition } from './textures.ts';

export const TEXTURE = { concrete: 0, asphalt: 1, enamel: 2, corrugated: 3, pavers: 4, tread: 5, grating: 6, tiles: 7, rubble: 8, water: 9, stripes: 10 } as const;

const keys = (...hex: string[]): number[] => hex.map((value) => colourOf(value));

export const SURFACES: readonly TextureDefinition[] = [
  { id: TEXTURE.concrete, name: 'concrete', pattern: 'concrete', seed: 11, keys: keys('#4a4f55', '#b4babf'), tilesPerRepeat: 2 },
  { id: TEXTURE.asphalt, name: 'asphalt', pattern: 'asphalt', seed: 23, keys: keys('#0e1013', '#3c4046'), tilesPerRepeat: 2 },
  { id: TEXTURE.enamel, name: 'enamel panel', pattern: 'enamel', seed: 3, keys: keys('#2e353a', '#a9b2b7', '#ffffff'), tilesPerRepeat: 1 },
  { id: TEXTURE.corrugated, name: 'corrugated', pattern: 'corrugated', seed: 7, keys: keys('#1c2024', '#8d959b', '#ffffff'), tilesPerRepeat: 1 },
  { id: TEXTURE.pavers, name: 'pavers', pattern: 'pavers', seed: 37, keys: keys('#0f1114', '#454b52', '#8d959d'), tilesPerRepeat: 2 },
  { id: TEXTURE.tread, name: 'tread plate', pattern: 'tread', seed: 29, keys: keys('#1a1e22', '#6b747b', '#dfe6ea'), tilesPerRepeat: 1 },
  { id: TEXTURE.grating, name: 'grating', pattern: 'grating', seed: 53, keys: keys('#040506', '#8a949c'), tilesPerRepeat: 1 },
  { id: TEXTURE.tiles, name: 'floor tiles', pattern: 'tiles', seed: 41, keys: keys('#20262b', '#8b969d', '#d9e1e5'), tilesPerRepeat: 2 },
  { id: TEXTURE.rubble, name: 'rubble', pattern: 'rubble', seed: 31, keys: keys('#0f1012', '#4a4d52', '#8a8f95'), tilesPerRepeat: 2 },
  { id: TEXTURE.water, name: 'water', pattern: 'water', seed: 47, keys: keys('#04090f', '#0d2733', '#2b5a68'), tilesPerRepeat: 3, scroll: [10 / 256, 6 / 256] },
  { id: TEXTURE.stripes, name: 'hazard stripes', pattern: 'stripes', seed: 43, keys: keys('#101113', '#e08a12'), tilesPerRepeat: 1 },
];
