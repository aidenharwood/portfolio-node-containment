import {
  createObjectWalkabilityGrid, findPath, GAME_CONTENT, levelRegions, planTransit, samePoint, streetLevelOf, transitHops, walkableTilesNear,
  type LevelId, type ResolvedLevel, type TilePoint, type TransitHop, type WalkabilityGrid, type WalkRegions, type WorldLocation,
} from '@containment/shared';
import { walkingGrids } from './cityPaths.ts';
import type { ActiveZone } from './worldState.ts';

type Floor = Pick<ActiveZone, 'definition' | 'grid'>;

const { levels, worldObjects } = GAME_CONTENT;

const isClimb = (objectId: string): boolean => worldObjects.get(objectId)?.interactions.some(({ effects }) => effects.some(({ type }) => type === 'climb')) ?? false;

const emptyGrid = (level: ResolvedLevel): WalkabilityGrid => createObjectWalkabilityGrid(level.layout, level.objects, (id) => worldObjects.get(id));

function walk({ definition, grid }: Floor, from: TilePoint, to: TilePoint): readonly TilePoint[] | null {
  const { width, height } = definition.layout;
  for (const paths of walkingGrids(definition, grid, from, to)) {
    const steps = findPath(paths, { from, to, maxSearchNodes: width * height });
    if (steps) return [from, ...steps];
  }
  return null;
}

export class FacilityRoute {
  private goal: WorldLocation | null = null;
  private climb: string | null = null;
  private floorId: LevelId | null = null;
  private path: readonly TilePoint[] | null = null;
  private climbs: readonly TransitHop[] | undefined;
  private readonly regions = new Map<LevelId, WalkRegions>();

  get destination(): WorldLocation | null {
    return this.goal;
  }

  get via(): string | null {
    return this.climb;
  }

  clear(): void {
    this.goal = null;
    this.climb = null;
    this.floorId = null;
    this.path = null;
  }

  pin(zone: Floor, from: TilePoint, point: TilePoint): void {
    const { definition, grid } = zone;
    const { width, height } = definition.layout;
    if (point.x < 0 || point.y < 0 || point.x >= width || point.y >= height) return;
    const street = definition.layout.tileAt(point) === 'void' ? levels.get(streetLevelOf(definition)) : undefined;
    const position = walkableTilesNear(street ? emptyGrid(street) : grid, point, from)[0];
    if (!position) return;
    this.clear();
    this.goal = { levelId: street?.id ?? definition.id, position };
    this.plan(zone, from, this.goal);
  }

  current(zone: Floor | null, from?: TilePoint): readonly TilePoint[] | null {
    const { goal, path } = this;
    if (!goal || !path) return null;
    if (!from || !zone || (zone.definition.id === goal.levelId && samePoint(from, goal.position))) this.clear();
    else if (zone.definition.id !== this.floorId) this.plan(zone, from, goal);
    else if (!samePoint(from, path[0]!)) {
      const index = path.findIndex((point) => samePoint(point, from));
      if (index > 0) this.path = path.slice(index);
      else this.plan(zone, from, goal);
    }
    return this.path;
  }

  private plan(zone: Floor, from: TilePoint, goal: WorldLocation): void {
    const here = zone.definition.id;
    this.floorId = here;
    this.climb = null;
    this.path = goal.levelId === here ? walk(zone, from, goal.position) : null;
    if (!this.path) {
      const target = { levelId: goal.levelId, goal: { point: goal.position, arriveAdjacent: false } };
      const hop = planTransit({ levelId: here, position: from }, [target], this.climbsInTheCity(), (levelId) => this.regionsOf(levelId))?.hops[0];
      this.path = hop ? walk(zone, from, hop.board.point) : null;
      this.climb = hop?.label ?? null;
    }
    if (!this.path) this.clear();
  }

  private climbsInTheCity(): readonly TransitHop[] {
    this.climbs ??= transitHops(GAME_CONTENT, { knowsStation: () => false, canUsePassage: isClimb });
    return this.climbs;
  }

  private regionsOf(levelId: LevelId): WalkRegions | undefined {
    const known = this.regions.get(levelId);
    const level = levels.get(levelId);
    if (known || !level) return known;
    const regions = levelRegions(level, emptyGrid(level));
    this.regions.set(levelId, regions);
    return regions;
  }
}
