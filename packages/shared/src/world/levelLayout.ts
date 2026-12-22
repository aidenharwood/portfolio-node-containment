import type { AssemblyId, ConnectorId, DistrictId, LevelId } from '../ids.ts';
import { expandAssembly, type AssemblyDefinition } from './assemblies.ts';
import {
  parseTileLayout,
  type AreaDefinition,
  type CreaturePlacement,
  type DistrictDefinition,
  type NpcPlacement,
  type ObjectPlacement,
  type TileLayout,
  type ZoneAmbience,
  type ZoneLight,
} from './district.ts';
import type { FloorDecal } from './decals.ts';
import type { TilePoint, TileRect } from './geometry.ts';
import { sceneOf, type SceneLayout } from './landScene.ts';
import type { LevelDefinition } from './level.ts';
import { resolveMegastructure, type ResolvedMegastructure } from './megastructure.ts';
import { STOREY_STEPS } from './storeys.ts';
import { TILE_KIND_IDS, type TileKindId } from './tiles.ts';

export interface LevelLayout extends TileLayout {
  districtAt(point: TilePoint): DistrictId | undefined;
  connectorAt(point: TilePoint): ConnectorId | undefined;
  toLevelPoint(districtId: DistrictId, local: TilePoint): TilePoint;
  toLocalPoint(point: TilePoint): { readonly districtId: DistrictId; readonly position: TilePoint } | undefined;
}

export interface ResolvedArea extends AreaDefinition {
  readonly districtId: DistrictId;
}

export interface PlacedDistrict {
  readonly districtId: DistrictId;
  readonly rect: TileRect;
}

export interface ResolvedLevel {
  readonly definition: LevelDefinition;
  readonly id: LevelId;
  readonly name: string;
  readonly layout: LevelLayout;
  readonly scene: SceneLayout;
  readonly spawn: TilePoint;
  readonly capacity?: number;
  readonly ambience: ZoneAmbience;
  readonly areas: readonly ResolvedArea[];
  readonly districts: readonly PlacedDistrict[];
  readonly npcs: readonly NpcPlacement[];
  readonly objects: readonly ObjectPlacement[];
  readonly creatures: readonly CreaturePlacement[];
  readonly lights: readonly ZoneLight[];
  readonly decals: readonly FloorDecal[];
  readonly megastructures: readonly ResolvedMegastructure[];
  ambienceAt(point: TilePoint): ZoneAmbience;
}

type Owner = { readonly kind: 'district'; readonly id: DistrictId } | { readonly kind: 'connector'; readonly id: ConnectorId };

interface Stamp {
  readonly owner: Owner;
  readonly origin: TilePoint;
  readonly layout: TileLayout;
}

const offset = (point: TilePoint, origin: TilePoint): TilePoint => ({ x: point.x + origin.x, y: point.y + origin.y });

function districtOf(districts: ReadonlyMap<DistrictId, DistrictDefinition>, districtId: DistrictId): DistrictDefinition {
  const district = districts.get(districtId);
  if (!district) throw new Error(`Unknown district "${districtId}".`);
  return district;
}

function stampsOf(level: LevelDefinition, districts: ReadonlyMap<DistrictId, DistrictDefinition>): Stamp[] {
  return [
    ...level.districts.map((placement) => ({
      owner: { kind: 'district' as const, id: placement.districtId },
      origin: placement.origin,
      layout: parseTileLayout(districtOf(districts, placement.districtId).map, districtOf(districts, placement.districtId).heights),
    })),
    ...level.connectors.map((connector) => ({
      owner: { kind: 'connector' as const, id: connector.id },
      origin: connector.origin,
      layout: parseTileLayout(connector.map),
    })),
  ];
}

const KIND_INDEX = new Map(TILE_KIND_IDS.map((kind, index) => [kind, index]));

