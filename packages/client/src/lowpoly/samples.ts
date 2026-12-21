import { ModelBuilder, type Paint } from './builder.ts';
import { APPEARANCE, APPEARANCES } from './cast.ts';
import { colourOf } from './colour.ts';
import type { ObjectDefinition, SurfaceDefinition } from './config.ts';
import type { ModelData } from './model.ts';
import { shapeCode, shapeForCorners, type TerrainObject, type TerrainSquare } from './terrain.ts';
import type { TextureDefinition } from './textures.ts';

export const TEXTURE = { concrete: 0, asphalt: 1, bricks: 2, planks: 3, plate: 4, grass: 5, soil: 6, gravel: 7, paving: 8, rock: 9, hazard: 10, water: 11, grille: 12 } as const;

const keys = (...hex: string[]): number[] => hex.map((value) => colourOf(value));

export const SAMPLE_TEXTURES: readonly TextureDefinition[] = [
  { id: TEXTURE.concrete, name: 'concrete', pattern: 'concrete', seed: 11, keys: keys('#3d4146', '#8a9096'), tilesPerRepeat: 2 },
  { id: TEXTURE.asphalt, name: 'asphalt', pattern: 'asphalt', seed: 23, keys: keys('#121417', '#44484e'), tilesPerRepeat: 2 },
  { id: TEXTURE.bricks, name: 'bricks', pattern: 'bricks', seed: 5, keys: keys('#3e1c14', '#94462e', '#b4aaa0'), tilesPerRepeat: 1 },
  { id: TEXTURE.planks, name: 'planks', pattern: 'planks', seed: 7, keys: keys('#2e1c10', '#8a5a32', '#c08a58'), tilesPerRepeat: 1 },
  { id: TEXTURE.plate, name: 'plate', pattern: 'plate', seed: 3, keys: keys('#14181c', '#56606a', '#b4bec8'), tilesPerRepeat: 1 },
  { id: TEXTURE.grass, name: 'grass', pattern: 'grass', seed: 17, keys: keys('#1c3418', '#456e28', '#9cb85a'), tilesPerRepeat: 2 },
  { id: TEXTURE.soil, name: 'soil', pattern: 'soil', seed: 29, keys: keys('#24180e', '#5a3c24', '#8c6c4c'), tilesPerRepeat: 2 },
  { id: TEXTURE.gravel, name: 'gravel', pattern: 'gravel', seed: 31, keys: keys('#24221f', '#66605a', '#aaa49c'), tilesPerRepeat: 1 },
  { id: TEXTURE.paving, name: 'paving', pattern: 'paving', seed: 37, keys: keys('#24262a', '#6e7278', '#a0a4aa'), tilesPerRepeat: 1 },
  { id: TEXTURE.rock, name: 'rock', pattern: 'rock', seed: 41, keys: keys('#1e1e1e', '#585654', '#a09c96'), tilesPerRepeat: 3 },
  { id: TEXTURE.hazard, name: 'hazard', pattern: 'hazard', seed: 43, keys: keys('#121212', '#e8b923'), tilesPerRepeat: 1 },
  { id: TEXTURE.water, name: 'water', pattern: 'water', seed: 47, keys: keys('#06202c', '#145266', '#5cb4c8'), tilesPerRepeat: 3, scroll: [10 / 256, 6 / 256] },
  { id: TEXTURE.grille, name: 'grille', pattern: 'grille', seed: 53, keys: keys('#050607', '#7a848e'), tilesPerRepeat: 1 },
];

const C = {
  white: colourOf('#ffffff'),
  steel: colourOf('#2b3138'),
  steelLight: colourOf('#5c6670'),
  steelDark: colourOf('#16191d'),
  concrete: colourOf('#8a8f94'),
  hazard: colourOf('#e8b923'),
  black: colourOf('#101010'),
  amber: colourOf('#ffb347'),
  cyan: colourOf('#38e8ff'),
  magenta: colourOf('#ff3fa4'),
  lime: colourOf('#9dff4a'),
  vendBody: colourOf('#7a1f4a'),
  rust: colourOf('#9a4a2a'),
  glass: colourOf('#7fd8e8'),
  bark: colourOf('#4a3424'),
  leafDark: colourOf('#24481f'),
  leaf: colourOf('#3f7a34'),
  leafLight: colourOf('#6aa84a'),
  red: colourOf('#d23a3a'),
  can: [colourOf('#e04848'), colourOf('#3a8ae0'), colourOf('#f0c040'), colourOf('#48c070')],
} as const;

