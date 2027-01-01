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
  readonly far?: boolean;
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

const blocks = (shell: ShellView, lingering: boolean, camera: Point3, lines: readonly Point3[]): boolean => {
  for (const line of lines) if (segmentHitsBox(camera, line, shell.box, lingering ? LINGER : 0)) return true;
  return false;
};

interface Applied {
  readonly lifted: ReadonlySet<number>;
  readonly storey: number;
  readonly storeysAbove: boolean;
  readonly replaced: boolean;
}

const sameSet = (one: ReadonlySet<number>, other: ReadonlySet<number>): boolean => {
  if (one.size !== other.size) return false;
  for (const entry of one) if (!other.has(entry)) return false;
  return true;
};

export class StoreyCut {
  private readonly street: OwnedLayout;
  private lifted: ReadonlySet<number> = new Set();
  private readonly applied = new WeakMap<readonly ShellView[], Applied>();
  private readonly hung = new WeakMap<readonly ShellView[], readonly ShellView[]>();

  constructor(street: OwnedLayout) {
    this.street = street;
  }

  private liftedFrom(chunks: readonly ShelledChunk[], storey: number, camera: Point3, lines: readonly Point3[], self: TilePoint | null): ReadonlySet<number> {
    const plane = planeOf(this.street, storey);
    const lifted = new Set<number>();
    if (!plane) return lifted;
    const indoors = self && roofPlanOf(plane).buildingAt(self) ? shellPlanOf(this.street).groupAt(storey, self) : null;
    if (indoors !== null) lifted.add(indoors);
    for (const { shells, far } of chunks) {
      if (far) continue;
      for (const shell of shells) {
        if (shell.hung || shell.storey <= storey || lifted.has(shell.group)) continue;
        if (blocks(shell, this.lifted.has(shell.group), camera, lines)) lifted.add(shell.group);
      }
    }
    return lifted;
  }

  private hungFrom(shells: readonly ShellView[]): readonly ShellView[] {
    let hung = this.hung.get(shells);
    if (!hung) this.hung.set(shells, (hung = shells.filter((shell) => shell.hung === true)));
    return hung;
  }

  update(chunks: readonly ShelledChunk[], { storey, draws }: ActivePlane, camera: Point3, focus: Point3, feet: number, self: TilePoint | null, storeysAbove = true): void {
    const plane = planeOf(this.street, storey);
    const lines = plane ? sightlines(plane, focus, feet) : [];
    const lifted = this.liftedFrom(chunks, storey, camera, lines, self);
    if (!sameSet(lifted, this.lifted)) this.lifted = lifted;
    for (const { key, shells } of chunks) {
      const replaced = draws(key);
      const before = this.applied.get(shells);
      const settled = before !== undefined && before.lifted === this.lifted && before.storey === storey && before.storeysAbove === storeysAbove && before.replaced === replaced;
      if (!settled) this.applied.set(shells, { lifted: this.lifted, storey, storeysAbove, replaced });
      for (const shell of settled ? this.hungFrom(shells) : shells) {
        const inTheWay = shell.storey > storey && (!storeysAbove || this.lifted.has(shell.group) || (shell.hung === true && blocks(shell, shell.hidden, camera, lines)));
        const hidden = shell.storey === storey ? replaced : inTheWay;
        if (hidden === shell.hidden) continue;
        shell.hidden = hidden;
        shell.batch.setHidden(shell.index, hidden);
      }
    }
  }
}
