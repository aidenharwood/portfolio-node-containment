import { Color, DynamicDrawUsage, Group, InstancedMesh, MathUtils, Matrix4, MeshLambertMaterial, OctahedronGeometry, Quaternion, Vector3 } from 'three';
import { FlashLights, type FlashLight } from './effects/flashLights.ts';
import { SpriteBatch, type SpriteShape } from './effects/spriteBatch.ts';
import { receiveFieldLights } from './surface/fieldLights.ts';
import type { LightSource } from './world/chunkView.ts';

export type ParticlePreset =
  | 'sparks' | 'puff' | 'debris' | 'chips' | 'motes' | 'ring' | 'droplets' | 'trail'
  | 'muzzle' | 'slash' | 'splash' | 'scuff' | 'steam' | 'smoulder' | 'embers' | 'arc' | 'aura' | 'glimmer' | 'reading';

type Range = readonly [number, number];
type Fade = 'out' | 'bell' | 'twinkle';

export interface Emission {
  readonly shape: SpriteShape | 'chunk';
  readonly count: number;
  readonly speed: Range;
  readonly cone: number;
  readonly upBias: number;
  readonly gravity: number;
  readonly drag: number;
  readonly life: Range;
  readonly size: Range;
  readonly opacity?: number;
  readonly gain?: number;
  readonly stretch?: number;
  readonly swirl?: number;
  readonly fade?: Fade;
  readonly ring?: boolean;
  readonly color?: number;
}

export interface Preset {
  readonly parts: readonly Emission[];
  readonly spread?: number;
  readonly light?: FlashLight;
}

const DUST = 0x8d8880;
const VAPOUR = 0xc9d6e2;
const SOOT = 0x4a4650;

