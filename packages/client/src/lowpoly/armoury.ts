import { ARSENAL, type ArsenalKind } from './arsenal.ts';
import { ModelBuilder } from './builder.ts';
import { louvres, patch, slab } from './hardware.ts';
import { UNITS_PER_TILE, type ModelData } from './model.ts';
import { bolted, cuboid, DARK, ENAMEL, glint, hatchTape, LIFT, of, quarter, south, STEEL } from './scenery.ts';
import { script, scriptWidth } from './signage.ts';

export interface Display {
  readonly kind: ArsenalKind;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly middle: number;
  readonly pegs: readonly [number, number];
  readonly tag?: number;
}

export const DISPLAYS: readonly Display[] = [
  { kind: 'resonator', label: 'RESONATOR', x: -0.98, y: 2.36, middle: -4, pegs: [-0.62, 0.36] },
  { kind: 'rifle', label: 'RAIL RIFLE', x: 1.12, y: 2.34, middle: 21, pegs: [-0.22, 0.24] },
  { kind: 'maul', label: 'POWER HAMMER', x: -1.3, y: 1.56, middle: 50, pegs: [-0.4, 0.02], tag: -0.38 },
  { kind: 'carbine', label: 'PULSE CARBINE', x: 0, y: 1.54, middle: 8, pegs: [-0.2, 0.2] },
  { kind: 'blade', label: 'MONOBLADE', x: 1.36, y: 1.56, middle: 46, pegs: [-0.36, 0.3] },
  { kind: 'baton', label: 'SHOCK BATON', x: -1.36, y: 0.78, middle: 26, pegs: [-0.16, 0.12] },
  { kind: 'pistol', label: 'COIL PISTOL', x: 0, y: 0.76, middle: 16, pegs: [-0.1, 0.12] },
  { kind: 'focus', label: 'PSI FOCUS', x: 1.3, y: 0.78, middle: 28, pegs: [-0.2, 0.16] },
];

const built = (build: (b: ModelBuilder) => void) => (): ModelData => {
  const b = new ModelBuilder();
  build(b);
  return b.build();
};

export const displayed = ({ kind, y, middle }: Display): (() => ModelData) =>
  built((b) => b.at({ x: -middle / UNITS_PER_TILE, y, yaw: Math.PI / 2, scale: 1 / UNITS_PER_TILE }, () => ARSENAL[kind].build(b)));

export const armouryWall = built((b) => {
  slab(b, [-2.5, 0, -0.3], [2.5, 3.1, -0.1], 0, { front: of('graphiteDeep'), side: of('graphite'), top: of('graphiteLight') });
  cuboid(b, [0, 0, 0.04], [5.0, 0.3, 0.5], 0.05, DARK);
  hatchTape(b, south(0, 0.15, 0.29), [0, 0], [4.7, 0.12]);
  for (const y of [0.8, 1.58, 2.36]) {
    bolted(b, south(0, y, -0.1), [0, 0], [4.5, 0.72], 0.04, 0.02, DARK);
    for (let slot = 0; slot < 3; slot++) patch(b, south(0, y - 0.18 + slot * 0.18, -0.06), [0, 0], [3.9, 0.012], of('graphiteDeep'), LIFT);
    cuboid(b, [0, y + 0.32, 0.0], [4.5, 0.05, 0.16], 0.01, DARK);
    glint(b, south(0, y + 0.34, 0.08), [0, 0], [4.4, 0.022], 'cold');
    for (const x of [-2.12, 2.12]) louvres(b, south(x, y, -0.06), [0, 0], [0.16, 0.4], 5, of('graphite'), LIFT);
  }
  for (const { label, x, y, pegs, tag: aside = 0 } of DISPLAYS) {
    for (const peg of pegs) cuboid(b, [x + peg, y - 0.02, 0.02], [0.05, 0.05, 0.26], 0, STEEL);
    const tag = bolted(b, south(x + aside, y - 0.25, -0.06), [0, 0], [scriptWidth(label, 0.085) + 0.12, 0.15], 0.03, 0.01, ENAMEL);
    script(b, tag, label, { size: 0.085, weight: 0.017, lift: LIFT }, of('graphiteDeep'));
  }
  for (const side of [-1, 1]) {
    cuboid(b, [side * 2.4, 0, 0.02], [0.24, 3.1, 0.4], 0.05, DARK);
    hatchTape(b, quarter(south(side * 2.4, 1.5, 0.22)), [0, 0], [0.9, 0.12]);
    glint(b, south(side * 2.4, 2.5, 0.22), [0, 0], [0.05, 0.7], 'amber');
  }
  cuboid(b, [0, 2.78, 0.0], [4.6, 0.34, 0.3], 0.05, DARK);
  script(b, south(-1.42, 2.95, 0.15), 'W1 ARMOURY', { size: 0.17, weight: 0.03, lift: LIFT }, of('ink'));
  glint(b, south(0.9, 2.95, 0.15), [0, 0], [2.6, 0.03], 'cold');
});
