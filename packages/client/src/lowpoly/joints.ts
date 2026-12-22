export const JOINT = {
  pelvis: 0,
  chest: 1,
  head: 2,
  upperArmL: 3,
  forearmL: 4,
  handL: 5,
  upperArmR: 6,
  forearmR: 7,
  handR: 8,
  thighL: 9,
  shinL: 10,
  footL: 11,
  thighR: 12,
  shinR: 13,
  footR: 14,
  drape: 15,
} as const;

export const JOINT_COUNT = Object.keys(JOINT).length;
