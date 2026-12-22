import { TILE_KINDS, tileKey, type DecalCell, type FloorDecal, type TileKindId, type TileRect } from '@containment/shared';
import { TEXTURE } from '../../lowpoly/surfaces.ts';
import { darken, hex, lighten, noise3 } from '../voxel/palette.ts';
import { markCity } from './cityGround.ts';
import { doorwayAt } from './doorways.ts';
import { DECAL_KIND_COLORS } from './floorDecals.ts';
import { dominantAt, FLOOR, glassSheet } from './groundLooks.ts';
import { letter } from './groundLetters.ts';
import { besideKind, type OwnedLayout } from './ownedLayout.ts';
import type { GroundSheets, Paint, Spot } from './surfaceSheet.ts';
import { ACCENTS, type Frontage } from './wayfinding.ts';
import { TILE_RESOLUTION } from './worldScale.ts';

interface Box {
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
}

const BORDER = 0.3;
const CRACK_INSET = 0.12;
const MOSAIC_ALT = 0xd9d2bf;

const boxOf = ({ x, y, width, height }: TileRect): Box => ({ x0: x - 0.5, z0: y - 0.5, x1: x + width - 0.5, z1: y + height - 0.5 });

const STRIPES = { hex: 0xffffff, layer: TEXTURE.stripes } as const satisfies Paint;

function frame(sheets: GroundSheets, { x0, z0, x1, z1 }: Box, wide: number, paint: Paint, lift: number): void {
  sheets.rect(x0, z0, x1, z0 + wide, paint, lift);
  sheets.rect(x0, z1 - wide, x1, z1, paint, lift);
  sheets.rect(x0, z0 + wide, x0 + wide, z1 - wide, paint, lift);
  sheets.rect(x1 - wide, z0 + wide, x1, z1 - wide, paint, lift);
}

function compass(sheets: GroundSheets, { x0, z0, x1, z1 }: Box, on: Paint, inner: Paint, lift: number): void {
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const reach = Math.min(x1 - x0, z1 - z0);
  sheets.ring(cx, cz, reach * 0.42, reach * 0.48, 28, () => on, lift);
  for (let point = 0; point < 8; point++) {
    const turn = (point / 8) * Math.PI * 2;
    const long = point % 2 === 0 ? 0.4 : 0.27;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const at = (across: number, out: number): Spot => [cx + cos * across + sin * out, cz + sin * across - cos * out];
    sheets.shape([at(-reach * 0.045, reach * 0.1), at(reach * 0.045, reach * 0.1), at(0, reach * long)], on, lift);
  }
  sheets.ring(cx, cz, 0, reach * 0.11, 14, () => inner, lift + 1);
}

function patterned(sheets: GroundSheets, decal: FloorDecal, on: Paint, alt: Paint | null, lift = 1): void {
  const box = boxOf(decal.rect);
  const { x0, z0, x1, z1 } = box;
  switch (decal.pattern ?? 'solid') {
    case 'solid':
      sheets.rect(x0, z0, x1, z1, on, lift);
      return;
    case 'border':
      frame(sheets, box, BORDER, on, lift);
      return;
    case 'checker':
      if (alt) sheets.rect(x0, z0, x1, z1, alt, lift);
      for (let z = z0; z < z1; z += 1) for (let x = x0; x < x1; x += 1) if ((Math.round(x - x0) + Math.round(z - z0)) % 2 === 0) sheets.rect(x, z, x + 1, z + 1, on, lift + 1);
      return;
    case 'stripe':
      if (alt) sheets.rect(x0, z0, x1, z1, alt, lift);
      for (let at = 0; at < x1 - x0 + z1 - z0; at += 1.5) band(sheets, box, at, at + 0.75, on, lift + 1);
      return;
    case 'compass':
      compass(sheets, box, on, { ...on, hex: lighten(on.hex, 0.35) }, lift);
  }
}

