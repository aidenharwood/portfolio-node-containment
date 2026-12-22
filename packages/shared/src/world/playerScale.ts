import type { WorldObjectModel } from './entities.ts';

export const PLAYER_SCALE = {
  person: 1.8,
  tallest: 2.15,
  doorWidth: 0.8,
  doorway: 2.25,
  storey: 2.75,
  room: 4,
  footprint: 2,
} as const;

export type BuildingEntrance = 'door' | 'counter' | 'ladder';

export const BUILDING_MODELS: Readonly<Partial<Record<WorldObjectModel, BuildingEntrance>>> = {
  tenement: 'door',
  hotBunks: 'ladder',
  podCourt: 'ladder',
  medBay: 'door',
  rigShop: 'door',
  uplinkTower: 'door',
  meridianWorks: 'door',
  sleepClinic: 'door',
  coinWash: 'door',
  eelBar: 'counter',
  cupBar: 'counter',
  boltBar: 'counter',
  patchBooth: 'counter',
  pinBooth: 'counter',
  loopBooth: 'counter',
  nightBooth: 'counter',
  meridianPier: 'counter',
  stillwaterLift: 'door',
  clinicLift: 'door',
  aurelianSpire: 'door',
  dataSpire: 'door',
  heightsSpire: 'door',
  directorateSpire: 'door',
  lighthouse: 'door',
  grainSilo: 'door',
  sentryTower: 'ladder',
  rangeTower: 'ladder',
  containmentCell: 'door',
  secureCell: 'door',
  deconTent: 'door',
};
