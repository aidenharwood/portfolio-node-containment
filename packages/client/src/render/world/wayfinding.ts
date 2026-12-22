import type { ResolvedLevel } from '@containment/shared';
import { LETTERS, SYMBOLS, glyphCells, textCells, textWidth } from '../../lowpoly/glyphs.ts';
import { darken } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE } from '../voxel/voxelKinds.ts';
import { fillBox, type VoxelPut } from './rooftopProps.ts';
import { TILE_RESOLUTION } from './worldScale.ts';

const R = TILE_RESOLUTION;
const CYAN = 0x12daff;
const PINK = 0xff217d;
const AMBER = 0xff9c26;
const VIOLET = 0x9c52ff;
const INK = 0x101625;
const METAL = 0x384658;
const IVORY = 0xe2e4db;
const MARK = glyphCells(SYMBOLS.directorate!);
const SHOP_MARKS = {
  anchor: ['...###...', '...#.#...', '...###...', '....#....', '..#####..', '#...#...#', '##..#..##', '.#######.', '...###...'],
  bloom: ['...#.#...', '.#.###.#.', '..##.##..', '###...###', '.#..#..#.', '###...###', '..##.##..', '.#.###.#.', '...#.#...'],
  clinic: ['...###...', '...###...', '...###...', '#########', '#########', '#########', '...###...', '...###...', '...###...'],
  works: ['.....###.', '....###..', '...###...', '..###....', '.#######.', '....###..', '...###...', '..###....', '.###.....'],
  post: ['.........', '#########', '#.......#', '###...###', '#..#.#..#', '#...#...#', '#.......#', '#########', '.........'],
  market: ['..#####..', '..#...#..', '.#.....#.', '#########', '#.#.#.#.#', '#.#.#.#.#', '.##.#.##.', '.#######.', '.........'],
} as const;

interface Sign {
  readonly text: string;
  readonly accent: number;
  readonly number?: string;
  readonly icon?: keyof typeof SHOP_MARKS;
}

const SIGNS: Readonly<Record<string, Sign>> = {
  'kestrel-headhouse': { text: 'PUMPS', accent: CYAN, number: '01' },
  'intake-office': { text: 'PILOT', icon: 'anchor', accent: AMBER },
  'holding-block-k': { text: 'ISOLATE', accent: AMBER, number: '03' },
  'kestrel-records': { text: 'ARCHIVE', icon: 'post', accent: AMBER },
  'kestrel-armoury': { text: 'SALVAGE', icon: 'works', accent: AMBER },
  'commons-stores': { text: 'EXCHANGE', icon: 'market', accent: AMBER },
  'commons-clinic': { text: 'CLINIC', icon: 'clinic', accent: AMBER },
  'the-mess': { text: 'EELS', icon: 'anchor', accent: AMBER },
  'fabrication-shed': { text: 'LOFT', icon: 'works', accent: AMBER },
  'orchard-lab': { text: 'LAB', accent: CYAN, number: '01' },
  'seed-vault': { text: 'VAULT', accent: AMBER, number: '02' },
  'neon-row-post': { icon: 'post', text: 'JUNO', accent: AMBER },
  'static-bloom': { icon: 'bloom', text: 'BLOOM', accent: PINK },
  'sato-clinic': { icon: 'clinic', text: 'SATO', accent: CYAN },
  'neon-works': { icon: 'works', text: 'WORKS', accent: VIOLET },
  'night-market': { icon: 'market', text: 'MARKET', accent: PINK },
  'courier-office': { text: 'COURIER', accent: CYAN },
  'chrome-quay-works': { text: 'CHROME', accent: PINK },
  'gallowglass-headhouse': { text: 'LIFT', accent: CYAN, number: '01' },
  'gallowglass-holding': { text: 'HOLDING', accent: AMBER, number: '02' },
  'gallowglass-lab': { text: 'LAB', accent: VIOLET, number: '03' },
  'tallow-holding': { text: 'HOLDING', accent: AMBER, number: '02' },
  'vesper-headhouse': { text: 'LIFT', accent: CYAN, number: '01' },
  'vesper-holding': { text: 'HOLDING', accent: VIOLET, number: '03' },
  'null-headhouse': { text: 'LIFT', accent: VIOLET, number: '01' },
  'null-holding': { text: 'HOLDING', accent: VIOLET, number: '02' },
};

export interface Frontage {
  readonly sign: Sign;
  readonly center: number;
  readonly door: number;
}