function band(sheets: GroundSheets, { x0, z0, x1, z1 }: Box, from: number, to: number, paint: Paint, lift: number): void {
  const [wide, deep] = [x1 - x0, z1 - z0];
  const at = (sum: number, top: boolean): Spot => {
    if (top) return sum <= wide ? [x0 + sum, z0] : [x1, z0 + sum - wide];
    return sum <= deep ? [x0, z0 + sum] : [x0 + sum - deep, z1];
  };
  const [near, far] = [Math.min(from, wide + deep), Math.min(to, wide + deep)];
  if (far - near < 0.02) return;
  const outline: Spot[] = [at(near, true)];
  if (near < wide && far > wide) outline.push([x1, z0]);
  outline.push(at(far, true), at(far, false));
  if (near < deep && far > deep) outline.push([x0, z1]);
  outline.push(at(near, false));
  sheets.shape(outline, paint, lift);
}

function blot(sheets: GroundSheets, x: number, z: number, rx: number, rz: number, colour: number, alphas: readonly [number, number], seed: number, lift = 1): void {
  const sides = 11;
  const outline = Array.from({ length: sides }, (_, side): Spot => {
    const angle = (side / sides) * Math.PI * 2;
    const reach = 0.72 + 0.34 * noise3(side, seed, 0, 17);
    return [x + Math.cos(angle) * rx * reach, z + Math.sin(angle) * rz * reach];
  });
  sheets.stain(outline, [x, z], colour, alphas, lift);
}

function crack(sheets: GroundSheets, x: number, z: number, reach: number, colour: number, seed: number, { lit = false, within }: { readonly lit?: boolean; readonly within?: Box } = {}): void {
  const arms = lit ? 5 : 2 + Math.floor(noise3(seed, 0, 1, 7) * 2);
  for (let arm = 0; arm < arms; arm++) {
    let angle = ((arm + noise3(seed, arm, 2, 7) * 0.6) / arms) * Math.PI * 2;
    const path: Spot[] = [[x, z]];
    let [px, pz] = [x, z];
    const steps = 3 + Math.floor(noise3(seed, arm, 3, 7) * 2);
    for (let step = 0; step < steps; step++) {
      angle += (noise3(seed, arm * 7 + step, 4, 7) - 0.5) * 1.5;
      px += (Math.cos(angle) * reach) / steps;
      pz += (Math.sin(angle) * reach) / steps;
      if (within) [px, pz] = [Math.min(within.x1 - CRACK_INSET, Math.max(within.x0 + CRACK_INSET, px)), Math.min(within.z1 - CRACK_INSET, Math.max(within.z0 + CRACK_INSET, pz))];
      path.push([px, pz]);
    }
    for (let index = 1; index < path.length; index++) sheets.line([path[index - 1] as Spot, path[index] as Spot], (lit ? 0.07 : 0.035) * (1 - (index - 1) / (steps + 1)), { hex: colour, lit }, 2);
  }
}

