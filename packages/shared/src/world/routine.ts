import type { Facing, TilePoint } from './geometry.ts';

export const NPC_ACTIVITIES = ['sit', 'perch', 'sweep', 'browse', 'tend', 'chat', 'lean', 'warm'] as const;
export type NpcActivity = (typeof NPC_ACTIVITIES)[number];
export type EntityActivity = NpcActivity | 'work';

export interface NpcStop extends TilePoint {
  readonly waitTicks: number;
  readonly doing?: NpcActivity;
  readonly facing?: Facing;
}

export type Routine = readonly NpcStop[];

export const STROLL_TICKS_PER_TILE = 2;
const STROLL_TICKS_PER_DIAGONAL = 3;
export const SHORTEST_STAY_TICKS = 100;

export const strollTicks = (from: TilePoint, to: TilePoint): number => (from.x !== to.x && from.y !== to.y ? STROLL_TICKS_PER_DIAGONAL : STROLL_TICKS_PER_TILE);

export const isSeated = (activity: NpcActivity | null | undefined): boolean => activity === 'sit' || activity === 'perch';

export const routineAt = (routine: Routine, origin: TilePoint): Routine => routine.map((stop) => ({ ...stop, x: stop.x + origin.x, y: stop.y + origin.y }));
