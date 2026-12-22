import type { TileLayout } from '@containment/shared';
import { Color, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type Object3D } from 'three';
import { arcology, cargoLaunch, channelBuoy, coolingTower, dockCrane, freightStack, SHORE_BAY, shoreQuay, tankFarm } from '../../lowpoly/harbour.ts';
import { receiveAir } from '../sky/air.ts';
import { layeredObject, SURFACE_MATERIALS } from '../surface/materials.ts';
import { BatchSheet, type Turn } from './batchSheet.ts';
import { OPEN_WATER_REACH, STILLWATER_WATER } from './liquidSurface.ts';
import { OBJECT_MATERIALS } from './objectMaterials.ts';
import { stampOf, type Stamp } from './stamps.ts';

const WATER = STILLWATER_WATER.level;
const BED = { colour: 0x10182a, depth: 0.12 } as const;
const LANE = 7;
const SPEED = 2.7;
const MARKERS = { every: 12, from: 4, near: 3, far: 11 } as const;
const SHORE = { near: 36, far: 56, overhang: 4 } as const;
const SHORE_HAZE = 0.44;
const QUARTER = Math.PI / 2;

function hazy(material: MeshLambertMaterial, share: number): MeshLambertMaterial {
  material.onBeforeCompile = (shader) => receiveAir(shader, share);
  material.customProgramCacheKey = () => `harbour-air-${share}`;
  return material;
}

export const SHORE_MATERIALS = { solid: hazy(new MeshLambertMaterial({ vertexColors: true }), SHORE_HAZE), emissive: SURFACE_MATERIALS.emissive } as const;

const LAUNCHES: readonly Stamp[] = [
  stampOf('harbour launch cyan', cargoLaunch('cyan', ['rust', 'hazardDeep'])),
  stampOf('harbour launch amber', cargoLaunch('amber', ['teal', 'plum'])),
  stampOf('harbour launch pink', cargoLaunch('pink', ['navy', 'rust'])),
  stampOf('harbour launch green', cargoLaunch('green', ['plum', 'teal'])),
];

const YARDS: readonly (() => Stamp)[] = [
  () => stampOf('shore freight 1', freightStack(1)),
  () => stampOf('shore crane', dockCrane),
  () => stampOf('shore tanks', tankFarm),
  () => stampOf('shore freight 2', freightStack(2)),
  () => stampOf('shore cooling', coolingTower),
  () => stampOf('shore freight 3', freightStack(3)),
  () => stampOf('shore crane', dockCrane),
];
const TOWERS = 7;

interface Shoreline {
  readonly corner: readonly [x: number, z: number];
  readonly length: number;
  readonly turn: Turn;
}

type Place = (stamp: Stamp, along: number, out: number, facingCity?: boolean) => void;

function placer(sheet: BatchSheet, { corner: [cx, cz], turn }: Shoreline): Place {
  const [cosine, sine] = [[1, 0, -1, 0][turn]!, [0, 1, 0, -1][turn]!];
  return (stamp, along, out, facingCity = false) =>
    sheet.stamp(stamp, { x: cx + along * cosine + out * sine, y: WATER, z: cz - along * sine + out * cosine, turn: ((turn + (facingCity ? 2 : 0)) % 4) as Turn });
}

function drawn(sheet: BatchSheet, materials: Parameters<typeof layeredObject>[1]): Group {
  sheet.close();
  const { solid, emissive, glass } = sheet.parts().layers;
  const group = layeredObject({ solid: solid?.geometry ?? null, emissive: emissive?.geometry ?? null, glass: glass?.geometry ?? null }, materials);
  group.traverse((child) => {
    child.raycast = () => undefined;
    if (child.name === 'glass') child.renderOrder = 2;
  });
  return group;
}

function markersAlong(line: Shoreline): Group {
  const sheet = new BatchSheet();
  const place = placer(sheet, line);
  const [port, starboard] = [stampOf('channel buoy red', channelBuoy('red')), stampOf('channel buoy green', channelBuoy('green'))];
  for (let along = MARKERS.from; along < line.length; along += MARKERS.every) {
    place(starboard, along, MARKERS.near);
    place(port, along, MARKERS.far);
  }
  return drawn(sheet, { materials: OBJECT_MATERIALS, castShadow: false });
}

