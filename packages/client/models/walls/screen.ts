import type { ModelBuilder } from '../kit/builder.ts';
import { DOOR_HEAD } from '../../src/lowpoly/wallSet.ts';
import { decal, patch, slab, slabLook } from '../kit/hardware.ts';
import { DARK, glint, LIFT, of, pane, south, STEEL } from '../kit/scenery.ts';
import { ink } from './face.ts';

type Build = (b: ModelBuilder) => void;

const KICK = 0.18;
const HALF = 0.06;
const TRANSOM = 1.72;
const MIDDLE = (KICK + DOOR_HEAD) / 2;
const TALL = DOOR_HEAD - KICK;

const bothFaces = (b: ModelBuilder, x: number, build: (side: ModelBuilder, x: number) => void): void => {
  build(b, x);
  b.at({ yaw: Math.PI }, () => build(b, -x));
};

export const screenArm: Build = (b) => {
  slab(b, [0, 0, -HALF], [0.5, KICK, HALF], 0, slabLook(DARK, { side: null, bottom: null }));
  slab(b, [0, DOOR_HEAD - 0.09, -HALF], [0.5, DOOR_HEAD, HALF], 0, slabLook(DARK, { side: null, top: null }));
  slab(b, [0, TRANSOM - 0.025, -0.03], [0.5, TRANSOM + 0.025, 0.03], 0, slabLook(STEEL, { side: null }));
  bothFaces(b, 0.25, (side, x) => {
    const panel = south(x, MIDDLE, 0.01);
    patch(side, panel, [0, 0], [0.5, TALL], pane('tint', 0.2));
    decal(side, panel, [[-0.24, -0.9], [-0.12, -0.9], [0.2, 0.9], [0.08, 0.9]], pane('steelLight', 0.12), LIFT);
    glint(side, south(x, KICK - 0.045, HALF), [0, 0], [0.5, 0.03], 'cyan', LIFT);
  });
};

export const screenPost: Build = (b) => {
  slab(b, [-0.07, 0, -0.11], [0.07, DOOR_HEAD, 0.11], 0.025, slabLook(DARK, { bottom: null, top: null }));
  bothFaces(b, 0, (side) => glint(side, south(0, 1.36, 0.11), [0, 0], [0.03, 0.5], 'cold', LIFT));
};

export const screenBlind: Build = (b) => {
  patch(b, south(0, DOOR_HEAD / 2, 0), [0, 0], [1, DOOR_HEAD], of('blueDeep'));
  patch(b, south(0, 0.05, LIFT), [0, 0], [1, 0.1], ink, LIFT);
};
