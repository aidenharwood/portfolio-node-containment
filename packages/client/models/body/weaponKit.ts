import type { ModelBuilder } from '../kit/builder.ts';
import { disc, drawn, panelAt, type Outline, type Panel } from '../kit/hardware.ts';
import { METAL, prism, toneBy, type Cladding } from './cladding.ts';
import { AHEAD, gearPaint } from './plating.ts';

export type Build = (b: ModelBuilder) => void;

export const FLANKS = [1, -1] as const;
export const RUBBER: Cladding = { face: 'rubber', top: 'graphiteLight', under: 'rubber', side: 'rubber' };
export const GLOWING: Cladding = { face: 'glow', top: 'glow', under: 'glow', side: 'glow' };

export const flank = (side: 1 | -1, x: number, y: number, z: number): Panel => panelAt([side * x, y, z], [side, 0, 0]);
export const lengthwise = (side: 1 | -1, x: number, y: number, z: number): Panel => panelAt([side * x, y, z], [side, 0, 0], [0, 0, 1]);
export const across = (z: number, facing: 1 | -1 = 1): Panel => panelAt([0, 0, z], [0, 0, facing], [0, 1, 0]);

export function profiled(b: ModelBuilder, side: Outline, half: number, bevel: number, cladding: Cladding, x = 0): void {
  const outline = side.map(([z, y]) => [-z, y] as const);
  b.at({ x, yaw: Math.PI / 2 }, () => prism(b, drawn(outline, -half, half, bevel), toneBy(cladding), [cladding.face, cladding.face]));
}

export function pistolGrip(b: ModelBuilder, foot: number, half = 2.4): void {
  profiled(b, [[foot * 0.3 - 4.4, foot], [foot * 0.3 + 4, foot], [4.6, 3], [-3.8, 3]], half, 0, RUBBER);
  profiled(b, [[foot * 0.3 - 5.2, foot - 2.4], [foot * 0.3 + 4.6, foot - 2.4], [foot * 0.3 + 4.2, foot], [foot * 0.3 - 4.8, foot]], half + 0.6, 0, METAL);
}

export const bore = (b: ModelBuilder, y: number, z: number, radius: number, x = 0): void => disc(b, panelAt([x, y, z], AHEAD), radius, 6, gearPaint('glow'), 0.6);
