import { walkingGrids } from './cityPaths.ts';
import { findPath, samePoint, walkableTilesNear, type TilePoint } from '@containment/shared';
import type { ActiveZone } from './worldState.ts';

type Floor = Pick<ActiveZone, 'definition' | 'grid'>;

export class FacilityRoute {
  private floorId: string | null = null;
  private path: readonly TilePoint[] | null = null;

  clear(): void {
    this.path = null;
    this.floorId = null;
  }

  pin(zone: Floor, from: TilePoint, point: TilePoint): void {
    const { width, height } = zone.definition.layout;
    if (point.x < 0 || point.y < 0 || point.x >= width || point.y >= height) return;
    const to = walkableTilesNear(zone.grid, point, from)[0];
    if (to) this.plan(zone, from, to);
  }

  private plan(zone: Floor, from: TilePoint, to: TilePoint): void {
    const { width, height } = zone.definition.layout;
    this.clear();
    for (const grid of walkingGrids(zone.definition, zone.grid, from, to)) {
      const steps = findPath(grid, { from, to, maxSearchNodes: width * height });
      if (steps === null) continue;
      if (steps.length) {
        this.floorId = zone.definition.id;
        this.path = [from, ...steps];
      }
      break;
    }
  }

  current(zone: Floor | null, from?: TilePoint): readonly TilePoint[] | null {
    if (!this.path) return null;
    if (!from || !zone || zone.definition.id !== this.floorId || samePoint(from, this.path.at(-1)!)) {
      this.clear();
    } else if (!samePoint(from, this.path[0]!)) {
      const index = this.path.findIndex(point => samePoint(point, from));
      if (index > 0) this.path = this.path.slice(index);
      else this.plan(zone, from, this.path.at(-1)!);
    }
    return this.path;
  }
}
