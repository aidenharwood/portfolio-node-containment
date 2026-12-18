import {
  createObjectWalkabilityGrid,
  doorTilesOf,
  findPath,
  PathSearch,
  levelRegions,
  planTransit,
  regionsReaching,
  transitHops,
  withOpenDoors,
  GAME_CONTENT,
  type GameContent,
  tileKey,
  walkableTilesNear,
  type LevelId,
  type LiveCreature,
  type NpcId,
  type GuidanceTarget,
  type ResolvedLevel,
  type RouteGoal,
  type RouteScene,
  type TilePoint,
  type TransitTarget,
  type WalkRegions,
} from '@containment/shared';
import { guidanceGoals } from './guidanceGoals.ts';
import type { WorldState } from './worldState.ts';

const REFRESH_MS = 2500;
const CANDIDATE_LIMIT = 4;
const FOLLOW_LOOKAHEAD = 8;
const GOAL_STICK_RADIUS = 3;
const GOAL_STICK_BIAS = 0.5;
const MAX_SEARCH_NODES = 600000;
const NODES_PER_FRAME = 1500;
const JOIN_AHEAD = 48;
const JOIN_NODES = 4000;
const MAX_DRIFT = 32;
const LONG_REPLAN_MS = 2500;
const KEEP_COURSE_SLACK = 2;

const chebyshev = (a: TilePoint, b: TilePoint): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

const sameTile = (a: TilePoint | undefined, b: TilePoint | undefined): boolean => a !== undefined && b !== undefined && a.x === b.x && a.y === b.y;

const octile = (a: TilePoint, b: TilePoint): number => {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return Math.max(dx, dy) + 0.41 * Math.min(dx, dy);
};

const routeLength = (route: readonly TilePoint[]): number => {
  let total = 0;
  for (let index = 1; index < route.length; index++) total += octile(route[index - 1] as TilePoint, route[index] as TilePoint);
  return total;
};

const STEPS: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const spotKey = (x: number, y: number): string => `${x},${y}`;

function lastWithin(indices: readonly number[] | undefined, above: number, limit: number): number {
  if (!indices) return -1;
  let low = 0;
  let high = indices.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((indices[middle] as number) <= limit) low = middle + 1;
    else high = middle;
  }
  const found = low > 0 ? (indices[low - 1] as number) : -1;
  return found > above ? found : -1;
}

const SCAN_REACH = 64;

function scanAhead(route: readonly TilePoint[], index: number, limit: number): number {
  const tile = route[index] as TilePoint;
  for (let ahead = limit; ahead > index + 1; ahead--) {
    const later = route[ahead] as TilePoint;
    if (sameTile(later, tile)) return ahead + 1;
    if (Math.abs(later.x - tile.x) + Math.abs(later.y - tile.y) === 1) return ahead;
  }
  return index + 1;
}

export function untangle(route: readonly TilePoint[], reach = Infinity): TilePoint[] {
  if (reach <= SCAN_REACH) {
    const result: TilePoint[] = [];
    for (let index = 0; index < route.length; index = scanAhead(route, index, Math.min(route.length - 1, index + reach))) result.push(route[index] as TilePoint);
    return result;
  }
  const visits = new Map<string, number[]>();
  route.forEach(({ x, y }, index) => {
    const key = spotKey(x, y);
    const list = visits.get(key);
    if (list) list.push(index);
    else visits.set(key, [index]);
  });
  const result: TilePoint[] = [];
  let index = 0;
  while (index < route.length) {
    const tile = route[index] as TilePoint;
    result.push(tile);
    const limit = Math.min(route.length - 1, index + reach);
    let next = index + 1;
    let farthest = -1;
    for (const [dx, dy] of STEPS) {
      const ahead = lastWithin(visits.get(spotKey(tile.x + dx, tile.y + dy)), index + 1, limit);
      if (ahead <= farthest) continue;
      farthest = ahead;
      next = dx === 0 && dy === 0 ? ahead + 1 : ahead;
    }
    index = next;
  }
  return result;
}

