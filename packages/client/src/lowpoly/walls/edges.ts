import { PLAYER_SCALE } from '@containment/shared';
import type { ModelBuilder, Paint } from '../builder.ts';
import { decal, patch, pipe, slab, slabLook, type Finish } from '../hardware.ts';
import { AMBER, bolted, chevronRow, DARK, floor, glint, GREY, hatchTape, LIFT, lit, north, of, pane, SOFT, south, STEEL, STONE, type Neon } from '../scenery.ts';
import { ink, toned } from './face.ts';

type Build = (b: ModelBuilder) => void;

export const RAIL_TALL = 0.95;
export const FENCE_TALL = PLAYER_SCALE.person + 0.2;
export const BLOCK_TALL = 1.3;

const bothSides = (b: ModelBuilder, build: Build): void => {
  build(b);
  b.at({ yaw: Math.PI }, () => build(b));
};

export const railing = (neon: Neon): Build => (b) => {
  slab(b, [-0.5, 0, -0.05], [0.5, 0.1, 0.05], 0, slabLook(DARK, { side: null, bottom: null }));
  slab(b, [-0.5, RAIL_TALL - 0.08, -0.05], [0.5, RAIL_TALL, 0.05], 0.015, slabLook(STEEL, { side: null }));
  slab(b, [-0.035, 0.1, -0.035], [0.035, RAIL_TALL - 0.08, 0.035], 0, slabLook(DARK, { top: null, bottom: null }));
  for (const x of [-0.2675, 0.2675]) {
    bothSides(b, (side) => patch(side, south(x, 0.48, 0), [0, 0], [0.42, 0.68], pane('tint', 0.26)));
    decal(b, south(x, 0.48, 0), [[-0.18, -0.3], [-0.08, -0.3], [0.16, 0.3], [0.06, 0.3]], pane('steelLight', 0.14), LIFT);
  }
  bothSides(b, (side) => glint(side, south(0, RAIL_TALL - 0.1, 0.05), [0, -0.012], [1, 0.024], neon));
};

export const railPost: Build = (b) => {
  slab(b, [-0.07, 0, -0.07], [0.07, RAIL_TALL + 0.04, 0.07], 0.02, slabLook(DARK, { bottom: null }));
  glint(b, floor(0, RAIL_TALL + 0.04, 0), [0, 0], [0.06, 0.06], 'cold');
};

export type ParapetStyle = 'cladding' | 'blockwork' | 'brick' | 'directorate';

const PARAPETS: Readonly<Record<ParapetStyle, { readonly wall: Paint; readonly coping: Finish }>> = {
  cladding: { wall: toned('sheeting'), coping: STEEL },
  blockwork: { wall: toned('blocks'), coping: STONE },
  brick: { wall: toned('brick'), coping: STONE },
  directorate: { wall: toned('paintwork'), coping: DARK },
};
const PARAPET_HALF = 0.11;
const COPING = 0.1;

export const parapetWall = (style: ParapetStyle): Build => (b) => {
  const { wall, coping } = PARAPETS[style];
  slab(b, [-0.5, -0.02, -PARAPET_HALF], [0.5, RAIL_TALL - COPING, PARAPET_HALF], 0, { front: wall, back: wall, side: null, top: null, bottom: null });
  slab(b, [-0.5, RAIL_TALL - COPING, -PARAPET_HALF - 0.04], [0.5, RAIL_TALL, PARAPET_HALF + 0.04], 0.02, slabLook(coping, { side: null }));
  if (style === 'directorate') hatchTape(b, south(0, 0.66, PARAPET_HALF), [0, 0], [1, 0.16]);
};

export const parapetPost = (style: ParapetStyle): Build => (b) => {
  const { coping } = PARAPETS[style];
  slab(b, [-0.17, -0.02, -0.17], [0.17, RAIL_TALL + 0.05, 0.17], 0.03, slabLook(style === 'directorate' ? SOFT : coping, { bottom: null }));
};

export const slabEdge = (style: ParapetStyle): Build => (b) => {
  slab(b, [-0.5, -0.24, -0.02], [0.5, 0, 0.03], 0, slabLook(PARAPETS[style].coping, { side: null, back: null }));
  patch(b, south(0, -0.12, 0.03), [0, 0], [1, 0.05], ink, LIFT);
};

const MESH_FROM = 0.16;
const MESH_TOP = FENCE_TALL - 0.3;

