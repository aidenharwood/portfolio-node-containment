import { findPath, samePoint, walkableTilesNear, type TilePoint } from '@containment/shared';
import type { ActiveZone } from './worldState.ts';

type Floor = Pick<ActiveZone, 'definition' | 'grid'>;

// A local waypoint temporarily takes the place of the journal's floor arrows.
// Include the origin because the renderer puts a chevron between each pair.
export class FacilityRoute {
  private path: readonly TilePoint[] | null = null;

  clear(): void {
    this.path = null;
  }

  pin(zone: Floor, from: TilePoint, point: TilePoint): void {
    const { id, scene } = zone.definition;
    if (id !== 'site-09' || point.x < 0 || point.y < 0 || point.x >= scene.width || point.y >= scene.height) return;
    const to = walkableTilesNear(zone.grid, point, from)[0];
    if (to) this.plan(zone, from, to);
  }

  private plan(zone: Floor, from: TilePoint, to: TilePoint): void {
    const { width, height } = zone.definition.scene;
    const steps = findPath(zone.grid, { from, to, maxSearchNodes: width * height });
    this.path = steps?.length ? [from, ...steps] : null;
  }

  current(zone: Floor | null, from?: TilePoint): readonly TilePoint[] | null {
    if (!this.path) return null;
    if (!from || zone?.definition.id !== 'site-09' || samePoint(from, this.path.at(-1)!)) {
      this.clear();
    } else if (!samePoint(from, this.path[0]!)) {
      const index = this.path.findIndex(point => samePoint(point, from));
      if (index > 0) this.path = this.path.slice(index);
      else this.plan(zone, from, this.path.at(-1)!);
    }
    return this.path;
  }
}