const paint = (colour: number, extra: Omit<Paint, 'colour'> = {}): Paint => ({ colour, ...extra });
const glow = (colour: number): Paint => ({ colour, glow: true });
const textured = (texture: number, repeat = 1, colour: number = C.white): Paint => ({ colour, texture, repeat });

function streetLamp(): ModelData {
  const b = new ModelBuilder();
  const metal = paint(C.steel);
  b.lathe({ profile: [[0.2, 0], [0.2, 0.1], [0.13, 0.18], [0.08, 0.32], [0.06, 0.5], [0.05, 3.05], [0, 3.12]], sides: 8, paint: metal, creases: [1, 2, 3], turn: Math.PI / 8 });
  b.lathe({ profile: [[0.075, 0.6], [0.075, 0.7]], sides: 8, paint: paint(C.hazard, { flat: true }), turn: Math.PI / 8 });
  b.lathe({ profile: [[0.075, 0.7], [0.075, 0.8]], sides: 8, paint: paint(C.black, { flat: true }), turn: Math.PI / 8 });
  b.lathe({ profile: [[0.075, 0.8], [0.075, 0.9]], sides: 8, paint: paint(C.hazard, { flat: true }), turn: Math.PI / 8 });
  b.box([0, 3.0, -0.04], [0.92, 3.08, 0.04], { top: metal, bottom: metal, north: metal, south: metal, east: metal });
  b.at({ x: 0.04, y: 2.68, roll: Math.atan2(0.34, 0.42) }, () => b.box([0, -0.015, -0.02], [0.54, 0.015, 0.02], { top: metal, bottom: metal, north: metal, south: metal }));
  b.lathe({ x: 0.85, profile: [[0.22, 2.94], [0.2, 3.02], [0.08, 3.14], [0, 3.17]], sides: 8, paint: paint(C.steelDark, { flat: true }), turn: Math.PI / 8 });
  b.lathe({ x: 0.85, profile: [[0, 2.95], [0.21, 2.95]], sides: 8, paint: glow(C.amber), turn: Math.PI / 8 });
  return b.build();
}

function vendingMachine(): ModelData {
  const b = new ModelBuilder();
  const body = textured(TEXTURE.plate, 1, C.vendBody);
  const trim = paint(C.steelDark);
  b.box([-0.45, 0, -0.35], [0.45, 1.9, 0.2], { top: textured(TEXTURE.plate, 1, C.steelLight), north: body, south: paint(C.steelDark), east: body, west: body });
  b.box([-0.45, 0, 0.2], [0.45, 0.55, 0.35], { top: trim, south: body, east: body, west: body });
  b.box([-0.45, 1.6, 0.2], [0.45, 1.9, 0.35], { top: body, bottom: trim, south: trim, east: body, west: body });
  b.box([-0.45, 0.55, 0.2], [-0.4, 1.6, 0.35], { south: body, east: trim, west: body });
  b.box([0.15, 0.55, 0.2], [0.45, 1.6, 0.35], { south: body, west: trim, east: body });
  b.quad([-0.4, 0.55, 0.33], [0.15, 0.55, 0.33], [0.15, 1.6, 0.33], [-0.4, 1.6, 0.33], paint(C.glass, { opacity: 0.3, flat: true }));
  b.quad([-0.4, 1.58, 0.21], [0.15, 1.58, 0.21], [0.15, 1.58, 0.33], [-0.4, 1.58, 0.33], glow(C.white));
  for (const [row, y] of [0.6, 0.86, 1.12, 1.38].entries()) {
    b.box([-0.4, y - 0.02, 0.2], [0.15, y, 0.31], { top: trim, south: trim });
    for (let slot = 0; slot < 4; slot++) {
      const x = -0.36 + slot * 0.13;
      b.lathe({ x, z: 0.26, profile: [[0.035, y], [0.035, y + 0.14], [0, y + 0.15]], sides: 6, paint: paint(C.can[(slot + row) % C.can.length]!, { flat: true }) });
    }
  }
  b.quad([-0.4, 1.66, 0.351], [0.4, 1.66, 0.351], [0.4, 1.84, 0.351], [-0.4, 1.84, 0.351], { ...glow(C.magenta), priority: 1 });
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 2; column++) {
      const x = 0.22 + column * 0.1;
      const y = 1.4 - row * 0.09;
      b.quad([x, y, 0.351], [x + 0.06, y, 0.351], [x + 0.06, y + 0.05, 0.351], [x, y + 0.05, 0.351], { ...glow(row === 0 ? C.amber : C.cyan), priority: 1 });
    }
  }
  b.quad([0.25, 0.9, 0.351], [0.36, 0.9, 0.351], [0.36, 0.96, 0.351], [0.25, 0.96, 0.351], { ...paint(C.black, { flat: true }), priority: 1 });
  b.quad([-0.35, 0.12, 0.351], [0.1, 0.12, 0.351], [0.1, 0.38, 0.351], [-0.35, 0.38, 0.351], { ...textured(TEXTURE.grille, 4, C.steelLight), flat: true, priority: 1 });
  return b.build();
}

