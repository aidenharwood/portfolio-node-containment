import type { AttackMotion } from '@containment/shared';
import type { Point } from '../../src/lowpoly/model.ts';
import type { Family } from '../../src/lowpoly/handling.ts';
import { JOINT } from '../../src/lowpoly/joints.ts';
import type { Animation } from '../../src/lowpoly/animation.ts';
import { cycle, LEFT, RIGHT, track, turned, type Figure, type Key } from './figure.ts';
import { limbOf, PIVOT, SIDES } from './frame.ts';

interface Brace {
  readonly drop?: number;
  readonly lean?: number;
  readonly twist?: number;
  readonly push?: number;
  readonly spread?: number;
  readonly lead?: number;
  readonly tilt?: number;
}

function brace(figure: Figure, { drop = 5, lean = 0.08, twist = 0, push = 0, spread = 14, lead = 15, tilt = 0 }: Brace): void {
  const [, ankle, heel] = PIVOT.ankle;
  figure.turn(JOINT.pelvis, turned(lean * 0.35, twist * 0.35, 0), [0, -drop, push]);
  figure.turn(JOINT.chest, turned(lean * 0.65, twist * 0.65, 0));
  figure.turn(JOINT.head, turned(-lean * 0.7, -twist * 0.85, tilt));
  figure.step(LEFT, [spread, ankle, heel + lead], 0.12, 0);
  figure.step(RIGHT, [spread, ankle, heel - lead], 0.55, 0);
}

const ELBOW_OUT: Point = [-0.8, -0.8, -0.3];
const ELBOW_LEFT: Point = [0.7, -1, -0.2];
const UPRIGHT: Point = [-0.25, 0.95, 0.1];

const guard = (figure: Figure, at: Point): Figure => figure.wield(LEFT, at, UPRIGHT, ELBOW_LEFT);

function pistolAt(figure: Figure, grip: Point, barrel: Point): void {
  const { along, at } = figure.aimGun(grip, barrel, [0, 1, 0], [-0.7, -1, -0.1]);
  figure.wield(LEFT, at(2, -6, 5), [along.x * 0.2, 0.95, along.z * 0.2], [0.8, -1, 0]);
}

interface Rested {
  readonly support?: number;
}

function gunAt(figure: Figure, grip: Point, barrel: Point, { support = 25 }: Rested = {}): void {
  const { along, at } = figure.aimGun(grip, barrel, [0.12, 1, 0], [-1, -0.7, -0.4]);
  figure.wield(LEFT, at(support, 4), [along.x, along.y, along.z], [0.7, -1, 0.1]);
}

function shaftAt(figure: Figure, grip: Point, along: Point, spacing: number, elbows: readonly [Point, Point] = [ELBOW_OUT, ELBOW_LEFT]): void {
  const reach = Math.hypot(...along);
  const left: Point = [grip[0] + (along[0] / reach) * spacing, grip[1] + (along[1] / reach) * spacing, grip[2] + (along[2] / reach) * spacing];
  figure.wield(RIGHT, grip, along, elbows[0]);
  figure.wield(LEFT, left, along, elbows[1]);
}

const HAMMER_HANDS = -13;
const STAFF_HANDS = -34;

const READY: Readonly<Record<Family, (figure: Figure, breath: number) => void>> = {
  none: (figure, breath) => {
    brace(figure, { twist: -0.25, drop: 5 + breath });
    figure.wield(RIGHT, [-15, 160 - breath, 30], [0.3, 0.9, 0.2], ELBOW_OUT);
    guard(figure, [11, 164 - breath, 40]);
  },
  light: (figure, breath) => {
    brace(figure, { twist: -0.2, drop: 6 + breath });
    figure.wield(RIGHT, [-29, 138 - breath, 32], [0.16, 0.74, 0.65], ELBOW_OUT);
    guard(figure, [17, 150 - breath, 30]);
  },
  pistol: (figure, breath) => {
    brace(figure, { twist: -0.1, drop: 5 + breath });
    pistolAt(figure, [-5, 148 - breath, 47], [0.02, -0.5, 0.86]);
  },
  focus: (figure, breath) => {
    brace(figure, { twist: -0.2, drop: 5 + breath });
    figure.wield(RIGHT, [-25, 158 - breath, 34], [0.05, 0.95, 0.28], ELBOW_OUT);
    figure.wield(LEFT, [19, 142 - breath, 36], [-0.9, 0.2, 0.3], ELBOW_LEFT);
  },
  rifle: (figure, breath) => {
    brace(figure, { twist: -0.25, drop: 6 + breath });
    gunAt(figure, [-15, 152 - breath, 34], [0.3, -0.45, 0.84]);
  },
  heavy: (figure, breath) => {
    brace(figure, { twist: -0.2, drop: 8 + breath, spread: 16, lead: 17 });
    shaftAt(figure, [-15, 134 - breath, 38], [-0.42, 0.8, 0.32], HAMMER_HANDS);
  },
  staff: (figure, breath) => {
    brace(figure, { twist: -0.15, drop: 6 + breath });
    shaftAt(figure, [-20, 160 - breath, 33], [-0.36, 0.88, 0.3], STAFF_HANDS);
  },
};