interface PlannedRoute {
  readonly route: TilePoint[];
  readonly goal: TilePoint | null;
  readonly nextHop: string | null;
  readonly depleted: boolean;
}

type Planning<T> = Generator<void, T, void>;

interface PlanJob {
  readonly steps: Planning<PlannedRoute>;
  readonly origin: TilePoint;
  readonly key: string;
  readonly doors: string;
  readonly target: GuidanceTarget | null;
}

export class GuidanceRoute {
  private readonly world: WorldState;
  private route: readonly TilePoint[] = [];
  private computedAt = -Infinity;
  private computedFrom = '';
  private stale = true;
  private nextHop: string | null = null;
  private goal: TilePoint | null = null;
  private depleted = false;
  private lost = false;
  private reusable: TilePoint | null = null;
  private plannedDoors = '';
  private readonly regionCache = new Map<LevelId, { readonly key: string; readonly regions: WalkRegions }>();

  private job: PlanJob | null = null;
  private budget = 0;
  private longPlan = false;
  private offCourse = false;

  private readonly content: GameContent;
  private readonly nodesPerFrame: number;

  constructor(world: WorldState, content: GameContent = GAME_CONTENT, nodesPerFrame = NODES_PER_FRAME) {
    this.world = world;
    this.content = content;
    this.nodesPerFrame = nodesPerFrame;
  }

  invalidate(): void {
    this.stale = true;
  }

  get via(): string | null {
    return this.nextHop;
  }

  get exhausted(): boolean {
    return this.depleted;
  }

  get unreachable(): boolean {
    return this.lost;
  }

  current(now: number, target: GuidanceTarget | null): readonly TilePoint[] {
    const origin = this.world.selfEntity?.to;
    if (!origin) {
      this.nextHop = null;
      return [];
    }
    const originKey = tileKey(origin);
    if (originKey !== this.computedFrom) {
      this.computedFrom = originKey;
      const followed = this.follow(origin);
      if (followed) this.route = untangle(followed, FOLLOW_LOOKAHEAD);
      else if (this.route.length > 0) this.strayed(origin);
    }
    const key = this.jobKey(target);
    if (this.job && (this.job.key !== key || chebyshev(this.job.origin, origin) > MAX_DRIFT)) {
      this.job = null;
      this.stale = true;
    }
    if (!this.job && this.offCourse && now - this.computedAt > LONG_REPLAN_MS) this.stale = true;
    if (!this.job && (this.stale || now - this.computedAt > REFRESH_MS)) {
      this.job = this.startPlan(origin, target, key);
      this.computedAt = now;
      this.stale = false;
      this.longPlan = false;
    }
    if (this.job) this.work(this.job, origin);
    return this.route;
  }

  private strayed(origin: TilePoint): void {
    const joined = this.longPlan ? this.join(origin, this.route) : null;
    if (!joined) {
      this.stale = true;
      return;
    }
    this.route = untangle(joined, JOIN_AHEAD);
    this.offCourse = true;
  }

  private jobKey(target: GuidanceTarget | null): string {
    return `${this.world.zone?.definition.id ?? ''}|${this.doorsKey()}|${JSON.stringify(target)}`;
  }

  private startPlan(origin: TilePoint, target: GuidanceTarget | null, key: string): PlanJob {
    const doors = this.doorsKey();
    this.reusable = doors === this.plannedDoors && !this.offCourse && this.intact(origin) ? this.goal : null;
    return { steps: this.planRoute(origin, target), origin, key, doors, target };
  }

  private work(job: PlanJob, origin: TilePoint): void {
    this.budget = this.nodesPerFrame;
    const step = job.steps.next();
    if (!step.done) {
      this.longPlan = true;
      return;
    }
    this.job = null;
    this.offCourse = false;
    const { route, goal, nextHop, depleted } = step.value;
    this.depleted = depleted;
    this.lost = job.target !== null && route.length === 0;
    this.plannedDoors = job.doors;
    this.nextHop = nextHop;
    this.goal = goal;
    const joined = this.join(origin, route);
    if (!joined) {
      this.stale = true;
      return;
    }
    if (!this.keepsCourse(origin, joined)) this.route = untangle(joined);
  }

