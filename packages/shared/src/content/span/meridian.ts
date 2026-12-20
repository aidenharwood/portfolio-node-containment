import type { LevelRecipe } from '../../world/level.ts';

export const FLOODLINE = 'floodline';
export const WORKS = 'stillwater';
export const ARRIVAL = { x: 26, y: 44 };
export const HEADHOUSE = { x: 71, y: 21 };
export const INTAKE = { x: 26, y: 39 };
// Keep the persisted quest ID and step IDs across the surface replacement.
export const UNIT_THIRTEEN = 'the-thirteenth-stroke';

function floor(id: string, name: string, depth: number, position: typeof ARRIVAL): LevelRecipe {
  return () => ({
    id, name, kind: 'floor', depth, capacity: depth === 0 ? 240 : 120,
    spawn: { districtId: id, position },
    districts: [{ districtId: id, origin: { x: 0, y: 0 } }], connectors: [],
  });
}

export const MERIDIAN_LEVELS = [
  floor(FLOODLINE, 'New Meridian · Floodline', 0, ARRIVAL),
  floor(WORKS, 'W1 · Stillwater Works', -1, INTAKE),
];
