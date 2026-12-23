import type { Point } from '../../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { disc, drawn, panelAt, type Outline, type Panel } from '../../kit/hardware.ts';
import { METAL, prism, SHELL, toneBy, type Cladding } from '../cladding.ts';
import { fin, RUBBER } from '../ornament.ts';
import { AHEAD, gearPaint, type GearTone } from '../plating.ts';

export type Forge = (b: ModelBuilder) => void;

export const FLANKS = [1, -1] as const;

export const flank = (side: 1 | -1, x: number, y: number, z: number): Panel => panelAt([side * x, y, z], [side, 0, 0]);
export const lengthwise = (side: 1 | -1, x: number, y: number, z: number): Panel => panelAt([side * x, y, z], [side, 0, 0], [0, 0, 1]);
export const across = (z: number, facing: 1 | -1 = 1, y = 0): Panel => panelAt([0, y, z], [0, 0, facing], [0, 1, 0]);

export function profiled(b: ModelBuilder, side: Outline, half: number, bevel: number, cladding: Cladding, x = 0): void {
  const outline = side.map(([z, y]) => [-z, y] as const);
  b.at({ x, yaw: Math.PI / 2 }, () => prism(b, drawn(outline, -half, half, bevel), toneBy(cladding), [cladding.face, cladding.face]));
}

export function pistolGrip(b: ModelBuilder, foot: number, half = 2.4, cladding: Cladding = RUBBER): void {
  profiled(b, [[foot * 0.3 - 4.4, foot], [foot * 0.3 + 4, foot], [4.6, 3], [-3.8, 3]], half, 0, cladding);
  profiled(b, [[foot * 0.3 - 5.2, foot - 2.4], [foot * 0.3 + 4.6, foot - 2.4], [foot * 0.3 + 4.2, foot], [foot * 0.3 - 4.8, foot]], half + 0.6, 0, METAL);
}

export const bore = (b: ModelBuilder, y: number, z: number, radius: number): void => disc(b, panelAt([0, y, z], AHEAD), radius, 6, gearPaint('glow'), 0.6);

const upright = (outline: Outline, x = 0): Point[] => outline.map(([z, y]): Point => [x, y, z]);

export const flat = (b: ModelBuilder, outline: Outline, thick: number, cladding: Cladding = SHELL, edge?: GearTone, x = 0): void => fin(b, upright(outline, x), thick, cladding, edge);

export function keen(b: ModelBuilder, path: Outline, depth: number, thick = 1.2, tone: GearTone = 'glow'): void {
  const lit: Cladding = { face: tone, top: tone, under: tone, side: tone };
  for (let step = 0; step + 1 < path.length; step++) {
    const [[z0, y0], [z1, y1]] = [path[step]!, path[step + 1]!];
    fin(b, upright([[z0, y0], [z1, y1], [z1, y1 + depth], [z0, y0 + depth]]), thick, lit);
  }
}
