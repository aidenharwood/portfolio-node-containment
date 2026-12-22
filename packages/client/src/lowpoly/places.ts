import { DISPLAYS } from './armoury.ts';
import { APPEARANCE, APPEARANCES } from './cast.ts';
import { characterObject, GROUND, OBJECT, OVERLAY } from './samples.ts';
import { shapeCode, shapeForCorners, type TerrainObject, type TerrainSquare } from './terrain.ts';
import { UNITS_PER_TILE } from './model.ts';

const fract = (value: number): number => value - Math.floor(value);

function valueNoise(x: number, z: number, seed: number): number {
  const hash = (ix: number, iz: number) => fract(Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453);
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const ease = (value: number): number => value * value * (3 - 2 * value);
  const [sx, sz] = [ease(x - ix), ease(z - iz)];
  const top = hash(ix, iz) * (1 - sx) + hash(ix + 1, iz) * sx;
  const bottom = hash(ix, iz + 1) * (1 - sx) + hash(ix + 1, iz + 1) * sx;
  return top * (1 - sz) + bottom * sz;
}

function segmentDistance(x: number, z: number, path: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let index = 0; index + 1 < path.length; index++) {
    const [ax, az] = path[index]!;
    const [bx, bz] = path[index + 1]!;
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

type Region = (x: number, z: number) => number;

const at = (x: number, z: number, id: number, turns = 0): TerrainObject => ({ id, x: Math.round(x * UNITS_PER_TILE), z: Math.round(z * UNITS_PER_TILE), facing: Math.round((((turns % 1) + 1) % 1) * 256) % 256 });

interface Ground {
  readonly size: number;
  readonly heights: Int16Array;
  readonly ground: Uint8Array;
  readonly overlay: Uint8Array;
  readonly shape: Uint8Array;
}

function blank(size: number, height: Region = () => 0, ground: Region = () => GROUND.slab): Ground {
  const span = size + 1;
  return {
    size,
    heights: Int16Array.from({ length: span * span }, (_, index) => Math.round(height(index % span, Math.floor(index / span)) * UNITS_PER_TILE)),
    ground: Uint8Array.from({ length: size * size }, (_, index) => ground((index % size) + 0.5, Math.floor(index / size) + 0.5)),
    overlay: new Uint8Array(size * size),
    shape: new Uint8Array(size * size),
  };
}

function lay(square: Ground, region: Region, overlay: number, cut: 'chamfer' | 'diagonal' = 'diagonal'): void {
  for (let z = 0; z < square.size; z++) {
    for (let x = 0; x < square.size; x++) {
      const mask = [[0, 0], [1, 0], [1, 1], [0, 1]].reduce((bits, [dx, dz], corner) => bits | (region(x + dx!, z + dz!) < 1e-6 ? 1 << corner : 0), 0);
      const fit = shapeForCorners(mask, cut);
      if (!fit) continue;
      square.overlay[z * square.size + x] = overlay + 1;
      square.shape[z * square.size + x] = shapeCode(fit.shape, fit.rotation);
    }
  }
}

function pave(square: Ground, [x0, z0, x1, z1]: readonly [number, number, number, number], overlay: number): void {
  for (let z = z0; z < z1; z++) {
    for (let x = x0; x < x1; x++) {
      square.overlay[z * square.size + x] = overlay + 1;
      square.shape[z * square.size + x] = shapeCode('full', 0);
    }
  }
}

const ROAD: readonly (readonly [number, number])[] = [[34, 13.5], [14, 13.5], [11, 16.5], [11, 34]];
const ROAD_HALF_WIDTH = 2;
const CANAL = { x: 17, z: 20, depth: 1 } as const;

export const STREET_ROOFS: readonly (readonly [x0: number, z0: number, x1: number, z1: number])[] = [
  [13, 3.6, 18.2, 7.4],
  [19.8, 5.2, 23.4, 7],
  [3.8, 7, 6.6, 11.4],
  [22.5, 0.7, 26.9, 5.1],
  [6.4, 1, 10.8, 5.4],
  [3, 15, 6.2, 20.2],
];

export const PATROL = { from: [24.5, 9.4], to: [13.4, 9.4], speed: 1.15 } as const;

export function streetTerrain(): TerrainSquare {
  const road: Region = (x, z) => segmentDistance(x, z, ROAD) - ROAD_HALF_WIDTH;
  const canal: Region = (x, z) => Math.max(CANAL.x - x, CANAL.z - z);
  const square = blank(
    32,
    (x, z) => (canal(x, z) < -0.5 ? -CANAL.depth : 0),
    (x, z) => (valueNoise(x / 3, z / 3, 7) > 0.56 && canal(x, z) > 0 ? GROUND.rubble : GROUND.slab),
  );
  pave(square, [6, 6, 32, 14], OVERLAY.pavers);
  pave(square, [6, 14, 11, 32], OVERLAY.pavers);
  pave(square, [12, 15, 32, 18], OVERLAY.pavers);
  lay(square, road, OVERLAY.road);
  lay(square, (x, z) => canal(x, z) + 1, OVERLAY.water);
  const kerbs = [
    ...[15, 17, 19, 21, 23, 25, 27, 29, 31].map((x) => at(x, 11.5, OBJECT.kerb)),
    ...[15.83, 17.83, 19.83, 21.83, 23.83, 25.83, 27.83, 29.83].map((x) => at(x, 15.5, OBJECT.kerb, 0.5)),
    ...[17.6, 19.6, 21.6, 23.6, 25.6, 27.6].map((z) => at(9, z, OBJECT.kerb, 0.25)),
    ...[18.33, 20.33, 22.33, 24.33, 26.33].map((z) => at(13, z, OBJECT.kerb, 0.75)),
    at(13.1, 11.78, OBJECT.kerb, 0.07),
    at(11.6, 13.0, OBJECT.kerb, 0.125),
    at(10.3, 14.3, OBJECT.kerb, 0.125),
    at(9.24, 15.8, OBJECT.kerb, 0.19),
    at(13.91, 16.41, OBJECT.kerbBend, 0.625),
  ];
  const dashes = [
    ...[16.2, 23.4, 25.8, 28.2, 30.6].map((x) => at(x, 13.5, OBJECT.laneDash)),
    ...[18.8, 21.2, 23.6, 26].map((z) => at(11, z, OBJECT.laneDash, 0.25)),
    at(13.4, 14.1, OBJECT.laneDash, 0.125),
  ];
  const rails = [18, 20, 22, 24, 26, 28, 30].map((x) => at(x, 19.9, OBJECT.railing)).concat([21, 23, 25, 27].map((z) => at(16.9, z, OBJECT.railing, 0.25)));
  return {
    ...square,
    objects: [
      ...kerbs,
      ...dashes,
      ...rails,
      at(19.8, 13.5, OBJECT.crossing, 0.25),
      at(15.6, 5.2, OBJECT.podBlock),
      at(21.7, 6.1, OBJECT.eelCounter),
      at(5.2, 9.2, OBJECT.clinic, 0.25),
      at(24.8, 2.9, OBJECT.tower),
      at(8.6, 3.2, OBJECT.towerBlue),
      at(4.6, 17.6, OBJECT.podBlock, 0.25),
      at(21.6, 6.4, OBJECT.cableSpan),
      at(10.2, 7.6, OBJECT.cableSpan, 0.06),
      at(18.6, 10.8, OBJECT.lamp, -0.25),
      at(25.2, 10.8, OBJECT.lampPink, -0.25),
      at(8.3, 18.4, OBJECT.lampPink),
      at(8.2, 6.0, OBJECT.vending),
      at(9.5, 6.0, OBJECT.vendingCyan),
      at(11.8, 8.7, OBJECT.scanner, 0.06),
      at(21.8, 10.5, OBJECT.transitBoard),
      at(23.6, 10.4, OBJECT.bench),
      at(15.0, 10.4, OBJECT.bike, 0.2),
      at(16.6, 10.3, OBJECT.bikeBlue, 0.21),
      at(19.0, 5.6, OBJECT.pipeStack, 0.25),
      at(24.6, 6.7, OBJECT.caseStack, -0.05),
      at(18.95, 7.6, OBJECT.recycler),
      at(14.2, 18.6, OBJECT.drum),
      at(15.0, 18.9, OBJECT.drum, 0.3),
      at(14.5, 19.4, OBJECT.drum, 0.6),
      at(28.0, 12.6, OBJECT.barrier, 0.25),
      at(28.0, 14.6, OBJECT.barrier, 0.25),
      at(16.4, 18.2, OBJECT.barrier, 0.03),
      at(17.4, 8.6, OBJECT.grate),
      at(13.4, 10.8, OBJECT.grate, 0.02),
      at(24.0, 14.9, OBJECT.grate),
      at(12.4, 11.3, OBJECT.bollard),
      at(10.7, 12.9, OBJECT.bollard),
      at(PATROL.from[0], PATROL.from[1], characterObject(APPEARANCE.courier), -0.25),
      at(12.1, 9.95, characterObject(APPEARANCE.guard), 0.52),
      at(7.6, 11.2, characterObject(APPEARANCE.medic), 0.14),
      at(17.1, 16.5, characterObject(APPEARANCE.fixer), 0.2),
      at(18.7, 16.2, characterObject(APPEARANCE.skirmisherFerro), 0.02),
      at(26.9, 11.0, characterObject(APPEARANCE.bulwarkPlasteel), 0.0),
      at(9.2, 9.6, characterObject(APPEARANCE.adeptScrap), 0.72),
    ],
  };
}

const BAY = { x0: 4, z0: 4, x1: 20, z1: 17, door: 13 } as const;
const VESSEL = { x: 10.6, z: 10.8 } as const;

export function bayTerrain(): TerrainSquare {
  const square = blank(24, undefined, () => GROUND.dark);
  pave(square, [BAY.x0, BAY.z0, BAY.x1, BAY.z1], OVERLAY.tiles);
  pave(square, [BAY.x0, 14, BAY.x1, 16], OVERLAY.grating);
  pave(square, [BAY.door - 2, BAY.z0, BAY.door + 2, BAY.z0 + 4], OVERLAY.tread);
  pave(square, [BAY.door - 2, BAY.z0, BAY.door + 2, BAY.z0 + 1], OVERLAY.stripes);
  const west = [OBJECT.wallService, OBJECT.wallWindow, OBJECT.lockers, OBJECT.wallNotice, OBJECT.wallService, OBJECT.wallPlain];
  return {
    ...square,
    objects: [
      ...([[5, OBJECT.wallPlain], [7, OBJECT.wallService], [9, OBJECT.lockers], [17, OBJECT.wallPlain], [19, OBJECT.wallService]] as const).map(([x, id]) => at(x, BAY.z0, id)),
      ...west.map((id, index) => at(BAY.x0, 5 + index * 2, id, 0.25)),
      at(BAY.x0, 16.6, OBJECT.pillar),
      at(BAY.door, BAY.z0, OBJECT.blastDoor),
      ...[10.2, 15.8].map((x) => at(x, BAY.z0 + 0.1, OBJECT.pillar)),
      at(BAY.x0 + 0.1, BAY.z0 + 0.1, OBJECT.pillar),
      ...Array.from({ length: 8 }, (_, index) => at(5 + index * 2, BAY.z1, OBJECT.bayEdge)),
      ...Array.from({ length: 6 }, (_, index) => at(BAY.x1, 5 + index * 2, OBJECT.bayEdge, 0.25)),
      at(VESSEL.x, VESSEL.z, OBJECT.wardRing),
      at(VESSEL.x, VESSEL.z, OBJECT.vessel),
      ...[0.125, 0.375, 0.625, 0.875].map((turn) => at(VESSEL.x - Math.sin(turn * Math.PI * 2) * 2.3, VESSEL.z - Math.cos(turn * Math.PI * 2) * 2.3, OBJECT.fieldPylon, turn)),
      at(BAY.door, 6.5, OBJECT.guideArrows),
      at(6.0, 12.4, OBJECT.monitorDesk, 0.2),
      ...[17, 18, 19].map((x) => at(x, 5.0, OBJECT.serverRack)),
      at(5.1, 5.5, OBJECT.caseStack, 0.25),
      at(18.2, 12.4, OBJECT.drum),
      at(18.9, 12.9, OBJECT.drum, 0.4),
      at(18.2, 13.3, OBJECT.drum, 0.7),
      at(17.6, 8.8, OBJECT.quarantineScreen, 0.1),
      at(15.9, 5.4, OBJECT.alarmPost),
      at(BAY.x0 + 0.1, 8.0, OBJECT.watchCamera, 0.25),
      at(7.3, 13.4, characterObject(APPEARANCE.adeptDuralloy), 0.6),
      at(15.3, 6.4, characterObject(APPEARANCE.bulwarkSinter), 0.04),
      at(10.9, 6.2, characterObject(APPEARANCE.bulwarkPlasteel), 0.0),
      at(14.9, 12.4, characterObject(APPEARANCE.medic), 0.64),
      at(16.4, 10.4, characterObject(APPEARANCE.skirmisherVault), 0.74),
    ],
  };
}

const BACK_ROW = 8.4;
const FRONT_ROW = 13.6;

export const LINEUP: readonly (readonly [number, number, number])[] = [
  [OBJECT.lamp, 1.4, BACK_ROW],
  [OBJECT.vending, 3.6, BACK_ROW],
  [OBJECT.scanner, 5.8, BACK_ROW],
  [OBJECT.transitBoard, 8.2, BACK_ROW],
  [OBJECT.eelCounter, 11.6, BACK_ROW - 0.4],
  [OBJECT.pipeStack, 15.4, BACK_ROW],
  [OBJECT.bike, 1.9, FRONT_ROW],
  [OBJECT.bench, 4.1, FRONT_ROW],
  [OBJECT.barrier, 6.4, FRONT_ROW],
  [OBJECT.caseStack, 8.8, FRONT_ROW],
  [OBJECT.drum, 10.7, FRONT_ROW],
  [OBJECT.recycler, 12.0, FRONT_ROW],
  [OBJECT.bollard, 13.2, FRONT_ROW],
  [OBJECT.railing, 14.9, FRONT_ROW],
];

export function lineupTerrain(): TerrainSquare {
  const square = blank(20);
  pave(square, [0, 6, 17, 16], OVERLAY.pavers);
  return { ...square, objects: LINEUP.map(([id, x, z]) => at(x, z, id)) };
}

export const ARMOURY = { x: 8, z: 5 } as const;

export function armouryTerrain(): TerrainSquare {
  const square = blank(16, undefined, () => GROUND.dark);
  pave(square, [4, 4, 12, 10], OVERLAY.tiles);
  return { ...square, objects: [at(ARMOURY.x, ARMOURY.z, OBJECT.armouryWall), ...DISPLAYS.map(({ x }, index) => at(ARMOURY.x + x, ARMOURY.z + 0.18, OBJECT.armouryDisplay + index))] };
}

export const CHARACTER_ROW = { z: 24, spacing: 1.05, start: 15.275, centre: 20 } as const;

export function characterTerrain(): TerrainSquare {
  const square = blank(40);
  pave(square, [11, 19, 29, 29], OVERLAY.tiles);
  return { ...square, objects: APPEARANCES.map((appearance, index) => at(CHARACTER_ROW.start + index * CHARACTER_ROW.spacing, CHARACTER_ROW.z, characterObject(appearance.id))) };
}