export const PARTICLE_PRESETS: Readonly<Record<ParticlePreset, Preset>> = {
  sparks: {
    parts: [
      { shape: 'spark', count: 9, speed: [1.8, 5.2], cone: 0.9, upBias: 0.35, gravity: -9, drag: 2.2, life: [0.16, 0.42], size: [0.05, 0.018], gain: 2.1, stretch: 0.06 },
      { shape: 'flare', count: 1, speed: [0, 0], cone: 0, upBias: 0, gravity: 0, drag: 0, life: [0.1, 0.12], size: [0.75, 0.2], gain: 1 },
    ],
    light: { intensity: 0.7, radius: 2.6, seconds: 0.16 },
  },
  slash: {
    parts: [
      { shape: 'spark', count: 7, speed: [2.4, 5.8], cone: 0.5, upBias: 0.15, gravity: -7, drag: 3, life: [0.12, 0.28], size: [0.06, 0.02], gain: 2.1, stretch: 0.075 },
      { shape: 'flare', count: 1, speed: [0, 0], cone: 0, upBias: 0, gravity: 0, drag: 0, life: [0.12, 0.14], size: [0.95, 0.25], gain: 1.1 },
      { shape: 'smoke', count: 1, speed: [0.2, 0.4], cone: 1, upBias: 0.6, gravity: 0.2, drag: 2, life: [0.35, 0.5], size: [0.2, 0.5], opacity: 0.22, fade: 'bell', color: DUST },
    ],
    light: { intensity: 0.8, radius: 2.8, seconds: 0.18 },
  },
  muzzle: {
    parts: [
      { shape: 'flare', count: 1, speed: [0, 0], cone: 0, upBias: 0, gravity: 0, drag: 0, life: [0.07, 0.09], size: [0.7, 0.25], gain: 1.4 },
      { shape: 'spark', count: 4, speed: [2.5, 5], cone: 0.35, upBias: 0, gravity: -3, drag: 5, life: [0.07, 0.16], size: [0.045, 0.015], gain: 1.9, stretch: 0.06 },
      { shape: 'smoke', count: 2, speed: [0.3, 0.8], cone: 0.4, upBias: 0.25, gravity: 0.35, drag: 2.5, life: [0.35, 0.65], size: [0.1, 0.42], opacity: 0.3, fade: 'bell', color: VAPOUR },
    ],
    light: { intensity: 1, radius: 3.2, seconds: 0.12 },
  },
  puff: { parts: [{ shape: 'smoke', count: 3, speed: [0.3, 0.7], cone: 1.4, upBias: 0.6, gravity: 0.3, drag: 3, life: [0.4, 0.65], size: [0.14, 0.46], opacity: 0.34, fade: 'bell' }] },
  debris: {
    parts: [
      { shape: 'chunk', count: 16, speed: [0.9, 2.8], cone: 1.6, upBias: 0.9, gravity: -9, drag: 0.5, life: [0.7, 1.25], size: [0.085, 0.05] },
      { shape: 'smoke', count: 5, speed: [0.3, 0.9], cone: 1.5, upBias: 0.35, gravity: 0.15, drag: 2, life: [0.7, 1.2], size: [0.3, 0.95], opacity: 0.3, fade: 'bell', color: DUST },
    ],
  },
  chips: {
    parts: [
      { shape: 'chunk', count: 7, speed: [0.9, 1.9], cone: 1, upBias: 0.8, gravity: -9, drag: 0.6, life: [0.45, 0.8], size: [0.07, 0.045] },
      { shape: 'smoke', count: 2, speed: [0.2, 0.5], cone: 1.2, upBias: 0.5, gravity: 0.1, drag: 2, life: [0.4, 0.7], size: [0.14, 0.42], opacity: 0.24, fade: 'bell', color: DUST },
    ],
  },
  motes: { spread: 0.35, parts: [{ shape: 'soft', count: 10, speed: [0.25, 0.7], cone: 0.5, upBias: 1, gravity: 0.6, drag: 0.6, life: [0.7, 1.3], size: [0.15, 0.04], gain: 1.6, swirl: 0.7, fade: 'twinkle' }] },
  ring: {
    parts: [
      { shape: 'wave', count: 1, speed: [0, 0], cone: 0, upBias: 0, gravity: 0, drag: 0, life: [0.34, 0.38], size: [0.25, 1.9], gain: 0.85, opacity: 0.9 },
      { shape: 'spark', count: 12, speed: [1.8, 2.8], cone: 0, upBias: 0, gravity: 0, drag: 3.2, life: [0.2, 0.36], size: [0.05, 0.02], gain: 1.8, stretch: 0.07, ring: true },
    ],
    light: { intensity: 0.8, radius: 3, seconds: 0.24 },
  },
  droplets: {
    parts: [
      { shape: 'drop', count: 9, speed: [0.9, 2.2], cone: 1.2, upBias: 0.7, gravity: -9, drag: 0.5, life: [0.35, 0.6], size: [0.085, 0.04], gain: 0.95, stretch: 0.03 },
      { shape: 'soft', count: 2, speed: [0.1, 0.3], cone: 1, upBias: 0.2, gravity: 0, drag: 1, life: [0.2, 0.32], size: [0.5, 0.7], gain: 0.4 },
    ],
    light: { intensity: 0.45, radius: 2.2, seconds: 0.22 },
  },
  trail: { parts: [{ shape: 'soft', count: 1, speed: [0, 0], cone: 0, upBias: 0, gravity: 0, drag: 0, life: [0.13, 0.16], size: [0.17, 0.05], gain: 0.9, opacity: 0.5 }] },
  splash: { parts: [{ shape: 'drop', count: 4, speed: [0.5, 1.1], cone: 0.8, upBias: 1.2, gravity: -9, drag: 0.4, life: [0.16, 0.28], size: [0.032, 0.016], gain: 0.55, opacity: 0.6, stretch: 0.035 }] },
  scuff: { parts: [{ shape: 'smoke', count: 1, speed: [0.1, 0.25], cone: 1, upBias: 0.4, gravity: 0.05, drag: 2, life: [0.4, 0.6], size: [0.1, 0.32], opacity: 0.12, fade: 'bell', color: DUST }] },
  steam: { spread: 0.24, parts: [{ shape: 'smoke', count: 1, speed: [0.4, 0.75], cone: 0.16, upBias: 1, gravity: 0.08, drag: 0.35, life: [1.8, 3.2], size: [0.24, 1.25], opacity: 0.36, swirl: 0.22, fade: 'bell', color: VAPOUR }] },
  smoulder: { spread: 0.16, parts: [{ shape: 'smoke', count: 1, speed: [0.45, 0.8], cone: 0.14, upBias: 1, gravity: 0.1, drag: 0.3, life: [1.6, 2.8], size: [0.2, 0.95], opacity: 0.46, swirl: 0.25, fade: 'bell', color: SOOT }] },
  embers: { spread: 0.3, parts: [{ shape: 'soft', count: 1, speed: [0.5, 1.2], cone: 0.35, upBias: 1, gravity: 0.35, drag: 0.4, life: [0.9, 2], size: [0.13, 0.04], gain: 2.6, swirl: 0.9, fade: 'twinkle' }] },
  arc: {
    parts: [
      { shape: 'spark', count: 10, speed: [1.4, 4.2], cone: 1.3, upBias: 0.1, gravity: -9.8, drag: 0.9, life: [0.25, 0.7], size: [0.036, 0.014], gain: 2.6, stretch: 0.045 },
      { shape: 'flare', count: 1, speed: [0, 0], cone: 0, upBias: 0, gravity: 0, drag: 0, life: [0.08, 0.14], size: [0.8, 0.3], gain: 1.3 },
    ],
    light: { intensity: 0.9, radius: 3.2, seconds: 0.2 },
  },
  aura: {
    spread: 0.9,
    parts: [
      { shape: 'soft', count: 26, speed: [0.7, 1.7], cone: 0.12, upBias: 1, gravity: 0.5, drag: 0.5, life: [0.8, 1.6], size: [0.16, 0.03], gain: 1.7, swirl: 1.6, fade: 'twinkle' },
      { shape: 'wave', count: 1, speed: [0, 0], cone: 0, upBias: 0, gravity: 0, drag: 0, life: [0.6, 0.62], size: [0.4, 3.4], gain: 0.8 },
      { shape: 'soft', count: 1, speed: [0, 0], cone: 0, upBias: 0, gravity: 0, drag: 0, life: [0.5, 0.55], size: [2.2, 2.8], gain: 0.28, fade: 'bell' },
    ],
    light: { intensity: 1.3, radius: 4.5, seconds: 0.9 },
  },
  glimmer: { spread: 0.7, parts: [{ shape: 'soft', count: 1, speed: [0.08, 0.2], cone: 0.8, upBias: 0.8, gravity: 0.08, drag: 0.3, life: [1.4, 2.6], size: [0.09, 0.03], gain: 1.5, swirl: 0.5, fade: 'twinkle' }] },
  reading: { spread: 0.4, parts: [{ shape: 'soft', count: 1, speed: [1.5, 2.3], cone: 0.22, upBias: 0.12, gravity: 0, drag: 0.35, life: [0.55, 1], size: [0.13, 0.04], gain: 1.9, swirl: 0.5, fade: 'twinkle' }] },
};

