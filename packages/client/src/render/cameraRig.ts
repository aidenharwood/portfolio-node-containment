import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

const PITCH_RANGE = { minimum: MathUtils.degToRad(10), maximum: MathUtils.degToRad(82) } as const;
const DISTANCE_RANGE = { minimum: 3.5, maximum: 30 } as const;
const DEFAULT_ORBIT = { yaw: MathUtils.degToRad(18), pitch: MathUtils.degToRad(32), distance: 15.5 } as const;
const PORTRAIT_ORBIT = { pitch: MathUtils.degToRad(41), distance: 22 } as const;
// Clear the top-left objective panel and look under the cell canopy.
const PORTRAIT_INTAKE = { pitch: MathUtils.degToRad(27), distance: 25.4 } as const;
const INTAKE_ORBIT = { pitch: MathUtils.degToRad(32), distance: 21.5 } as const;
const CLIP_PLANES = { near: 0.3, far: 900 } as const;
const NEAR_PER_DISTANCE = 0.03;
const NEAR_LIMIT = 0.9;
const GROUND_CLEARANCE = 1.2;
const LIFT_SETTLE = 5;
const FOLLOW_SHARPNESS = 9;
const ORBIT_SHARPNESS = 14;
const KEY_ROTATION_SPEED = 2.2;
const KEY_PITCH_SPEED = 1.2;

export const CAMERA_LIMITS = { pitch: PITCH_RANGE, distance: DISTANCE_RANGE, clearance: GROUND_CLEARANCE } as const;

export interface CameraStyle {
  readonly fov: number;
  readonly pitch: { readonly minimum: number; readonly maximum: number };
}

export const VOXEL_CAMERA: CameraStyle = { fov: 40, pitch: PITCH_RANGE };
export const RETRO_CAMERA: CameraStyle = { fov: 34, pitch: { minimum: MathUtils.degToRad(22.5), maximum: MathUtils.degToRad(67.5) } };

export type GroundProbe = (x: number, z: number) => number;

export const nearPlaneFor = (distance: number): number => MathUtils.clamp(distance * NEAR_PER_DISTANCE, CLIP_PLANES.near, NEAR_LIMIT);

export function clearedEyeHeight(focus: Vector3, eye: Vector3, ground: GroundProbe): number {
  const overEye = ground(eye.x, eye.z) + GROUND_CLEARANCE;
  const overMiddle = 2 * (ground((eye.x + focus.x) / 2, (eye.z + focus.z) / 2) + GROUND_CLEARANCE) - focus.y;
  return Math.max(eye.y, overEye, overMiddle);
}

export class CameraRig {
  readonly camera: PerspectiveCamera;
  private readonly pitchRange: CameraStyle['pitch'];
  private readonly focus = new Vector3();
  private readonly desiredFocus = new Vector3();
  private yaw: number = DEFAULT_ORBIT.yaw;
  private pitch: number = DEFAULT_ORBIT.pitch;
  private distance: number = DEFAULT_ORBIT.distance;
  private desiredYaw: number = DEFAULT_ORBIT.yaw;
  private desiredPitch: number = DEFAULT_ORBIT.pitch;
  private desiredDistance: number = DEFAULT_ORBIT.distance;
  private readonly heldKeys = new Set<string>();
  private initialized = false;
  private sized = false;
  private siteIntake = false;

  constructor(style: CameraStyle = VOXEL_CAMERA) {
    this.camera = new PerspectiveCamera(style.fov, 1, CLIP_PLANES.near, CLIP_PLANES.far);
    this.pitchRange = style.pitch;
    this.pitch = this.desiredPitch = this.clampPitch(DEFAULT_ORBIT.pitch);
  }

  private clampPitch(pitch: number): number {
    return MathUtils.clamp(pitch, this.pitchRange.minimum, this.pitchRange.maximum);
  }

  // Only set an opening shot on first login. Walking through a level transition
  // should preserve the player's zoom and angle.
  frameSiteIntake(enabled: boolean): void {
    this.siteIntake = enabled;
    if (this.initialized || !enabled) return;
    this.frameOpening();
  }

  private get openingOrbit() {
    const portrait = this.viewWidth < this.viewHeight;
    if (this.siteIntake) return portrait ? PORTRAIT_INTAKE : INTAKE_ORBIT;
    return portrait ? PORTRAIT_ORBIT : DEFAULT_ORBIT;
  }

  private frameOpening(): void {
    const orbit = this.openingOrbit;
    this.pitch = this.desiredPitch = this.clampPitch(orbit.pitch);
    this.distance = this.desiredDistance = orbit.distance;
  }

  private viewWidth = 1;
  private viewHeight = 1;
  private viewShift = 0;
  private desiredViewShift = 0;
  private viewShiftX = 0;
  private desiredViewShiftX = 0;
  private lift = 0;

  get focusPoint(): Vector3 {
    return this.focus;
  }

  get headingRadians(): number {
    return this.yaw;
  }