function stencil(sheets: GroundSheets, decal: FloorDecal, paint: Paint): void {
  const box = boxOf(decal.rect);
  const { x0, z0, x1, z1 } = box;
  const [wide, deep] = [x1 - x0, z1 - z0];
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const lengthwise = wide >= deep;
  const [length, breadth] = lengthwise ? [wide, deep] : [deep, wide];
  const at = (along: number, across: number): Spot => (lengthwise ? [x0 + along, cz + across] : [cx + across, z0 + along]);
  switch (decal.pattern ?? 'solid') {
    case 'border':
      frame(sheets, box, 0.12, paint, 1);
      for (let sum = 0.5; sum < wide + deep; sum += 1) band(sheets, { x0: x0 + 0.24, z0: z0 + 0.24, x1: x1 - 0.24, z1: z1 - 0.24 }, sum, sum + 0.16, paint, 1);
      return;
    case 'compass': {
      const reach = Math.min(wide, deep) / 2;
      sheets.ring(cx, cz, reach * 0.8, reach * 0.95, 24, () => paint, 1);
      sheets.rect(cx - reach * 0.8, cz - 0.06, cx + reach * 0.8, cz + 0.06, paint, 1);
      sheets.rect(cx - 0.06, cz - reach * 0.8, cx + 0.06, cz + reach * 0.8, paint, 1);
      return;
    }
    case 'stripe':
      for (let start = 0; start + breadth * 0.75 <= length; start += breadth) {
        const [tip, tail, half] = [start + breadth * 0.72, start + breadth * 0.28, breadth * 0.4];
        sheets.shape([at(tail, -half), at(tail + breadth * 0.28, -half), at(tip + breadth * 0.2, 0), at(tip - breadth * 0.08, 0)], paint, 1);
        sheets.shape([at(tail, half), at(tail + breadth * 0.28, half), at(tip + breadth * 0.2, 0), at(tip - breadth * 0.08, 0)], paint, 1);
      }
      return;
    case 'checker': {
      const reach = Math.min(wide, deep) / 2 - 0.1;
      sheets.ring(cx, cz, reach - 0.3, reach, 4, () => paint, 1);
      sheets.ring(cx, cz, 0, 0.24, 4, () => paint, 1);
      return;
    }
    default: {
      const head = Math.min(length * 0.4, breadth);
      const shaft = Math.max(0.14, breadth * 0.13);
      sheets.shape([at(0.2, -shaft), at(0.2, shaft), at(length - 0.2 - head, shaft), at(length - 0.2 - head, -shaft)], paint, 1);
      sheets.shape([at(length - 0.2 - head, -breadth / 2 + 0.1), at(length - 0.2 - head, breadth / 2 - 0.1), at(length - 0.2, 0)], paint, 1);
    }
  }
}

function markDecal(sheets: GroundSheets, decal: FloorDecal, ground: TileKindId): void {
  const { kind, rect } = decal;
  const box = boxOf(rect);
  const { x0, z0, x1, z1 } = box;
  const [wide, deep] = [x1 - x0, z1 - z0];
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const seed = rect.x * 31 + rect.y * 17;
  const colour = decal.tint ? hex(decal.tint) : (DECAL_KIND_COLORS[kind] ?? 0x8a8f96);
  const ink: Paint = { hex: colour, layer: TEXTURE.road };
  const scatter = (count: number, draw: (x: number, z: number, index: number) => void): void => {
    for (let index = 0; index < count; index++) draw(x0 + wide * (0.12 + 0.76 * noise3(seed, index, 0, 5)), z0 + deep * (0.12 + 0.76 * noise3(seed, index, 1, 5)), index);
  };
  switch (kind) {
    case 'stencil':
      stencil(sheets, decal, ink);
      return;
    case 'lane-line': {
      const lengthwise = wide >= deep;
      const length = lengthwise ? wide : deep;
      for (let start = 0; start < length; start += 4) {
        const end = Math.min(length, start + 2);
        if (lengthwise) sheets.rect(x0 + start, cz - 0.07, x0 + end, cz + 0.07, ink, 1);
        else sheets.rect(cx - 0.07, z0 + start, cx + 0.07, z0 + end, ink, 1);
      }
      return;
    }
    case 'lane-paint':
      patterned(sheets, decal, ink, null);
      return;
    case 'hazard-paint':
      if (decal.pattern === undefined || decal.pattern === 'stripe') sheets.rect(x0, z0, x1, z1, STRIPES, 1);
      else if (decal.pattern === 'border') frame(sheets, box, BORDER, STRIPES, 1);
      else patterned(sheets, decal, ink, null);
      return;
    case 'mosaic':
      patterned(sheets, decal, { hex: colour, layer: TEXTURE.glaze }, { hex: MOSAIC_ALT, layer: TEXTURE.glaze });
      return;
    case 'rug':
    case 'runner':
      sheets.rect(x0, z0, x1, z1, { hex: darken(colour, 0.18), layer: TEXTURE.weave }, 1);
      patterned(sheets, decal, { hex: colour, layer: TEXTURE.weave }, null, 2);
      if (Math.min(wide, deep) >= 1.5) frame(sheets, { x0: x0 + 0.14, z0: z0 + 0.14, x1: x1 - 0.14, z1: z1 - 0.14 }, 0.07, { hex: lighten(colour, 0.3), layer: TEXTURE.weave }, 4);
      return;
    case 'inlay':
      patterned(sheets, decal, { hex: colour, layer: TEXTURE.plaster }, null);
      return;
    case 'scorch':
      blot(sheets, cx, cz, wide * 0.6, deep * 0.6, 0x080605, [0.82, 0.55], seed);
      scatter(3, (x, z, index) => blot(sheets, x, z, 0.3, 0.26, 0x0b0706, [0.7, 0.4], seed + index, 2));
      scatter(5, (x, z, index) => sheets.ring(x, z, 0, 0.03 + 0.02 * noise3(seed, index, 7, 5), 4, () => ({ hex: 0x9a3512, lit: true }), 3, index));
      return;
    case 'water-stain':
      blot(sheets, cx, cz, wide * 0.58, deep * 0.58, 0x0a1218, [0.3, 0.42], seed);
      return;
    case 'wear':
      scatter(Math.max(2, Math.round(wide * deep * 0.5)), (x, z, index) => blot(sheets, x, z, 0.5, 0.34, 0xc8ccd0, [0.12, 0.09], seed + index));
      return;
    case 'cracks':
      crack(sheets, cx, cz, Math.max(wide, deep) * 0.6, ground === 'plating' ? 0x9aa4b0 : 0x101215, seed, { within: box });
      return;
    case 'moss':
    case 'salt-crust':
      scatter(Math.max(3, Math.round(wide * deep * 0.8)), (x, z, index) => blot(sheets, x, z, 0.55 + 0.3 * noise3(seed, index, 2, 5), 0.42, colour, kind === 'moss' ? [0.85, 0.7] : [0.7, 0.5], seed + index, 1 + (index % 3)));
      return;
    case 'alien-vein':
      blot(sheets, cx, cz, wide * 0.6, deep * 0.6, darken(colour, 0.72), [0.75, 0.5], seed);
      crack(sheets, cx, cz, Math.max(wide, deep) * 0.55, colour, seed, { lit: true, within: box });
      return;
  }
}

