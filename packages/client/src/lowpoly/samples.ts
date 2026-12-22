import type { GearForm } from '@containment/shared';
import { formSwaps, weaponLook } from './armour.ts';
import { armouryWall, displayed, DISPLAYS } from './armoury.ts';
import * as bay from './bay.ts';
import { APPEARANCES } from './cast.ts';
import { colourOf } from './colour.ts';
import type { ObjectDefinition, ObjectLight, SurfaceDefinition } from './config.ts';
import { NO_TEXTURE, type ModelData } from './model.ts';
import { HUE, NEON, TEXTURE, type Neon } from './scenery.ts';
import * as street from './street.ts';
import type { TextureDefinition } from './textures.ts';

const keys = (...hex: string[]): number[] => hex.map((value) => colourOf(value));

export const SAMPLE_TEXTURES: readonly TextureDefinition[] = [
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

export interface SampleModel {
  readonly id: number;
  readonly name: string;
  readonly build: () => ModelData;
}

export const SAMPLE_MODELS: readonly SampleModel[] = [
  { id: 0, name: 'street lamp', build: street.lamp },
  { id: 1, name: 'dose vending', build: street.doseVending },
  { id: 2, name: 'ration scanner', build: street.rationScanner },
  { id: 3, name: 'transit board', build: street.transitBoard },
  { id: 4, name: 'barrier', build: street.barrier },
  { id: 5, name: 'mag bike', build: street.magBike },
  { id: 6, name: 'drum', build: street.drum },
  { id: 7, name: 'transit case', build: street.transitCase },
  { id: 8, name: 'case stack', build: street.caseStack },
  { id: 9, name: 'bollard', build: street.bollard },
  { id: 10, name: 'bench', build: street.bench },
  { id: 11, name: 'recycler', build: street.recycler },
  { id: 12, name: 'kerb', build: street.kerb },
  { id: 13, name: 'railing', build: street.railing },
  { id: 14, name: 'lane dash', build: street.laneDash },
  { id: 15, name: 'crossing', build: street.crossing },
  { id: 16, name: 'grate', build: street.grate },
  { id: 17, name: 'pod block', build: street.podBlock },
  { id: 18, name: 'eel counter', build: street.eelCounter },
  { id: 19, name: 'med bay', build: street.clinic },
  { id: 20, name: 'mcorp tower', build: street.tower },
  { id: 21, name: 'cable span', build: street.cableSpan },
  { id: 22, name: 'pipe stack', build: street.pipeStack },
  { id: 23, name: 'kerb bend', build: street.kerbBend },
  { id: 40, name: 'bay wall', build: bay.wallPlain },
  { id: 41, name: 'service wall', build: bay.wallService },
  { id: 42, name: 'observation wall', build: bay.wallWindow },
  { id: 43, name: 'notice wall', build: bay.wallNotice },
  { id: 44, name: 'specimen lockers', build: bay.lockers },
  { id: 45, name: 'bay edge', build: bay.wallEdge },
  { id: 46, name: 'bay pillar', build: bay.pillar },
  { id: 47, name: 'blast door', build: bay.blastDoor },
  { id: 48, name: 'containment vessel', build: bay.vessel },
  { id: 49, name: 'field pylon', build: bay.fieldPylon },
  { id: 50, name: 'monitor desk', build: bay.monitorDesk },
  { id: 51, name: 'server rack', build: bay.serverRack },
  { id: 52, name: 'ward ring', build: bay.wardRing },
  { id: 53, name: 'guide arrows', build: bay.guideArrows },
  { id: 54, name: 'watch camera', build: bay.watchCamera },
  { id: 55, name: 'quarantine screen', build: bay.quarantineScreen },
  { id: 56, name: 'alarm post', build: bay.alarmPost },
  { id: 60, name: 'armoury wall', build: armouryWall },
  ...DISPLAYS.map((display, index) => ({ id: 61 + index, name: display.label.toLowerCase(), build: displayed(display) })),
];

export const GROUND = { slab: 0, rubble: 1, dark: 2 } as const;

export const SAMPLE_GROUNDS: readonly SurfaceDefinition[] = [
  { id: GROUND.slab, name: 'slab', colour: colourOf('#8d97a3'), texture: TEXTURE.concrete },
  { id: GROUND.rubble, name: 'rubble', colour: colourOf('#b9bfca'), texture: TEXTURE.rubble },
  { id: GROUND.dark, name: 'dark', colour: colourOf('#1c2128'), texture: NO_TEXTURE },
];

export const OVERLAY = { road: 0, pavers: 1, water: 2, stripes: 3, tiles: 4, tread: 5, grating: 6 } as const;

export const SAMPLE_OVERLAYS: readonly SurfaceDefinition[] = [
  { id: OVERLAY.road, name: 'road', colour: HUE.white, texture: TEXTURE.asphalt },
  { id: OVERLAY.pavers, name: 'pavers', colour: colourOf('#c9cede'), texture: TEXTURE.pavers },
  { id: OVERLAY.water, name: 'water', colour: HUE.white, texture: TEXTURE.water },
  { id: OVERLAY.stripes, name: 'hazard stripes', colour: HUE.white, texture: TEXTURE.stripes },
  { id: OVERLAY.tiles, name: 'floor tiles', colour: colourOf('#c3ccd2'), texture: TEXTURE.tiles },
  { id: OVERLAY.tread, name: 'tread plate', colour: colourOf('#98a2ab'), texture: TEXTURE.tread },
  { id: OVERLAY.grating, name: 'grating', colour: colourOf('#aab4bc'), texture: TEXTURE.grating },
];

export const OBJECT = {
  lamp: 0,
  lampPink: 1,
  vending: 2,
  vendingCyan: 3,
  scanner: 4,
  transitBoard: 5,
  barrier: 6,
  bike: 7,
  bikeBlue: 8,
  drum: 9,
  transitCase: 10,
  caseStack: 11,
  bollard: 12,
  bench: 13,
  recycler: 14,
  kerb: 15,
  railing: 16,
  laneDash: 17,
  crossing: 18,
  grate: 19,
  podBlock: 20,
  eelCounter: 21,
  clinic: 22,
  tower: 23,
  towerBlue: 24,
  cableSpan: 25,
  pipeStack: 26,
  kerbBend: 27,
  wallPlain: 40,
  wallService: 41,
  wallWindow: 42,
  wallNotice: 43,
  lockers: 44,
  bayEdge: 45,
  pillar: 46,
  blastDoor: 47,
  vessel: 48,
  fieldPylon: 49,
  monitorDesk: 50,
  serverRack: 51,
  wardRing: 52,
  guideArrows: 53,
  watchCamera: 54,
  quarantineScreen: 55,
  alarmPost: 56,
  armouryWall: 60,
  armouryDisplay: 61,
} as const;

export const CHARACTER_OBJECT_BASE = 100;
export const characterObject = (appearance: number): number => CHARACTER_OBJECT_BASE + appearance;

const LIGHT: Readonly<Record<Extract<Neon, 'pink' | 'cyan' | 'orange' | 'amber' | 'red' | 'green' | 'violet' | 'warm' | 'cold'>, number>> = {
  pink: 0xff3f9c,
  cyan: 0x3fd4ff,
  orange: 0xff7a34,
  amber: 0xffb347,
  red: 0xff2f42,
  green: 0x3df5a0,
  violet: 0xa765ff,
  warm: 0xffc27a,
  cold: 0xcfe9ff,
};

const shine = (hue: keyof typeof LIGHT, intensity: number, radius: number, offset: ObjectLight['offset'], flicker = false): ObjectLight => ({ colour: LIGHT[hue], intensity, radius, offset, ...(flicker ? { flicker } : {}) });
const swapNeon = (from: Neon, to: Neon): readonly [number, number] => [NEON[from], NEON[to]];

const DISPLAY_FORMS: readonly GearForm[] = ['duralloy', 'vaultGlass', 'plasteel', 'ferro', 'sinter', 'plasteel', 'ferro', 'vaultGlass'];

export const SAMPLE_OBJECTS: readonly ObjectDefinition[] = [
  { id: OBJECT.lamp, name: 'street lamp', model: 0, lights: [shine('cold', 0.8, 5.5, [0.8, 2.9, 0])] },
  { id: OBJECT.lampPink, name: 'street lamp (pink)', model: 0, recolour: [swapNeon('cyan', 'pink')], lights: [shine('pink', 0.7, 5, [0.8, 2.9, 0])] },
  { id: OBJECT.vending, name: 'dose vending', model: 1, lights: [shine('pink', 0.55, 3, [0, 1.5, 0.8])] },
  { id: OBJECT.vendingCyan, name: 'dose vending (cyan)', model: 1, recolour: [swapNeon('pink', 'cyan'), swapNeon('dimPink', 'dimCyan'), [HUE.plum, HUE.blue], [HUE.plumLight, HUE.blueLight], [HUE.plumDeep, HUE.blueDeep]], lights: [shine('cyan', 0.55, 3, [0, 1.5, 0.8])] },
  { id: OBJECT.scanner, name: 'ration scanner', model: 2, lights: [shine('red', 0.7, 3.4, [0, 1.6, 0.7])] },
  { id: OBJECT.transitBoard, name: 'transit board', model: 3, lights: [shine('cyan', 0.4, 2.8, [0, 1.6, 0.7])] },
  { id: OBJECT.barrier, name: 'barrier', model: 4, lights: [shine('red', 0.35, 2.4, [0, 1.1, 0], true)] },
  { id: OBJECT.bike, name: 'mag bike', model: 5, lights: [shine('cyan', 0.25, 1.8, [0, 0.3, 0])] },
  { id: OBJECT.bikeBlue, name: 'mag bike (blue)', model: 5, recolour: [[HUE.crimson, HUE.blue], swapNeon('cyan', 'pink')], lights: [shine('pink', 0.25, 1.8, [0, 0.3, 0])] },
  { id: OBJECT.drum, name: 'effluent drum', model: 6 },
  { id: OBJECT.transitCase, name: 'transit case', model: 7 },
  { id: OBJECT.caseStack, name: 'case stack', model: 8 },
  { id: OBJECT.bollard, name: 'bollard', model: 9, lights: [shine('cyan', 0.22, 1.6, [0, 0.6, 0])] },
  { id: OBJECT.bench, name: 'bench', model: 10, lights: [shine('cyan', 0.25, 1.8, [0, 0.3, 0.2])] },
  { id: OBJECT.recycler, name: 'recycler', model: 11 },
  { id: OBJECT.kerb, name: 'kerb', model: 12 },
  { id: OBJECT.railing, name: 'railing', model: 13 },
  { id: OBJECT.laneDash, name: 'lane dash', model: 14 },
  { id: OBJECT.crossing, name: 'crossing', model: 15 },
  { id: OBJECT.grate, name: 'grate', model: 16 },
  { id: OBJECT.podBlock, name: 'pod block', model: 17, lights: [shine('pink', 0.85, 5.5, [2.9, 4.6, 2.2]), shine('warm', 0.55, 3.6, [1.0, 2.2, 2.4]), shine('cyan', 0.5, 3, [-1.6, 1.8, 2.2])] },
  { id: OBJECT.eelCounter, name: 'eel counter', model: 18, lights: [shine('pink', 0.8, 5, [0.4, 3.0, 1.2]), shine('warm', 0.75, 3.8, [0, 1.8, 1.2], true)] },
  { id: OBJECT.clinic, name: 'med bay', model: 19, lights: [shine('green', 0.8, 5, [-0.4, 2.6, 2.4]), shine('green', 0.45, 3, [2.8, 2.0, 1.8])] },
  { id: OBJECT.tower, name: 'mcorp tower', model: 20, lights: [shine('cyan', 0.6, 5, [-1.5, 4, 3])] },
  { id: OBJECT.towerBlue, name: 'mcorp tower (blue)', model: 20, recolour: [[HUE.plumLight, HUE.blueLight], [HUE.plumDeep, HUE.blueDeep], swapNeon('pink', 'cyan'), swapNeon('cyan', 'pink')] },
  { id: OBJECT.cableSpan, name: 'cable span', model: 21, lights: [shine('pink', 0.3, 3, [0, 3.4, 0])] },
  { id: OBJECT.pipeStack, name: 'pipe stack', model: 22 },
  { id: OBJECT.kerbBend, name: 'kerb bend', model: 23 },
  { id: OBJECT.wallPlain, name: 'bay wall', model: 40, lights: [shine('cold', 0.4, 3.2, [0, 2.5, 1.0])] },
  { id: OBJECT.wallService, name: 'service wall', model: 41, lights: [shine('cold', 0.4, 3.2, [0, 2.5, 1.0])] },
  { id: OBJECT.wallWindow, name: 'observation wall', model: 42, lights: [shine('cyan', 0.4, 3.2, [0, 2.3, 1.0])] },
  { id: OBJECT.wallNotice, name: 'notice wall', model: 43, lights: [shine('cold', 0.4, 3.2, [0, 2.5, 1.0])] },
  { id: OBJECT.lockers, name: 'specimen lockers', model: 44, lights: [shine('cyan', 0.35, 3, [0, 1.8, 0.9])] },
  { id: OBJECT.bayEdge, name: 'bay edge', model: 45 },
  { id: OBJECT.pillar, name: 'bay pillar', model: 46, lights: [shine('red', 0.35, 2.6, [0.5, 1.8, 0.5])] },
  { id: OBJECT.blastDoor, name: 'blast door', model: 47, lights: [shine('red', 0.5, 4.2, [0, 3.7, 1.8]), shine('cold', 0.35, 3.6, [0, 1.6, 2.2])] },
  { id: OBJECT.vessel, name: 'containment vessel', model: 48, lights: [shine('violet', 1, 6, [0, 1.8, 0]), shine('pink', 0.4, 3.4, [0, 1.0, 1.6])] },
  { id: OBJECT.fieldPylon, name: 'field pylon', model: 49, lights: [shine('violet', 0.3, 2.4, [0, 2.2, 0.6])] },
  { id: OBJECT.monitorDesk, name: 'monitor desk', model: 50, lights: [shine('cyan', 0.45, 2.8, [0, 1.5, 0.6])] },
  { id: OBJECT.serverRack, name: 'server rack', model: 51, lights: [shine('cyan', 0.25, 2, [0, 1.3, 0.8])] },
  { id: OBJECT.wardRing, name: 'ward ring', model: 52 },
  { id: OBJECT.guideArrows, name: 'guide arrows', model: 53 },
  { id: OBJECT.watchCamera, name: 'watch camera', model: 54 },
  { id: OBJECT.quarantineScreen, name: 'quarantine screen', model: 55, lights: [shine('red', 0.25, 2, [0, 1.1, 0.4])] },
  { id: OBJECT.alarmPost, name: 'alarm post', model: 56, lights: [shine('red', 0.45, 3, [0, 1.6, 0], true)] },
  { id: OBJECT.armouryWall, name: 'armoury wall', model: 60, lights: [shine('cold', 0.5, 4.2, [-1.3, 2.2, 1.9]), shine('cold', 0.5, 4.2, [1.3, 2.2, 1.9])] },
  ...DISPLAYS.map(({ kind, label }, index) => ({ id: OBJECT.armouryDisplay + index, name: label.toLowerCase(), model: 61 + index, recolour: formSwaps(weaponLook(kind, DISPLAY_FORMS[index]!)) })),
  ...APPEARANCES.map((appearance): ObjectDefinition => ({ id: characterObject(appearance.id), name: appearance.name, appearance: appearance.id })),
];
