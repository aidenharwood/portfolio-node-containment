import type { Facing, TilePoint } from '../../packages/shared/src/world/geometry.ts';
import type { NpcActivity, NpcStop, Routine } from '../../packages/shared/src/world/routine.ts';
import type { Drawing } from './drawing.ts';

const POST_TICKS = 200;
const STAY_TICKS = 160;

export const via = (x: number, y: number): NpcStop => ({ x, y, waitTicks: 0 });

export const wait = (x: number, y: number, facing: Facing): NpcStop => ({ x, y, waitTicks: STAY_TICKS, facing });

export const busy = (doing: NpcActivity, x: number, y: number, facing?: Facing): NpcStop => ({ x, y, waitTicks: STAY_TICKS, doing, ...(facing ? { facing } : {}) });

export type Corner = readonly [x: number, y: number];

export interface CrowdedDistrict {
  readonly id: string;
  readonly left: number;
  readonly width: number;
}

export interface Crowd {
  circuit(name: string, cast: readonly string[], corners: readonly Corner[]): void;
  cityCircuit(name: string, cast: readonly string[], levelCorners: readonly Corner[]): void;
  round(name: string, npc: string, stops: Routine): void;
  post(npc: string, doing: NpcActivity, x: number, y: number, facing?: Facing): void;
  watcher(npc: string, x: number, y: number, facing: Facing): void;
  pair(first: string, second: string, x: number, y: number): void;
}

function tilesAlong([fromX, fromY]: Corner, [toX, toY]: Corner): TilePoint[] {
  if (fromX !== toX && fromY !== toY) throw new Error(`A circuit turns at right angles, but ${fromX},${fromY} and ${toX},${toY} are not in line.`);
  const step = { x: Math.sign(toX - fromX), y: Math.sign(toY - fromY) };
  return Array.from({ length: Math.abs(toX - fromX) + Math.abs(toY - fromY) }, (_, index) => ({ x: fromX + step.x * index, y: fromY + step.y * index }));
}

function evenlySpaced(corners: readonly Corner[], count: number): Routine[] {
  const lap = corners.flatMap((corner, leg) => tilesAlong(corner, corners[(leg + 1) % corners.length]!).map((tile) => ({ tile, leg })));
  return Array.from({ length: count }, (_, index) => {
    const { tile, leg } = lap[Math.floor((index * lap.length) / count)]!;
    const ahead = [...corners.slice(leg + 1), ...corners.slice(0, leg + 1)].filter(([x, y]) => x !== tile.x || y !== tile.y);
    return [tile, ...ahead.map(([x, y]) => ({ x, y }))].map(({ x, y }) => via(x, y));
  });
}

export function crowdOf(plan: Drawing, { id, left, width }: CrowdedDistrict): Crowd {
  let posted = 0;
  const stand = (npc: string, stop: NpcStop): void => plan.person(npc, stop.x, stop.y, [stop], `${id}-post-${++posted}`);
  const post: Crowd['post'] = (npc, doing, x, y, facing) => stand(npc, { ...busy(doing, x, y, facing), waitTicks: POST_TICKS });
  const circuit: Crowd['circuit'] = (name, cast, corners) =>
    evenlySpaced(corners, cast.length).forEach((routine, index) => {
      const { x, y } = routine[0]!;
      if (x >= 0 && x < width) plan.person(cast[index]!, x, y, routine, `${id}-${name}-${index + 1}`);
    });
  return {
    circuit,
    cityCircuit: (name, cast, levelCorners) => circuit(name, cast, levelCorners.map(([x, y]): Corner => [x - left, y])),
    round: (name, npc, stops) => plan.person(npc, stops[0]!.x, stops[0]!.y, stops, `${id}-${name}`),
    post,
    watcher: (npc, x, y, facing) => stand(npc, { ...wait(x, y, facing), waitTicks: POST_TICKS }),
    pair: (first, second, x, y) => {
      post(first, 'chat', x, y, 'east');
      post(second, 'chat', x + 1, y, 'west');
    },
  };
}
