import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector2, Vector3 } from 'three';
import { describe } from '../gpu/materialSpecs.ts';
import { KEY_LIGHT_OFFSET } from '../surface/fieldLights.ts';
import type { SkyLook } from './skyLook.ts';
import { SCENE_OF_DISPLAY } from './toneCurve.ts';

const SUN = new Vector3(...KEY_LIGHT_OFFSET).normalize();
const SUN_FLAT = new Vector2(SUN.x, SUN.z).normalize();
const SEGMENTS = { width: 48, height: 24 } as const;
const SKY_ORDER = 1000;

const vec3 = (vector: Vector3): string => `vec3( ${vector.x.toFixed(5)}, ${vector.y.toFixed(5)}, ${vector.z.toFixed(5)} )`;

const VERTEX = `varying vec3 vSkyDirection;
void main() {
	vSkyDirection = position;
	vec4 clip = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 );
	gl_Position = clip.xyww;
}`;

const FRAGMENT = `uniform vec3 skyHorizon;
uniform vec3 skyZenith;
uniform vec3 skySun;
uniform vec3 skyCloudLit;
uniform vec3 skyCloudShade;
uniform vec2 skyShape;
uniform float skyTime;
uniform float skyNight;
uniform float skyExposure;
varying vec3 vSkyDirection;
${SCENE_OF_DISPLAY}
float skyHash( vec2 p ) {
	return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
}
float skyNoise( vec2 p ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	vec2 u = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( skyHash( i ), skyHash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( skyHash( i + vec2( 0.0, 1.0 ) ), skyHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}
vec3 breachLight( vec3 direction, vec3 color ) {
	const vec3 axis = vec3( -0.42008, 0.10978, -0.90083 );
	const vec3 east = vec3( 0.90631, 0.0, -0.42262 );
	if ( skyNight <= 0.0 || dot( direction, axis ) < 0.991 ) return color;
	vec2 p = vec2( dot( direction, east ), dot( direction, cross( east, axis ) ) );
	float radius = length( p );
	float angle = atan( p.y, p.x + 1e-6 );
	float segment = floor( ( angle + 3.14159 ) * 24.0 );
	float gap = skyHash( vec2( segment, 13.0 ) );
	float offset = abs( radius - 0.043 - 0.001 * sin( angle * 3.0 + skyTime * 0.35 ) );
	float glow = exp( -offset * 68.0 ) * 0.32 + exp( -offset * 350.0 ) * 0.48;
	float core = ( 1.0 - smoothstep( 0.0005, 0.0018, offset ) ) * step( 0.14, gap );
	vec3 horizon = color * mix( 0.28, 1.0, smoothstep( 0.013, 0.05, radius ) );
	vec3 flare = vec3( 1.0, 0.055, 0.59 ) * glow + vec3( 0.66, 0.49, 0.54 ) * core;
	vec2 shard = floor( p * 340.0 );
	float debris = step( 0.905, skyHash( shard ) ) * ( 1.0 - smoothstep( 0.004, 0.023, offset ) );
	return mix( color, ( horizon + flare ) * ( 1.0 - 0.9 * debris ), skyNight );
}
void main() {
	vec3 direction = normalize( vSkyDirection );
	float rise = clamp( direction.y, 0.0, 1.0 );
	float elevation = asin( rise );
	vec3 color = mix( skyHorizon, skyZenith, 1.0 - exp( - elevation / skyShape.x ) );
	float facing = max( dot( direction, ${vec3(SUN)} ), 0.0 );
	float bearing = max( dot( normalize( direction.xz + vec2( 1e-5 ) ), vec2( ${SUN_FLAT.x.toFixed(5)}, ${SUN_FLAT.y.toFixed(5)} ) ), 0.0 );
	color += skySun * ( pow( facing, 12.0 ) * 0.6 + pow( bearing, 3.0 ) * exp( - elevation / 0.15 ) * 0.25 + smoothstep( 0.99945, 0.9997, facing ) * 2.0 );
	color = breachLight( direction, color );
	vec2 plane = direction.xz / ( rise + 0.1 );
	vec2 drift = skyTime * vec2( 0.004, 0.0025 );
	float billow = skyNoise( plane * 0.9 + drift ) * 0.65 + skyNoise( plane * 2.3 - drift * 1.7 ) * 0.35;
	float cover = smoothstep( 0.5, 0.78, billow ) * smoothstep( -0.01, 0.025, direction.y ) * ( 1.0 - smoothstep( 0.12, 0.3, elevation ) ) * skyShape.y;
	vec3 cloud = mix( mix( skyCloudShade, skyCloudLit, smoothstep( 0.55, 0.85, billow ) ), skyHorizon, 1.0 - smoothstep( 0.0, 0.06, elevation ) );
	color = mix( color, cloud, cover * 0.85 );
	gl_FragColor = vec4( sceneOfDisplay( color, skyExposure ), 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;

export class SkyDome {
  readonly mesh: Mesh;
  private readonly material: ShaderMaterial;

  constructor() {
    this.material = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        skyHorizon: { value: new Color() },
        skyZenith: { value: new Color() },
        skySun: { value: new Color() },
        skyCloudLit: { value: new Color() },
        skyCloudShade: { value: new Color() },
        skyShape: { value: new Vector2(0.3, 0) },
        skyTime: { value: 0 },
        skyNight: { value: 0 },
        skyExposure: { value: 1 },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    });
    describe(this.material, { kind: 'sky' });
    this.mesh = new Mesh(new SphereGeometry(1, SEGMENTS.width, SEGMENTS.height), this.material);
    this.mesh.name = 'skyDome';
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.renderOrder = SKY_ORDER;
  }

  apply(look: SkyLook, exposure: number): void {
    const uniforms = this.material.uniforms;
    (uniforms['skyHorizon']!.value as Color).copy(look.horizon);
    (uniforms['skyZenith']!.value as Color).copy(look.zenith);
    (uniforms['skySun']!.value as Color).copy(look.sun);
    (uniforms['skyCloudLit']!.value as Color).copy(look.cloudLit);
    (uniforms['skyCloudShade']!.value as Color).copy(look.cloudShade);
    (uniforms['skyShape']!.value as Vector2).set(look.spread, look.clouds);
    uniforms['skyExposure']!.value = exposure;
    uniforms['skyNight']!.value = look.open * look.night;
  }

  setTime(time: number): void {
    this.material.uniforms['skyTime']!.value = time;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

export { SUN, SUN_FLAT };
