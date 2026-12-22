import { TILE_KINDS, type DecalCell, type TileKindId, type TileRect } from '@containment/shared';
import { TEXTURE } from '../../lowpoly/surfaces.ts';
import { darken, mix, noise3 } from '../voxel/palette.ts';
import type { VoxelMeshes } from '../voxel/voxelMesher.ts';
import { bedOf, BED_DEPTH, groundAt, isLiquid, pointOf, surfaceOf, type TileSurface } from './ground.ts';
import { earthLook, FLOOR, groundKindAt, hardLook, landAt, NATURAL_SLOT, naturalColour, naturalOf, wearAt, type GroundLook } from './groundLooks.ts';
import { markGround } from './groundMarks.ts';
import { dominantLand, type LandPalette, type LandSpot } from './landPalette.ts';
import { besideKind, type OwnedLayout } from './ownedLayout.ts';
import { cityLook } from './cityGround.ts';
import { GroundSheets, inkOn, LIFT, PLAIN, rgbOf, scaled, SPLAT, UP, type Rgb, type SheetPoint, type Weights } from './surfaceSheet.ts';
import { layTrack } from './trackMesh.ts';
import { STEP_HEIGHT, ZONE_MESH_ORIGIN } from './worldScale.ts';

const VOID_FLOOR = ZONE_MESH_ORIGIN[1];
const EPSILON = 0.004;
const GRIME = 0.62;
const GRIME_REACH = 0.24;
const SHADED_BY_TREES = 0.8;

type Side = 'north' | 'south' | 'west' | 'east';

const SIDES: readonly Side[] = ['north', 'south', 'west', 'east'];
const OUTWARD: Readonly<Record<Side, readonly [number, number]>> = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };
const OPPOSITE: Readonly<Record<Side, Side>> = { north: 'south', south: 'north', west: 'east', east: 'west' };
const ALONG: Readonly<Record<Side, readonly [number, number]>> = { north: [1, 0], south: [1, 0], west: [0, 1], east: [0, 1] };

const FAN: readonly (readonly [number, number])[] = [[-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1]];

const isWall = (kind: TileKindId): boolean => TILE_KINDS[kind].structure === 'wall';
const isBlock = (kind: TileKindId, aloft = false): boolean => isWall(kind) && kind !== 'fence' && kind !== 'trees' && !(aloft && kind === 'barrier');

interface Joint {
  readonly colour: Rgb;
  readonly weights: Weights;
}

export class GroundBuilder {
  readonly sheets: GroundSheets;
  private readonly layout: OwnedLayout;
  private readonly region: TileRect;
  private readonly joints = new Map<number, Joint>();
  private readonly surfaces = new Map<number, TileSurface | null>();
  private readonly kinds = new Map<number, TileKindId>();
  private readonly lands = new Map<number, LandSpot>();
  private readonly deep: { readonly x: number; readonly y: number; readonly step: number; readonly kind: TileKindId }[] = [];

  constructor(layout: OwnedLayout, region: TileRect) {
    this.layout = layout;
    this.region = region;
    this.sheets = new GroundSheets(region, (x, z) => groundAt(layout, x, z));
  }

  row(ty: number): void {
    const { x, width } = this.region;
    for (let tx = x; tx < x + width; tx++) this.tile(tx, ty);
  }

  finish(decals: ReadonlyMap<string, readonly DecalCell[]> | undefined): void {
    this.layBeds();
    layTrack(this.sheets, this.layout, this.region);
    markGround(this.sheets, this.layout, this.region, decals);
  }

  meshes(): VoxelMeshes {
    return { solid: this.sheets.solid.geometry(), emissive: this.sheets.glow.geometry(), glass: this.sheets.film.geometry() };
  }

  private keyOf(tx: number, ty: number): number {
    return (ty + 2) * (this.layout.width + 4) + tx + 2;
  }

  private groundOf(tx: number, ty: number): TileKindId {
    const key = this.keyOf(tx, ty);
    let kind = this.kinds.get(key);
    if (kind === undefined) {
      kind = groundKindAt(this.layout, tx, ty);
      this.kinds.set(key, kind);
    }
    return kind;
  }

