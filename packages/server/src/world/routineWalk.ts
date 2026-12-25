import {
  CARDINAL_OFFSETS,
  FACING_STEP,
  findPath,
  headingBetween,
  isSeated,
  samePoint,
  STROLL_TICKS_PER_TILE,
  tileKey,
  type EntityId,
  type Heading,
  type NpcStop,
  type TilePoint,
  type WalkabilityGrid,
} from '@containment/shared';
import type { EntityMove, LevelInstance } from './levelInstance.ts';
import type { Npc } from './npc.ts';

const RETRY_TICKS = 20;
const PATIENCE_TICKS = 3;
const LONGEST_DETOUR = 6;

interface Person {
  readonly entityId: EntityId;
  readonly position: TilePoint;
  readonly heading: Heading;
  readonly path: readonly TilePoint[];
}

export type Street = Map<string, Person>;

export function streetOf(level: LevelInstance): Street {
  const street: Street = new Map();
  for (const npc of level.npcs.values()) street.set(tileKey(npc.position), npc);
  for (const player of level.players.values()) street.set(tileKey(player.position), player);
  return street;
}

const standsStill = (person: Person): boolean => person.path.length === 0;

function otherAt(street: Street, point: TilePoint, npc: Npc): Person | undefined {
  const person = street.get(tileKey(point));
  return person === npc ? undefined : person;
}

function footOf(seat: NpcStop, grid: WalkabilityGrid): TilePoint | undefined {
  const besideSeat = (step: TilePoint): TilePoint => ({ x: seat.x + step.x, y: seat.y + step.y });
  return [FACING_STEP[seat.facing ?? 'south'], ...CARDINAL_OFFSETS].map(besideSeat).find((tile) => grid.isWalkable(tile));
}

function legTo(npc: Npc, stop: NpcStop, grid: WalkabilityGrid): TilePoint[] | null {
  const { seat } = npc;
  const rising = seat && footOf(seat, grid);
  const from = rising ?? npc.position;
  const goal = isSeated(stop.doing) ? footOf(stop, grid) : stop;
  if (!goal) return null;
  const between = findPath(grid, { from, to: { x: goal.x, y: goal.y } });
  if (!between) return null;
  return [...(rising ? [rising] : []), ...between, ...(isSeated(stop.doing) ? [{ x: stop.x, y: stop.y }] : [])];
}

function planLeg(npc: Npc, stop: NpcStop, level: LevelInstance, street: Street, oncoming?: Person): TilePoint[] | null {
  const direct = legTo(npc, stop, level.grid);
  const inTheWay = (point: TilePoint): boolean => {
    const person = samePoint(point, stop) ? undefined : otherAt(street, point, npc);
    return person !== undefined && (person === oncoming || standsStill(person));
  };
  if (!direct?.some(inTheWay)) return direct;
  const around = legTo(npc, stop, { isWalkable: (point) => level.grid.isWalkable(point) && !inTheWay(point) });
  return around && around.length <= direct.length + LONGEST_DETOUR ? around : direct;
}

export function settle(npc: Npc, level: LevelInstance, stop: NpcStop | null = npc.resting): void {
  if (!stop) return;
  const activity = stop.doing ?? null;
  const heading = stop.facing ? FACING_STEP[stop.facing] : npc.heading;
  if (npc.activity === activity && samePoint(npc.heading, heading)) return;
  npc.activity = activity;
  npc.heading = heading;
  level.broadcastNear(npc.position, { type: 'world.entityActivity', entityId: npc.entityId, heading, activity });
}

function setOff(npc: Npc, level: LevelInstance, street: Street): void {
  for (let tried = 0; tried < npc.routine.length; tried++) {
    const stop = npc.routine[npc.nextStop]!;
    if (!samePoint(npc.position, stop)) {
      const path = planLeg(npc, stop, level, street);
      if (path?.length) {
        npc.path = path;
        npc.resting = null;
        return;
      }
    } else if (stop.waitTicks > 0 && !otherAt(street, stop, npc)) {
      npc.rest(stop);
      settle(npc, level);
      return;
    }
    npc.nextStop = (npc.nextStop + 1) % npc.routine.length;
  }
  npc.retryTicks = RETRY_TICKS;
}

function makeWay(npc: Npc, level: LevelInstance, street: Street): void {
  const next = npc.path[0];
  if (!next) return;
  const stop = npc.routine[npc.nextStop]!;
  const other = otherAt(street, next, npc);
  if (!level.grid.isWalkable(next) && !(isSeated(stop.doing) && npc.path.length === 1)) {
    npc.path = planLeg(npc, stop, level, street) ?? [];
    if (npc.path.length === 0) npc.retryTicks = RETRY_TICKS;
    return;
  }
  if (!other) return;
  if (npc.path.length === 1 && standsStill(other)) {
    npc.nextStop = (npc.nextStop + 1) % npc.routine.length;
    npc.path = [];
    setOff(npc, level, street);
    return;
  }
  npc.path = planLeg(npc, stop, level, street, other) ?? npc.path;
}

function letsSomeonePass(npc: Npc, street: Street): boolean {
  const ahead = npc.path[0] && otherAt(street, npc.path[0], npc);
  if (!ahead || standsStill(ahead)) return false;
  return npc.seat !== undefined || samePoint(ahead.heading, headingBetween(npc.position, npc.path[0]!, npc.heading));
}

export function followRoutine(npc: Npc, level: LevelInstance, street: Street, moves: EntityMove[]): void {
  if (npc.strideTicks > 0) {
    npc.strideTicks--;
    return;
  }
  if (npc.listeners.size > 0) return;
  if (npc.heedTicks > 0) {
    npc.heedTicks--;
    return;
  }
  if (npc.retryTicks > 0) {
    npc.retryTicks--;
    return;
  }
  if (npc.path.length === 0) {
    if (npc.resting && npc.pauseTicks > 0) {
      npc.pauseTicks--;
      settle(npc, level);
      return;
    }
    setOff(npc, level, street);
  }
  if (letsSomeonePass(npc, street) && npc.patience < PATIENCE_TICKS) {
    npc.patience++;
    return;
  }
  makeWay(npc, level, street);
  const taken = npc.path.length === 1 && otherAt(street, npc.path[0]!, npc);
  if (taken && standsStill(taken)) {
    npc.path = [];
    npc.retryTicks = PATIENCE_TICKS;
    return;
  }
  const next = npc.path.shift();
  if (!next) return;
  const from = npc.position;
  npc.heading = headingBetween(from, next, npc.heading);
  npc.position = next;
  npc.activity = null;
  npc.patience = 0;
  npc.strideTicks = STROLL_TICKS_PER_TILE - 1;
  if (street.get(tileKey(from)) === npc) street.delete(tileKey(from));
  street.set(tileKey(next), npc);
  moves.push({ from, movement: { entityId: npc.entityId, position: next, heading: npc.heading, ticks: STROLL_TICKS_PER_TILE } });
}
