import type { LevelRecipe } from '../../world/level.ts';

export const GREENWAY = 'alderwick';
export const WORKS = 'stillwater';
export const WELL = { x: 26, y: 44 };
export const HEADHOUSE = { x: 71, y: 21 };
export const INTAKE = { x: 26, y: 39 };
export const STROKE = 'the-thirteenth-stroke';

function floor(id: string, name: string, depth: number, position: typeof WELL): LevelRecipe {
  return () => ({
    id, name, kind: 'floor', depth, capacity: depth === 0 ? 240 : 120,
    spawn: { districtId: id, position },
    districts: [{ districtId: id, origin: { x: 0, y: 0 } }], connectors: [],
  });
}

export const MERIDIAN_LEVELS = [
  floor(GREENWAY, 'New Meridian · Alderwick', 0, WELL),
  floor(WORKS, 'W1 · Stillwater Works', -1, INTAKE),
];
