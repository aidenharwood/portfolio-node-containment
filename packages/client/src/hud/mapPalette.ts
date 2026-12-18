import type { TileKindId } from '@containment/shared';

export const MAP_TILES: Readonly<Record<TileKindId, string>> = {
  void: '#070a19',
  wall: '#688bb6',
  glass: '#53cbda',
  door: '#ffb65a',
  plating: '#263459',
  concrete: '#293955',
  grate: '#1b2d4b',
  rust: '#473040',
  carpet: '#45335c',
  hazard: '#a06930',
  coolant: '#136e93',
  soil: '#362844',
  track: '#bc4080',
  terrazzo: '#394361',
  ceramic: '#374665',
  boards: '#503f42',
  grass: '#1c3b49',
  dirt: '#493c4a',
  gravel: '#362f4a',
  asphalt: '#192442',
  water: '#0c1835',
  rock: '#454369',
  trees: '#27605f',
  fence: '#6882a4',
  barrier: '#b77b68',
  brick: '#826d9d',
  blockwork: '#67769d',
  cladding: '#7177b7',
  paving: '#3b5271',
  cliff: '#564f81',
};

export const MAP_CYAN = '#52f5ff';
export const MAP_AMBER = '#ffbc55';
export const MAP_PINK = '#ff408e';
