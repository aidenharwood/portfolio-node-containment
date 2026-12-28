import type { EntityActivity } from '@containment/shared';
import type { Group, Vector3 } from 'three';
import type { PoseMotion } from '../../state/attackTiming.ts';

export const STEP_PHASE_PER_TILE = 4.3;

export interface EntityPose {
  readonly moving: boolean;
  readonly walkPhase: number;
  readonly time: number;
  readonly attackProgress: number | null;
  readonly attackMotion?: PoseMotion | null;
  readonly hurtProgress: number | null;
  readonly dying?: number;
  readonly activity?: EntityActivity | null;
}

export interface EntityRig {
  readonly root: Group;
  readonly height: number;
  readonly accent?: number;
  readonly spirit?: boolean;
  animate(pose: EntityPose): void;
  muzzle(out: Vector3): boolean;
  palette?(): readonly number[];
  flash(on: boolean): void;
  dispose(): void;
}

export const swingCurve = (progress: number | null): number => (progress === null ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, progress))));
