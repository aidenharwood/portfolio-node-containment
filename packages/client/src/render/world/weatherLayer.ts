import { SKY_WEATHER, WEATHER_KINDS, type WeatherKind } from '@containment/shared';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CustomBlending,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  Mesh,
  NormalBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Points,
  PointsMaterial,
  ShaderMaterial,
  Vector3,
  type Blending,
  type Object3D,
  type Texture,
} from 'three';
import { drawsWithNodes } from '../gpu/choice.ts';
import { describe } from '../gpu/materialSpecs.ts';
import { FIELD_GLOW_VERTEX, fieldGlowUniforms } from '../surface/fieldLights.ts';
import { DRY_LANDING, type Landing } from '../surface/puddles.ts';
import { wetnessOf, type BlendedAmbience } from './ambienceBlend.ts';
import type { LightSource } from './levelScene.ts';

const RADIUS = 13;
const CEILING = 9;
const SPAWN_TRIES = 4;
const HIDDEN = -50;
const DEFAULT_DISTANCE = 11;
const DEFAULT_FOV = 40;
const CAMERA_CLEARANCE = 2.5;
const FLASH_MIN_GAP = 20;
const FLASH_MAX_GAP = 55;

const FLASH_RISE = 0.05;
const FLASH_STROKES = [{ at: 0, peak: 1, fall: 7 }, { at: 0.13, peak: 0.85, fall: 5 }] as const;
const FLASH_GONE = 0.01;

export function lightningAt(seconds: number): number {
  const level = Math.max(...FLASH_STROKES.map(({ at, peak, fall }) => {
    const since = seconds - at;
    return since <= 0 ? 0 : peak * MathUtils.smoothstep(since, 0, FLASH_RISE) * Math.exp(-Math.max(0, since - FLASH_RISE) * fall);
  }));
  return level > FLASH_GONE ? level : 0;
}

export interface SkyTest {
  isOpen(x: number, z: number): boolean;
  surfaceAt?(x: number, z: number): number;
  landingAt?(x: number, z: number, wetness: number): Landing;
}

export interface WeatherFrame {
  readonly delta: number;
  readonly time: number;
  readonly focus: Vector3;
  readonly camera: Vector3;
  readonly ambience: BlendedAmbience;
  readonly enabled: boolean;
  readonly density: number;
  readonly sources: readonly LightSource[];
  readonly viewportHeight: number;
  readonly ground?: number;
  readonly fov?: number;
}

interface Pass {
  readonly step: number;
  readonly time: number;
  readonly focus: Vector3;
  readonly camera: Vector3;
  readonly reach: number;
  readonly zoom: number;
  readonly gust: number;
  readonly frame: WeatherFrame;
}

interface WeatherSystem {
  readonly object: Object3D;
  update(pass: Pass, weight: number): void;
}

const textures = new Map<string, Texture>();

function gradientTexture(key: string, stops: readonly (readonly [number, number])[]): Texture {
  const existing = textures.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [offset, alpha] of stops) gradient.addColorStop(offset, `rgba(255,255,255,${alpha})`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new CanvasTexture(canvas);
  textures.set(key, texture);
  return texture;
}

const softTexture = () => gradientTexture('soft', [[0, 1], [0.35, 0.55], [1, 0]]);
const hazeTexture = () => gradientTexture('haze', [[0, 0.5], [0.5, 0.18], [1, 0]]);

const wrap = (value: number, centre: number, reach: number): number => {
  const offset = value - centre;
  if (offset > reach) return value - reach * 2;
  if (offset < -reach) return value + reach * 2;
  return value;
};

const scatter = (centre: number, reach: number): number => centre + (Math.random() * 2 - 1) * reach;

interface PrecipitationStyle {
  readonly count: number;
  readonly speed: number;
  readonly length: number;
  readonly width: number;
  readonly drift: number;
  readonly color: number;
  readonly opacity: number;
  readonly splash: number;
}