function bench(): ModelData {
  const b = new ModelBuilder();
  const wood = textured(TEXTURE.planks, 1);
  const metal = paint(C.steel);
  for (const [z0, z1] of [[-0.2, -0.08], [-0.06, 0.06], [0.08, 0.2]] as const) b.box([-0.8, 0.42, z0], [0.8, 0.46, z1], { ...wood, flat: true });
  b.at({ y: 0.5, z: -0.24, pitch: -0.22 }, () => {
    b.box([-0.8, 0.06, -0.02], [0.8, 0.18, 0.02], { top: wood, bottom: wood, north: wood, south: wood, east: wood, west: wood });
    b.box([-0.8, 0.24, -0.02], [0.8, 0.36, 0.02], { top: wood, bottom: wood, north: wood, south: wood, east: wood, west: wood });
  });
  for (const x of [-0.66, 0.66]) {
    b.box([x - 0.03, 0, -0.2], [x + 0.03, 0.42, -0.15], metal);
    b.box([x - 0.03, 0, 0.15], [x + 0.03, 0.42, 0.2], metal);
    b.box([x - 0.03, 0.38, -0.2], [x + 0.03, 0.42, 0.2], metal);
    b.at({ x, y: 0.42, z: -0.2, pitch: -0.22 }, () => b.box([-0.03, 0, -0.04], [0.03, 0.46, 0], metal));
  }
  return b.build();
}

function crate(): ModelData {
  const b = new ModelBuilder();
  const boards = textured(TEXTURE.planks, 1.25);
  const frame = textured(TEXTURE.planks, 1, colourOf('#8a7a6a'));
  b.box([-0.38, 0, -0.38], [0.38, 0.78, 0.38], boards);
  for (const x of [-0.4, 0.32]) for (const z of [-0.4, 0.32]) b.box([x, 0, z], [x + 0.08, 0.8, z + 0.08], frame);
  for (const y of [0, 0.72]) {
    b.box([-0.32, y, -0.4], [0.32, y + 0.08, -0.34], frame);
    b.box([-0.32, y, 0.34], [0.32, y + 0.08, 0.4], frame);
    b.box([-0.4, y, -0.32], [-0.34, y + 0.08, 0.32], frame);
    b.box([0.34, y, -0.32], [0.4, y + 0.08, 0.32], frame);
  }
  b.quad([-0.18, 0.3, 0.381], [0.18, 0.3, 0.381], [0.18, 0.48, 0.381], [-0.18, 0.48, 0.381], { ...textured(TEXTURE.hazard, 5), flat: true, priority: 1 });
  return b.build();
}

function barrier(): ModelData {
  const b = new ModelBuilder();
  const concrete = textured(TEXTURE.concrete, 2, C.concrete);
  const stripes = textured(TEXTURE.hazard, 2);
  b.extrude({
    profile: [[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.15, 0.3], [0.1, 0.8], [-0.1, 0.8], [-0.15, 0.3], [-0.3, 0.08]],
    from: -0.9,
    to: 0.9,
    paint: [concrete, concrete, concrete, stripes, concrete, stripes, concrete, concrete],
    caps: concrete,
  });
  for (const x of [-0.6, 0.6]) b.quad([x - 0.05, 0.62, 0.118], [x + 0.05, 0.62, 0.118], [x + 0.05, 0.68, 0.112], [x - 0.05, 0.68, 0.112], { ...glow(C.amber), priority: 1 });
  return b.build();
}