  private spotOf(tx: number, ty: number): LandSpot {
    const key = this.keyOf(tx, ty);
    let land = this.lands.get(key);
    if (!land) {
      land = landAt(this.layout, tx, ty);
      this.lands.set(key, land);
    }
    return land;
  }

  private landOf(tx: number, ty: number): LandPalette {
    return dominantLand(this.spotOf(tx, ty));
  }

  private surface(tx: number, ty: number): TileSurface | null {
    const key = this.keyOf(tx, ty);
    let surface = this.surfaces.get(key);
    if (surface === undefined) {
      surface = isLiquid(this.layout.tileAt({ x: tx, y: ty })) ? bedOf(this.layout, tx, ty) : surfaceOf(this.layout, tx, ty);
      this.surfaces.set(key, surface);
    }
    return surface;
  }

  private levelOf(tx: number, ty: number): number {
    const kind = this.layout.tileAt({ x: tx, y: ty });
    if (kind === 'void') return VOID_FLOOR;
    const base = this.layout.heightAt({ x: tx, y: ty }) * STEP_HEIGHT;
    return isLiquid(kind) ? base - BED_DEPTH : base;
  }

  private heightOf(tx: number, ty: number, dx: number, dy: number): number {
    return this.surface(tx, ty)?.[pointOf(dx, dy)] ?? this.levelOf(tx, ty);
  }

  private naturalAt(tx: number, ty: number): ReturnType<typeof naturalOf> {
    return naturalOf(this.groundOf(tx, ty), this.landOf(tx, ty));
  }

  private grimeAt(px: number, py: number): number {
    let shade = 1;
    for (let ty = Math.floor(py / 2); ty <= Math.ceil(py / 2); ty++) {
      for (let tx = Math.floor(px / 2); tx <= Math.ceil(px / 2); tx++) {
        const kind = this.layout.tileAt({ x: tx, y: ty });
        if (isBlock(kind, this.layout.aloft)) return GRIME;
        if (kind === 'trees') shade = SHADED_BY_TREES;
      }
    }
    return shade;
  }

  private joint(px: number, py: number): Joint {
    const key = (py + 4) * (this.layout.width * 2 + 8) + px + 4;
    const known = this.joints.get(key);
    if (known) return known;
    const weights: [number, number, number, number] = [0, 0, 0, 0];
    const colour: [number, number, number] = [0, 0, 0];
    let total = 0;
    let wet = 0;
    for (let ty = Math.floor(py / 2); ty <= Math.ceil(py / 2); ty++) {
      for (let tx = Math.floor(px / 2); tx <= Math.ceil(px / 2); tx++) {
        if (this.layout.tileAt({ x: tx, y: ty }) === 'water') wet++;
        const natural = this.naturalAt(tx, ty);
        if (!natural) continue;
        const slot = NATURAL_SLOT[natural];
        const share = 0.35 + 1.3 * noise3(px, slot, py, 57);
        const ink = inkOn(naturalColour(natural, this.spotOf(tx, ty), tx, ty, px - tx * 2, py - ty * 2), SPLAT);
        weights[slot] += share;
        for (const channel of [0, 1, 2] as const) colour[channel] += ink[channel] * share;
        total += share;
      }
    }
    if (total === 0) return { colour: inkOn(FLOOR.silt, SPLAT), weights: [0, 1, 0, 0] };
    const shade = this.grimeAt(px, py) / total;
    let joint: Joint = { colour: scaled(colour, shade), weights: [weights[0] / total, weights[1] / total, weights[2] / total, weights[3] / total] };
    if (wet > 0) {
      const silt = inkOn(mix(FLOOR.wetSilt, FLOOR.silt, noise3(px, 1, py, 269) * 0.5), SPLAT);
      joint = { colour: [joint.colour[0] * 0.2 + silt[0] * 0.8, joint.colour[1] * 0.2 + silt[1] * 0.8, joint.colour[2] * 0.2 + silt[2] * 0.8], weights: [joint.weights[0] * 0.15, 0.6, 0.25, 0] };
    }
    this.joints.set(key, joint);
    return joint;
  }