const SPLASH_SHARE = { ground: 0.42, puddle: 0.6, water: 0.6 } as const;
const SPLASH_LIFE = { ground: [0.14, 0.26], puddle: [0.4, 0.95], water: [0.5, 1.15] } as const;
const SPLASH_SIZE = { ground: [0.09, 0.24], puddle: [0.14, 0.62], water: [0.2, 0.85] } as const;
const SPLASH_RINGS = { ground: 0, puddle: 0.9, water: 0.4 } as const;
const SPLASH_LIFT = { ground: 0.035, puddle: 0.03, water: -0.09 } as const;
const SPLASH_DROPLETS = 5;
const BEAD_PIXELS = 1.25;
const BEAD_FALLOFF = 2.4;
const RING_CATCH = 0.7;
const SPLASHES_PER_DROP = 0.5;
const LAMP_CATCH = 0.05;
const STREAK_PIXELS = 1.15;

const STREAK_VERTEX = `
attribute vec3 dropAt;
uniform vec3 color;
uniform vec3 lean;
uniform float opacity;
uniform float width;
uniform float pixelSpan;
varying vec4 vStreak;
varying vec2 vAcross;
${FIELD_GLOW_VERTEX}
void main() {
  vec4 foot = modelMatrix * vec4( dropAt, 1.0 );
  vec3 low = ( viewMatrix * foot ).xyz;
  float own = fract( sin( float( gl_InstanceID ) * 12.9898 ) * 43758.5453 );
  vec3 high = ( viewMatrix * vec4( foot.xyz + lean * mix( 0.55, 1.35, own ), 1.0 ) ).xyz;
  vec3 side = normalize( cross( high - low, low ) + vec3( 1e-6, 0.0, 0.0 ) );
  float thinnest = max( - low.z, 0.1 ) * pixelSpan;
  float drawn = max( width, thinnest );
  vec3 light = fieldGlowAt( foot.xyz, low ) * ${LAMP_CATCH.toFixed(3)};
  vStreak = vec4( color + light, opacity * mix( 1.25, 0.6, own ) * width / drawn * ( 1.0 + min( 1.6, dot( light, vec3( 0.7 ) ) ) ) );
  vAcross = vec2( position.x * 2.0, position.y );
  gl_Position = projectionMatrix * vec4( mix( low, high, position.y ) + side * drawn * position.x, 1.0 );
}`;

const STREAK_FRAGMENT = `
varying vec4 vStreak;
varying vec2 vAcross;
void main() {
  float shown = vStreak.a * ( 1.0 - min( vAcross.x * vAcross.x, 1.0 ) * 0.7 ) * smoothstep( 0.0, 0.12, vAcross.y ) * max( 1.0 - vAcross.y, 0.0 ) * 1.7;
  gl_FragColor = vec4( vStreak.rgb * shown, shown * 0.55 );
}`;

const SPLASH_VERTEX = `
attribute vec3 splashAt;
attribute vec4 splash;
attribute float ring;
uniform float pixelSpan;
varying vec2 vAcross;
varying vec4 vSplash;
varying vec3 vCaught;
varying float vPixel;
varying float vRing;
${FIELD_GLOW_VERTEX}
void main() {
  vSplash = splash;
  vRing = ring;
  vAcross = position.xy;
  float life = splash.x / splash.y;
  float upright = step( position.z, 0.5 );
  vec4 world = modelMatrix * vec4( splashAt, 1.0 );
  vec4 view = viewMatrix * world;
  vCaught = fieldGlowAt( world.xyz, view.xyz ) * ${LAMP_CATCH.toFixed(3)};
  float reach = splash.z;
  vec4 lying = viewMatrix * ( world + vec4( position.x * reach, 0.0, position.y * reach, 0.0 ) );
  float jet = reach * ( ring > 0.0 ? 0.5 : 1.0 );
  vec3 lift = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;
  vec4 raised = view + vec4( position.x * jet, 0.0, 0.0, 0.0 ) + vec4( lift * ( position.y + 1.0 ) * jet, 0.0 );
  bool hidden = life >= 1.0 || ( upright < 0.5 && ring <= 0.0 );
  vec4 placed = upright > 0.5 ? raised : lying;
  vPixel = min( max( - view.z, 0.1 ) * pixelSpan / max( reach, 1e-3 ), 1.0 );
  vSplash.y = upright;
  vSplash.x = life;
  vSplash.w = ring > 0.0 ? - splash.w : splash.w;
  gl_Position = hidden ? vec4( 2.0, 2.0, 2.0, 1.0 ) : projectionMatrix * placed;
}`;