function tree(): ModelData {
  const b = new ModelBuilder();
  b.lathe({ profile: [[0.16, 0], [0.12, 0.5], [0.1, 1.1], [0.08, 1.7]], sides: 6, paint: paint(C.bark), jitter: 0.12, seed: 3 });
  const crown = [paint(C.leafDark), paint(C.leaf), paint(C.leaf), paint(C.leafLight), paint(C.leafLight)];
  const blob: readonly (readonly [number, number])[] = [[0, 0], [0.5, 0.15], [0.75, 0.5], [0.7, 0.9], [0.45, 1.2], [0, 1.35]];
  b.at({ y: 1.35 }, () => b.lathe({ profile: blob, sides: 7, paint: crown, jitter: 0.18, seed: 5 }));
  b.at({ x: 0.38, y: 2.0, z: 0.12, scale: 0.72, yaw: 0.6 }, () => b.lathe({ profile: blob, sides: 7, paint: crown, jitter: 0.2, seed: 9 }));
  b.at({ x: -0.28, y: 2.25, z: -0.18, scale: 0.58, yaw: 1.4 }, () => b.lathe({ profile: blob, sides: 6, paint: crown, jitter: 0.2, seed: 13 }));
  return b.build();
}

function bollard(): ModelData {
  const b = new ModelBuilder();
  b.lathe({ profile: [[0.12, 0], [0.12, 0.7], [0.1, 0.78], [0.06, 0.82], [0, 0.84]], sides: 8, paint: paint(C.steel), creases: [1] });
  b.lathe({ profile: [[0.123, 0.58], [0.123, 0.65]], sides: 8, paint: glow(C.cyan) });
  b.lathe({ profile: [[0.123, 0.3], [0.123, 0.42]], sides: 8, paint: paint(C.hazard, { flat: true }) });
  return b.build();
}

function kiosk(): ModelData {
  const b = new ModelBuilder();
  const wood = textured(TEXTURE.planks, 1, colourOf('#d8c0a0'));
  b.box([-1, 0, -0.7], [1, 1, 0.7], { south: wood, east: wood, west: wood, north: wood, top: paint(C.steelDark) });
  b.box([-1.02, 1, -0.72], [1.02, 1.06, 0.86], { top: textured(TEXTURE.plate, 1, C.steelLight), south: paint(C.steelLight), east: paint(C.steelLight), west: paint(C.steelLight), bottom: paint(C.steelDark) });
  b.box([-1, 1.06, -0.7], [1, 2.3, -0.6], { south: textured(TEXTURE.bricks, 1), north: textured(TEXTURE.bricks, 1), east: paint(C.rust), west: paint(C.rust) });
  for (const x of [-1, 0.92]) b.box([x, 1.06, 0.62], [x + 0.08, 2.3, 0.7], paint(C.steel));
  b.box([-0.82, 2.04, 0.6], [0.82, 2.3, 0.66], { south: paint(C.steelDark), bottom: paint(C.steelDark) });
  b.quad([-0.78, 2.07, 0.661], [0.78, 2.07, 0.661], [0.78, 2.27, 0.661], [-0.78, 2.27, 0.661], { ...glow(C.amber), priority: 1 });
  b.gable({ min: [-1.15, 2.3, -0.85], max: [1.15, 2.78, 0.95], roof: textured(TEXTURE.plate, 2, C.rust), ends: textured(TEXTURE.planks, 1) });
  for (const x of [-0.7, 0.7]) b.lathe({ x, z: 0.66, profile: [[0, 1.62], [0.08, 1.66], [0.1, 1.76], [0.08, 1.86], [0, 1.89]], sides: 6, paint: glow(C.red) });
  for (const x of [-0.5, 0.5]) {
    b.lathe({ x, z: 1.05, profile: [[0.03, 0], [0.03, 0.55]], sides: 5, paint: paint(C.steel) });
    b.lathe({ x, z: 1.05, profile: [[0.15, 0.55], [0.15, 0.6], [0, 0.62]], sides: 8, paint: paint(C.red, { flat: true }) });
  }
  return b.build();
}

