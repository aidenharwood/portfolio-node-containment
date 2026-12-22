import type { DressingTheme } from '../../packages/shared/src/content/prefabs/types.ts';
import type { Facing, TileRect } from '../../packages/shared/src/world/geometry.ts';
import type { TileKindId } from '../../packages/shared/src/world/tiles.ts';
import type { Drawing, Spot } from './drawing.ts';

export interface BuildingRoom {
  readonly id: string;
  readonly rect: readonly [x: number, y: number, width: number, height: number];
  readonly floor: TileKindId;
  readonly theme: DressingTheme;
  readonly also?: readonly DressingTheme[];
  readonly light?: readonly [color: string, intensity: number, radius: number];
  readonly name?: string;
  readonly hostile?: boolean;
}

export type Piece = readonly [object: string, x: number, y: number, facing?: Facing];

export interface StoreyPlan {
  readonly rows: readonly string[];
  readonly rooms: readonly BuildingRoom[];
  readonly pieces: readonly Piece[];
  readonly people?: readonly (readonly [npc: string, x: number, y: number])[];
  readonly enemies?: readonly (readonly [creature: string, x: number, y: number])[];
}

export function raise(plan: Drawing, [left, top]: Spot, { rows, rooms, pieces, people = [], enemies = [] }: StoreyPlan): void {
  const width = rows[0]!.length;
  for (const [y, row] of rows.entries()) {
    if (row.length !== width) throw new Error(`row ${y} of a storey is ${row.length} tiles wide, not ${width}`);
    [...row].forEach((tile, x) => tile !== '?' && plan.paint(left + x, top + y, 1, 1, tile));
  }
  for (const { id, rect: [x, y, wide, tall], light, name, hostile, ...room } of rooms) {
    const rect: TileRect = { x: left + x, y: top + y, width: wide, height: tall };
    plan.room(id, rect, { ...room, ...(name ? { name, safe: !hostile } : {}) });
    if (light) plan.light(rect.x + Math.floor((wide - 1) / 2), rect.y + Math.floor((tall - 1) / 2), ...light);
  }
  for (const [object, x, y, facing] of pieces) plan.put(object, left + x, top + y, facing);
  for (const [npc, x, y] of people) plan.person(npc, left + x, top + y);
  for (const [creature, x, y] of enemies) plan.enemy(creature, left + x, top + y);
}