const AMBER = { hex: 0xeaa344, layer: TEXTURE.road } as const satisfies Paint;
const IVORY = { hex: 0xe2e4db, layer: TEXTURE.road } as const satisfies Paint;

function markApron(sheets: GroundSheets, { sign, center, door }: Frontage): void {
  const x = center - 0.5;
  const z = door + 2.5;
  const at = (across: number, out: number): Spot => [x + across, z + out];
  sheets.stain([at(-2.05, 0), at(-2.05, 3.8), at(-2.8, 4.55), at(-2.8, 5.1), at(2.8, 5.1), at(2.8, 4.55), at(2.05, 3.8), at(2.05, 0)], at(0, 2.5), 0x05070c, [0.34, 0.3], 1);
  for (const side of [-1, 1] as const) {
    sheets.line([at(side * 2.1, 0), at(side * 2.1, 3.8), at(side * 2.85, 4.55), at(side * 2.85, 5.1)], 0.13, AMBER, 2);
    for (let out = 0.1; out < 3.7; out += 1) sheets.rect(x + side * 1.72 - 0.045, z + out, x + side * 1.72 + 0.045, z + out + 0.6, IVORY, 2);
    for (const [from, to] of [[0.75, 3], [3.75, 5.9]] as const) sheets.rect(x + Math.min(side * from, side * to), z + 6.24, x + Math.max(side * from, side * to), z + 6.42, IVORY, 2);
  }
  sheets.rect(x - 5.9, z + 6.86, x + 5.9, z + 6.98, AMBER, 2);
  if (sign.number) letter(sheets, sign.number, x - 4.2, z + 1.5, 1.7, IVORY, 2);
  sheets.rect(x - 5.2, z + 2.76, x - 3.15, z + 2.98, { hex: ACCENTS[sign.accent], lit: true }, 2);
  const hatch = { x0: x + 3.1, z0: z + 0.75, x1: x + 5.3, z1: z + 1.8 };
  for (let sum = 0.1; sum < 3.2; sum += 0.5) band(sheets, hatch, sum, sum + 0.24, IVORY, 2);
}

