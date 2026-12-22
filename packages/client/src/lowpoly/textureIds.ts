export const TEXTURE = { concrete: 0, asphalt: 1, enamel: 2, corrugated: 3, pavers: 4, tread: 5, grating: 6, tiles: 7, rubble: 8, water: 9, stripes: 10, grass: 11, earth: 12, gravel: 13, furrows: 14, basalt: 15, deck: 16, weave: 17, terrazzo: 18, planks: 19, corrosion: 20, slabs: 21, brick: 22, blocks: 23, rock: 24, shingles: 25, plaster: 26, membrane: 27, road: 28, flags: 29, glaze: 30, mesh: 31, paintwork: 32, sheeting: 33, storey: 34 } as const;

export const SURFACE_MEAN = 0.4;

export const isLevelled = (layer: number): boolean => layer >= TEXTURE.grass;

export const TEXTURE_SIZE = 128;
export const TEXTURE_HEIGHTS = 31;