const SPLASH_FRAGMENT = `
uniform vec3 color;
uniform float opacity;
varying vec2 vAcross;
varying vec4 vSplash;
varying vec3 vCaught;
varying float vPixel;
varying float vRing;
float splashRoll( float n ) {
  return fract( sin( n * 91.345 + 4.7 ) * 47453.5453 );
}
float hoop( float away, float at, float thick ) {
  return exp( - pow( ( away - at ) / thick, 2.0 ) );
}
void main() {
  float life = vSplash.x;
  float seed = abs( vSplash.w );
  float shown = 0.0;
  vec3 caught = vCaught;
  if ( vSplash.y < 0.5 ) {
    float away = length( vAcross );
    float spread = 1.0 - ( 1.0 - life ) * ( 1.0 - life );
    float fine = mix( 0.045, 0.024, life );
    float thick = max( fine, vPixel * 0.7 );
    float parted = 1.0 - smoothstep( 0.05, 0.1, thick );
    float wobble = 0.55 + 0.45 * sin( atan( vAcross.y, vAcross.x ) * 2.0 + seed * 40.0 );
    shown = hoop( away, spread * 0.92, thick ) * wobble;
    shown += parted * 0.55 * hoop( away, spread * 0.62, thick ) * step( 0.12, life );
    shown += parted * 0.3 * hoop( away, spread * 0.36, thick ) * step( 0.25, life );
    shown *= ( 1.0 - life ) * ( 1.0 - life ) * vRing * fine / thick;
    caught *= ${RING_CATCH.toFixed(2)};
  } else {
    float quick = min( 1.0, life * ( vSplash.w < 0.0 ? 2.6 : 1.0 ) );
    vec2 at = vec2( vAcross.x, vAcross.y + 1.0 );
    for ( int index = 0; index < ${SPLASH_DROPLETS}; index ++ ) {
      float own = seed * 37.0 + float( index ) * 3.17;
      float aside = ( splashRoll( own ) * 2.0 - 1.0 ) * 0.9;
      float up = 1.2 + 2.2 * splashRoll( own + 1.3 );
      vec2 drop = vec2( aside * quick, up * quick - 3.3 * quick * quick );
      vec2 travel = normalize( vec2( aside, up - 6.6 * quick ) + vec2( 1e-4 ) );
      vec2 off = at - drop;
      off -= travel * clamp( dot( off, travel ), - 0.05, 0.05 );
      float bead = 0.035 + 0.04 * splashRoll( own + 2.1 );
      float drawn = max( bead, vPixel * ${BEAD_PIXELS.toFixed(2)} );
      shown += exp( - ${BEAD_FALLOFF.toFixed(2)} * dot( off, off ) / ( drawn * drawn ) ) * smoothstep( 0.0, drawn, drop.y ) * bead / drawn;
    }
    shown = min( shown, 1.0 ) * ( 1.0 - quick * quick ) * 0.75;
  }
  if ( shown < 0.004 ) discard;
  gl_FragColor = vec4( color + caught, shown * opacity );
}`;

const between = ([least, most]: readonly [number, number], share: number): number => least + (most - least) * share;

class Splashes {
  readonly object: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly at: InstancedBufferAttribute;
  private readonly facts: InstancedBufferAttribute;
  private readonly rings: InstancedBufferAttribute;
  private next = 0;