function markThreshold(sheets: GroundSheets, layout: OwnedLayout, tx: number, ty: number): void {
  const door = doorwayAt((x, y) => besideKind(layout, tx, ty, x, y), tx, ty);
  const strip = (from: number, to: number, a0: number, a1: number, paint: Paint, lift: number): void => (door.alongX ? sheets.rect(tx + a0, ty + from, tx + a1, ty + to, paint, lift) : sheets.rect(tx + from, ty + a0, tx + to, ty + a1, paint, lift));
  const first = door.across === 0;
  const last = door.across === door.depth - 1;
  const middle = door.across === Math.floor(door.depth / 2);
  const edges = (wide: number, paint: Paint, lift: number): void => {
    if (first) strip(-0.5, -0.5 + wide, -0.5, 0.5, paint, lift);
    if (last) strip(0.5 - wide, 0.5, -0.5, 0.5, paint, lift);
  };
  const steel: Paint = { hex: 0x6f7c86, layer: TEXTURE.plaster };
  const groove: Paint = { hex: 0x0b1014 };
  const plate = (paint: Paint): void => strip(-0.5, 0.5, -0.5, 0.5, paint, 1);
  const track = (): void => {
    if (!middle) return;
    strip(-0.12, 0.04, -0.5, 0.5, groove, 2);
    strip(0.04, 0.1, -0.5, 0.5, steel, 2);
  };
  const studs = (colour: number, inset: number): void => {
    for (const along of [-0.25, 0.25]) {
      if (first) strip(-0.5 + inset, -0.42 + inset, along - 0.1, along + 0.1, { hex: colour, lit: true }, 3);
      if (last) strip(0.42 - inset, 0.5 - inset, along - 0.1, along + 0.1, { hex: colour, lit: true }, 3);
    }
  };
  switch (door.style) {
    case 'bulkhead':
      plate({ hex: FLOOR.plating, layer: TEXTURE.tread });
      edges(0.2, STRIPES, 2);
      track();
      studs(0x14e4ff, 0.23);
      return;
    case 'brick':
      plate({ hex: 0x857e72, layer: TEXTURE.slabs });
      edges(0.12, { hex: 0x6f695f, layer: TEXTURE.plaster }, 2);
      return;
    case 'blockwork':
      plate({ hex: 0x6a6e70, layer: TEXTURE.slabs });
      edges(0.08, steel, 2);
      track();
      return;
    case 'cladding':
      plate({ hex: 0x46525a, layer: TEXTURE.deck });
      edges(0.08, steel, 2);
      track();
      return;
    case 'seam':
      plate({ hex: 0x3a4a56, layer: TEXTURE.deck });
      edges(0.2, STRIPES, 2);
      track();
      studs(0xff9834, 0.23);
      return;
    case 'barrier':
      plate({ hex: 0x4c4f52, layer: TEXTURE.road });
      if (middle) strip(-0.16, 0.16, -0.5, 0.5, STRIPES, 2);
      return;
    case 'fence':
      track();
  }
}

function markPlating(sheets: GroundSheets, layout: OwnedLayout, tx: number, ty: number): void {
  const walled = (dx: number, dy: number): boolean => TILE_KINDS[besideKind(layout, tx, ty, tx + dx, ty + dy)].structure === 'wall';
  const lit: Paint = { hex: 0x18a2be, lit: true };
  if (tx % 2 === 0) {
    if (walled(0, -1)) sheets.rect(tx - 0.3, ty - 0.36, tx + 0.3, ty - 0.32, lit, 1);
    if (walled(0, 1)) sheets.rect(tx - 0.3, ty + 0.32, tx + 0.3, ty + 0.36, lit, 1);
  }
  if (ty % 2 === 0) {
    if (walled(-1, 0)) sheets.rect(tx - 0.36, ty - 0.3, tx - 0.32, ty + 0.3, lit, 1);
    if (walled(1, 0)) sheets.rect(tx + 0.32, ty - 0.3, tx + 0.36, ty + 0.3, lit, 1);
  }
}

