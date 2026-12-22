import type { TileLayout, TileRect } from '@containment/shared';
import { TEXTURE } from '../../lowpoly/textureIds.ts';
import { noise3 } from '../surface/tint.ts';
import { inkOn, scaled, UP, type GroundSheets, type Rgb, type Spot } from './surfaceSheet.ts';
import { trackPieceAt, type TrackSide } from './trackPieces.ts';

const GAUGE = 0.62;
const RAIL = { foot: 0.07, head: 0.045, tall: 0.13, hex: 0x8a9aa6, side: 0x4c5660 } as const;
const SLEEPER = { reach: 0.86, half: 0.11, tall: 0.045, hex: 0x4a4038 } as const;
const PER_TILE = 2;
const BENDS = 6;

type Height = (x: number, z: number) => number;

function railRun(sheets: GroundSheets, path: readonly Spot[], heightAt: Height): void {
  const { solid } = sheets;
  const layer = TEXTURE.plaster;
  const [top, flank] = [inkOn(RAIL.hex, layer), inkOn(RAIL.side, layer)];
  for (let index = 1; index < path.length; index++) {
    const [ax, az] = path[index - 1] as Spot;
    const [bx, bz] = path[index] as Spot;
    const length = Math.hypot(bx - ax, bz - az) || 1;
    const [nx, nz] = [-(bz - az) / length, (bx - ax) / length];
    const at = (x: number, z: number, across: number, rise: number, normal: Rgb, colour: Rgb): number => solid.flat({ x: x + nx * across, y: heightAt(x, z) + rise, z: z + nz * across, normal, colour }, layer);
    const strip = (from: readonly [number, number], to: readonly [number, number], normal: Rgb, colour: Rgb): void =>
      solid.quad(at(ax, az, to[0], to[1], normal, colour), at(ax, az, from[0], from[1], normal, colour), at(bx, bz, from[0], from[1], normal, colour), at(bx, bz, to[0], to[1], normal, colour));
    strip([RAIL.head, RAIL.tall], [-RAIL.head, RAIL.tall], UP, top);
    strip([RAIL.foot, 0], [RAIL.head, RAIL.tall], [nx, 0, nz], flank);
    strip([-RAIL.head, RAIL.tall], [-RAIL.foot, 0], [-nx, 0, -nz], flank);
  }
}

function sleeper(sheets: GroundSheets, x: number, z: number, dx: number, dz: number, heightAt: Height, reach: number = SLEEPER.reach): void {
  const { solid } = sheets;
  const layer = TEXTURE.planks;
  const colour = scaled(inkOn(SLEEPER.hex, layer), 0.8 + 0.4 * noise3(Math.round(x * 8), 0, Math.round(z * 8), 61));
  const [nx, nz] = [-dz, dx];
  const y = heightAt(x, z);
  const at = (along: number, across: number, rise: number, normal: Rgb): number => solid.flat({ x: x + dx * along + nx * across, y: y + rise, z: z + dz * along + nz * across, normal, colour }, layer, dx !== 0);
  const { half, tall } = SLEEPER;
  solid.quad(at(-half, -reach, tall, UP), at(-half, reach, tall, UP), at(half, reach, tall, UP), at(half, -reach, tall, UP));
  const ahead: Rgb = [dx, 0, dz];
  solid.quad(at(half, -reach, tall, ahead), at(half, reach, tall, ahead), at(half, reach, 0, ahead), at(half, -reach, 0, ahead));
  const behind: Rgb = [-dx, 0, -dz];
  solid.quad(at(-half, reach, tall, behind), at(-half, -reach, tall, behind), at(-half, -reach, 0, behind), at(-half, reach, 0, behind));
}

const parallel = (path: readonly Spot[], across: number): Spot[] =>
  path.map(([x, z], index) => {
    const [ax, az] = path[Math.max(0, index - 1)] as Spot;
    const [bx, bz] = path[Math.min(path.length - 1, index + 1)] as Spot;
    const length = Math.hypot(bx - ax, bz - az) || 1;
    return [x - ((bz - az) / length) * across, z + ((bx - ax) / length) * across];
  });