const settled = (family: Family) => (figure: Figure): void => READY[family](figure, 0);

export const readyCycle = (family: Family): Animation => cycle(2, 760, (figure, frame) => READY[family](figure, frame * 1.6));

type Aim = Brace & { readonly grip: Point; readonly barrel: Point; readonly support?: number };

const aiming = ({ grip, barrel, support, ...stance }: Aim) => (figure: Figure): void => {
  brace(figure, stance);
  gunAt(figure, grip, barrel, support === undefined ? {} : { support });
};

const CARBINE: Aim = { lean: 0.1, twist: -0.35, lead: 18, drop: 7, tilt: -0.1, grip: [-11, 167, 42], barrel: [0.01, 0, 1] };
const RIFLE: Aim = { lean: 0.13, twist: -0.4, lead: 21, drop: 10, tilt: -0.12, grip: [-10, 164, 38], barrel: [0.01, 0, 1] };

const pistolAim = (figure: Figure): void => {
  brace(figure, { lean: 0.08, twist: -0.12, lead: 16 });
  pistolAt(figure, [-4, 173, 62], [0, 0, 1]);
};

const pistolKick = (figure: Figure): void => {
  brace(figure, { lean: 0.04, twist: -0.12, lead: 16 });
  pistolAt(figure, [-4, 175, 59], [0, 0.12, 0.99]);
};

const channelHeld = (figure: Figure): void => {
  brace(figure, { lean: 0.18, twist: 0.3, push: 7, drop: 9, lead: 18 });
  figure.wield(RIGHT, [-5, 172, 62], [0, 0.32, 0.95], ELBOW_OUT);
  figure.wield(LEFT, [30, 146, 8], [-0.4, 0.2, 0.9], ELBOW_LEFT);
};

const invokeHeld = (figure: Figure): void => {
  brace(figure, { lean: 0.22, push: 7, drop: 12, lead: 19 });
  shaftAt(figure, [-14, 160, 46], [-0.14, 0.62, 0.78], STAFF_HANDS);
};

const slamHeld = (figure: Figure): void => {
  brace(figure, { lean: 0.5, push: 8, drop: 20, spread: 17, lead: 20 });
  shaftAt(figure, [-4, 112, 52], [0, -0.78, 0.62], HAMMER_HANDS);
};

const cleaveHeld = (figure: Figure): void => {
  brace(figure, { twist: 0.12, lean: 0.4, push: 8, drop: 17, spread: 18, lead: 21 });
  shaftAt(figure, [-4, 138, 58], [0.06, -0.46, 0.88], HAMMER_HANDS);
};

const thrustHeld = (figure: Figure): void => {
  brace(figure, { lean: 0.25, twist: -0.1, push: 14, drop: 18, lead: 28 });
  shaftAt(figure, [-15, 150, 36], [0.08, 0.02, 1], 34);
};

