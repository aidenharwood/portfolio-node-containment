import { isSolidAt, traceRay, type PointWorld } from './octreeTracer.ts';
import type { CameraView } from './pointRenderer.ts';

export interface MoveIntent {
  readonly forward: number;
  readonly strafe: number;
  readonly rise: number;
  readonly sprint: boolean;
  readonly jump: boolean;
}

export const STILL: MoveIntent = { forward: 0, strafe: 0, rise: 0, sprint: false, jump: false };

export const MIN_SCALE = 1 / 32;
export const MAX_SCALE = 8;

const BODY_HEIGHT = 1.7;
const EYE_HEIGHT = 1.62;
const STEP_HEIGHT = 0.55;
const WALK_SPEED = 3.6;
const FLY_SPEED = 9;
const GRAVITY = 14;
const JUMP_SPEED = 5.2;
const PITCH_LIMIT = 1.5;
const FOV = (68 * Math.PI) / 180;

export interface ExplorerStart {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

export class Explorer {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch = -0.08;
  scale = 1;
  flying = false;
  private fall = 0;
  private grounded = false;
  private readonly world: PointWorld;
  private readonly water: number;

  constructor(world: PointWorld, water: number, start: ExplorerStart) {
    this.world = world;
    this.water = water;
    this.x = start.x;
    this.y = start.y;
    this.z = start.z;
    this.yaw = start.yaw;
    this.settle();
  }

  get view(): CameraView {
    return { x: this.x, y: this.y + EYE_HEIGHT * this.scale, z: this.z, yaw: this.yaw, pitch: this.pitch, fov: FOV };
  }

  look(deltaYaw: number, deltaPitch: number): void {
    this.yaw = (this.yaw + deltaYaw) % (Math.PI * 2);
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch + deltaPitch));
  }

  resize(factor: number): void {
    const next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, this.scale * factor));
    if (next === this.scale) return;
    this.scale = next;
    if (!this.flying) this.settle();
  }

  toggleFlight(): void {
    this.flying = !this.flying;
    this.fall = 0;
    if (!this.flying) this.settle();
  }

  update(seconds: number, intent: MoveIntent): void {
    const dt = Math.min(seconds, 0.1);
    if (this.flying) this.fly(dt, intent);
    else this.walk(dt, intent);
  }

  private get collisionCell(): number {
    return Math.max(this.world.rootSize * 2 ** -this.world.maxDepth, Math.min(0.125, 0.125 * this.scale));
  }

  private groundAt(x: number, z: number, fromY: number): number | null {
    const hit = traceRay(this.world, x, fromY, z, 0, -1, 0, { maxDistance: 600, lodPerDistance: 0, minCell: this.collisionCell, maxSteps: 512 });
    if (!hit) return -Infinity;
    if (hit.distance <= 0) return null;
    return hit.y;
  }

  private settle(): void {
    const ground = this.groundAt(this.x, this.z, this.y + BODY_HEIGHT * this.scale);
    if (ground !== null && ground !== -Infinity) this.y = ground;
    this.fall = 0;
  }

  private walk(dt: number, intent: MoveIntent): void {
    const speed = WALK_SPEED * this.scale * (intent.sprint ? 2.6 : 1);
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const dx = (sin * intent.forward + cos * intent.strafe) * speed * dt;
    const dz = (-cos * intent.forward + sin * intent.strafe) * speed * dt;
    if (dx !== 0 || dz !== 0) {
      if (!this.stepTo(this.x + dx, this.z + dz)) {
        if (!this.stepTo(this.x + dx, this.z)) this.stepTo(this.x, this.z + dz);
      }
    }
    const ground = this.groundAt(this.x, this.z, this.y + STEP_HEIGHT * this.scale);
    const floor = ground === null ? this.y : ground;
    if (intent.jump && this.grounded) {
      this.fall = JUMP_SPEED * this.scale;
      this.grounded = false;
    }
    if (this.fall > 0 || this.y > floor + 0.02 * this.scale) {
      this.fall -= GRAVITY * this.scale * dt;
      this.y += this.fall * dt;
      if (this.y <= floor) {
        this.y = floor;
        this.fall = 0;
        this.grounded = true;
      } else this.grounded = false;
    } else {
      this.y += (floor - this.y) * Math.min(1, dt * 18);
      this.fall = 0;
      this.grounded = true;
    }
  }

  private stepTo(x: number, z: number): boolean {
    const height = BODY_HEIGHT * this.scale;
    if (isSolidAt(this.world, x, this.y + height * 0.8, z, this.collisionCell)) return false;
    const ground = this.groundAt(x, z, this.y + STEP_HEIGHT * this.scale);
    if (ground === null) return false;
    if (ground < this.water - height * 0.55) return false;
    this.x = x;
    this.z = z;
    return true;
  }

  private fly(dt: number, intent: MoveIntent): void {
    const speed = FLY_SPEED * Math.max(this.scale, MIN_SCALE * 4) * (intent.sprint ? 4 : 1);
    const cosPitch = Math.cos(this.pitch);
    const forwardX = Math.sin(this.yaw) * cosPitch;
    const forwardY = Math.sin(this.pitch);
    const forwardZ = -Math.cos(this.yaw) * cosPitch;
    const x = this.x + (forwardX * intent.forward + Math.cos(this.yaw) * intent.strafe) * speed * dt;
    const y = this.y + (forwardY * intent.forward + intent.rise) * speed * dt;
    const z = this.z + (forwardZ * intent.forward + Math.sin(this.yaw) * intent.strafe) * speed * dt;
    if (isSolidAt(this.world, x, y + EYE_HEIGHT * this.scale, z, this.collisionCell)) return;
    this.x = Math.max(-200, Math.min(this.world.rootSize + 200, x));
    this.y = Math.max(this.water - 30, Math.min(400, y));
    this.z = Math.max(-200, Math.min(this.world.rootSize + 200, z));
  }
}
