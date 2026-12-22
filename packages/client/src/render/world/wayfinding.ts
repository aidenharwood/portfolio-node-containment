import type { ResolvedLevel } from '@containment/shared';
import type { BoardSign } from '../../lowpoly/walls/rooftop.ts';

const SHOP_MARKS = {
  anchor: ['...###...', '...#.#...', '...###...', '....#....', '..#####..', '#...#...#', '##..#..##', '.#######.', '...###...'],
  bloom: ['...#.#...', '.#.###.#.', '..##.##..', '###...###', '.#..#..#.', '###...###', '..##.##..', '.#.###.#.', '...#.#...'],
  clinic: ['...###...', '...###...', '...###...', '#########', '#########', '#########', '...###...', '...###...', '...###...'],
  works: ['.....###.', '....###..', '...###...', '..###....', '.#######.', '....###..', '...###...', '..###....', '.###.....'],
  post: ['.........', '#########', '#.......#', '###...###', '#..#.#..#', '#...#...#', '#.......#', '#########', '.........'],
  market: ['..#####..', '..#...#..', '.#.....#.', '#########', '#.#.#.#.#', '#.#.#.#.#', '.##.#.##.', '.#######.', '.........'],
} as const;

export const ACCENTS = { cyan: 0x12daff, pink: 0xff217d, amber: 0xff9c26, violet: 0x9c52ff } as const;

type Accent = keyof typeof ACCENTS;

interface Sign {
  readonly text: string;
  readonly accent: Accent;
  readonly number?: string;
  readonly icon?: keyof typeof SHOP_MARKS;
}

export const boardOf = ({ text, accent, number, icon }: Sign): BoardSign =>
  ({ text, neon: accent, accent: accent === 'cyan' ? 'pink' : 'cyan', ...(number ? { number } : {}), ...(icon ? { cells: SHOP_MARKS[icon] } : {}) });

const SIGNS: Readonly<Record<string, Sign>> = {
  'kestrel-headhouse': { text: 'PUMPS', accent: 'cyan', number: '01' },
  'intake-office': { text: 'PILOT', icon: 'anchor', accent: 'amber' },
  'holding-block-k': { text: 'ISOLATE', accent: 'amber', number: '03' },
  'kestrel-records': { text: 'ARCHIVE', icon: 'post', accent: 'amber' },
  'kestrel-armoury': { text: 'SALVAGE', icon: 'works', accent: 'amber' },
  'commons-stores': { text: 'EXCHANGE', icon: 'market', accent: 'amber' },
  'commons-clinic': { text: 'CLINIC', icon: 'clinic', accent: 'amber' },
  'the-mess': { text: 'EELS', icon: 'anchor', accent: 'amber' },
  'fabrication-shed': { text: 'LOFT', icon: 'works', accent: 'amber' },
  'orchard-lab': { text: 'LAB', accent: 'cyan', number: '01' },
  'seed-vault': { text: 'VAULT', accent: 'amber', number: '02' },
  'neon-row-post': { icon: 'post', text: 'JUNO', accent: 'amber' },
  'static-bloom': { icon: 'bloom', text: 'BLOOM', accent: 'pink' },
  'sato-clinic': { icon: 'clinic', text: 'SATO', accent: 'cyan' },
  'neon-works': { icon: 'works', text: 'WORKS', accent: 'violet' },
  'night-market': { icon: 'market', text: 'MARKET', accent: 'pink' },
  'courier-office': { text: 'COURIER', accent: 'cyan' },
  'chrome-quay-works': { text: 'CHROME', accent: 'pink' },
  'gallowglass-headhouse': { text: 'LIFT', accent: 'cyan', number: '01' },
  'gallowglass-holding': { text: 'HOLDING', accent: 'amber', number: '02' },
  'gallowglass-lab': { text: 'LAB', accent: 'violet', number: '03' },
  'tallow-holding': { text: 'HOLDING', accent: 'amber', number: '02' },
  'vesper-headhouse': { text: 'LIFT', accent: 'cyan', number: '01' },
  'vesper-holding': { text: 'HOLDING', accent: 'violet', number: '03' },
  'null-headhouse': { text: 'LIFT', accent: 'violet', number: '01' },
  'null-holding': { text: 'HOLDING', accent: 'violet', number: '02' },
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