function markGlass(sheets: GroundSheets, layout: OwnedLayout, tx: number, ty: number): void {
  if (noise3(tx, ty, 0, 431) > 0.07 || glassSheet(tx * TILE_RESOLUTION, ty * TILE_RESOLUTION) < 0.4) return;
  const { glass } = dominantAt(layout, tx, ty);
  const angle = noise3(tx, ty, 1, 431) * Math.PI;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [x, z] = [tx + (noise3(tx, ty, 2, 431) - 0.5) * 0.6, ty + (noise3(tx, ty, 3, 431) - 0.5) * 0.6];
  const at = (along: number, across: number): Spot => [x + cos * along - sin * across, z + sin * along + cos * across];
  sheets.shape([at(-0.13, 0), at(-0.02, -0.03), at(0.14, 0), at(-0.02, 0.03)], { hex: lighten(glass, 0.45), lit: true }, 1);
}

const CRACKED: ReadonlySet<TileKindId> = new Set<TileKindId>(['asphalt', 'concrete', 'paving']);

function markWear(sheets: GroundSheets, kind: TileKindId, tx: number, ty: number): void {
  if (!CRACKED.has(kind)) return;
  const roll = noise3(tx, ty, 0, 601);
  if (roll < 0.035) crack(sheets, tx, ty, 0.75, 0x14161a, tx * 13 + ty * 7);
  else if (roll > 0.975) blot(sheets, tx, ty, 0.6, 0.48, 0x05070a, [0.36, 0.26], tx * 7 + ty * 3);
  else if (kind === 'asphalt' && roll > 0.5 && roll < 0.506) {
    sheets.ring(tx, ty, 0, 0.36, 12, () => ({ hex: 0x5a626e, layer: TEXTURE.plaster }), 1);
    sheets.ring(tx, ty, 0, 0.3, 12, () => ({ hex: 0x2a2f38, layer: TEXTURE.tread }), 2);
    for (const at of [-0.12, 0, 0.12]) sheets.rect(tx - 0.14, ty + at - 0.02, tx + 0.14, ty + at + 0.02, { hex: 0x0c0e12 }, 3);
  }
}

export function markGround(sheets: GroundSheets, layout: OwnedLayout, region: TileRect, decals: ReadonlyMap<string, readonly DecalCell[]> | undefined): void {
  const city = layout.floodline || layout.stillwater;
  const aprons = new Set<Frontage>();
  for (let ty = region.y; ty < region.y + region.height; ty++) {
    for (let tx = region.x; tx < region.x + region.width; tx++) {
      const kind = layout.tileAt({ x: tx, y: ty });
      if (TILE_KINDS[kind].structure !== 'floor' || layout.opensAt?.({ x: tx, y: ty })) continue;
      if (kind === 'door') markThreshold(sheets, layout, tx, ty);
      else if (city) markCity(sheets, layout, kind, tx, ty);
      else if (kind === 'plating') markPlating(sheets, layout, tx, ty);
      else if (kind === 'soil' && dominantAt(layout, tx, ty).soilStyle === 'basalt') markGlass(sheets, layout, tx, ty);
      const frontage = layout.wayfinding?.get(ty * layout.width + tx);
      if (frontage?.sign.number && frontage.center === tx && ty === frontage.door + 3) aprons.add(frontage);
      const cells = decals?.get(tileKey({ x: tx, y: ty }));
      if (cells) for (const { decal } of cells) if (decal.rect.x === tx && decal.rect.y === ty) markDecal(sheets, decal, kind);
      if (!city && !cells && !frontage) markWear(sheets, kind, tx, ty);
    }
  }
  for (const frontage of aprons) markApron(sheets, frontage);
}
