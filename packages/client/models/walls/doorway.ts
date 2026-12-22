import type { ModelBuilder, Paint } from '../kit/builder.ts';
import { DOOR_HEAD, type WallStyle } from '../../src/lowpoly/wallSet.ts';
import { patch, slab, slabLook, type Finish } from '../kit/hardware.ts';
import { AMBER, bolted, chevronRow, cross, DARK, ENAMEL, floor, glint, GREY, LIFT, lit, of, SOFT, south, STEEL, STONE, type Neon } from '../kit/scenery.ts';
import { backing, crown, ink, ledge } from './face.ts';

const JAMB_WIDTH = 0.08;

type Build = (b: ModelBuilder) => void;

export interface DoorLook {
  readonly lintel: Finish;
  readonly wall: Paint;
  readonly rim: Finish;
  readonly rimOut: number;
  readonly jamb: Finish;
  readonly light?: Neon;
  readonly mark?: Build;
}

const LINTEL_TALL = 0.16;
const LINTEL_OUT = 0.1;

export const header = ({ lintel, wall, rim, rimOut, light, mark }: DoorLook): Build => (b) => {
  ledge(b, DOOR_HEAD, LINTEL_TALL, LINTEL_OUT, lintel);
  backing(b, DOOR_HEAD + LINTEL_TALL, 2.84, wall);
  crown(b, 2.84, rimOut, rim);
  if (light) glint(b, south(0, DOOR_HEAD + LINTEL_TALL / 2, LINTEL_OUT), [0, 0], [0.7, 0.045], light, LIFT);
  mark?.(b);
};

export const jamb = ({ jamb, light }: DoorLook): Build => (b) => {
  slab(b, [-JAMB_WIDTH, 0, -0.04], [JAMB_WIDTH, DOOR_HEAD + LINTEL_TALL, LINTEL_OUT + 0.03], 0.02, slabLook(jamb, { bottom: null, back: null }));
  if (light) glint(b, south(0, 1.36, LINTEL_OUT + 0.03), [0, 0], [0.035, 0.42], light, LIFT);
};

export const soffit: Build = (b) => {
  b.quad([-0.5, DOOR_HEAD, -0.5], [0.5, DOOR_HEAD, -0.5], [0.5, DOOR_HEAD, 0.5], [-0.5, DOOR_HEAD, 0.5], of('graphiteDeep'));
  b.quad([-0.34, DOOR_HEAD - LIFT, -0.05], [0.34, DOOR_HEAD - LIFT, -0.05], [0.34, DOOR_HEAD - LIFT, 0.05], [-0.34, DOOR_HEAD - LIFT, 0.05], lit('cold'));
};

export const threshold: Build = (b) => {
  patch(b, floor(0, 0, LIFT), [0, 0], [1, 0.16], of('steel'), LIFT);
  patch(b, floor(0, 0, LIFT), [0, 0], [1, 0.05], ink, LIFT * 2);
};

export const leaf: Build = (b) => {
  slab(b, [-0.5, 0, -0.05], [0.5, DOOR_HEAD, 0.05], 0, slabLook(DARK, { top: null, bottom: null, side: null }));
  for (const yaw of [0, Math.PI]) {
    b.at({ yaw }, () => {
      const panel = bolted(b, south(0, 1.12, 0.05), [0, 0], [0.8, 2.0], 0.03, 0.015, SOFT);
      patch(b, panel, [0, 0.5], [0.42, 0.5], lit('night'), LIFT);
      glint(b, panel, [0.3, -0.1], [0.06, 0.1], 'red');
    });
  }
};

const chevrons: Build = (b) => {
  const panel = south(0, 2.625, 0);
  patch(b, panel, [0, 0], [0.92, 0.26], ink, LIFT);
  chevronRow(b, panel, [0, 0], 4, [0.23, 0.2], of('hazard'), LIFT * 2);
};

const plaque: Build = (b) => {
  const panel = bolted(b, south(0, 2.62, 0), [0, 0], [0.66, 0.26], 0.03, 0.012, DARK);
  patch(b, panel, [0, 0], [0.54, 0.14], lit('dimWarm'), LIFT);
};

const wardCross: Build = (b) => cross(b, south(0, 2.62, 0), [0, 0], 0.26, of('teal'));

export const DOOR_LOOKS: Readonly<Record<WallStyle, DoorLook>> = {
  cladding: { lintel: STEEL, wall: of('graphite'), rim: STEEL, rimOut: 0.07, jamb: STEEL, light: 'cyan', mark: plaque },
  blockwork: { lintel: STONE, wall: of('graphiteLight'), rim: STONE, rimOut: 0.07, jamb: STONE, light: 'warm' },
  brick: { lintel: STONE, wall: of('rustDeep'), rim: STONE, rimOut: 0.08, jamb: STONE, light: 'warm' },
  corporate: { lintel: DARK, wall: of('graphite'), rim: SOFT, rimOut: 0.1, jamb: AMBER, light: 'amber', mark: chevrons },
  facility: { lintel: DARK, wall: of('graphite'), rim: SOFT, rimOut: 0.09, jamb: GREY, light: 'amber', mark: chevrons },
  flood: { lintel: STEEL, wall: of('graphiteDeep'), rim: STEEL, rimOut: 0.09, jamb: STEEL, light: 'cyan', mark: chevrons },
  clinic: { lintel: ENAMEL, wall: of('enamelDark'), rim: ENAMEL, rimOut: 0.08, jamb: ENAMEL, light: 'green', mark: wardCross },
  home: { lintel: DARK, wall: of('enamelDark'), rim: SOFT, rimOut: 0.06, jamb: DARK },
  shop: { lintel: DARK, wall: of('graphite'), rim: SOFT, rimOut: 0.06, jamb: DARK, light: 'pink' },
};