function straight(sheets: GroundSheets, from: Spot, to: Spot, heightAt: Height, sleepers = true): void {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [dx, dz] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const joints = Math.max(1, Math.round(length * 2));
  const path = Array.from({ length: joints + 1 }, (_, index): Spot => [from[0] + dx * length * (index / joints), from[1] + dz * length * (index / joints)]);
  for (const side of [-1, 1] as const) railRun(sheets, parallel(path, side * GAUGE), heightAt);
  if (!sleepers) return;
  const count = Math.round(length * PER_TILE);
  for (let index = 0; index < count; index++) {
    const share = ((index + 0.5) / count) * length;
    sleeper(sheets, from[0] + dx * share, from[1] + dz * share, dx, dz, heightAt);
  }
}

const CORNERS: readonly { readonly sides: readonly [TrackSide, TrackSide]; readonly at: readonly [number, number]; readonly turn: number }[] = [
  { sides: ['north', 'west'], at: [0, 0], turn: 0 },
  { sides: ['north', 'east'], at: [2, 0], turn: Math.PI / 2 },
  { sides: ['south', 'east'], at: [2, 2], turn: Math.PI },
  { sides: ['south', 'west'], at: [0, 2], turn: -Math.PI / 2 },
];

function block(sheets: GroundSheets, bx: number, by: number, open: ReadonlySet<TrackSide>, heightAt: Height): void {
  const [x, z] = [bx - 0.5, by - 0.5];
  let laid = false;
  if (open.has('west') && open.has('east')) {
    straight(sheets, [x, z + 1], [x + 2, z + 1], heightAt);
    laid = true;
  }
  if (open.has('north') && open.has('south')) {
    straight(sheets, [x + 1, z], [x + 1, z + 2], heightAt, !laid);
    laid = true;
  }
  for (const { sides, at, turn } of CORNERS) {
    if (!sides.every((side) => open.has(side))) continue;
    const [cx, cz] = [x + at[0], z + at[1]];
    const path = Array.from({ length: BENDS + 1 }, (_, index): Spot => {
      const angle = turn + (index / BENDS) * (Math.PI / 2);
      return [cx + Math.cos(angle), cz + Math.sin(angle)];
    });
    for (const side of [-1, 1] as const) railRun(sheets, parallel(path, side * GAUGE), heightAt);
    if (laid) continue;
    for (let index = 0; index < 3; index++) {
      const angle = turn + ((index + 0.5) / 3) * (Math.PI / 2);
      sleeper(sheets, cx + Math.cos(angle), cz + Math.sin(angle), -Math.sin(angle), Math.cos(angle), heightAt, 0.7);
    }
  }
}

export function layTrack(sheets: GroundSheets, layout: TileLayout, region: TileRect): void {
  const isTrack = (x: number, y: number): boolean => layout.tileAt({ x, y }) === 'track';
  for (let ty = region.y; ty < region.y + region.height; ty++) {
    for (let tx = region.x; tx < region.x + region.width; tx++) {
      if (!isTrack(tx, ty)) continue;
      const piece = trackPieceAt(layout, tx, ty);
      const heightAt: Height = (x, z) => sheets.groundAt(x, z);
      if (piece.kind === 'block') {
        if (piece.x === tx && piece.y === ty) block(sheets, piece.x, piece.y, piece.open, heightAt);
        continue;
      }
      const [ax, ay] = piece.axis === 'x' ? [0, 1] : [1, 0];
      if (isTrack(tx - ax, ty - ay) && trackPieceAt(layout, tx - ax, ty - ay).kind === 'straight') continue;
      const offset = isTrack(tx + ax, ty + ay) ? 0.5 : 0;
      const [cx, cz] = [tx + ax * offset, ty + ay * offset];
      straight(sheets, [cx - ay / 2, cz - ax / 2], [cx + ay / 2, cz + ax / 2], heightAt);
    }
  }
}