export interface EmitOptions {
  readonly color?: number;
  readonly colors?: readonly number[];
  readonly direction?: Vector3;
  readonly count?: number;
  readonly ringAxis?: Vector3;
  readonly spawnBox?: Vector3;
}

export const MIN_GLOW_LUMINANCE = 0.25;

export function brightenForGlow(color: number): number {
  const shade = new Color(color);
  const luminance = 0.2126 * shade.r + 0.7152 * shade.g + 0.0722 * shade.b;
  if (luminance >= MIN_GLOW_LUMINANCE) return color;
  return shade.lerp(new Color(0xffffff), Math.min(1, (MIN_GLOW_LUMINANCE - luminance) / Math.max(0.001, 1 - luminance) + 0.15)).getHex();
}

export const CHUNK_CAPACITY = 384;
export const PARTICLE_CAPACITY = 1280;

const FLOOR_BOUNCE = -0.35;
const FLOOR_GRIP = 0.55;
const FLOOR_DEPTH = 0.6;
const FLASH_LIFT = 0.7;
const CULL_DISTANCE = 20;
const LONGEST_STEP = 0.05;
const SPIN_RATE = 14;
const SMOKE_TURN = 0.5;
const SWIRL_RATE = 2.6;
const UP = new Vector3(0, 1, 0);
const EAST = new Vector3(1, 0, 0);
const SOUTH = new Vector3(0, 0, 1);

interface Particle {
  part: Emission;
  readonly position: Vector3;
  readonly velocity: Vector3;
  readonly axis: Vector3;
  readonly color: Color;
  age: number;
  life: number;
  size: number;
  turn: number;
  floor: number;
}

const REST = PARTICLE_PRESETS.trail.parts[0]!;
const particle = (): Particle => ({ part: REST, position: new Vector3(), velocity: new Vector3(), axis: new Vector3(), color: new Color(), age: 0, life: 0, size: 1, turn: 0, floor: -Infinity });

class Pool {
  readonly particles: readonly Particle[];
  private next = 0;

  constructor(capacity: number) {
    this.particles = Array.from({ length: capacity }, particle);
  }

  take(): Particle {
    const taken = this.particles[this.next]!;
    this.next = (this.next + 1) % this.particles.length;
    return taken;
  }

  get live(): number {
    return this.particles.reduce((count, { age, life }) => count + (age < life ? 1 : 0), 0);
  }
}

