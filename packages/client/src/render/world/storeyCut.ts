import type { ChunkKey, TilePoint } from '@containment/shared';
import type { ShellView } from './chunkView.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { roofPlanOf, segmentHitsBox, type Point3 } from './roofs.ts';
import { planeOf, shellPlanOf } from './storeyShells.ts';

export interface ActivePlane {
  readonly storey: number;
  readonly draws: (chunk: ChunkKey) => boolean;
}

export const STREET_PLANE: ActivePlane = { storey: 0, draws: () => false };

export interface ShelledChunk {
  readonly key: ChunkKey;
  readonly shells: readonly ShellView[];
}

const SIGHT_REACH = 5;
const SIGHT_POINTS = 8;
const HEAD_ROOM = 1;
const LINGER = 0.6;

export function sightlines(plane: OwnedLayout, focus: Point3, feet: number): Point3[] {
  const lines: Point3[] = [{ x: focus.x, y: focus.y + HEAD_ROOM, z: focus.z }, { x: focus.x, y: feet, z: focus.z }];
  const buildings = roofPlanOf(plane);
  for (let point = 0; point < SIGHT_POINTS; point++) {
    const angle = (point / SIGHT_POINTS) * Math.PI * 2;
    const x = focus.x + Math.cos(angle) * SIGHT_REACH;
    const z = focus.z + Math.sin(angle) * SIGHT_REACH;
    if (!buildings.buildingAt({ x: Math.round(x), y: Math.round(z) })) lines.push({ x, y: feet, z });
  }
  return lines;
}

function blocks({ box: [x0, y0, z0, x1, y1, z1] }: ShellView, lingering: boolean, camera: Point3, lines: readonly Point3[]): boolean {
  const margin = lingering ? LINGER : 0;
  const box = [x0 - margin, y0 - margin, z0 - margin, x1 + margin, y1 + margin, z1 + margin] as const;
  return lines.some((line) => segmentHitsBox(camera, line, box));
}

export class StoreyCut {
  private readonly street: OwnedLayout;
  private lifted: ReadonlySet<number> = new Set();

  constructor(street: OwnedLayout) {
    this.street = street;
  }

  private liftedFrom(chunks: readonly ShelledChunk[], storey: number, camera: Point3, lines: readonly Point3[], self: TilePoint | null): ReadonlySet<number> {
    const plane = planeOf(this.street, storey);
    const lifted = new Set<number>();
    if (!plane) return lifted;
    const indoors = self && roofPlanOf(plane).buildingAt(self) ? shellPlanOf(this.street).groupAt(storey, self) : null;
    if (indoors !== null) lifted.add(indoors);
    for (const { shells } of chunks) {
      for (const shell of shells) {
        if (shell.hung || shell.storey <= storey || lifted.has(shell.group)) continue;
        if (blocks(shell, this.lifted.has(shell.group), camera, lines)) lifted.add(shell.group);
      }
    }
    return lifted;
  }

  update(chunks: readonly ShelledChunk[], { storey, draws }: ActivePlane, camera: Point3, focus: Point3, feet: number, self: TilePoint | null): void {
    const plane = planeOf(this.street, storey);
    const lines = plane ? sightlines(plane, focus, feet) : [];
    this.lifted = this.liftedFrom(chunks, storey, camera, lines, self);
    for (const { key, shells } of chunks) {
      const replaced = draws(key);
      for (const shell of shells) {
        const inTheWay = shell.storey > storey && (this.lifted.has(shell.group) || (shell.hung === true && blocks(shell, shell.hidden, camera, lines)));
        const hidden = shell.storey === storey ? replaced : inTheWay;
        if (hidden === shell.hidden) continue;
        shell.hidden = hidden;
        shell.batch.setHidden(shell.index, hidden);
      }
    }
  }
}