  private join(origin: TilePoint, route: readonly TilePoint[]): readonly TilePoint[] | null {
    if (route.length === 0 || sameTile(route[0], origin)) return route;
    const grid = this.world.zone?.grid;
    if (!grid) return null;
    const at = Math.min(JOIN_AHEAD, route.length - 1);
    const link = findPath(grid, { from: origin, to: route[at] as TilePoint, maxSearchNodes: JOIN_NODES });
    return link ? [origin, ...link, ...route.slice(at + 1)] : null;
  }

  private follow(origin: TilePoint): TilePoint[] | null {
    const route = this.route;
    const limit = Math.min(route.length, FOLLOW_LOOKAHEAD);
    for (let index = limit - 1; index >= 0; index--) {
      const tile = route[index] as TilePoint;
      if (chebyshev(tile, origin) > 1) continue;
      if (index === 0 && !sameTile(tile, origin)) return null;
      const rest = route.slice(index);
      return sameTile(tile, origin) ? rest : [origin, ...rest];
    }
    return null;
  }

  private keepsCourse(origin: TilePoint, planned: readonly TilePoint[]): boolean {
    const route = this.route;
    if (route.length === 0 || planned.length === 0) return false;
    if (!sameTile(route[0], origin) || !sameTile(route[route.length - 1], planned[planned.length - 1])) return false;
    if (routeLength(route) > routeLength(planned) + KEEP_COURSE_SLACK) return false;
    const grid = this.world.zone?.grid;
    return grid !== undefined && route.every((tile, index) => index === 0 || grid.isWalkable(tile));
  }

  private intact(origin: TilePoint): boolean {
    const route = this.route;
    const grid = this.world.zone?.grid;
    return grid !== undefined && route.length > 1 && sameTile(route[0], origin) && route.every((tile, index) => index === 0 || grid.isWalkable(tile));
  }

  private doorsKey(): string {
    return [...this.world.openDoors].sort().join('|');
  }

  private *routeTo(origin: TilePoint, goal: RouteGoal): Planning<TilePoint[] | null> {
    if (sameTile(this.reusable ?? undefined, goal.point)) return [...this.route];
    const path = yield* this.pathTo(origin, goal);
    return path ? [origin, ...path] : null;
  }

  private *planRoute(origin: TilePoint, target: GuidanceTarget | null): Planning<PlannedRoute> {
    const previousGoal = this.goal;
    const { self, zone } = this.world;
    if (!self || !zone) return { route: [], goal: null, nextHop: null, depleted: false };
    const levelId = zone.definition.id;
    const local = guidanceGoals(target, self.quests, this.scene(zone.definition), this.content);
    const depleted = local.allDepleted;
    const lost: PlannedRoute = { route: [], goal: null, nextHop: null, depleted };
    const goals = local.goals;
    const here = this.regionsOf(levelId)?.regionAt(origin) ?? -1;
    const sameRegion = goals.filter((goal) => {
      const regions = this.regionsOf(levelId);
      return regions !== undefined && regionsReaching(regions, goal).has(here);
    });
    const district = zone.definition.layout.districtAt(origin);
    const nearby = sameRegion.filter((goal) => zone.definition.layout.districtAt(goal.point) === district);
    const tried = new Set<RouteGoal>();
    for (const candidates of [nearby, sameRegion]) {
      const found = yield* this.nearestPath(origin, candidates, previousGoal, tried);
      if (found) return { ...found, nextHop: null, depleted };
    }
    const targets: TransitTarget[] = [
      ...goals.map((goal) => ({ levelId, goal })),
      ...[...this.content.levels.values()]
        .filter((level) => level.id !== levelId)
        .flatMap((level) => guidanceGoals(target, self.quests, { level, npcPositions: new Map(), creatures: [], depletedInstances: this.world.usedObjects, studiedCreatures: new Set(self.studiedCreatures) }, this.content).goals.map((goal) => ({ levelId: level.id, goal }))),
    ];
    const known = new Set(self.discoveredStations);
    const passages = new Set(self.openPassages);
    const hops = transitHops(this.content, { knowsStation: (stationId) => known.has(stationId), canUsePassage: (objectId) => passages.has(objectId) });
    const transit = planTransit({ levelId, position: origin }, targets, hops, (id) => this.regionsOf(id));
    const first = transit?.hops[0];
    if (!transit || !first) {
      const found = yield* this.nearestPath(origin, goals, previousGoal, tried);
      return found ? { ...found, nextHop: null, depleted } : lost;
    }
    const route = yield* this.routeTo(origin, first.board);
    return route ? { route, goal: first.board.point, nextHop: first.label, depleted } : lost;
  }