function canister(): ModelData {
  const b = new ModelBuilder();
  const plate = textured(TEXTURE.plate, 2, C.steelLight);
  b.lathe({ profile: [[0.55, 0], [0.55, 0.15], [0.45, 0.22], [0.45, 0.3]], sides: 12, paint: plate, creases: [1, 2] });
  b.lathe({ profile: [[0.38, 0.3], [0.38, 1.7]], sides: 12, paint: paint(C.glass, { opacity: 0.35 }) });
  b.lathe({ profile: [[0, 0.5], [0.12, 0.6], [0.16, 1.0], [0.12, 1.4], [0, 1.5]], sides: 8, paint: glow(C.lime) });
  b.lathe({ profile: [[0.45, 1.7], [0.45, 1.78], [0.55, 1.85], [0.55, 1.95], [0.3, 2.05], [0, 2.08]], sides: 12, paint: plate, creases: [1, 2, 3, 4] });
  for (let strut = 0; strut < 3; strut++) b.at({ yaw: (strut / 3) * Math.PI * 2 }, () => b.box([0.38, 0.3, -0.03], [0.46, 1.7, 0.03], paint(C.steel)));
  b.lathe({ profile: [[0.552, 0.03], [0.552, 0.12]], sides: 12, paint: paint(C.hazard, { flat: true }) });
  return b.build();
}

function bin(): ModelData {
  const b = new ModelBuilder();
  b.lathe({ profile: [[0.22, 0], [0.25, 0.7], [0.27, 0.72]], sides: 10, paint: textured(TEXTURE.plate, 3, colourOf('#3a6a4a')), creases: [2] });
  b.lathe({ profile: [[0.28, 0.72], [0.28, 0.78], [0.16, 0.84], [0, 0.86]], sides: 10, paint: paint(C.steelDark), creases: [1] });
  return b.build();
}

export interface SampleModel {
  readonly id: number;
  readonly name: string;
  readonly build: () => ModelData;
}

export const SAMPLE_MODELS: readonly SampleModel[] = [
  { id: 0, name: 'street_lamp', build: streetLamp },
  { id: 1, name: 'vending_machine', build: vendingMachine },
  { id: 2, name: 'bench', build: bench },
  { id: 3, name: 'crate', build: crate },
  { id: 4, name: 'barrier', build: barrier },
  { id: 5, name: 'tree', build: tree },
  { id: 6, name: 'bollard', build: bollard },
  { id: 7, name: 'kiosk', build: kiosk },
  { id: 8, name: 'canister', build: canister },
  { id: 9, name: 'bin', build: bin },
];

export const SAMPLE_GROUNDS: readonly SurfaceDefinition[] = [
  { id: 0, name: 'grass', colour: colourOf('#f4fff0'), texture: TEXTURE.grass },
  { id: 1, name: 'soil', colour: colourOf('#ffffff'), texture: TEXTURE.soil },
  { id: 2, name: 'gravel', colour: colourOf('#f0f0ff'), texture: TEXTURE.gravel },
  { id: 3, name: 'rock', colour: colourOf('#ffffff'), texture: TEXTURE.rock },
];

export const OVERLAY = { road: 0, paving: 1, water: 2, hazard: 3 } as const;

export const SAMPLE_OVERLAYS: readonly SurfaceDefinition[] = [
  { id: OVERLAY.road, name: 'road', colour: C.white, texture: TEXTURE.asphalt },
  { id: OVERLAY.paving, name: 'paving', colour: C.white, texture: TEXTURE.paving },
  { id: OVERLAY.water, name: 'water', colour: C.white, texture: TEXTURE.water },
  { id: OVERLAY.hazard, name: 'hazard pad', colour: C.white, texture: TEXTURE.hazard },
];

const hex = (value: string): number => Number.parseInt(value.slice(1), 16);

export const OBJECT = {
  lampAmber: 0,
  lampCyan: 1,
  vending: 2,
  vendingLime: 3,
  vendingAmber: 4,
  bench: 5,
  crate: 6,
  barrier: 7,
  tree: 8,
  bollard: 9,
  kiosk: 10,
  canister: 11,
  bin: 12,
} as const;

export const CHARACTER_OBJECT_BASE = 20;
export const characterObject = (appearance: number): number => CHARACTER_OBJECT_BASE + appearance;