  resize(width: number, height: number): void {
    this.viewWidth = Math.max(1, width);
    this.viewHeight = Math.max(1, height);
    this.camera.aspect = this.viewWidth / this.viewHeight;
    // Frame the narrow viewport once. Opening drawers and rotating the
    // phone must never discard a player's zoom or pitch.
    if (!this.sized && width > 1 && height > 1) {
      this.sized = true;
      if (width < height) this.frameOpening();
    }
    this.applyViewShift();
  }

  setFar(far: number): void {
    if (this.camera.far === far) return;
    this.camera.far = far;
    this.camera.updateProjectionMatrix();
  }

  shiftView(left: number, up: number): void {
    this.desiredViewShiftX = left;
    this.desiredViewShift = up;
  }

  private applyViewShift(): void {
    if (Math.abs(this.viewShift) < 0.5 && Math.abs(this.viewShiftX) < 0.5) this.camera.clearViewOffset();
    else this.camera.setViewOffset(this.viewWidth, this.viewHeight, this.viewShiftX, this.viewShift, this.viewWidth, this.viewHeight);
    this.camera.updateProjectionMatrix();
  }

  follow(point: Vector3): void {
    this.desiredFocus.copy(point);
    if (!this.initialized) {
      this.focus.copy(point);
      this.initialized = true;
    }
  }

  snapToFocus(): void {
    this.focus.copy(this.desiredFocus);
  }

  orbit(deltaYaw: number, deltaPitch: number): void {
    this.desiredYaw += deltaYaw;
    this.desiredPitch = this.clampPitch(this.desiredPitch + deltaPitch);
  }

  zoom(factor: number): void {
    this.desiredDistance = MathUtils.clamp(this.desiredDistance * factor, DISTANCE_RANGE.minimum, DISTANCE_RANGE.maximum);
  }

  reset(): void {
    this.desiredYaw = DEFAULT_ORBIT.yaw + Math.round((this.desiredYaw - DEFAULT_ORBIT.yaw) / (Math.PI * 2)) * Math.PI * 2;
    const orbit = this.openingOrbit;
    this.desiredPitch = this.clampPitch(orbit.pitch);
    this.desiredDistance = orbit.distance;
  }

  pressKey(key: string, pressed: boolean): boolean {
    const handled = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'q', 'e', 'Q', 'E'].includes(key);
    if (!handled) return false;
    if (pressed) this.heldKeys.add(key.toLowerCase());
    else this.heldKeys.delete(key.toLowerCase());
    return true;
  }

  releaseAllKeys(): void {
    this.heldKeys.clear();
  }

  update(delta: number, ground?: GroundProbe): void {
    const held = this.heldKeys;
    const turn = (held.has('arrowleft') || held.has('q') ? 0 : 1) - (held.has('arrowright') || held.has('e') ? 0 : 1);
    const tilt = (held.has('arrowup') ? 1 : 0) - (held.has('arrowdown') ? 1 : 0);
    if (turn || tilt) this.orbit(turn * KEY_ROTATION_SPEED * delta, tilt * KEY_PITCH_SPEED * delta);

    const follow = 1 - Math.exp(-FOLLOW_SHARPNESS * delta);
    const orbit = 1 - Math.exp(-ORBIT_SHARPNESS * delta);
    this.focus.lerp(this.desiredFocus, follow);
    this.yaw += (this.desiredYaw - this.yaw) * orbit;
    this.pitch += (this.desiredPitch - this.pitch) * orbit;
    this.distance += (this.desiredDistance - this.distance) * orbit;
    if (this.viewShift !== this.desiredViewShift || this.viewShiftX !== this.desiredViewShiftX) {
      const next = this.viewShift + (this.desiredViewShift - this.viewShift) * follow;
      this.viewShift = Math.abs(next - this.desiredViewShift) < 0.5 ? this.desiredViewShift : next;
      const nextX = this.viewShiftX + (this.desiredViewShiftX - this.viewShiftX) * follow;
      this.viewShiftX = Math.abs(nextX - this.desiredViewShiftX) < 0.5 ? this.desiredViewShiftX : nextX;
      this.applyViewShift();
    }

    const horizontal = Math.cos(this.pitch) * this.distance;
    this.camera.position.set(
      this.focus.x + Math.sin(this.yaw) * horizontal,
      this.focus.y + Math.sin(this.pitch) * this.distance,
      this.focus.z + Math.cos(this.yaw) * horizontal,
    );
    if (ground) {
      const lift = clearedEyeHeight(this.focus, this.camera.position, ground) - this.camera.position.y;
      this.lift = lift >= this.lift ? lift : this.lift + (lift - this.lift) * (1 - Math.exp(-LIFT_SETTLE * delta));
      this.camera.position.y += this.lift;
    }
    const near = nearPlaneFor(this.distance);
    if (Math.abs(near - this.camera.near) > 0.005) {
      this.camera.near = near;
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(this.focus);
  }
}