  private *nearestPath(origin: TilePoint, candidates: readonly RouteGoal[], previousGoal: TilePoint | null, tried: Set<RouteGoal>): Planning<{ readonly route: TilePoint[]; readonly goal: TilePoint } | null> {
    const score = (goal: RouteGoal) => {
      const distance = octile(origin, goal.point);
      return previousGoal && chebyshev(previousGoal, goal.point) <= GOAL_STICK_RADIUS ? distance * GOAL_STICK_BIAS : distance;
    };
    const nearest = [...candidates].sort((a, b) => score(a) - score(b)).slice(0, CANDIDATE_LIMIT);
    for (const goal of nearest) {
      if (tried.has(goal)) continue;
      tried.add(goal);
      const route = yield* this.routeTo(origin, goal);
      if (route) return { route, goal: goal.point };
    }
    return null;
  }

  private regionsOf(levelId: LevelId): WalkRegions | undefined {
    const level = this.content.levels.get(levelId);
    if (!level) return undefined;
    const openDoors = this.world.openDoors;
    const key = [...openDoors].sort().join('|');
    const cached = this.regionCache.get(levelId);
    if (cached?.key === key) return cached.regions;
    const definitionOf = (objectId: string) => this.content.worldObjects.get(objectId);
    const grid = withOpenDoors(
      createObjectWalkabilityGrid(level.layout, level.objects, definitionOf),
      level.layout,
      doorTilesOf(level.objects, definitionOf),
      (objectId) => openDoors.has(objectId),
    );
    const regions = levelRegions(level, grid);
    this.regionCache.set(levelId, { key, regions });
    return regions;
  }

  private *pathTo(origin: TilePoint, goal: RouteGoal): Planning<TilePoint[] | null> {
    const grid = this.world.zone?.grid;
    if (!grid) return null;
    const to = goal.arriveAdjacent ? goal.point : walkableTilesNear(grid, goal.point, origin)[0];
    if (!to) return null;
    const search = new PathSearch(grid, { from: origin, to, arriveAdjacent: goal.arriveAdjacent, maxSearchNodes: MAX_SEARCH_NODES });
    for (;;) {
      const before = search.expanded;
      if (search.advance(Math.max(0, this.budget))) return search.path;
      this.budget -= search.expanded - before;
      if (this.budget <= 0) yield;
    }
  }

  private scene(level: ResolvedLevel): RouteScene {
    const npcPositions = new Map<NpcId, TilePoint>();
    const creatures: LiveCreature[] = [];
    for (const entity of this.world.entities.values()) {
      if (entity.npcId) npcPositions.set(entity.npcId, entity.to);
      if (entity.creatureId && entity.dyingAt === null) creatures.push({ creatureId: entity.creatureId, position: entity.to });
    }
    const { depletedObjects, usedObjects } = this.world;
    return {
      level,
      npcPositions,
      creatures,
      depletedInstances: usedObjects.size > 0 ? new Set([...depletedObjects, ...usedObjects]) : depletedObjects,
      studiedCreatures: new Set(this.world.self?.studiedCreatures ?? []),
    };
  }
}