export const SAMPLE_OBJECTS: readonly ObjectDefinition[] = [
  { id: OBJECT.lampAmber, name: 'street lamp', model: 0, light: { colour: hex('#ffb35a'), intensity: 0.9, radius: 5, offset: [0.85, 2.8, 0] } },
  { id: OBJECT.lampCyan, name: 'street lamp (cyan)', model: 0, recolour: [[C.amber, C.cyan]], light: { colour: hex('#4fe3ff'), intensity: 0.9, radius: 5, offset: [0.85, 2.8, 0] } },
  { id: OBJECT.vending, name: 'vending machine', model: 1, light: { colour: hex('#ff4fa8'), intensity: 0.45, radius: 2.5, offset: [0, 1.7, 0.6] } },
  { id: OBJECT.vendingLime, name: 'vending machine (lime)', model: 1, recolour: [[C.vendBody, colourOf('#2f6a1f')], [C.magenta, C.lime]], light: { colour: hex('#9dff4a'), intensity: 0.45, radius: 2.5, offset: [0, 1.7, 0.6] } },
  { id: OBJECT.vendingAmber, name: 'vending machine (amber)', model: 1, recolour: [[C.vendBody, colourOf('#8a5a12')], [C.magenta, C.amber]], light: { colour: hex('#ffb347'), intensity: 0.45, radius: 2.5, offset: [0, 1.7, 0.6] } },
  { id: OBJECT.bench, name: 'bench', model: 2 },
  { id: OBJECT.crate, name: 'crate', model: 3 },
  { id: OBJECT.barrier, name: 'barrier', model: 4 },
  { id: OBJECT.tree, name: 'tree', model: 5, scale: 1.25 },
  { id: OBJECT.bollard, name: 'bollard', model: 6, light: { colour: hex('#4fe3ff'), intensity: 0.25, radius: 1.6, offset: [0, 0.62, 0] } },
  { id: OBJECT.kiosk, name: 'noodle kiosk', model: 7, light: { colour: hex('#ffc070'), intensity: 0.75, radius: 4, offset: [0, 1.9, 1.0], flicker: true } },
  { id: OBJECT.canister, name: 'containment canister', model: 8, light: { colour: hex('#9dff4a'), intensity: 0.8, radius: 3.5, offset: [0, 1.0, 0] } },
  { id: OBJECT.bin, name: 'bin', model: 9 },
  ...APPEARANCES.map((appearance): ObjectDefinition => ({ id: characterObject(appearance.id), name: appearance.name, appearance: appearance.id })),
];

