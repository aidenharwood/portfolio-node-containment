import { colourOf } from './colour.ts';
import type { TextureDefinition } from './textures.ts';

export const TEXTURE = { concrete: 0, asphalt: 1, enamel: 2, corrugated: 3, pavers: 4, tread: 5, grating: 6, tiles: 7, rubble: 8, water: 9, stripes: 10, grass: 11, earth: 12, gravel: 13, furrows: 14, basalt: 15, deck: 16, weave: 17, terrazzo: 18, planks: 19, corrosion: 20, slabs: 21, brick: 22, blocks: 23, rock: 24, shingles: 25, plaster: 26, membrane: 27, road: 28, flags: 29, glaze: 30, mesh: 31, paintwork: 32, sheeting: 33, storey: 34 } as const;

export const SURFACE_MEAN = 0.4;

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
  { id: TEXTURE.grass, name: 'grass', pattern: 'grass', seed: 59, keys: keys('#5f6a5a', '#8f9a80', '#c6cda8'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.earth, name: 'bare earth', pattern: 'earth', seed: 61, keys: keys('#4f4a46', '#a19a92', '#fff8ec'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.gravel, name: 'gravel', pattern: 'gravel', seed: 67, keys: keys('#3a3c40', '#a0a2a6', '#ffffff'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.furrows, name: 'tilled soil', pattern: 'furrows', seed: 71, keys: keys('#4a4440', '#988e84', '#e8f0c4'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.basalt, name: 'glassy basalt', pattern: 'basalt', seed: 73, keys: keys('#26242e', '#8a8896', '#e6e2ff'), tilesPerRepeat: 3, mean: SURFACE_MEAN },
  { id: TEXTURE.deck, name: 'deck plates', pattern: 'deck', seed: 79, keys: keys('#22262c', '#939aa2', '#ffffff'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.weave, name: 'carpet', pattern: 'weave', seed: 83, keys: keys('#6a6a70', '#e4e4ea'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.terrazzo, name: 'terrazzo', pattern: 'terrazzo', seed: 89, keys: keys('#5a5e66', '#a4a8b0', '#fff4e2'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.planks, name: 'floorboards', pattern: 'planks', seed: 97, keys: keys('#373230', '#968c88', '#dccfc2'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.corrosion, name: 'rusted plate', pattern: 'corrosion', seed: 101, keys: keys('#4e4442', '#8e8480', '#bcaea2'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.slabs, name: 'concrete slabs', pattern: 'slabs', seed: 103, keys: keys('#33373c', '#9aa0a6', '#eef2f4'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.brick, name: 'brick', pattern: 'brick', seed: 107, keys: keys('#4a4644', '#a08c84', '#fff0e2'), tilesPerRepeat: 1, mean: SURFACE_MEAN },
  { id: TEXTURE.blocks, name: 'blockwork', pattern: 'blocks', seed: 109, keys: keys('#3a3e46', '#9ea4ae', '#f6f8fa'), tilesPerRepeat: 1, mean: SURFACE_MEAN },
  { id: TEXTURE.rock, name: 'rock face', pattern: 'rock', seed: 113, keys: keys('#343236', '#96928e', '#fff6e8'), tilesPerRepeat: 3, mean: SURFACE_MEAN },
  { id: TEXTURE.shingles, name: 'roof tiles', pattern: 'shingles', seed: 127, keys: keys('#2e2624', '#987a70', '#ffd8c0'), tilesPerRepeat: 1, mean: SURFACE_MEAN },
  { id: TEXTURE.plaster, name: 'plaster', pattern: 'plaster', seed: 131, keys: keys('#6c6e72', '#d2d4d6', '#ffffff'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.membrane, name: 'roof membrane', pattern: 'membrane', seed: 137, keys: keys('#3c4046', '#9ca0a6', '#f0f2f4'), tilesPerRepeat: 3, mean: SURFACE_MEAN },
  { id: TEXTURE.road, name: 'road surface', pattern: 'asphalt', seed: 11, keys: keys('#6c6e74', '#a2a4aa', '#eceef2'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.flags, name: 'paving flags', pattern: 'pavers', seed: 19, keys: keys('#4c4e56', '#9a9ca6', '#f0f2f8'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.glaze, name: 'glazed tiles', pattern: 'tiles', seed: 29, keys: keys('#50545a', '#c6cace', '#ffffff'), tilesPerRepeat: 1, mean: SURFACE_MEAN },
  { id: TEXTURE.mesh, name: 'deck grating', pattern: 'grating', seed: 23, keys: keys('#1c1e22', '#8c9096', '#ffffff'), tilesPerRepeat: 1, mean: SURFACE_MEAN },
  { id: TEXTURE.paintwork, name: 'painted panel', pattern: 'paintwork', seed: 139, keys: keys('#4a4e54', '#c2c7cb', '#ffffff'), tilesPerRepeat: 2, mean: SURFACE_MEAN },
  { id: TEXTURE.sheeting, name: 'ribbed sheeting', pattern: 'sheeting', seed: 149, keys: keys('#22262c', '#9299a2', '#ffffff'), tilesPerRepeat: 1, mean: SURFACE_MEAN },
  { id: TEXTURE.storey, name: 'tower storey', pattern: 'storey', seed: 151, keys: keys('#0c0f16', '#8a8f98', '#ffffff'), tilesPerRepeat: 3, mean: SURFACE_MEAN },
];
