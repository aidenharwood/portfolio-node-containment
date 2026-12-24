import { AddEquation, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, type Color, type Vector3 } from 'three';
import { describe } from '../gpu/materialSpecs.ts';
import { FIELD_GLOW_VERTEX, fieldGlowUniforms } from '../surface/fieldLights.ts';

export const SPRITE_SHAPE = { soft: 0, spark: 1, smoke: 2, flare: 3, wave: 4, drop: 5 } as const;
export type SpriteShape = keyof typeof SPRITE_SHAPE;

export const SPRITE_CAPACITY = 2048;

export interface Sprite {
  readonly shape: SpriteShape;
  readonly at: Vector3;
  readonly axis?: Vector3;
  readonly size: number;
  readonly turn?: number;
  readonly floor?: number;
  readonly color: Color;
  readonly gain?: number;
  readonly opacity: number;
}

const FLOOR_FADE = 0.3;
const SMOKE_CATCH = 0.36;
const UNFLOORED = -1e3;

const VERTEX = `attribute vec3 spriteAt;
attribute vec3 spriteAxis;
attribute vec4 spriteLook;
attribute vec4 spriteColour;
varying vec2 vSprite;
varying vec4 vTint;
varying float vShape;
varying float vSeed;
varying float vAbove;
${FIELD_GLOW_VERTEX}
void main() {
	float size = spriteLook.x;
	vShape = floor( spriteLook.y + 0.5 );
	vSeed = spriteLook.z;
	vSprite = position.xy * 2.0;
	vec4 centre = viewMatrix * vec4( spriteAt, 1.0 );
	vec3 offset;
	if ( vShape == ${SPRITE_SHAPE.wave.toFixed(1)} ) {
		vec3 facing = dot( spriteAxis, spriteAxis ) > 1e-8 ? normalize( spriteAxis ) : vec3( 0.0, 1.0, 0.0 );
		vec3 across = normalize( cross( abs( facing.y ) > 0.9 ? vec3( 1.0, 0.0, 0.0 ) : vec3( 0.0, 1.0, 0.0 ), facing ) );
		offset = mat3( viewMatrix ) * ( ( across * position.x + cross( facing, across ) * position.y ) * size );
	} else {
		vec3 axis = mat3( viewMatrix ) * spriteAxis;
		float reach = length( axis.xy );
		vec2 along = reach > 1e-4 ? axis.xy / reach : vec2( cos( vSeed ), sin( vSeed ) );
		offset = vec3( along * position.x * ( size + reach ) + vec2( - along.y, along.x ) * position.y * size, axis.z * position.x );
	}
	vAbove = ( spriteAt.y + dot( viewMatrix[ 1 ].xyz, offset ) - spriteLook.w ) / max( size * ${FLOOR_FADE.toFixed(2)}, 1e-3 );
	vTint = spriteColour;
	if ( vShape == ${SPRITE_SHAPE.smoke.toFixed(1)} ) vTint.rgb *= fieldAmbientGlow + fieldGlowAt( spriteAt, centre.xyz ) * ${SMOKE_CATCH.toFixed(3)};
	gl_Position = projectionMatrix * vec4( centre.xyz + offset, 1.0 );
}`;