const fract = (value: number): number => value - Math.floor(value);
const smoothstep = (edge0: number, edge1: number, value: number): number => {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

function valueNoise(x: number, z: number, seed: number): number {
  const hash = (ix: number, iz: number) => fract(Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453);
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const top = hash(ix, iz) * (1 - sx) + hash(ix + 1, iz) * sx;
  const bottom = hash(ix, iz + 1) * (1 - sx) + hash(ix + 1, iz + 1) * sx;
  return top * (1 - sz) + bottom * sz;
}

function segmentDistance(x: number, z: number, path: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let index = 0; index + 1 < path.length; index++) {
    const [ax, az] = path[index]!;
    const [bx, bz] = path[index + 1]!;
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

const roundedBox = (x: number, z: number, cx: number, cz: number, hx: number, hz: number, radius: number): number => {
  const qx = Math.abs(x - cx) - hx + radius;
  const qz = Math.abs(z - cz) - hz + radius;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - radius;
};

type Region = (x: number, z: number) => number;

function autotile(square: { size: number; overlay: Uint8Array; shape: Uint8Array }, region: Region, overlay: number, cut: 'chamfer' | 'diagonal'): void {
  for (let z = 0; z < square.size; z++) {
    for (let x = 0; x < square.size; x++) {
      const mask = (region(x, z) < 0 ? 1 : 0) | (region(x + 1, z) < 0 ? 2 : 0) | (region(x + 1, z + 1) < 0 ? 4 : 0) | (region(x, z + 1) < 0 ? 8 : 0);
      const fit = shapeForCorners(mask, cut);
      if (!fit) continue;
      square.overlay[z * square.size + x] = overlay + 1;
      square.shape[z * square.size + x] = shapeCode(fit.shape, fit.rotation);
    }
  }
}

const ROAD: readonly (readonly [number, number])[] = [[-2, 20.5], [19, 20.5], [30, 31.5], [35, 36.5]];
const ROAD_HALF_WIDTH = 1.6;
const POOL = { x: 25, z: 9, radius: 3.4 } as const;
const PLAZA = { x: 13, z: 11.5, hx: 5.6, hz: 4.6, radius: 1.6 } as const;
const PAD = { x: 12, z: 11, tiles: 3 } as const;
const HILL = { x: 4, z: 28, height: 2.8, spread: 4.2 } as const;

export const WALKER = { centre: [PAD.x + PAD.tiles / 2, PAD.z + PAD.tiles / 2] as const, radius: 2.4, speed: 1.15 } as const;
const WALKER_START = [WALKER.centre[0] + WALKER.radius, WALKER.centre[1]] as const;

const at = (x: number, z: number, id: number, turns = 0): TerrainObject => ({ id, x: Math.round(x * 128), z: Math.round(z * 128), facing: Math.round((((turns % 1) + 1) % 1) * 256) % 256 });

export function sampleTerrain(): TerrainSquare {
  const size = 32;
  const span = size + 1;
  const heights = new Int16Array(span * span);
  const ground = new Uint8Array(size * size);
  const overlay = new Uint8Array(size * size);
  const shape = new Uint8Array(size * size);
  const road: Region = (x, z) => segmentDistance(x, z, ROAD) - ROAD_HALF_WIDTH;
  const pool: Region = (x, z) => Math.hypot(x - POOL.x, z - POOL.z) - POOL.radius;
  const plaza: Region = (x, z) => roundedBox(x, z, PLAZA.x, PLAZA.z, PLAZA.hx, PLAZA.hz, PLAZA.radius);
  const natural = (x: number, z: number): number => {
    const hill = HILL.height * Math.exp(-((x - HILL.x) ** 2 + (z - HILL.z) ** 2) / (2 * HILL.spread ** 2));
    const rolling = (valueNoise(x / 6, z / 6, 1) - 0.5) * 0.7 + (valueNoise(x / 2.5, z / 2.5, 2) - 0.5) * 0.18;
    return hill + rolling + 0.25;
  };
  for (let z = 0; z < span; z++) {
    for (let x = 0; x < span; x++) {
      let height = natural(x, z);
      height *= smoothstep(1.0, 3.5, road(x, z));
      height *= smoothstep(0.8, 3.0, plaza(x, z));
      const inPool = pool(x, z);
      if (inPool < 0) height = -0.45;
      else height = height * smoothstep(0, 2.2, inPool) - 0.45 * (1 - smoothstep(0, 1.2, inPool));
      if (road(x, z) < 0) height += 0.02;
      if (plaza(x, z) < 0) height = 0.06;
      heights[z * span + x] = Math.round(height * 128);
    }
  }
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const cx = x + 0.5;
      const cz = z + 0.5;
      const height = heights[z * span + x]! / 128;
      const patch = valueNoise(cx / 4, cz / 4, 7);
      const id = height > 1.7 || (height > 1.1 && patch > 0.55) ? 3 : road(cx, cz) < 1.0 || Math.abs(plaza(cx, cz)) < 0.7 ? 2 : patch > 0.64 || pool(cx, cz) < 1.4 ? 1 : 0;
      ground[z * size + x] = id;
    }
  }
  const square = { size, overlay, shape };
  autotile(square, plaza, OVERLAY.paving, 'chamfer');
  for (let z = PAD.z; z < PAD.z + PAD.tiles; z++) {
    for (let x = PAD.x; x < PAD.x + PAD.tiles; x++) {
      overlay[z * size + x] = OVERLAY.hazard + 1;
      shape[z * size + x] = shapeCode('full', 0);
    }
  }
  autotile(square, road, OVERLAY.road, 'diagonal');
  autotile(square, pool, OVERLAY.water, 'chamfer');
  const objects: TerrainObject[] = [
    at(4, 17.9, OBJECT.lampAmber, -0.25),
    at(11, 17.9, OBJECT.lampAmber, -0.25),
    at(18, 17.9, OBJECT.lampCyan, -0.25),
    at(26.2, 24, OBJECT.lampCyan, -0.375),
    at(9.2, 7.6, OBJECT.vending),
    at(10.3, 7.6, OBJECT.vendingLime),
    at(11.4, 7.6, OBJECT.vendingAmber),
    at(17.4, 11.2, OBJECT.kiosk, -0.25),
    at(PAD.x + PAD.tiles / 2, PAD.z + PAD.tiles / 2, OBJECT.canister),
    at(9.6, 15.3, OBJECT.bollard),
    at(12, 15.6, OBJECT.bollard),
    at(14.4, 15.6, OBJECT.bollard),
    at(16.8, 15.3, OBJECT.bollard),
    at(8.4, 10.2, OBJECT.bench, 0.25),
    at(8.4, 12.8, OBJECT.bench, 0.25),
    at(19.0, 9.3, OBJECT.crate, 0.03),
    at(19.1, 8.3, OBJECT.crate, -0.06),
    at(14, 23.4, OBJECT.barrier),
    at(15.9, 23.4, OBJECT.barrier),
    at(17.8, 23.4, OBJECT.barrier),
    at(3, 24.5, OBJECT.tree),
    at(6.5, 29.5, OBJECT.tree, 0.3),
    at(2.2, 30.4, OBJECT.tree, 0.6),
    at(28.6, 4.2, OBJECT.tree, 0.1),
    at(21.4, 3.6, OBJECT.tree, 0.8),
    at(2.4, 9.5, OBJECT.tree, 0.45),
    at(29.8, 14.4, OBJECT.tree, 0.2),
    at(22.2, 14.2, OBJECT.tree, 0.7),
    at(7.6, 14.6, OBJECT.bin),
    at(18.4, 14.2, OBJECT.bin),
    at(WALKER_START[0], WALKER_START[1], characterObject(APPEARANCE.courier)),
    at(11.6, 14.8, characterObject(APPEARANCE.medic), 0.1),
    at(16.2, 14.3, characterObject(APPEARANCE.skirmisherFerro), 0.62),
    at(10.4, 8.9, characterObject(APPEARANCE.fixer), 0.5),
    at(15.9, 9.4, characterObject(APPEARANCE.bulwarkPlasteel), 0.895),
    at(9.7, 11.5, characterObject(APPEARANCE.adeptDuralloy), 0.75),
  ];
  return { size, heights, ground, overlay, shape, objects };
}