const random = (low: number, high: number): number => low + Math.random() * (high - low);

export function fadeAt(fade: Fade, share: number, turn: number): number {
  if (fade === 'bell') return Math.min(1, share * 5) * (1 - share) ** 1.3;
  if (fade === 'twinkle') return Math.min(1, share * 8) * (1 - share * share) * (0.72 + 0.28 * Math.sin(share * 26 + turn * 5));
  return 1 - share * share;
}

const glows = ({ shape }: Emission): boolean => shape !== 'chunk' && shape !== 'smoke';

export class ParticleLayer {
  readonly root = new Group();
  density = 1;
  groundAt: (x: number, z: number) => number = () => 0;
  private readonly sprites: SpriteBatch;
  private readonly chunkMaterial = receiveFieldLights(new MeshLambertMaterial());
  private readonly chunkMesh: InstancedMesh;
  private readonly chunks = new Pool(CHUNK_CAPACITY);
  private readonly glints = new Pool(PARTICLE_CAPACITY);
  private readonly flashes = new FlashLights();
  private readonly focus = new Vector3();
  private readonly matrix = new Matrix4();
  private readonly quaternion = new Quaternion();
  private readonly scale = new Vector3();
  private readonly streak = new Vector3();
  private readonly side = new Vector3();
  private readonly along = new Vector3();

  constructor(sprites: SpriteBatch = new SpriteBatch()) {
    this.sprites = sprites;
    this.chunkMesh = new InstancedMesh(new OctahedronGeometry(0.62), this.chunkMaterial, CHUNK_CAPACITY);
    this.chunkMesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.chunkMesh.setColorAt(0, new Color());
    this.chunkMesh.frustumCulled = false;
    this.chunkMesh.count = 0;
    this.chunkMesh.name = 'effect-chunks';
    this.chunkMesh.raycast = () => undefined;
    this.root.add(this.chunkMesh);
  }

  get lights(): LightSource[] {
    return this.flashes.sources;
  }

  setFocus(point: Vector3): void {
    this.focus.copy(point);
  }

  emit(name: ParticlePreset, at: Vector3, options: EmitOptions = {}): number {
    if (at.distanceTo(this.focus) > CULL_DISTANCE) return 0;
    const { parts, spread = 0, light } = PARTICLE_PRESETS[name];
    const given = options.colors ?? [options.color ?? 0xffffff];
    const bright = given.map(brightenForGlow);
    const share = options.count === undefined ? 1 : options.count / parts[0]!.count;
    const ground = this.groundAt(at.x, at.z);
    const floor = at.y >= ground - FLOOR_DEPTH ? ground : -Infinity;
    let emitted = 0;
    parts.forEach((part, order) => {
      const wanted = Math.round(part.count * share * (part.count > 1 ? this.density : 1));
      const count = order === 0 ? Math.max(1, wanted) : wanted;
      const pool = part.shape === 'chunk' ? this.chunks : this.glints;
      const palette = part.color !== undefined ? [part.color] : glows(part) ? bright : given;
      for (let index = 0; index < count; index++) {
        const born = pool.take();
        born.part = part;
        const box = options.spawnBox;
        born.position.set(at.x + (Math.random() - 0.5) * (box?.x ?? spread), at.y + (Math.random() - 0.5) * (box?.y ?? spread), at.z + (Math.random() - 0.5) * (box?.z ?? spread));
        this.launch(part, options, index, count, born.velocity);
        if (part.shape === 'wave') born.axis.copy(options.ringAxis ?? UP);
        else born.axis.set(random(-1, 1), random(-1, 1), random(-1, 1)).normalize();
        born.color.setHex(palette[index % palette.length]!);
        born.age = 0;
        born.life = random(part.life[0], part.life[1]);
        born.size = part.shape === 'wave' || part.shape === 'flare' ? 1 : random(0.75, 1.25);
        born.turn = Math.random() * Math.PI * 2;
        born.floor = floor;
      }
      emitted += count;
    });
    if (light && share >= 0.5) this.flashes.add(this.along.set(at.x, Math.max(at.y, floor + FLASH_LIFT), at.z), bright[0]!, light);
    return emitted;
  }

  update(deltaSeconds: number): void {
    const seconds = Math.max(0, deltaSeconds);
    const step = Math.min(LONGEST_STEP, seconds);
    this.flashes.update(seconds);
    for (const live of this.glints.particles) if (this.advance(live, step)) this.drawSprite(live);
    let shown = 0;
    for (const live of this.chunks.particles) if (this.advance(live, step)) this.drawChunk(live, shown++);
    this.chunkMesh.count = shown;
    this.chunkMesh.visible = shown > 0;
    this.chunkMesh.instanceMatrix.needsUpdate = shown > 0;
    this.chunkMesh.instanceColor!.needsUpdate = shown > 0;
  }