export const fencePost: Build = (b) => {
  slab(b, [-0.09, 0, -0.09], [0.09, 0.22, 0.09], 0.02, slabLook(STONE, { bottom: null }));
  slab(b, [-0.05, 0.22, -0.05], [0.05, FENCE_TALL - 0.22, 0.05], 0, slabLook(GREY, { bottom: null, top: null }));
  b.at({ y: FENCE_TALL - 0.22, pitch: 0.62 }, () => slab(b, [-0.04, 0, -0.04], [0.04, 0.3, 0.04], 0, slabLook(DARK, { bottom: null })));
};

export const fenceArm: Build = (b) => {
  slab(b, [0, 0.06, -0.03], [0.5, MESH_FROM, 0.03], 0, slabLook(DARK, { side: null }));
  slab(b, [0, MESH_TOP, -0.03], [0.5, MESH_TOP + 0.08, 0.03], 0, slabLook(STEEL, { side: null }));
  for (const x of [0.17, 0.34, 0.5]) slab(b, [x - 0.012, MESH_FROM, -0.012], [x + 0.012, MESH_TOP, 0.012], 0, slabLook(STEEL, { top: null, bottom: null }));
  const middle = (MESH_FROM + MESH_TOP) / 2;
  for (const face of [south(0.25, middle, 0), north(0.25, middle, 0)]) patch(b, face, [0, 0], [0.5, MESH_TOP - MESH_FROM], pane('steel', 0.2));
  for (const [at, out] of [[0.1, 0.07], [0.22, 0.16]] as const) pipe(b, [[0, MESH_TOP + at, out], [0.5, MESH_TOP + at, out]], { radius: 0.01, sides: 3, paint: of('steelLight') });
};

export const gatePost: Build = (b) => {
  slab(b, [-0.11, 0, -0.11], [0.11, 0.26, 0.11], 0.03, slabLook(STONE, { bottom: null }));
  slab(b, [-0.08, 0.26, -0.08], [0.08, PLAYER_SCALE.doorway, 0.08], 0.02, slabLook(DARK, { bottom: null }));
  slab(b, [-0.1, PLAYER_SCALE.doorway, -0.1], [0.1, PLAYER_SCALE.doorway + 0.12, 0.1], 0.02, slabLook(AMBER, { bottom: null }));
  bothSides(b, (side) => {
    glint(side, south(0, 1.5, 0.08), [0, 0], [0.05, 0.7], 'amber');
    chevronRow(side, south(0, 0.66, 0.08), [0, 0], 1, [0.12, 0.3], of('hazard'), LIFT);
  });
};

const BLOCK_PROFILE = [[0.02, 0], [0.02, 0.26], [0.12, 0.5], [0.12, BLOCK_TALL - 0.12], [0.18, BLOCK_TALL]] as const;
const BLOCK_PAINTS = [of('graphite'), of('graphiteLight'), of('enamelDark'), of('enamelLight')] as const;

export const blockFace = (left: boolean, right: boolean, lamp: boolean): Build => (b) => {
  const from = (inset: number): number => (left ? -0.5 : -0.5 + inset);
  const to = (inset: number): number => (right ? 0.5 : 0.5 - inset);
  BLOCK_PAINTS.forEach((paint, index) => {
    const [inset, low] = BLOCK_PROFILE[index]!;
    const [next, high] = BLOCK_PROFILE[index + 1]!;
    b.quad([from(inset), low, 0.5 - inset], [to(inset), low, 0.5 - inset], [to(next), high, 0.5 - next], [from(next), high, 0.5 - next], { ...paint, flat: true });
  });
  const face = south(0, 0.84, 0.38);
  hatchTape(b, face, [0, 0.2], [0.76, 0.14]);
  patch(b, bolted(b, face, [0, -0.12], [0.6, 0.3], 0.02, 0.012, GREY), [0, 0], [0.24, 0.07], lamp ? lit('amber') : ink, LIFT);
};

export const blockTop = (open: readonly [south: boolean, east: boolean, north: boolean, west: boolean]): Build => (b) => {
  const inset = BLOCK_PROFILE.at(-1)![0];
  const [south, east, north, west] = open.map((edge) => 0.5 - (edge ? inset : 0)) as [number, number, number, number];
  b.quad([-west, BLOCK_TALL, south], [east, BLOCK_TALL, south], [east, BLOCK_TALL, -north], [-west, BLOCK_TALL, -north], of('graphiteLight'));
};