  private slopeAcross(tx: number, ty: number, dx: number, dy: number, sx: number, sy: number): number {
    const own = this.heightOf(tx, ty, dx, dy);
    const along = sx !== 0 ? dx : dy;
    const inner = this.heightOf(tx, ty, sx !== 0 ? (dx === 0 ? -1 : 0) : dx, sy !== 0 ? (dy === 0 ? -1 : 0) : dy);
    if (along === 0) return this.heightOf(tx, ty, sx !== 0 ? 1 : dx, sy !== 0 ? 1 : dy) - inner;
    const nx = tx + (sx !== 0 ? dx : 0);
    const ny = ty + (sy !== 0 ? dy : 0);
    const joined = this.naturalAt(nx, ny) !== null && Math.abs(this.heightOf(nx, ny, sx !== 0 ? -dx : dx, sy !== 0 ? -dy : dy) - own) < EPSILON;
    if (!joined) return (own - inner) * 2 * along;
    return (this.heightOf(nx, ny, sx !== 0 ? 0 : dx, sy !== 0 ? 0 : dy) - inner) * along;
  }

  private normalAt(tx: number, ty: number, dx: number, dy: number): Rgb {
    const gx = this.slopeAcross(tx, ty, dx, dy, 1, 0);
    const gz = this.slopeAcross(tx, ty, dx, dy, 0, 1);
    if (gx === 0 && gz === 0) return UP;
    const length = Math.hypot(gx, 1, gz);
    return [-gx / length, 1 / length, -gz / length];
  }

  private naturalPoint(tx: number, ty: number, dx: number, dy: number): SheetPoint {
    const { colour, weights } = this.joint(tx * 2 + dx, ty * 2 + dy);
    return { x: tx + dx / 2, y: this.heightOf(tx, ty, dx, dy), z: ty + dy / 2, normal: this.normalAt(tx, ty, dx, dy), colour, weights };
  }

  private tile(tx: number, ty: number): void {
    const kind = this.layout.tileAt({ x: tx, y: ty });
    if (kind === 'void' || this.layout.opensAt?.({ x: tx, y: ty })) return;
    if (isLiquid(kind)) this.bed(tx, ty, kind);
    else if (this.naturalAt(tx, ty)) this.natural(tx, ty);
    else if (kind === 'track') this.ballast(tx, ty);
    else this.floor(tx, ty);
    for (const side of SIDES) {
      this.skirt(tx, ty, side);
      this.border(tx, ty, side);
    }
  }

  private natural(tx: number, ty: number): void {
    const { solid } = this.sheets;
    const centre = solid.flat(this.naturalPoint(tx, ty, 0, 0), SPLAT);
    const rim = FAN.map(([dx, dy]) => solid.flat(this.naturalPoint(tx, ty, dx, dy), SPLAT));
    rim.forEach((corner, index) => solid.face(centre, corner, rim[(index + 1) % rim.length] as number));
  }

  private bed(tx: number, ty: number, kind: TileKindId): void {
    const surface = this.surface(tx, ty);
    if (!surface) {
      this.deep.push({ x: tx, y: ty, step: this.layout.heightAt({ x: tx, y: ty }), kind });
      return;
    }
    const { solid } = this.sheets;
    const floor = this.levelOf(tx, ty);
    const point = (dx: number, dy: number): number => {
      const y = this.heightOf(tx, ty, dx, dy);
      const shelf = Math.max(0, Math.min(1, (y - floor) / (BED_DEPTH * 0.5)));
      return solid.flat({ x: tx + dx / 2, y, z: ty + dy / 2, normal: UP, colour: inkOn(mix(FLOOR.waterBed, FLOOR.wetSilt, shelf), SPLAT), weights: [0, 0.7, 0.3, 0] }, SPLAT);
    };
    const centre = point(0, 0);
    const rim = FAN.map(([dx, dy]) => point(dx, dy));
    rim.forEach((corner, index) => solid.face(centre, corner, rim[(index + 1) % rim.length] as number));
  }