export function wayfindingFor(level: ResolvedLevel): ReadonlyMap<number, Frontage> {
  const result = new Map<number, Frontage>();
  const layout = level.scene;
  for (const { id, rect } of level.areas) {
    const sign = SIGNS[id];
    if (!sign) continue;
    const center = rect.x + Math.floor(rect.width / 2);
    const door = rect.y + rect.height;
    if (layout.tileAt({ x: center, y: door }) !== 'door') continue;
    const frontage = { sign, center, door };
    result.set(door * layout.width + center, frontage);
    if (!sign.number) continue;
    for (let y = door + 3; y <= door + 10; y++) {
      for (let x = center - 6; x < center + 6; x++) {
        if (layout.tileAt({ x, y }) === 'concrete') result.set(y * layout.width + x, frontage);
      }
    }
  }
  return result;
}

function shopLights(put: VoxelPut, x: number, y: number, z: number, side: -1 | 1, reach: number, accent: number): void {
  if (reach < 8) return;
  const pole = x + side * reach;
  fillBox(put, pole, z - 1, 1, 2, y, 15, () => METAL);
  for (let i = 1; i < reach; i++) {
    const t = i / reach;
    const high = y + 13 - Math.round(16 * t * (1 - t));
    const at = x + i * side;
    put(at, high, z, INK);
    if (i % 7 !== 4 || reach - i < 3) continue;
    put(at, high - 1, z, METAL);
    const glow = i % 14 === 4 ? accent : AMBER;
    fillBox(put, at - 1, z - 1, 3, 2, high - 5, 4, () => darken(glow, 0.28), VOXEL_EMISSIVE);
    put(at, high - 6, z, INK);
  }
}

export function rooftopSign(put: VoxelPut, frontage: Frontage, base: number, available: number): void {
  const { sign, center, door } = frontage;
  const inset = sign.number ? 23 : sign.icon ? 19 : 5;
  const width = textWidth(sign.text) * 2 + inset + 5;
  if (width > available - 4) return;
  const left = center * R - width / 2;
  const front = (door + 1) * R - 3;
  const bottom = base + 2;
  for (const x of [left + 4, left + width - 6]) fillBox(put, x, front - 3, 2, 3, base, 16, () => METAL);
  fillBox(put, left, front - 2, width, 2, bottom, 15, () => METAL);
  fillBox(put, left, front, width, 1, bottom, 15, (_, y) => y === bottom + 14 ? METAL : INK);
  if (sign.number) {
    fillBox(put, left + 1, front, 18, 1, bottom + 1, 13, () => sign.accent, VOXEL_EMISSIVE);
    for (const { x, y } of MARK) put(left + 5 + x, bottom + 4 + y, front, INK);
  } else if (sign.icon) {
    const contrast = sign.accent === CYAN ? PINK : CYAN;
    for (const { x, y } of glyphCells(SHOP_MARKS[sign.icon])) put(left + 4 + x, bottom + 3 + y, front, contrast, VOXEL_EMISSIVE);
    const reach = Math.floor((available - width) / 2) - 4;
    shopLights(put, left, base, front - 1, -1, reach, contrast);
    shopLights(put, left + width - 1, base, front - 1, 1, reach, contrast);
  }
  const start = left + inset;
  const lettering = sign.number ? 0x60bbcc : sign.accent;
  for (const { x, y } of textCells(sign.text)) {
    fillBox(put, start + x * 2, front, 2, 1, bottom + 2 + y * 2, 2, () => lettering, VOXEL_EMISSIVE);
  }
  fillBox(put, left + 1, front - 1, width - 2, 1, bottom + 15, 1, () => sign.accent, VOXEL_EMISSIVE);
  for (const x of [left, left + width - 1]) fillBox(put, x, front, 1, 1, bottom + 4, 7, () => sign.accent, VOXEL_EMISSIVE);
}

function bayNumber(number: string, x: number, z: number): boolean {
  const glyph = LETTERS[number[Math.floor(x / 8)] ?? ''];
  return glyph?.[Math.floor(z / 3)]?.[Math.floor((x % 8) / 2)] === '#';
}

export function apronPaint({ sign, center, door }: Frontage, vx: number, vz: number, ground: number): number {
  const x = vx - center * R;
  const z = vz - (door + 3) * R;
  const side = Math.floor(Math.abs(x + 0.5));
  const line = Math.min(16 + Math.max(0, z - 30), 22);
  if (z < 41 && (side === line || side === line + 1)) return 0xeaa344;
  if (z < 41 && side === line - 3 && z % 8 < 5) return IVORY;
  if (z < 41 && side < line) return darken(ground, 0.21);
  if (z >= 50 && z <= 51 && side % 24 > 5) return IVORY;
  if (z === 55) return 0xf6a63d;
  if (z >= 5 && z < 20 && x >= -41 && x < -27 && bayNumber(sign.number ?? '', x + 41, z - 5)) return IVORY;
  if (z >= 22 && z < 25 && x >= -42 && x < -25) return sign.accent;
  if (z >= 6 && z < 14 && x > 24 && x < 43 && (x + z) % 6 < 3) return IVORY;
  return ground;
}