  get liveChunks(): number {
    return this.chunks.live;
  }

  get liveSprites(): number {
    return this.glints.live;
  }

  dispose(): void {
    this.chunkMesh.geometry.dispose();
    this.chunkMaterial.dispose();
    this.chunkMesh.dispose();
  }

  private advance(live: Particle, step: number): boolean {
    if (live.age >= live.life) return false;
    live.age += step;
    if (live.age >= live.life) return false;
    const { part, position, velocity } = live;
    velocity.multiplyScalar(Math.max(0, 1 - part.drag * step));
    velocity.y += part.gravity * step;
    position.addScaledVector(velocity, step);
    if (part.swirl) {
      const bearing = live.turn + live.age * SWIRL_RATE;
      position.x += Math.cos(bearing) * part.swirl * step;
      position.z += Math.sin(bearing * 1.3) * part.swirl * step;
    }
    const landed = position.y < live.floor;
    if (part.shape === 'chunk') live.turn += SPIN_RATE * step * (landed ? 0 : Math.min(1, velocity.length()));
    if (landed) {
      position.y = live.floor;
      velocity.set(velocity.x * FLOOR_GRIP, velocity.y * FLOOR_BOUNCE, velocity.z * FLOOR_GRIP);
    }
    return true;
  }

  private drawSprite(live: Particle): void {
    const { part, position, velocity, color, turn } = live;
    const share = live.age / live.life;
    const grown = part.shape === 'wave' ? 1 - (1 - share) ** 2.4 : part.shape === 'smoke' ? Math.sqrt(share) : share;
    const size = MathUtils.lerp(part.size[0], part.size[1], grown) * live.size;
    const axis = part.shape === 'wave' ? live.axis : part.stretch ? this.streak.copy(velocity).multiplyScalar(part.stretch) : undefined;
    this.sprites.add({
      shape: part.shape as SpriteShape,
      at: position,
      size,
      color,
      turn: part.shape === 'smoke' ? turn + live.age * SMOKE_TURN * Math.sign(live.axis.x) : turn,
      floor: live.floor,
      gain: part.gain ?? 1,
      opacity: (part.opacity ?? 1) * fadeAt(part.fade ?? 'out', share, turn),
      ...(axis ? { axis } : {}),
    });
  }

  private drawChunk(live: Particle, index: number): void {
    const { part, position, axis, color, turn } = live;
    const share = live.age / live.life;
    const size = MathUtils.lerp(part.size[0], part.size[1], share) * live.size * Math.min(1, (1 - share) * 5);
    this.quaternion.setFromAxisAngle(axis, turn);
    this.scale.set(size * (0.7 + Math.abs(axis.x) * 0.7), size * (0.5 + Math.abs(axis.y) * 0.5), size * (0.8 + Math.abs(axis.z) * 0.6));
    this.chunkMesh.setMatrixAt(index, this.matrix.compose(position, this.quaternion, this.scale));
    this.chunkMesh.setColorAt(index, color);
  }

  private launch(part: Emission, options: EmitOptions, index: number, count: number, out: Vector3): void {
    const speed = random(part.speed[0], part.speed[1]);
    if (speed === 0) {
      out.set(0, 0, 0);
      return;
    }
    if (part.ring) {
      const axis = this.along.copy(options.ringAxis ?? UP).normalize();
      const across = this.side.crossVectors(Math.abs(axis.x) > 0.9 ? SOUTH : EAST, axis).normalize();
      const angle = (index / count) * Math.PI * 2;
      out.copy(across).multiplyScalar(Math.cos(angle) * speed).addScaledVector(axis.cross(across).normalize(), Math.sin(angle) * speed);
      return;
    }
    const base = options.direction && options.direction.lengthSq() > 1e-8 ? this.side.copy(options.direction).normalize() : this.side.copy(UP);
    out.set(random(-1, 1), random(-1, 1), random(-1, 1));
    if (out.lengthSq() < 1e-6) out.copy(UP);
    out.normalize().multiplyScalar(part.cone).add(base);
    out.y += part.upBias * random(0.3, 1);
    if (out.lengthSq() < 1e-6) out.copy(UP);
    out.normalize().multiplyScalar(speed);
  }
}
