import type { Facing, TilePoint } from './geometry.ts';

export const NPC_ACTIVITIES = ['sit', 'perch', 'sweep', 'browse', 'tend', 'chat', 'lean', 'warm'] as const;
export type NpcActivity = (typeof NPC_ACTIVITIES)[number];

export interface NpcStop extends TilePoint {
  readonly waitTicks: number;
  readonly doing?: NpcActivity;
  readonly facing?: Facing;
}

export type Routine = readonly NpcStop[];

export const STROLL_TICKS_PER_TILE = 2;

export const isSeated = (activity: NpcActivity | null | undefined): boolean => activity === 'sit' || activity === 'perch';

export const routineAt = (routine: Routine, origin: TilePoint): Routine => routine.map((stop) => ({ ...stop, x: stop.x + origin.x, y: stop.y + origin.y }));