export function assembleLevel(level: LevelDefinition, districts: ReadonlyMap<DistrictId, DistrictDefinition>, street?: TileLayout): LevelLayout {
  const stamps = stampsOf(level, districts);
  const width = Math.max(0, ...stamps.map((stamp) => stamp.origin.x + stamp.layout.width));
  const height = Math.max(0, ...stamps.map((stamp) => stamp.origin.y + stamp.layout.height));
  const left = Math.max(0, Math.min(width, ...stamps.map((stamp) => stamp.origin.x)));
  const top = Math.max(0, Math.min(height, ...stamps.map((stamp) => stamp.origin.y)));
  const across = width - left;
  const tiles = new Uint8Array(across * (height - top));
  const owners = new Uint16Array(tiles.length);
  const heights = new Uint8Array(tiles.length);
  const origins = new Map(level.districts.map((placement) => [placement.districtId, placement.origin]));
  const lift = (level.storey?.index ?? 0) * STOREY_STEPS;

  stamps.forEach((stamp, stampIndex) => {
    for (let y = 0; y < stamp.layout.height; y++) {
      for (let x = 0; x < stamp.layout.width; x++) {
        const kind = stamp.layout.tileAt({ x, y });
        if (kind === 'void') continue;
        const at = { x: stamp.origin.x + x, y: stamp.origin.y + y };
        const index = (at.y - top) * across + at.x - left;
        tiles[index] = KIND_INDEX.get(kind) ?? 0;
        heights[index] = stamp.layout.heightAt({ x, y }) + lift + (street?.heightAt(at) ?? 0);
        owners[index] = stampIndex + 1;
      }
    }
  });

  const indexOf = ({ x, y }: TilePoint): number => (x < left || y < top || x >= width || y >= height ? -1 : (y - top) * across + x - left);
  const ownerAt = (point: TilePoint): Owner | undefined => stamps[(owners[indexOf(point)] ?? 0) - 1]?.owner;

  return {
    width,
    height,
    tileAt: (point) => TILE_KIND_IDS[tiles[indexOf(point)] ?? 0] ?? 'void',
    heightAt: (point) => heights[indexOf(point)] ?? 0,
    districtAt: (point) => {
      const owner = ownerAt(point);
      return owner?.kind === 'district' ? owner.id : undefined;
    },
    connectorAt: (point) => {
      const owner = ownerAt(point);
      return owner?.kind === 'connector' ? owner.id : undefined;
    },
    toLevelPoint: (districtId, local) => {
      const origin = origins.get(districtId);
      if (!origin) throw new Error(`District "${districtId}" is not on level "${level.id}".`);
      return offset(local, origin);
    },
    toLocalPoint: (point) => {
      const owner = ownerAt(point);
      if (owner?.kind !== 'district') return undefined;
      const origin = origins.get(owner.id) as TilePoint;
      return { districtId: owner.id, position: { x: point.x - origin.x, y: point.y - origin.y } };
    },
  };
}

function assemblyOf(assemblies: ReadonlyMap<AssemblyId, AssemblyDefinition>, assemblyId: AssemblyId): AssemblyDefinition {
  const assembly = assemblies.get(assemblyId);
  if (!assembly) throw new Error(`Unknown assembly "${assemblyId}".`);
  return assembly;
}

export function districtObjects(district: DistrictDefinition, assemblies: ReadonlyMap<AssemblyId, AssemblyDefinition>): ObjectPlacement[] {
  return [
    ...district.objects,
    ...(district.assemblies ?? []).flatMap((placement) => expandAssembly(assemblyOf(assemblies, placement.assemblyId), placement)),
  ];
}

export function resolveLevel(
  level: LevelDefinition,
  districts: ReadonlyMap<DistrictId, DistrictDefinition>,
  assemblies: ReadonlyMap<AssemblyId, AssemblyDefinition> = new Map(),
  street?: TileLayout,
): ResolvedLevel {
  const layout = assembleLevel(level, districts, street);
  const placed = level.districts.map((placement) => ({ origin: placement.origin, district: districtOf(districts, placement.districtId) }));
  const ambience = districtOf(districts, level.spawn.districtId).ambience;
  const connectorAmbience = new Map(level.connectors.map((connector) => [connector.id, connector.ambience]));
  const origins = new Map(level.districts.map((placement) => [placement.districtId, placement.origin]));
  const megastructures = (level.megastructures ?? []).map((placement) => resolveMegastructure(placement, (id) => districts.get(id), (id) => origins.get(id), layout));

  return {
    definition: level,
    id: level.id,
    name: level.name,
    layout,
    scene: sceneOf(layout, level.land),
    spawn: layout.toLevelPoint(level.spawn.districtId, level.spawn.position),
    ...(level.capacity === undefined ? {} : { capacity: level.capacity }),
    ambience,
    areas: placed.flatMap(({ origin, district }) =>
      district.areas.map((area) => ({ ...area, rect: { ...area.rect, ...offset(area.rect, origin) }, districtId: district.id })),
    ),
    districts: placed.map(({ origin, district }) => ({
      districtId: district.id,
      rect: { x: origin.x, y: origin.y, width: Math.max(0, ...district.map.map((row) => row.length)), height: district.map.length },
    })),
    npcs: placed.flatMap(({ origin, district }) => district.npcs.map((npc) => ({ ...npc, position: offset(npc.position, origin) }))),
    objects: [
      ...placed.flatMap(({ origin, district }) => districtObjects(district, assemblies).map((object) => ({ ...object, position: offset(object.position, origin) }))),
      ...megastructures.flatMap((megastructure) => megastructure.objects),
    ],
    creatures: placed.flatMap(({ origin, district }) =>
      (district.creatures ?? []).map((creature) => ({ ...creature, position: offset(creature.position, origin) })),
    ),
    lights: [
      ...placed.flatMap(({ origin, district }) => district.lights.map((light) => ({ ...light, position: offset(light.position, origin) }))),
      ...level.connectors.flatMap((connector) => connector.lights.map((light) => ({ ...light, position: offset(light.position, connector.origin) }))),
    ],
    decals: placed.flatMap(({ origin, district }) =>
      (district.decals ?? []).map((decal) => ({ ...decal, rect: { ...decal.rect, ...offset(decal.rect, origin) } })),
    ),
    megastructures,
    ambienceAt: (point) => {
      const districtId = layout.districtAt(point);
      if (districtId) return districtOf(districts, districtId).ambience;
      const connectorId = layout.connectorAt(point);
      return (connectorId && connectorAmbience.get(connectorId)) || ambience;
    },
  };
}