export const ATTACK_KEYS: Readonly<Record<AttackMotion, readonly Key[]>> = {
  jab: [
    [0, settled('none')],
    [0.15, (figure) => {
      brace(figure, { twist: -0.55, lean: 0.02 });
      figure.wield(RIGHT, [-25, 158, 8], [0.4, 0.85, 0.2], ELBOW_OUT);
      guard(figure, [9, 168, 42]);
    }],
    [0.35, (figure) => {
      brace(figure, { twist: 0.5, lean: 0.16, push: 8, drop: 8, lead: 19 });
      figure.wield(RIGHT, [-3, 171, 70], [0.95, 0.15, 0.05], ELBOW_OUT);
      guard(figure, [20, 162, 16]);
    }],
    [1, settled('none')],
  ],
  stab: [
    [0, settled('light')],
    [0.2, (figure) => {
      brace(figure, { twist: -0.5, lean: 0.02 });
      figure.wield(RIGHT, [-33, 138, -4], [0.06, 0.15, 1], ELBOW_OUT);
      guard(figure, [12, 158, 38]);
    }],
    [0.4, (figure) => {
      brace(figure, { twist: 0.45, lean: 0.2, push: 9, drop: 10, lead: 20 });
      figure.wield(RIGHT, [-4, 156, 70], [0, 0.04, 1], ELBOW_OUT);
      guard(figure, [22, 146, 10]);
    }],
    [0.5, (figure) => {
      brace(figure, { twist: 0.4, lean: 0.2, push: 9, drop: 10, lead: 20 });
      figure.wield(RIGHT, [-4, 156, 68], [0, 0.04, 1], ELBOW_OUT);
      guard(figure, [22, 146, 10]);
    }],
    [1, settled('light')],
  ],
  strike: [
    [0, settled('light')],
    [0.3, (figure) => {
      brace(figure, { twist: -0.5, lean: -0.08, lead: 15 });
      figure.wield(RIGHT, [-35, 204, -8], [0.18, 0.55, -0.8], [-1, 0.1, 0.1]);
      guard(figure, [12, 158, 40]);
    }],
    [0.45, (figure) => {
      brace(figure, { twist: 0.4, lean: 0.3, push: 8, drop: 11, lead: 20 });
      figure.wield(RIGHT, [-8, 142, 62], [0.1, -0.42, 0.9], ELBOW_OUT);
      guard(figure, [26, 142, 6]);
    }],
    [0.58, (figure) => {
      brace(figure, { twist: 0.55, lean: 0.36, push: 8, drop: 13, lead: 20 });
      figure.wield(RIGHT, [5, 118, 54], [0.42, -0.7, 0.55], ELBOW_OUT);
      guard(figure, [28, 140, 2]);
    }],
    [1, settled('light')],
  ],
  slash: [
    [0, settled('light')],
    [0.3, (figure) => {
      brace(figure, { twist: -0.7, lean: -0.02, lead: 16 });
      figure.wield(RIGHT, [-46, 170, -8], [-0.55, 0.55, -0.6], [-1, -0.2, -0.3]);
      guard(figure, [8, 158, 38]);
    }],
    [0.4, (figure) => {
      brace(figure, { twist: -0.1, lean: 0.16, push: 4, drop: 9, lead: 19 });
      figure.wield(RIGHT, [-38, 156, 40], [-0.72, 0.12, 0.68], ELBOW_OUT);
      guard(figure, [22, 150, 22]);
    }],
    [0.45, (figure) => {
      brace(figure, { twist: 0.2, lean: 0.2, push: 7, drop: 11, lead: 20 });
      figure.wield(RIGHT, [-14, 150, 62], [0.02, -0.06, 1], ELBOW_OUT);
      guard(figure, [28, 148, 8]);
    }],
    [0.57, (figure) => {
      brace(figure, { twist: 0.65, lean: 0.2, push: 7, drop: 11, lead: 20 });
      figure.wield(RIGHT, [22, 144, 46], [0.92, -0.12, 0.36], ELBOW_OUT);
      guard(figure, [34, 146, -8]);
    }],
    [1, settled('light')],
  ],
  slam: [
    [0, settled('heavy')],
    [0.35, (figure) => {
      brace(figure, { twist: -0.1, lean: -0.2, drop: 5, spread: 16, lead: 17 });
      shaftAt(figure, [-7, 211, 8], [0.05, 0.42, -0.9], HAMMER_HANDS, [[-1, -0.1, 0.4], [1, -0.1, 0.4]]);
    }],
    [0.43, (figure) => {
      brace(figure, { lean: 0.1, drop: 8, push: 3, spread: 16, lead: 18 });
      shaftAt(figure, [-5, 200, 40], [0, 0.72, 0.7], HAMMER_HANDS);
    }],
    [0.5, (figure) => {
      brace(figure, { lean: 0.42, push: 8, drop: 17, spread: 17, lead: 20 });
      shaftAt(figure, [-4, 132, 58], [0, -0.55, 0.83], HAMMER_HANDS);
    }],
    [0.57, slamHeld],
    [0.7, slamHeld],
    [1, settled('heavy')],
  ],
  cleave: [
    [0, settled('heavy')],
    [0.28, (figure) => {
      brace(figure, { twist: -0.45, lean: -0.16, drop: 6, spread: 17, lead: 16 });
      shaftAt(figure, [-17, 204, 4], [-0.42, 0.5, -0.76], HAMMER_HANDS, [[-1, -0.1, 0.4], [1, -0.1, 0.4]]);
    }],
    [0.37, (figure) => {
      brace(figure, { twist: -0.15, lean: 0.12, push: 4, drop: 10, spread: 17, lead: 19 });
      shaftAt(figure, [-13, 186, 44], [-0.3, 0.6, 0.74], HAMMER_HANDS);
    }],
    [0.45, cleaveHeld],
    [0.52, cleaveHeld],
    [0.66, (figure) => {
      brace(figure, { twist: 0.4, lean: 0.46, push: 9, drop: 19, spread: 18, lead: 22 });
      shaftAt(figure, [6, 116, 48], [0.52, -0.66, 0.54], HAMMER_HANDS);
    }],
    [1, settled('heavy')],
  ],
  lunge: [
    [0, settled('staff')],
    [0.22, (figure) => {
      brace(figure, { twist: -0.45, lean: 0, push: -5, drop: 7 });
      shaftAt(figure, [-31, 142, -10], [0.14, 0.06, 1], 34);
    }],
    [0.45, thrustHeld],
    [0.55, thrustHeld],
    [1, settled('staff')],
  ],
  snapShot: [
    [0, settled('pistol')],
    [0.2, pistolAim],
    [0.3, pistolAim],
    [0.36, (figure) => {
      brace(figure, { lean: -0.02, twist: -0.12, lead: 16 });
      pistolAt(figure, [-4, 179, 56], [0, 0.34, 0.94]);
    }],
    [0.5, pistolAim],
    [0.8, pistolAim],
    [1, settled('pistol')],
  ],
  burst: [
    [0, settled('pistol')],
    [0.16, pistolAim],
    [0.24, pistolAim],
    [0.3, pistolKick],
    [0.38, pistolAim],
    [0.44, pistolKick],
    [0.52, pistolAim],
    [0.58, pistolKick],
    [0.68, pistolAim],
    [1, settled('pistol')],
  ],
  shoulderShot: [
    [0, settled('rifle')],
    [0.22, aiming(CARBINE)],
    [0.32, aiming(CARBINE)],
    [0.38, aiming({ ...CARBINE, lean: 0, grip: [-11, 169, 34], barrel: [0.01, 0.13, 0.99] })],
    [0.52, aiming(CARBINE)],
    [0.82, aiming(CARBINE)],
    [1, settled('rifle')],
  ],
  heavyShot: [
    [0, settled('rifle')],
    [0.25, aiming(RIFLE)],
    [0.42, aiming(RIFLE)],
    [0.48, aiming({ ...RIFLE, lean: -0.1, push: -4, grip: [-10, 168, 26], barrel: [0.01, 0.24, 0.97] })],
    [0.66, aiming(RIFLE)],
    [0.88, aiming(RIFLE)],
    [1, settled('rifle')],
  ],
  blast: [
    [0, settled('rifle')],
    [0.18, aiming(CARBINE)],
    [0.3, aiming(CARBINE)],
    [0.36, aiming({ ...CARBINE, lean: -0.12, push: -5, grip: [-11, 170, 28], barrel: [0.01, 0.3, 0.95] })],
    [0.5, aiming(CARBINE)],
    [0.6, aiming({ ...CARBINE, support: 13 })],
    [0.72, aiming(CARBINE)],
    [1, settled('rifle')],
  ],
  channel: [
    [0, settled('focus')],
    [0.25, (figure) => {
      brace(figure, { lean: -0.08, twist: -0.25 });
      figure.wield(RIGHT, [-26, 192, 14], [0.08, 0.97, -0.1], [-1, -0.5, 0]);
      figure.wield(LEFT, [16, 156, 42], [-0.9, 0.2, 0.3], ELBOW_LEFT);
    }],
    [0.42, (figure) => {
      brace(figure, { lean: -0.12, twist: -0.4 });
      figure.wield(RIGHT, [-27, 202, 4], [0.05, 0.85, -0.5], [-1, -0.3, 0.1]);
      figure.wield(LEFT, [12, 160, 46], [-0.9, 0.2, 0.3], ELBOW_LEFT);
    }],
    [0.5, channelHeld],
    [0.8, channelHeld],
    [1, settled('focus')],
  ],
  invoke: [
    [0, settled('staff')],
    [0.28, (figure) => {
      brace(figure, { lean: -0.12, drop: 4 });
      shaftAt(figure, [-15, 192, 28], [-0.2, 0.97, 0.05], STAFF_HANDS);
    }],
    [0.42, (figure) => {
      brace(figure, { lean: -0.17, drop: 3 });
      shaftAt(figure, [-15, 199, 24], [-0.16, 0.98, -0.12], STAFF_HANDS);
    }],
    [0.5, invokeHeld],
    [0.8, invokeHeld],
    [1, settled('staff')],
  ],
};