  private layBeds(): void {
    const open = new Map(this.deep.map((tile) => [this.keyOf(tile.x, tile.y), tile] as const));
    for (const tile of this.deep) {
      if (!open.has(this.keyOf(tile.x, tile.y))) continue;
      const same = (x: number, y: number): boolean => {
        const other = open.get(this.keyOf(x, y));
        return other !== undefined && other.step === tile.step && other.kind === tile.kind;
      };
      let width = 1;
      while (same(tile.x + width, tile.y)) width++;
      let depth = 1;
      while (Array.from({ length: width }, (_, index) => index).every((index) => same(tile.x + index, tile.y + depth))) depth++;
      for (let y = tile.y; y < tile.y + depth; y++) for (let x = tile.x; x < tile.x + width; x++) open.delete(this.keyOf(x, y));
      const y = this.levelOf(tile.x, tile.y);
      const colour = rgbOf(tile.kind === 'water' ? FLOOR.waterBed : FLOOR.coolantBed);
      const { solid } = this.sheets;
      const at = (x: number, z: number): number => solid.flat({ x, y, z, normal: UP, colour }, PLAIN);
      solid.quad(at(tile.x - 0.5, tile.y - 0.5), at(tile.x - 0.5, tile.y + depth - 0.5), at(tile.x + width - 0.5, tile.y + depth - 0.5), at(tile.x + width - 0.5, tile.y - 0.5));
    }
  }

  private lookAt(tx: number, ty: number): GroundLook {
    const kind = this.groundOf(tx, ty);
    return cityLook(this.layout, kind, tx, ty) ?? hardLook(kind, this.landOf(tx, ty), tx, ty);
  }

  private floor(tx: number, ty: number): void {
    const kind = this.groundOf(tx, ty);
    const { layer, hex, turned } = this.lookAt(tx, ty);
    const ink = inkOn(hex, layer);
    const y = this.levelOf(tx, ty);
    const walled = (dx: number, dy: number): boolean => isBlock(besideKind(this.layout, tx, ty, tx + dx, ty + dy), this.layout.aloft);
    const hidden = isBlock(this.layout.tileAt({ x: tx, y: ty }), this.layout.aloft);
    const [west, east, north, south] = hidden ? [false, false, false, false] : [walled(-1, 0), walled(1, 0), walled(0, -1), walled(0, 1)];
    const cuts = (low: boolean, high: boolean): number[] => [-0.5, ...(low ? [-0.5 + GRIME_REACH] : []), ...(high ? [0.5 - GRIME_REACH] : []), 0.5];
    const xs = cuts(west, east);
    const zs = cuts(north, south);
    const { solid } = this.sheets;
    const grid = zs.map((z) => xs.map((x) => {
      const grimy = (west && x === -0.5) || (east && x === 0.5) || (north && z === -0.5) || (south && z === 0.5);
      const corner = Math.abs(x) === 0.5 && Math.abs(z) === 0.5 && !hidden;
      const shade = grimy || (corner && walled(Math.sign(x), Math.sign(z))) ? GRIME : 1;
      return solid.flat({ x: tx + x, y, z: ty + z, normal: UP, colour: scaled(ink, wearAt(kind, tx + x, ty + z) * shade) }, layer, turned);
    }));
    for (let row = 1; row < zs.length; row++) {
      for (let column = 1; column < xs.length; column++) {
        const at = (r: number, c: number): number => (grid[r] as number[])[c] as number;
        solid.quad(at(row - 1, column - 1), at(row, column - 1), at(row, column), at(row - 1, column));
      }
    }
  }