const FRAGMENT = `varying vec2 vSprite;
varying vec4 vTint;
varying float vShape;
varying float vSeed;
varying float vAbove;
float spriteHash( vec2 p ) {
	return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
}
float spriteNoise( vec2 p ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	vec2 u = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( spriteHash( i ), spriteHash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( spriteHash( i + vec2( 0.0, 1.0 ) ), spriteHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}
void main() {
	float radius = length( vSprite );
	float rim = 1.0 - smoothstep( 0.7, 1.0, radius );
	float shown = 0.0;
	float cover = 0.0;
	float hot = 0.0;
	if ( vShape < 0.5 ) {
		shown = exp( - 4.5 * radius * radius ) * rim;
		hot = exp( - 22.0 * radius * radius );
	} else if ( vShape < 1.5 ) {
		float body = exp( - 7.0 * vSprite.y * vSprite.y ) * ( 1.0 - smoothstep( 0.8, 1.0, abs( vSprite.y ) ) );
		shown = body * smoothstep( -1.0, 0.7, vSprite.x ) * ( 1.0 - smoothstep( 0.7, 1.0, vSprite.x ) );
		hot = shown * smoothstep( 0.0, 0.7, vSprite.x );
	} else if ( vShape < 2.5 ) {
		vec2 billow = vSprite * 1.6 + vec2( vSeed * 7.3, vSeed * 3.1 );
		float cloud = spriteNoise( billow ) * 0.65 + spriteNoise( billow * 2.3 ) * 0.35;
		shown = smoothstep( 0.0, 0.85, 1.0 - radius - ( cloud - 0.45 ) * 0.9 ) * rim * clamp( vAbove, 0.0, 1.0 );
		cover = 1.0;
	} else if ( vShape < 3.5 ) {
		float rays = max( 0.0, 1.0 - abs( vSprite.x * vSprite.y ) * 26.0 ) * ( 1.0 - smoothstep( 0.0, 1.0, radius ) );
		shown = ( exp( - 9.0 * radius * radius ) + rays * rays * 0.7 ) * rim;
		hot = exp( - 26.0 * radius * radius );
	} else if ( vShape < 4.5 ) {
		shown = smoothstep( 0.45, 0.84, radius ) * ( 1.0 - smoothstep( 0.86, 1.0, radius ) );
	} else {
		shown = 1.0 - smoothstep( 0.35, 1.0, radius );
		hot = 1.0 - smoothstep( 0.0, 0.5, length( vSprite - vec2( -0.2, 0.25 ) ) );
	}
	shown *= vTint.a;
	if ( shown < 0.002 ) discard;
	float peak = max( max( vTint.r, vTint.g ), vTint.b );
	gl_FragColor = vec4( mix( vTint.rgb, vec3( peak ), hot * 0.7 ) * shown, cover * shown );
}`;

const FLOATS = { at: 3, axis: 3, look: 4, colour: 4 } as const;

export class SpriteBatch {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly at = new Float32Array(SPRITE_CAPACITY * FLOATS.at);
  private readonly axis = new Float32Array(SPRITE_CAPACITY * FLOATS.axis);
  private readonly look = new Float32Array(SPRITE_CAPACITY * FLOATS.look);
  private readonly colour = new Float32Array(SPRITE_CAPACITY * FLOATS.colour);
  private readonly channels: readonly InstancedBufferAttribute[];
  private filled = 0;

  constructor() {
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const channel = (name: string, array: Float32Array, size: number): InstancedBufferAttribute => {
      const attribute = new InstancedBufferAttribute(array, size).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
      geometry.setAttribute(name, attribute);
      return attribute;
    };
    this.channels = [channel('spriteAt', this.at, FLOATS.at), channel('spriteAxis', this.axis, FLOATS.axis), channel('spriteLook', this.look, FLOATS.look), channel('spriteColour', this.colour, FLOATS.colour)];
    geometry.instanceCount = 0;
    const material = new ShaderMaterial({
      uniforms: fieldGlowUniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    });
    this.mesh = new Mesh(geometry, describe(material, { kind: 'sprite' }));
    this.mesh.name = 'effect-sprites';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.raycast = () => undefined;
  }

  get count(): number {
    return this.filled;
  }

  begin(): void {
    this.filled = 0;
  }

  add({ shape, at, axis, size, turn = 0, floor = UNFLOORED, color, gain = 1, opacity }: Sprite): void {
    if (this.filled >= SPRITE_CAPACITY || opacity <= 0 || size <= 0) return;
    const index = this.filled++;
    at.toArray(this.at, index * FLOATS.at);
    if (axis) axis.toArray(this.axis, index * FLOATS.axis);
    else this.axis.fill(0, index * FLOATS.axis, (index + 1) * FLOATS.axis);
    const look = index * FLOATS.look;
    this.look[look] = size;
    this.look[look + 1] = SPRITE_SHAPE[shape];
    this.look[look + 2] = turn;
    this.look[look + 3] = floor;
    const colour = index * FLOATS.colour;
    this.colour[colour] = color.r * gain;
    this.colour[colour + 1] = color.g * gain;
    this.colour[colour + 2] = color.b * gain;
    this.colour[colour + 3] = opacity;
  }

  commit(): void {
    this.mesh.geometry.instanceCount = this.filled;
    this.mesh.visible = this.filled > 0;
    for (const attribute of this.channels) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.filled * attribute.itemSize);
      attribute.needsUpdate = this.filled > 0;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

export { FLOOR_FADE, SMOKE_CATCH };