export const attackAnimation = (motion: AttackMotion): Animation => track(ATTACK_KEYS[motion]);

const stoop = (figure: Figure, lift = 0): void => brace(figure, { drop: 30 - lift, lean: 0.62 - lift * 0.02, lead: 21, spread: 16 });

const stooped = (figure: Figure): void => {
  stoop(figure);
  figure.wield(RIGHT, [-13, 112, 60], [0.1, -0.2, 1], ELBOW_OUT);
  figure.wield(LEFT, [13, 100, 60], [-0.9, 0.1, 0.4], ELBOW_LEFT);
};

export const workCycle = (): Animation => cycle(2, 700, (figure, frame) => {
  stoop(figure, frame * 1.5);
  figure.wield(RIGHT, [-13, 112 + frame * 1.5, 60], [0.1, -0.2, 1], ELBOW_OUT);
  figure.wield(LEFT, [13, 100 + frame * 1.5, 60], [-0.9, 0.1, 0.4], ELBOW_LEFT);
});

export const workAnimation = (): Animation =>
  track([
    [0, stooped],
    [0.25, (figure) => {
      stoop(figure, 7);
      figure.wield(RIGHT, [-20, 138, 46], [0, 0.4, 0.92], ELBOW_OUT);
      figure.wield(LEFT, [13, 104, 60], [-0.9, 0.1, 0.4], ELBOW_LEFT);
    }],
    [0.45, (figure) => {
      stoop(figure, -4);
      figure.wield(RIGHT, [-8, 98, 64], [0.06, -0.55, 0.83], ELBOW_OUT);
      figure.wield(LEFT, [14, 98, 60], [-0.9, 0.1, 0.4], ELBOW_LEFT);
    }],
    [0.56, (figure) => {
      stoop(figure, -4);
      figure.wield(RIGHT, [-8, 98, 64], [0.06, -0.55, 0.83], ELBOW_OUT);
      figure.wield(LEFT, [14, 98, 60], [-0.9, 0.1, 0.4], ELBOW_LEFT);
    }],
    [1, stooped],
  ]);

