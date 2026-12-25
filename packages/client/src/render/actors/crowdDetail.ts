export interface CrowdReach {
  readonly drawn: number;
  readonly shadowed: number;
}

const FULL_REACH: CrowdReach = { drawn: 60, shadowed: 16 };
const CONSTRAINED_CROWD_REACH: CrowdReach = { drawn: 20, shadowed: 6 };

export const crowdReachFor = (constrained: boolean): CrowdReach => (constrained ? CONSTRAINED_CROWD_REACH : FULL_REACH);

const POSE_STEPS: readonly (readonly [within: number, seconds: number])[] = [[13, 0], [24, 0.03], [Infinity, 0.06]];

export const poseIntervalFor = (distance: number): number => POSE_STEPS.find(([within]) => distance <= within)![1];