  private ballast(tx: number, ty: number): void {
    const { layer, hex } = this.lookAt(tx, ty);
    const { solid } = this.sheets;
    const corner = (dx: number, dy: number): number =>
      solid.flat({ x: tx + dx / 2, y: this.heightOf(tx, ty, dx, dy), z: ty + dy / 2, normal: UP, colour: scaled(inkOn(hex, layer), 0.85 + 0.3 * noise3(tx * 2 + dx, 0, ty * 2 + dy, 17)) }, layer);
    if (!this.surface(tx, ty)) {
      solid.quad(corner(-1, -1), corner(-1, 1), corner(1, 1), corner(1, -1));
      return;
    }
    const centre = corner(0, 0);
    const rim = FAN.map(([dx, dy]) => corner(dx, dy));
    rim.forEach((at, index) => solid.face(centre, at, rim[(index + 1) % rim.length] as number));
  }

  private edgeOf(tx: number, ty: number, side: Side): readonly [number, number, number] {
    const [ox, oy] = OUTWARD[side];
    const [ax, ay] = ALONG[side];
    return [this.heightOf(tx, ty, ox - ax, oy - ay), this.heightOf(tx, ty, ox, oy), this.heightOf(tx, ty, ox + ax, oy + ay)];
  }

  private skirt(tx: number, ty: number, side: Side): void {
    const [ox, oy] = OUTWARD[side];
    if (this.layout.aloft && this.layout.tileAt({ x: tx + ox, y: ty + oy }) === 'void') return;
    const kind = this.layout.tileAt({ x: tx, y: ty });
    if (isLiquid(kind) && isLiquid(this.layout.tileAt({ x: tx + ox, y: ty + oy })) && this.levelOf(tx, ty) <= this.levelOf(tx + ox, ty + oy)) return;
    const own = this.edgeOf(tx, ty, side);
    const beyond = this.edgeOf(tx + ox, ty + oy, OPPOSITE[side]);
    const drops = own.map((height, index) => height - (beyond[index] as number));
    if (drops.every((drop) => drop <= EPSILON)) return;
    const level = own[0] === own[1] && own[1] === own[2] && beyond[0] === beyond[1] && beyond[1] === beyond[2];
    const spans: readonly (readonly [number, number])[] = level ? [[0, 2]] : [[0, 1], [1, 2]];
    const look = earthLook(this.groundOf(tx, ty), this.landOf(tx, ty));
    const [top, bottom] = [inkOn(look.top, look.layer), inkOn(look.bottom, look.layer)];
    const [ax, ay] = ALONG[side];
    const normal: Rgb = [ox, 0, oy];
    const { solid } = this.sheets;
    for (const [from, to] of spans) {
      if ((drops[from] as number) <= EPSILON && (drops[to] as number) <= EPSILON) continue;
      const corner = (index: number, low: boolean): number => {
        const share = index / 2 - 0.5;
        const x = tx + ox / 2 + ax * share;
        const z = ty + oy / 2 + ay * share;
        const high = own[index] as number;
        const y = low ? Math.min(high, beyond[index] as number) : high;
        return solid.upright({ x, y, z, normal, colour: low ? bottom : top }, look.layer, ax !== 0 ? x : z);
      };
      const [a, b, c, d] = [corner(from, false), corner(from, true), corner(to, true), corner(to, false)];
      if (side === 'south' || side === 'west') solid.quad(a, b, c, d);
      else solid.quad(d, c, b, a);
    }
  }

  private flushNatural(tx: number, ty: number, side: Side): boolean {
    const [ox, oy] = OUTWARD[side];
    return this.naturalAt(tx + ox, ty + oy) !== null && this.layout.heightAt({ x: tx + ox, y: ty + oy }) === this.layout.heightAt({ x: tx, y: ty }) && !isBlock(this.layout.tileAt({ x: tx + ox, y: ty + oy }));
  }

