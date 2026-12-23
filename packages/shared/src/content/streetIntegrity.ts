import { innermostArea, type DistrictDefinition, type ObjectPlacement } from '../world/district.ts';
import type { WorldObjectDefinition } from '../world/entities.ts';
import { objectFootprintTiles } from '../world/footprint.ts';
import { CARDINAL_OFFSETS, rectContains, tileKey, type Facing, type TilePoint, type TileRect } from '../world/geometry.ts';
import type { ResolvedLevel } from '../world/levelLayout.ts';
import { storeyIndexOf } from '../world/storeys.ts';
import { TILE_KINDS, type TileKindId } from '../world/tiles.ts';
import type { StreetStance } from './furnishingCatalogue.ts';
import type { GameContent } from './gameContent.ts';

export const DOOR_CLEARANCE = 2;
export const ROW_GAP = 5;
export const COUNTER_CLEARANCE = 2;

const BEHIND: Readonly<Record<Facing, TilePoint>> = { south: { x: 0, y: -1 }, north: { x: 0, y: 1 }, east: { x: -1, y: 0 }, west: { x: 1, y: 0 } };

const AROUND: readonly TilePoint[] = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => ({ x, y })));

interface Standing {
  readonly placement: ObjectPlacement;
  readonly definition: WorldObjectDefinition;
  readonly stance: StreetStance;
  readonly tiles: readonly TilePoint[];
  readonly where: string;
  readonly tidy: boolean;
}

const isRoad = (kind: TileKindId): boolean => kind === 'asphalt';

function isWalled(level: ResolvedLevel, { x, y, width, height }: TileRect): boolean {
  const edge = [
    ...Array.from({ length: width }, (_, step) => [{ x: x + step, y: y - 1 }, { x: x + step, y: y + height }]).flat(),
    ...Array.from({ length: height }, (_, step) => [{ x: x - 1, y: y + step }, { x: x + width, y: y + step }]).flat(),
  ];
  return edge.filter((tile) => TILE_KINDS[level.layout.tileAt(tile)].walkable).length * 2 < edge.length;
}

function indoorsOf(level: ResolvedLevel, district: DistrictDefinition, origin: TilePoint): readonly TileRect[] {
  return (district.dressingLog ?? []).flatMap(({ room, theme }) => {
    const rect = district.rooms?.[room];
    return rect && theme && theme !== 'street' && isWalled(level, { ...rect, x: rect.x + origin.x, y: rect.y + origin.y }) ? [rect] : [];
  });
}

function standingOutside(content: GameContent, level: ResolvedLevel): Standing[] {
  return level.definition.districts.flatMap(({ districtId, origin }) => {
    const district = content.districts.get(districtId);
    if (!district?.dressingLog) return [];
    const indoors = indoorsOf(level, district, origin);
    return district.objects.flatMap((placement): Standing[] => {
      const definition = content.worldObjects.get(placement.objectId);
      if (!definition?.blocksMovement || definition.door || indoors.some((rect) => rectContains(rect, placement.position))) return [];
      const at = { ...placement, position: { x: placement.position.x + origin.x, y: placement.position.y + origin.y } };
      return [{
        placement: at,
        definition,
        stance: definition.furnishing?.stands ?? 'edge',
        tiles: objectFootprintTiles(definition, at),
        tidy: innermostArea(district.areas, placement.position)?.safe !== false,
        where: `district ${districtId}: "${placement.instanceId}" (${definition.name}) at ${placement.position.x},${placement.position.y}`,
      }];
    });
  });
}

const beside = (tiles: readonly TilePoint[], steps: readonly TilePoint[]): TilePoint[] => {
  const own = new Set(tiles.map(tileKey));
  return tiles.flatMap((tile) => steps.map((step) => ({ x: tile.x + step.x, y: tile.y + step.y }))).filter((tile) => !own.has(tileKey(tile)));
};

const ahead = (tiles: readonly TilePoint[], facing: Facing): TilePoint[] => {
  const { x, y } = BEHIND[facing];
  return Array.from({ length: COUNTER_CLEARANCE }, (_, step) => tiles.map((tile) => ({ x: tile.x - x * (step + 1), y: tile.y - y * (step + 1) }))).flat();
};

function inRow(standing: readonly Standing[], { instanceId, position }: ObjectPlacement): boolean {
  return standing.some(({ placement: other, stance }) => {
    if (stance !== 'row' || other.instanceId === instanceId) return false;
    const [across, along] = [Math.abs(other.position.x - position.x), Math.abs(other.position.y - position.y)];
    return (across === 0 || along === 0) && across + along <= ROW_GAP;
  });
}

function findLevelIssues(content: GameContent, level: ResolvedLevel): string[] {
  const issues: string[] = [];
  const kindAt = (point: TilePoint): TileKindId => level.layout.tileAt(point);
  const standing = standingOutside(content, level);
  const taken = new Map(standing.flatMap(({ placement, tiles }) => tiles.map((tile) => [tileKey(tile), placement.instanceId] as const)));
  const anchors = (own: TileKindId, tile: TilePoint, id: string): boolean => kindAt(tile) !== own || !TILE_KINDS[kindAt(tile)].walkable || (taken.has(tileKey(tile)) && taken.get(tileKey(tile)) !== id);
  for (const { placement, stance, tiles, where, tidy } of standing) {
    const id = placement.instanceId;
    if (stance !== 'closes' && tiles.some((tile) => isRoad(kindAt(tile)))) {
      issues.push(`${where} stands in the road; move it to the pavement, or give it a reason to close the road`);
      continue;
    }
    const doorway = tiles.some((tile) => CARDINAL_OFFSETS.some(({ x, y }) => Array.from({ length: DOOR_CLEARANCE }, (_, step) => kindAt({ x: tile.x + x * (step + 1), y: tile.y + y * (step + 1) })).includes('door')));
    if (doorway) issues.push(`${where} stands in front of a street door; keep ${DOOR_CLEARANCE} tiles clear`);
    if (stance === 'open' || stance === 'closes') continue;
    if (stance === 'row' && inRow(standing, placement)) continue;
    const own = kindAt(placement.position);
    if (stance === 'backed') {
      const back = beside(tiles, [BEHIND[placement.facing ?? 'south']]);
      if (!back.every((tile) => anchors(own, tile, id))) issues.push(`${where} has its back to open pavement; back it onto a wall, a kerb, the water or another stall`);
      const crowding = ahead(tiles, placement.facing ?? 'south').map((tile) => taken.get(tileKey(tile))).find((other) => other !== undefined && other !== id);
      if (crowding) issues.push(`${where} has "${crowding}" standing in front of it; keep ${COUNTER_CLEARANCE} tiles clear for whoever is using it`);
      continue;
    }
    if (!tidy && beside(tiles, AROUND).some((tile) => taken.has(tileKey(tile)))) continue;
    if (!beside(tiles, CARDINAL_OFFSETS).some((tile) => anchors(own, tile, id))) issues.push(`${where} stands in the middle of open ground; put it at a kerb, a wall or the water, or beside what it belongs to`);
  }
  return issues;
}

export function findStreetIssues(content: GameContent): string[] {
  return [...content.levels.values()].filter((level) => level.definition.depth === 0 && storeyIndexOf(level) === 0).flatMap((level) => findLevelIssues(content, level));
}