  constructor(count: number, color: number, opacity: number, pixelSpan: { value: number }) {
    const geometry = new InstancedBufferGeometry();
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
    geometry.setAttribute('position', new BufferAttribute(new Float32Array([0, 1].flatMap((lying) => corners.flatMap(([x, y]) => [x, y, lying]))), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    const instanced = (size: number): InstancedBufferAttribute => new InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    this.at = instanced(3);
    this.facts = instanced(4);
    this.rings = instanced(1);
    for (let index = 0; index < count; index++) this.facts.setXYZW(index, 1, 1, 0, 0);
    geometry.setAttribute('splashAt', this.at);
    geometry.setAttribute('splash', this.facts);
    geometry.setAttribute('ring', this.rings);
    geometry.instanceCount = count;
    const material = new ShaderMaterial({
      uniforms: { ...fieldGlowUniforms, color: { value: new Color(color) }, opacity: { value: opacity }, pixelSpan },
      vertexShader: SPLASH_VERTEX,
      fragmentShader: SPLASH_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      forceSinglePass: true,
    });
    this.object = new Mesh(geometry, describe(material, { kind: 'splash' }));
    this.object.frustumCulled = false;
    this.object.renderOrder = 3;
  }

  land(x: number, y: number, z: number, { on, room }: Landing): void {
    if (Math.random() > SPLASH_SHARE[on]) return;
    const index = this.next;
    this.next = (this.next + 1) % this.at.count;
    const force = Math.random() ** 2.2;
    this.at.setXYZ(index, x, y + SPLASH_LIFT[on], z);
    this.facts.setXYZW(index, 0, between(SPLASH_LIFE[on], force), Math.min(between(SPLASH_SIZE[on], force), room), Math.random());
    this.rings.setX(index, SPLASH_RINGS[on]);
    this.at.needsUpdate = true;
    this.rings.needsUpdate = true;
  }

  age(step: number): void {
    for (let index = 0; index < this.facts.count; index++) this.facts.setX(index, Math.min(this.facts.getY(index), this.facts.getX(index) + step));
    this.facts.needsUpdate = true;
  }
}

class Precipitation implements WeatherSystem {
  readonly object: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly style: PrecipitationStyle;
  private readonly sky: SkyTest;
  private readonly x: Float32Array;
  private readonly y: Float32Array;
  private readonly z: Float32Array;
  private readonly drops: Float32Array;
  private readonly dropsAttribute: InstancedBufferAttribute;
  private readonly material: ShaderMaterial;
  private readonly splashes: Splashes;
  private readonly pixelSpan = { value: 0.001 };
  private seeded = false;
  private frameCount = 0;

  constructor(style: PrecipitationStyle, sky: SkyTest) {
    this.style = style;
    this.sky = sky;
    this.x = new Float32Array(style.count);
    this.y = new Float32Array(style.count).fill(HIDDEN);
    this.z = new Float32Array(style.count);
    this.drops = new Float32Array(style.count * 3);
    this.dropsAttribute = new InstancedBufferAttribute(this.drops, 3).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.setAttribute('dropAt', this.dropsAttribute);
    geometry.instanceCount = 0;
    this.material = new ShaderMaterial({
      uniforms: { ...fieldGlowUniforms, color: { value: new Color(style.color) }, lean: { value: new Vector3() }, opacity: { value: style.opacity }, width: { value: style.width }, pixelSpan: this.pixelSpan },
      vertexShader: STREAK_VERTEX,
      fragmentShader: STREAK_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      forceSinglePass: true,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    });
    this.object = new Mesh(geometry, describe(this.material, { kind: 'streak' }));
    this.object.frustumCulled = false;
    this.object.renderOrder = 3;
    this.splashes = new Splashes(Math.max(1, Math.floor(style.count * SPLASHES_PER_DROP)), style.color, style.splash, this.pixelSpan);
    this.object.add(this.splashes.object);
  }

  private respawn(index: number, pass: Pass, anywhere: boolean): void {
    for (let attempt = 0; attempt < SPAWN_TRIES; attempt++) {
      const landX = scatter(pass.focus.x, pass.reach);
      const landZ = scatter(pass.focus.z, pass.reach);
      if (!this.sky.isOpen(landX, landZ)) continue;
      const y = anywhere ? Math.random() * CEILING : CEILING + Math.random() * 2;
      const x = landX - (this.style.drift * pass.gust * y) / this.style.speed;
      const crossX = landX - (this.style.drift * pass.gust * pass.camera.y) / this.style.speed;
      if ((crossX - pass.camera.x) ** 2 + (landZ - pass.camera.z) ** 2 < CAMERA_CLEARANCE * CAMERA_CLEARANCE) continue;
      this.x[index] = x;
      this.z[index] = landZ;
      this.y[index] = y;
      return;
    }
    this.y[index] = HIDDEN;
  }

  update(pass: Pass, weight: number): void {
    const { count, speed, length, drift } = this.style;
    const active = Math.floor(count * Math.min(1, weight) * pass.frame.density);
    this.object.visible = active > 0;
    if (!this.object.visible) {
      this.seeded = false;
      return;
    }
    this.frameCount++;
    const wetness = wetnessOf(pass.frame.ambience);
    this.pixelSpan.value = (STREAK_PIXELS * 2 * Math.tan(MathUtils.degToRad(pass.frame.fov ?? DEFAULT_FOV) / 2)) / Math.max(1, pass.frame.viewportHeight);
    const sway = drift * pass.gust;
    this.material.uniforms.lean!.value.set((-sway / speed) * length, length, 0);
    for (let index = 0; index < active; index++) {
      if (!this.seeded) {
        this.respawn(index, pass, true);
      } else if (this.y[index]! <= HIDDEN + 1) {
        if ((this.frameCount + index) % 4 === 0) this.respawn(index, pass, false);
      } else {
        this.y[index]! -= speed * pass.step;
        this.x[index]! += sway * pass.step;
        if (this.y[index]! <= 0) {
          const [x, z] = [this.x[index]!, this.z[index]!];
          const surface = Math.min(0, this.sky.surfaceAt ? this.sky.surfaceAt(x, z) - (pass.frame.ground ?? 0) : 0);
          if (this.y[index]! <= surface) {
            if (this.sky.isOpen(x, z)) this.splashes.land(x, surface, z, this.sky.landingAt?.(x, z, wetness) ?? DRY_LANDING);
            this.respawn(index, pass, false);
          }
        }
      }
      const base = index * 3;
      this.drops[base] = this.x[index]!;
      this.drops[base + 1] = this.y[index]!;
      this.drops[base + 2] = this.z[index]!;
    }
    this.seeded = true;
    this.object.geometry.instanceCount = active;
    this.dropsAttribute.needsUpdate = true;
    this.splashes.age(pass.step);
  }
}

interface Emitters {
  readonly fraction: number;
  readonly accepts: (source: LightSource) => boolean;
  readonly spread: number;
  readonly lift: number;
  readonly bursts?: boolean;
}

interface MoteStyle {
  readonly count: number;
  readonly size: number;
  readonly colors: readonly number[];
  readonly opacity: number;
  readonly blending: Blending;
  readonly floor: number;
  readonly ceiling: number;
  readonly rise: number;
  readonly sway: number;
  readonly drift: number;
  readonly glow?: number;
  readonly twinkle?: 'life' | 'pulse';
  readonly haze?: boolean;
  readonly underSky?: boolean;
  readonly emitters?: Emitters;
}

interface MoteCloud {
  readonly object: Mesh | Points;
  readonly positions: BufferAttribute;
  readonly colors: BufferAttribute;
  show(count: number): void;
}

function pointCloud(positions: Float32Array, colors: Float32Array, material: PointsMaterial): MoteCloud {
  const geometry = new BufferGeometry();
  const at = new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage);
  const tint = new BufferAttribute(colors, 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', at);
  geometry.setAttribute('color', tint);
  return { object: new Points(geometry, material), positions: at, colors: tint, show: (count) => geometry.setDrawRange(0, count) };
}

function quadCloud(positions: Float32Array, colors: Float32Array, material: PointsMaterial): MoteCloud {
  const geometry = new InstancedBufferGeometry();
  const at = new InstancedBufferAttribute(positions, 3).setUsage(DynamicDrawUsage);
  const tint = new InstancedBufferAttribute(colors, 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('moteAt', at);
  geometry.setAttribute('moteColor', tint);
  return { object: new Mesh(geometry, describe(material, { kind: 'mote' })), positions: at, colors: tint, show: (count) => void (geometry.instanceCount = count) };
}

class Motes implements WeatherSystem {
  readonly object: Mesh | Points;
  private readonly cloud: MoteCloud;
  private readonly style: MoteStyle;
  private readonly sky: SkyTest;
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly baseColors: Float32Array;
  private readonly phase: Float32Array;
  private readonly material: PointsMaterial;
  private readonly scratch = new Color();
  private readonly candidates: LightSource[] = [];
  private seeded = false;
  private activeCount = 0;

  constructor(style: MoteStyle, sky: SkyTest) {
    this.style = style;
    this.sky = sky;
    this.positions = new Float32Array(style.count * 3);
    this.colors = new Float32Array(style.count * 3);
    this.baseColors = new Float32Array(style.count * 3);
    this.phase = new Float32Array(style.count);
    for (let index = 0; index < style.count; index++) {
      this.phase[index] = Math.random() * Math.PI * 2;
      this.scratch.setHex(style.colors[index % style.colors.length]!);
      this.baseColors.set([this.scratch.r, this.scratch.g, this.scratch.b], index * 3);
    }
    this.colors.set(this.baseColors);
    const additive = style.blending === AdditiveBlending;
    this.material = new PointsMaterial({
      size: style.size,
      map: style.haze ? hazeTexture() : softTexture(),
      vertexColors: true,
      transparent: true,
      opacity: style.opacity,
      blending: style.blending,
      depthWrite: false,
      depthTest: !style.haze,
      fog: !additive,
    });
    if (style.glow) this.material.color.setScalar(style.glow);
    this.cloud = (drawsWithNodes() ? quadCloud : pointCloud)(this.positions, this.colors, this.material);
    this.object = this.cloud.object;
    this.object.frustumCulled = false;
  }

  private place(index: number, pass: Pass, anywhere: boolean): void {
    const { floor, ceiling, rise, emitters } = this.style;
    const base = index * 3;
    const range = ceiling - floor;
    if (emitters && this.candidates.length > 0 && Math.random() < emitters.fraction) {
      const source = this.candidates[Math.floor(Math.random() * this.candidates.length)]!;
      this.positions[base] = source.position.x + (Math.random() * 2 - 1) * emitters.spread;
      this.positions[base + 1] = MathUtils.clamp(source.position.y - (pass.frame.ground ?? 0) + emitters.lift, floor, ceiling);
      this.positions[base + 2] = source.position.z + (Math.random() * 2 - 1) * emitters.spread;
      return;
    }
    if (emitters && emitters.fraction >= 1) {
      this.positions[base + 1] = HIDDEN;
      return;
    }
    for (let attempt = 0; attempt < SPAWN_TRIES; attempt++) {
      const x = scatter(pass.focus.x, pass.reach);
      const z = scatter(pass.focus.z, pass.reach);
      if (this.style.underSky && !this.sky.isOpen(x, z)) continue;
      this.positions[base] = x;
      this.positions[base + 2] = z;
      this.positions[base + 1] = anywhere || rise === 0 ? floor + Math.random() * range : rise > 0 ? floor + Math.random() * 0.15 * range : ceiling - Math.random() * 0.15 * range;
      return;
    }
    this.positions[base + 1] = HIDDEN;
  }

  private gather(pass: Pass): void {
    this.candidates.length = 0;
    const emitters = this.style.emitters;
    if (!emitters) return;
    const reach = pass.reach * pass.reach;
    for (const source of pass.frame.sources) {
      if ((source.position.x - pass.focus.x) ** 2 + (source.position.z - pass.focus.z) ** 2 > reach) continue;
      if (emitters.accepts(source) && (!emitters.bursts || Math.sin(pass.time * 1.3 + source.seed) > 0.92)) this.candidates.push(source);
    }
  }

  update(pass: Pass, weight: number): void {
    this.object.visible = weight > 0.02;
    if (!this.object.visible) {
      this.seeded = false;
      return;
    }
    this.gather(pass);
    const { floor, ceiling, rise, sway, drift, twinkle } = this.style;
    const count = Math.max(1, Math.floor(this.style.count * pass.frame.density));
    if (count !== this.activeCount) {
      this.activeCount = count;
      this.seeded = false;
    }
    const range = ceiling - floor;
    this.material.opacity = this.style.opacity * Math.min(1, weight);
    this.material.size = this.style.size * MathUtils.clamp(pass.zoom, 0.7, 1.6);
    if (this.style.haze) this.material.color.copy(pass.frame.ambience.fog).lerp(this.scratch.setRGB(1, 1, 1), 0.35);
    const wind = drift * pass.gust;
    for (let index = 0; index < count; index++) {
      const base = index * 3;
      if (!this.seeded || this.positions[base + 1]! <= HIDDEN + 1) {
        this.place(index, pass, !this.seeded);
      } else {
        const phase = this.phase[index]!;
        const lift = rise * (0.6 + 0.4 * Math.sin(phase * 3.1));
        this.positions[base] = wrap(this.positions[base]! + (wind + Math.sin(pass.time * 0.7 + phase) * sway) * pass.step, pass.focus.x, pass.reach);
        this.positions[base + 1]! += (lift + Math.cos(pass.time * 0.9 + phase) * sway * 0.4) * pass.step;
        this.positions[base + 2] = wrap(this.positions[base + 2]! + Math.cos(pass.time * 0.5 + phase * 1.7) * sway * pass.step, pass.focus.z, pass.reach);
        const y = this.positions[base + 1]!;
        if (rise === 0) this.positions[base + 1] = MathUtils.clamp(y, floor, ceiling);
        else if (y > ceiling || y < floor) this.place(index, pass, false);
      }
      if (twinkle) {
        const y = this.positions[base + 1]!;
        const level = twinkle === 'life' ? Math.max(0, Math.sin((Math.PI * (y - floor)) / range)) : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(pass.time * 0.8 + this.phase[index]!));
        this.colors[base] = this.baseColors[base]! * level;
        this.colors[base + 1] = this.baseColors[base + 1]! * level;
        this.colors[base + 2] = this.baseColors[base + 2]! * level;
      }
    }
    this.seeded = true;
    this.cloud.show(count);
    this.cloud.positions.needsUpdate = true;
    if (twinkle) this.cloud.colors.needsUpdate = true;
  }
}

const isWarm = (source: LightSource): boolean => source.flicker && ((source.color >> 16) & 255) > 180 && ((source.color >> 8) & 255) < 160 && (source.color & 255) < 120;

export class WeatherLayer {
  readonly root = new Group();
  flash = 0;
  private readonly systems: Readonly<Record<WeatherKind, WeatherSystem>>;
  private nextFlash = FLASH_MIN_GAP;
  private sinceFlash = Infinity;

  constructor(sky: SkyTest) {
    this.systems = {
      rain: new Precipitation({ count: 1100, speed: 21, length: 0.75, width: 0.012, drift: 2.2, color: 0x7d9fb4, opacity: 0.38, splash: 0.55 }, sky),
      drizzle: new Precipitation({ count: 800, speed: 9, length: 0.22, width: 0.011, drift: 1.6, color: 0x86a2b2, opacity: 0.34, splash: 0.42 }, sky),
      mist: new Motes({ count: 40, size: 9, colors: [0xffffff], opacity: 0.05, blending: NormalBlending, floor: 1, ceiling: 2.2, rise: 0, sway: 0.15, drift: 0.25, haze: true }, sky),
      embers: new Motes(
        {
          count: 90,
          size: 0.26,
          colors: [0xff8a3a, 0xffb04f, 0xff5a2a],
          opacity: 0.95,
          blending: AdditiveBlending,
          floor: 0,
          ceiling: 5,
          rise: 1.1,
          sway: 0.35,
          drift: 0.2,
          glow: 2.5,
          twinkle: 'life',
          emitters: { fraction: 0.6, accepts: isWarm, spread: 0.25, lift: 0.3 },
        },
        sky,
      ),
      ash: new Motes({ count: 260, size: 0.16, colors: [0xb8b4ac, 0x8f8c86, 0xd6d0c4], opacity: 0.55, blending: NormalBlending, floor: 0, ceiling: CEILING, rise: -0.35, sway: 0.3, drift: 0.4, underSky: true }, sky),
      spores: new Motes({ count: 110, size: 0.3, colors: [0x6fffd2, 0x7fd8ff, 0xd9a8ff], opacity: 0.85, blending: AdditiveBlending, floor: 0.1, ceiling: 2.6, rise: 0.06, sway: 0.25, drift: 0.05, glow: 1.8, twinkle: 'pulse' }, sky),
      dust: new Motes({ count: 150, size: 0.09, colors: [0xcfd8dc, 0xe8e0d0], opacity: 0.22, blending: AdditiveBlending, floor: 0.2, ceiling: 2.4, rise: 0.02, sway: 0.12, drift: 0.03 }, sky),
      sparks: new Motes(
        {
          count: 40,
          size: 0.14,
          colors: [0xcfe8ff, 0xffe0a0],
          opacity: 1,
          blending: AdditiveBlending,
          floor: 0,
          ceiling: 2.2,
          rise: -2.5,
          sway: 0.2,
          drift: 0,
          glow: 2.5,
          twinkle: 'life',
          emitters: { fraction: 1, accepts: (source) => source.flicker, spread: 0.2, lift: 0, bursts: true },
        },
        sky,
      ),
    };
    for (const kind of WEATHER_KINDS) this.root.add(this.systems[kind].object);
  }

  update(frame: WeatherFrame): void {
    const { ambience, enabled, focus, camera, time } = frame;
    this.root.position.y = frame.ground ?? 0;
    const distance = camera.distanceTo(focus);
    const zoom = distance / DEFAULT_DISTANCE;
    const pass: Pass = {
      step: Math.min(frame.delta, 0.1),
      time,
      focus,
      camera,
      reach: RADIUS * MathUtils.clamp(zoom, 1, 2),
      zoom,
      gust: 0.6 + 0.4 * Math.sin(time * 0.23) + 0.25 * Math.sin(time * 0.71 + 1.3),
      frame,
    };
    for (const kind of WEATHER_KINDS) {
      const base = enabled ? ambience.weather[kind] : 0;
      const weight = SKY_WEATHER.has(kind) ? base : kind === 'mist' ? base * (0.4 + 0.6 * ambience.exposure) : kind === 'dust' ? base * (1 - 0.8 * ambience.exposure) : base;
      this.systems[kind].update(pass, weight);
    }
    this.updateFlash(pass.step, enabled ? ambience.weather.rain : 0);
  }

  private updateFlash(step: number, rain: number): void {
    if (rain <= 0.5) {
      this.flash = 0;
      this.sinceFlash = Infinity;
      return;
    }
    this.nextFlash -= step;
    if (this.nextFlash <= 0) {
      this.nextFlash = FLASH_MIN_GAP + Math.random() * (FLASH_MAX_GAP - FLASH_MIN_GAP);
      this.sinceFlash = 0;
    }
    this.sinceFlash += step;
    this.flash = lightningAt(this.sinceFlash) * rain;
  }
}

export { BEAD_FALLOFF, BEAD_PIXELS, LAMP_CATCH, RING_CATCH, SPLASH_DROPLETS };
