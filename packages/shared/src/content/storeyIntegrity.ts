import { CARDINAL_OFFSETS, samePoint, tileKey, type TilePoint } from '../world/geometry.ts';
import type { ResolvedLevel } from '../world/levelLayout.ts';
import { frontTileOf, stackOf, storeyFrom, storeyIndexOf } from '../world/storeys.ts';
import { TILE_KINDS } from '../world/tiles.ts';
import type { GameContent } from './gameContent.ts';
import { climbsOf, walkGridOf } from './levelIntegrity.ts';

export const MAX_OVERHANG = 8;

const AROUND: readonly TilePoint[] = [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => ({ x, y }))).filter(({ x, y }) => x !== 0 || y !== 0);

type Mask = (point: TilePoint) => boolean;

function builtOnStreet(street: ResolvedLevel): Mask {
  const { layout } = street;
  const open = new Uint8Array(layout.width * layout.height);
  const queue: TilePoint[] = [street.spawn];
  for (let next = queue.pop(); next; next = queue.pop()) {
    const { x, y } = next;
    if (x < 0 || y < 0 || x >= layout.width || y >= layout.height || open[y * layout.width + x]) continue;
    const kind = layout.tileAt(next);
    if (kind === 'door' || kind === 'void' || TILE_KINDS[kind].structure === 'wall') continue;
    open[y * layout.width + x] = 1;
    for (const offset of CARDINAL_OFFSETS) queue.push({ x: x + offset.x, y: y + offset.y });
  }
  return (point) => layout.tileAt(point) !== 'void' && open[point.y * layout.width + point.x] === 0;
}

function* tilesOf(level: ResolvedLevel): Generator<TilePoint> {
  for (const { rect } of level.districts) {
    for (let y = rect.y; y < rect.y + rect.height; y++) {
      for (let x = rect.x; x < rect.x + rect.width; x++) if (level.layout.tileAt({ x, y }) !== 'void') yield { x, y };
    }
  }
}

function findFloating(level: ResolvedLevel, held: Mask, report: (problem: string) => void): void {
  const reach = new Map<string, number>();
  let edge: TilePoint[] = [];
  const all = [...tilesOf(level)];
  for (const point of all) {
    if (!held(point)) continue;
    reach.set(tileKey(point), 0);
    edge.push(point);
  }
  for (let distance = 1; distance <= MAX_OVERHANG && edge.length > 0; distance++) {
    const next: TilePoint[] = [];
    for (const point of edge) {
      for (const offset of CARDINAL_OFFSETS) {
        const beside = { x: point.x + offset.x, y: point.y + offset.y };
        if (reach.has(tileKey(beside)) || level.layout.tileAt(beside) === 'void') continue;
        reach.set(tileKey(beside), distance);
        next.push(beside);
      }
    }
    edge = next;
  }
  const floating = all.find((point) => !reach.has(tileKey(point)));
  if (floating) report(`the floor at ${tileKey(floating)} hangs in the air; a storey stands on the building under it and reaches at most ${MAX_OVERHANG} tiles past its walls`);
}

function findOpenEdges(level: ResolvedLevel, report: (problem: string) => void): void {
  for (const point of tilesOf(level)) {
    if (!TILE_KINDS[level.layout.tileAt(point)].walkable) continue;
    if (!AROUND.some((offset) => level.layout.tileAt({ x: point.x + offset.x, y: point.y + offset.y }) === 'void')) continue;
    report(`the floor at ${tileKey(point)} ends in thin air; close it with a wall, a barrier or a fence`);
    return;
  }
}

function findClimbIssues(content: GameContent, level: ResolvedLevel, report: (problem: string) => void): void {
  const grid = walkGridOf(content, level);
  for (const { placement, definition, storeys } of climbsOf(content, level)) {
    const name = `"${placement.instanceId}"`;
    const storey = storeyFrom(content.levels, level, storeys);
    if (!storey) {
      report(`${name} climbs ${storeys} storeys to nowhere`);
      continue;
    }
    const front = frontTileOf(definition, placement);
    if (!grid.isWalkable(front)) report(`${name} has no floor in front of it at ${tileKey(front)}`);
    const back = climbsOf(content, storey).some(
      (other) => other.storeys === -storeys && samePoint(other.placement.position, placement.position) && samePoint(frontTileOf(other.definition, other.placement), front),
    );
    if (!back) report(`${name} has nothing at ${tileKey(placement.position)} on ${storey.id} to climb back with`);
  }
}

export function findStoreyIssues(content: GameContent): string[] {
  const issues: string[] = [];
  for (const level of content.levels.values()) {
    const report = (problem: string) => issues.push(`level ${level.id}: ${problem}`);
    if (climbsOf(content, level).length > 0) findClimbIssues(content, level, report);
    if (level.definition.storey) continue;
    const stack = stackOf(content.levels, level.id);
    if (stack.length < 2) continue;
    const origins = level.districts.map(({ rect }) => rect);
    stack.slice(1).forEach((storey, order) => {
      const fault = (problem: string) => issues.push(`level ${storey.id}: ${problem}`);
      if (storeyIndexOf(storey) !== order + 1) fault(`storey ${storeyIndexOf(storey)} has no storey ${order + 1} under it`);
      for (const { districtId, rect } of storey.districts) {
        const under = origins.some((origin) => origin.x === rect.x && origin.y === rect.y && origin.width === rect.width && origin.height === rect.height);
        if (!under) fault(`district "${districtId}" does not lie exactly over a district of ${level.id}`);
      }
      const below = stack[order] as ResolvedLevel;
      findFloating(storey, order === 0 ? builtOnStreet(level) : (point) => below.layout.tileAt(point) !== 'void', fault);
      findOpenEdges(storey, fault);
    });
  }
  return issues;
}