function shoreAlong(line: Shoreline, side: number): Group {
  const sheet = new BatchSheet();
  const place = placer(sheet, line);
  const quay = stampOf('shore quay', shoreQuay);
  const bays = Math.ceil(line.length / SHORE_BAY) + SHORE.overhang * 2;
  for (let bay = 0; bay < bays; bay++) {
    const along = (bay - SHORE.overhang + 0.5) * SHORE_BAY;
    place(quay, along, SHORE.near, true);
    if ((bay + side) % 5 !== 4) place(YARDS[(bay * 3 + side * 2) % YARDS.length]!(), along, SHORE.near, true);
    const tower = (bay * 5 + side * 3) % TOWERS;
    place(stampOf(`shore tower ${tower}`, arcology(tower)), along + (bay % 2 ? 2.4 : -1.6), SHORE.far + (bay % 3) * 3, true);
  }
  return drawn(sheet, { materials: SHORE_MATERIALS, castShadow: false, receiveShadow: false });
}

export class FloodlineHarbour {
  readonly root = new Group();
  private readonly boats: Object3D[];
  private readonly width: number;
  private readonly height: number;

  constructor({ width, height }: TileLayout) {
    this.width = width;
    this.height = height;
    this.root.name = 'harbour';
    const shorelines: readonly Shoreline[] = [
      { corner: [-0.5, height - 0.5], length: width, turn: 0 },
      { corner: [width - 0.5, height - 0.5], length: height, turn: 1 },
      { corner: [width - 0.5, -0.5], length: width, turn: 2 },
      { corner: [-0.5, -0.5], length: height, turn: 3 },
    ];
    shorelines.forEach((line, side) => this.root.add(markersAlong(line), shoreAlong(line, side)));
    this.root.add(this.bed());
    this.boats = LAUNCHES.map((stamp) => {
      const sheet = new BatchSheet();
      sheet.stamp(stamp, { x: 0, y: 0, z: 0 });
      const boat = drawn(sheet, { materials: OBJECT_MATERIALS, castShadow: false });
      boat.name = 'harbour launch';
      return boat;
    });
    this.root.add(...this.boats);
    this.update(0);
  }

  private bed(): Mesh {
    const apron = OPEN_WATER_REACH * 2;
    const bed = new Mesh(new PlaneGeometry(this.width + apron, this.height + apron).rotateX(-QUARTER), new MeshBasicMaterial({ color: new Color(BED.colour), toneMapped: false }));
    bed.position.set((this.width - 1) / 2, WATER - BED.depth, (this.height - 1) / 2);
    bed.raycast = () => undefined;
    return bed;
  }

  update(time: number): void {
    const arc = LANE * QUARTER;
    const lap = 2 * (this.width + this.height) + 4 * arc;
    this.boats.forEach((boat, index) => {
      let left = (time * SPEED + (index * lap) / this.boats.length) % lap;
      let [x, z, heading] = [0, this.height + LANE, 0];
      for (let side = 0; side < 4 && left > 0; side++) {
        const straight = Math.min(left, side % 2 ? this.height : this.width);
        x += Math.cos(heading) * straight;
        z -= Math.sin(heading) * straight;
        left -= straight;
        const turn = Math.min(Math.max(0, left), arc) / LANE;
        x += LANE * (Math.sin(heading + turn) - Math.sin(heading));
        z += LANE * (Math.cos(heading + turn) - Math.cos(heading));
        heading += turn;
        left -= turn * LANE;
      }
      const swell = time * 1.3 + index * 1.7;
      boat.position.set(x - 0.5, WATER + 0.03 * Math.sin(swell), z - 0.5);
      boat.rotation.set(0.018 * Math.sin(swell * 0.8), heading, 0.012 * Math.cos(swell), 'YXZ');
    });
  }

  dispose(): void {
    this.root.removeFromParent();
    this.root.traverse((child) => {
      if (child instanceof Mesh) child.geometry.dispose();
    });
  }
}
