import type { Facing } from '../../packages/shared/src/world/geometry.ts';
import { routineAt, type NpcActivity, type NpcStop, type Routine } from '../../packages/shared/src/world/routine.ts';
import type { Drawing } from './drawing.ts';

const POST_TICKS = 200;

export const via = (x: number, y: number): NpcStop => ({ x, y, waitTicks: 0 });

export const wait = (x: number, y: number, waitTicks: number, facing?: Facing): NpcStop => ({ x, y, waitTicks, ...(facing ? { facing } : {}) });

export const busy = (doing: NpcActivity, x: number, y: number, waitTicks: number, facing?: Facing): NpcStop => ({ x, y, waitTicks, doing, ...(facing ? { facing } : {}) });

export const sweeping = (tiles: readonly (readonly [x: number, y: number])[], facing: Facing): Routine => tiles.map(([x, y]) => busy('sweep', x, y, 14, facing));

export interface CrowdedDistrict {
  readonly id: string;
  readonly left: number;
  readonly width: number;
}

export interface Crowd {
  loop(name: string, cast: readonly string[], stops: Routine): void;
  through(name: string, cast: readonly string[], levelStops: Routine): void;
  post(npc: string, doing: NpcActivity, x: number, y: number, facing?: Facing): void;
  watcher(npc: string, x: number, y: number, facing: Facing): void;
  pair(first: string, second: string, x: number, y: number): void;
}

export function crowdOf(plan: Drawing, { id, left, width }: CrowdedDistrict): Crowd {
  let posted = 0;
  const stand = (npc: string, stop: NpcStop): void => plan.person(npc, stop.x, stop.y, [stop], `${id}-post-${++posted}`);
  const post: Crowd['post'] = (npc, doing, x, y, facing) => stand(npc, busy(doing, x, y, POST_TICKS, facing));
  const spread = (name: string, cast: readonly string[], stops: Routine): void =>
    cast.forEach((npc, index) => {
      const start = Math.floor((index * stops.length) / cast.length);
      const routine = [...stops.slice(start), ...stops.slice(0, start)];
      const { x, y } = routine[0]!;
      if (x >= 0 && x < width) plan.person(npc, x, y, routine, `${id}-${name}-${index + 1}`);
    });
  return {
    loop: spread,
    through: (name, cast, levelStops) => spread(name, cast, routineAt(levelStops, { x: -left, y: 0 })),
    post,
    watcher: (npc, x, y, facing) => stand(npc, wait(x, y, POST_TICKS, facing)),
    pair: (first, second, x, y) => {
      post(first, 'chat', x, y, 'east');
      post(second, 'chat', x + 1, y, 'west');
    },
  };
}