function crumple(figure: Figure, fall: number, height: number, slide: number, knees: number): void {
  figure.turn(JOINT.pelvis, turned(fall, 0.12 * fall, 0.1 * fall), [0, height - PIVOT.pelvis[1], slide]);
  for (const side of SIDES) {
    const { thigh, shin, foot } = limbOf(side);
    figure.turn(thigh, turned(-knees * 0.32 + 0.05 * side, 0, side * 0.12));
    figure.turn(shin, turned(knees + (side === LEFT ? 0.02 : 0.16)));
    figure.turn(foot, turned(0.9));
  }
}

export const deathAnimation = (): Animation =>
  track([
    [0, (figure) => {
      brace(figure, { lean: -0.05 });
      for (const side of SIDES) figure.swing(side, 0, 0.2, 0.4, 0.1);
    }],
    [0.16, (figure) => {
      brace(figure, { lean: -0.3, drop: 10, lead: 12 });
      for (const side of SIDES) figure.swing(side, 0.5, 0.55, 0.7, 0.1);
    }],
    [0.42, (figure) => {
      crumple(figure, 0.12, 60, -4, 1.45);
      figure.turn(JOINT.chest, turned(0.35, 0.1, 0.06));
      figure.turn(JOINT.head, turned(0.4, 0.1, 0));
      for (const side of SIDES) figure.swing(side, 0.05, 0.3, 0.35, 0.1);
    }],
    [0.76, (figure) => {
      crumple(figure, 1.42, 21, 26, 0.55);
      figure.turn(JOINT.chest, turned(0.08, 0.1, 0));
      figure.turn(JOINT.head, turned(-0.3, 0.6, 0));
      figure.swing(LEFT, 2.3, 0.5, 0.7, 0);
      figure.swing(RIGHT, 0.1, 0.6, 0.5, 0);
    }],
    [0.86, (figure) => {
      crumple(figure, 1.5, 22, 28, 0.14);
      figure.turn(JOINT.chest, turned(0.02, 0.1, 0));
      figure.turn(JOINT.head, turned(-0.12, 0.85, 0));
      figure.swing(LEFT, 2.4, 0.55, 0.6, 0);
      figure.swing(RIGHT, 0, 0.65, 0.4, 0);
    }],
    [1, (figure) => {
      crumple(figure, 1.55, 18, 28, 0);
      figure.turn(JOINT.chest, turned(0, 0.1, 0));
      figure.turn(JOINT.head, turned(0, 0.9, 0));
      figure.swing(LEFT, 2.45, 0.6, 0.6, 0);
      figure.swing(RIGHT, 0, 0.7, 0.35, 0);
    }],
  ]);