  private border(tx: number, ty: number, side: Side): void {
    const kind = this.layout.tileAt({ x: tx, y: ty });
    if (TILE_KINDS[kind].structure !== 'floor' || kind === 'track' || kind === 'door' || this.naturalAt(tx, ty)) return;
    if (this.kerbed(tx, ty, side)) this.kerb(tx, ty, side);
    else if (this.flushNatural(tx, ty, side)) this.fringe(tx, ty, side);
    else if (this.seamed(tx, ty, side)) this.seam(tx, ty, side);
    if (side === 'north') for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) this.kerbCorner(tx, ty, sx, sy);
  }

  private kerbed(tx: number, ty: number, side: Side): boolean {
    const [ox, oy] = OUTWARD[side];
    return this.kerbsOn(tx, ty, tx + ox, ty + oy);
  }

  private kerbsOn(tx: number, ty: number, x: number, y: number): boolean {
    const kind = this.layout.tileAt({ x: tx, y: ty });
    const other = besideKind(this.layout, tx, ty, x, y);
    if (this.layout.stillwater) return false;
    if (this.layout.floodline) return TILE_KINDS[kind].structure === 'floor' && kind !== 'asphalt' && kind !== 'grate' && (other === 'asphalt' || other === 'water');
    if (kind !== 'paving' && kind !== 'asphalt' && kind !== 'concrete') return false;
    return other === 'water' || (kind === 'paving' && other === 'asphalt');
  }

  private kerb(tx: number, ty: number, side: Side): void {
    const [ax, ay] = ALONG[side];
    const before = SIDES.find((other) => OUTWARD[other][0] === -ax && OUTWARD[other][1] === -ay) as Side;
    const after = OPPOSITE[before];
    const owns = side === 'north' || side === 'south';
    const from = -0.5 + (!owns && this.kerbed(tx, ty, before) ? KERB.wide : 0);
    const to = 0.5 - (!owns && this.kerbed(tx, ty, after) ? KERB.wide : 0);
    const caps = [!this.kerbed(tx - ax, ty - ay, side) && !this.kerbed(tx, ty, before), !this.kerbed(tx + ax, ty + ay, side) && !this.kerbed(tx, ty, after)] as const;
    const tone = 0.94 + 0.12 * noise3(tx, ty, 0, 241);
    this.kerbRun(tx, ty, side, from, to, caps, tone);
    const along = ax !== 0 ? tx : ty;
    if (((along % KERB.litEvery) + KERB.litEvery) % KERB.litEvery !== 0) return;
    const [ox, oy] = OUTWARD[side];
    const inset = 0.5 - KERB.wide / 2;
    const [cx, cz] = [tx + ox * inset, ty + oy * inset];
    const y = this.levelOf(tx, ty) + KERB.tall + LIFT;
    const { glow } = this.sheets;
    const colour = rgbOf(this.layout.floodline ? 0x50e9ff : FLOOR.lit);
    const at = (l: number, w: number): number => glow.flat({ x: cx + ax * l + ay * w, y, z: cz + ay * l + ax * w, normal: UP, colour }, PLAIN);
    if (ax !== 0) glow.quad(at(-0.28, -0.025), at(-0.28, 0.025), at(0.28, 0.025), at(0.28, -0.025));
    else glow.quad(at(-0.28, -0.025), at(0.28, -0.025), at(0.28, 0.025), at(-0.28, 0.025));
  }

  private kerbRun(tx: number, ty: number, side: Side, from: number, to: number, caps: readonly [boolean, boolean], tone: number): void {
    const [ox, oy] = OUTWARD[side];
    const [ax, ay] = ALONG[side];
    const y = this.levelOf(tx, ty);
    const { solid } = this.sheets;
    const layer = TEXTURE.plaster;
    const [top, flank] = [scaled(inkOn(FLOOR.kerb, layer), tone), scaled(inkOn(FLOOR.kerbSide, layer), tone)];
    const profile: readonly (readonly [number, number])[] = [[0, 0], [0, KERB.tall - KERB.bevel], [KERB.bevel, KERB.tall], [KERB.wide, KERB.tall], [KERB.wide, 0]];
    const place = (along: number, inset: number, rise: number, normal: Rgb, colour: Rgb): number =>
      solid.flat({ x: tx + ox * (0.5 - inset) + ax * along, y: y + rise, z: ty + oy * (0.5 - inset) + ay * along, normal, colour }, layer);
    const flips = side === 'south' || side === 'west';
    for (let index = 1; index < profile.length; index++) {
      const [i0, r0] = profile[index - 1] as readonly [number, number];
      const [i1, r1] = profile[index] as readonly [number, number];
      const out = r1 - r0;
      const lift = i1 - i0;
      const length = Math.hypot(out, lift);
      const normal: Rgb = [(ox * out) / length, lift / length, (oy * out) / length];
      const colour = lift === 0 ? flank : top;
      const corners = [place(from, i1, r1, normal, colour), place(from, i0, r0, normal, colour), place(to, i0, r0, normal, colour), place(to, i1, r1, normal, colour)] as const;
      if (flips) solid.quad(corners[0], corners[1], corners[2], corners[3]);
      else solid.quad(corners[3], corners[2], corners[1], corners[0]);
    }
    caps.forEach((capped, end) => {
      if (!capped) return;
      const sign = end === 0 ? -1 : 1;
      const normal: Rgb = [ax * sign, 0, ay * sign];
      const at = end === 0 ? from : to;
      const corners = profile.map(([inset, rise]) => place(at, inset, rise, normal, flank));
      for (let index = 2; index < corners.length; index++) {
        const [a, b, c] = [corners[0] as number, corners[index - 1] as number, corners[index] as number];
        if (flips === (end === 0)) solid.face(a, b, c);
        else solid.face(a, c, b);
      }
    });
  }

  private kerbCorner(tx: number, ty: number, sx: number, sy: number): void {
    if (!this.kerbsOn(tx, ty, tx + sx, ty + sy) || this.kerbsOn(tx, ty, tx + sx, ty) || this.kerbsOn(tx, ty, tx, ty + sy)) return;
    if (!this.kerbsOn(tx + sx, ty, tx + sx, ty + sy) || !this.kerbsOn(tx, ty + sy, tx + sx, ty + sy)) return;
    const x1 = tx + sx * 0.5;
    const z1 = ty + sy * 0.5;
    const x0 = x1 - sx * KERB.wide;
    const z0 = z1 - sy * KERB.wide;
    const y = this.levelOf(tx, ty) + KERB.tall;
    const { solid } = this.sheets;
    const layer = TEXTURE.plaster;
    const [top, flank] = [inkOn(FLOOR.kerb, layer), inkOn(FLOOR.kerbSide, layer)];
    const at = (x: number, z: number): number => solid.flat({ x, y, z, normal: UP, colour: top }, layer);
    const [west, east, north, south] = [Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)];
    solid.quad(at(west, north), at(west, south), at(east, south), at(east, north));
    const side = (normal: Rgb, ax: number, az: number, bx: number, bz: number): void => {
      const point = (x: number, z: number, high: boolean): number => solid.flat({ x, y: high ? y : y - KERB.tall, z, normal, colour: flank }, layer);
      const [a, b, c, d] = [point(ax, az, true), point(ax, az, false), point(bx, bz, false), point(bx, bz, true)];
      const facing = (bz - az) * normal[0] - (bx - ax) * normal[2];
      if (facing < 0) solid.quad(a, b, c, d);
      else solid.quad(d, c, b, a);
    };
    side([-sx, 0, 0], x0, north, x0, south);
    side([0, 0, -sy], west, z0, east, z0);
  }

  private fringe(tx: number, ty: number, side: Side): void {
    const [ox, oy] = OUTWARD[side];
    const [ax, ay] = ALONG[side];
    const y = this.levelOf(tx, ty) + LIFT * 1.5;
    const { solid } = this.sheets;
    const continues = (step: number): boolean => {
      const [x, z] = [tx + ax * step, ty + ay * step];
      return this.flushNatural(x, z, side) && !this.naturalAt(x, z) && TILE_KINDS[this.layout.tileAt({ x, y: z })].structure === 'floor';
    };
    const ends = [continues(-1), continues(1)] as const;
    const turns = [this.flushNatural(tx, ty, SIDES.find((other) => OUTWARD[other][0] === -ax && OUTWARD[other][1] === -ay) as Side), this.flushNatural(tx, ty, SIDES.find((other) => OUTWARD[other][0] === ax && OUTWARD[other][1] === ay) as Side)] as const;
    const joints = [-1, 0, 1].map((step) => this.joint(tx * 2 + ox + ax * step, ty * 2 + oy + ay * step));
    const points = [0, 1, 2, 3, 4].map((index) => {
      const share = index / 4;
      const near = joints[Math.min(1, Math.floor(share * 2))] as Joint;
      const far = joints[Math.min(1, Math.floor(share * 2)) + 1] as Joint;
      const amount = share * 2 - Math.min(1, Math.floor(share * 2));
      const blend = <T extends readonly number[]>(a: T, b: T): T => a.map((value, slot) => value + ((b[slot] as number) - value) * amount) as unknown as T;
      const along = share - 0.5;
      const [wx, wz] = [tx + ox / 2 + ax * along, ty + oy / 2 + ay * along];
      const open = index === 0 ? ends[0] || turns[0] : index === 4 ? ends[1] || turns[1] : true;
      const depth = open ? FRINGE.least + FRINGE.wander * noise3(Math.round(wx * 4), side === 'north' || side === 'south' ? 0 : 1, Math.round(wz * 4), 53) : 0.02;
      return { wx, wz, depth, colour: blend(near.colour, far.colour), weights: blend(near.weights, far.weights) };
    });
    const rows = points.map(({ wx, wz, depth, colour, weights }) => {
      const crumb: Weights = [weights[0] * 0.55, weights[1] + weights[0] * 0.45, weights[2], weights[3]];
      return [
        solid.flat({ x: wx, y, z: wz, normal: UP, colour, weights }, SPLAT),
        solid.flat({ x: wx - ox * depth, y, z: wz - oy * depth, normal: UP, colour: scaled(colour, 0.82), weights: crumb }, SPLAT),
      ] as const;
    });
    for (let index = 1; index < rows.length; index++) {
      const [border, reach] = rows[index - 1] as readonly [number, number];
      const [nextBorder, nextReach] = rows[index] as readonly [number, number];
      if (side === 'north' || side === 'east') solid.quad(border, reach, nextReach, nextBorder);
      else solid.quad(nextBorder, nextReach, reach, border);
    }
  }

  private seamed(tx: number, ty: number, side: Side): boolean {
    if (side === 'north' || side === 'west' || this.layout.floodline || this.layout.stillwater) return false;
    const [ox, oy] = OUTWARD[side];
    const other = this.layout.tileAt({ x: tx + ox, y: ty + oy });
    const kind = this.layout.tileAt({ x: tx, y: ty });
    if (other === kind || !SEAMED.has(kind) || !SEAMED.has(other)) return false;
    return this.layout.heightAt({ x: tx + ox, y: ty + oy }) === this.layout.heightAt({ x: tx, y: ty });
  }

  private seam(tx: number, ty: number, side: Side): void {
    const [ox, oy] = OUTWARD[side];
    const [cx, cz] = [tx + ox / 2, ty + oy / 2];
    const [halfX, halfZ] = ox !== 0 ? [SEAM_WIDTH / 2, 0.5] : [0.5, SEAM_WIDTH / 2];
    this.sheets.rect(cx - halfX, cz - halfZ, cx + halfX, cz + halfZ, { hex: darken(FLOOR.threshold, 0.1), layer: TEXTURE.plaster }, 1);
  }
}

const KERB = { wide: 0.17, tall: 0.1, bevel: 0.035, litEvery: 3 } as const;
const FRINGE = { least: 0.05, wander: 0.3 } as const;
const SEAM_WIDTH = 0.07;
const SEAMED: ReadonlySet<TileKindId> = new Set<TileKindId>(['plating', 'concrete', 'rust', 'carpet', 'terrazzo', 'ceramic', 'boards', 'hazard', 'paving']);

export function buildGround(layout: OwnedLayout, region: TileRect, decals?: ReadonlyMap<string, readonly DecalCell[]>): VoxelMeshes {
  const builder = new GroundBuilder(layout, region);
  for (let ty = region.y; ty < region.y + region.height; ty++) builder.row(ty);
  builder.finish(decals);
  return builder.meshes();
}