export const LINEUP: readonly (readonly [number, number, number])[] = [
  [OBJECT.lampAmber, 1.4, 10.2],
  [OBJECT.vending, 3.3, 10.2],
  [OBJECT.vendingLime, 4.8, 10.2],
  [OBJECT.kiosk, 7.2, 10.2],
  [OBJECT.canister, 9.8, 10.2],
  [OBJECT.tree, 12.0, 10.2],
  [OBJECT.lampCyan, 13.8, 10.2],
  [OBJECT.bench, 2.0, 13.4],
  [OBJECT.crate, 3.9, 13.4],
  [OBJECT.barrier, 5.8, 13.4],
  [OBJECT.bollard, 7.4, 13.4],
  [OBJECT.bin, 8.6, 13.4],
  [characterObject(APPEARANCE.courier), 10.0, 13.4],
  [characterObject(APPEARANCE.medic), 11.4, 13.4],
  [characterObject(APPEARANCE.bulwarkPlasteel), 12.8, 13.4],
];

export function lineupTerrain(): TerrainSquare {
  const size = 20;
  const span = size + 1;
  const heights = new Int16Array(span * span).fill(8);
  const ground = new Uint8Array(size * size);
  const overlay = new Uint8Array(size * size);
  const shape = new Uint8Array(size * size);
  autotile({ size, overlay, shape }, (x, z) => roundedBox(x, z, 8, 12, 7.6, 3.4, 1), OVERLAY.paving, 'chamfer');
  const objects = LINEUP.map(([id, x, z]) => at(x, z, id));
  return { size, heights, ground, overlay, shape, objects };
}

export const CHARACTER_ROW = { z: 24, spacing: 1.05, start: 15.275, centre: 20 } as const;

export function characterTerrain(): TerrainSquare {
  const size = 40;
  const span = size + 1;
  const heights = new Int16Array(span * span).fill(8);
  const ground = new Uint8Array(size * size).fill(2);
  const overlay = new Uint8Array(size * size);
  const shape = new Uint8Array(size * size);
  autotile({ size, overlay, shape }, (x, z) => roundedBox(x, z, CHARACTER_ROW.centre, CHARACTER_ROW.z, 9, 5, 1), OVERLAY.paving, 'chamfer');
  const objects = APPEARANCES.map((appearance, index) => at(CHARACTER_ROW.start + index * CHARACTER_ROW.spacing, CHARACTER_ROW.z, characterObject(appearance.id)));
  return { size, heights, ground, overlay, shape, objects };
}
