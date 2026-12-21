import { Color, MathUtils, Vector3, Vector4, type IUniform } from 'three';

export const MOOD_CAP = 0.6;
const MOOD_DENSITY = 0.018;
const DAY_THINNING = 0.55;
const FOCUS_LEAD = 4;
const AERIAL_POWER = 1.5;
const REACH_MARGIN = 30;
const WINDOW_FROM = 16;
export const WINDOW_EDGE = 56;
const WINDOW_POWER = 2;
const HORIZON_SHARE = 0.99;
export const GLOW_SHARE = 0.35;
const GLOW_NIGHT_POWER = 16;
const GLOW_DAY_GAIN = 0.5;
const GLOW_DAY = { from: 48, to: 210 } as const;
const GLOW_NIGHT = { from: 300, to: 570 } as const;
const GLOW_UNFADED = { from: 1e5, to: 2e5 } as const;

export interface AirShape {
  density: number;
  cap: number;
  from: number;
  length: number;
  power: number;
  glowFrom: number;
  glowTo: number;
  glowGain: number;
}

export interface AirAmbience {
  readonly darkness: number;
  readonly daylight: number;
  readonly haze: number;
}

export const createAirShape = (): AirShape => ({ density: MOOD_DENSITY, cap: MOOD_CAP, from: WINDOW_FROM, length: 1, power: WINDOW_POWER, glowFrom: GLOW_UNFADED.from, glowTo: GLOW_UNFADED.to, glowGain: 1 });

export const aerialLength = (edge: number, from: number, power: number): number => Math.max(1, edge - from) / Math.log(1 / (1 - HORIZON_SHARE)) ** (1 / power);

export function airShapeFor(ambience: AirAmbience, night: number, reach: number | null, into: AirShape = createAirShape()): AirShape {
  into.density = MOOD_DENSITY * ambience.haze * (1 - ambience.daylight * (1 - night) * DAY_THINNING);
  into.cap = MOOD_CAP;
  if (reach === null) {
    into.from = WINDOW_FROM;
    into.power = WINDOW_POWER;
    into.length = aerialLength(WINDOW_EDGE, WINDOW_FROM, WINDOW_POWER);
    into.glowFrom = GLOW_UNFADED.from;
    into.glowTo = GLOW_UNFADED.to;
    into.glowGain = 1;
  } else {
    into.from = 0;
    into.power = AERIAL_POWER;
    into.length = aerialLength(reach - REACH_MARGIN, 0, AERIAL_POWER);
    const deep = night ** GLOW_NIGHT_POWER;
    into.glowFrom = MathUtils.lerp(GLOW_DAY.from, GLOW_NIGHT.from, deep);
    into.glowTo = MathUtils.lerp(GLOW_DAY.to, GLOW_NIGHT.to, deep);
    into.glowGain = MathUtils.lerp(GLOW_DAY_GAIN, 1, deep);
  }
  return into;
}

export interface AirAt {
  readonly mood: number;
  readonly aerial: number;
  readonly total: number;
}

export function fogAt(past: number, shape: AirShape): AirAt {
  const distance = Math.max(0, past);
  const mood = (1 - Math.exp(-((shape.density * distance) ** 2))) * shape.cap;
  const aerial = 1 - Math.exp(-((Math.max(0, distance - shape.from) / shape.length) ** shape.power));
  return { mood, aerial, total: 1 - (1 - mood) * (1 - aerial) };
}

export interface GlowAirAt {
  readonly share: number;
  readonly gain: number;
  readonly kept: number;
}

export function glowAirAt(past: number, shape: AirShape): GlowAirAt {
  const faded = MathUtils.smoothstep(Math.max(0, past), shape.glowFrom, shape.glowTo);
  const share = MathUtils.lerp(GLOW_SHARE, 1, faded);
  const gain = MathUtils.lerp(1, shape.glowGain, faded);
  const { mood, aerial } = fogAt(past, shape);
  return { share, gain, kept: gain * (1 - mood * share) * (1 - aerial * share) };
}

export const focusPlaneOf = (focusDistance: number): number => Math.max(0, focusDistance - FOCUS_LEAD);

export const airUniforms = {
  airHaze: { value: new Color() },
  airHorizon: { value: new Color() },
  airNear: { value: new Vector4(0, MOOD_DENSITY, MOOD_CAP, 1) },
  airFar: { value: new Vector3(WINDOW_FROM, 1, WINDOW_POWER) },
  airGlowFade: { value: new Vector3(GLOW_UNFADED.from, GLOW_UNFADED.to, 1) },
};

export function setAir(shape: AirShape, haze: Color, horizon: Color, strength: number): void {
  airUniforms.airHaze.value.copy(haze);
  airUniforms.airHorizon.value.copy(horizon);
  const near = airUniforms.airNear.value;
  near.set(near.x, shape.density, shape.cap, strength);
  airUniforms.airFar.value.set(shape.from, shape.length, shape.power);
  airUniforms.airGlowFade.value.set(shape.glowFrom, shape.glowTo, shape.glowGain);
}

export function setAirFocus(focusDistance: number): void {
  airUniforms.airNear.value.x = focusPlaneOf(focusDistance);
}

export const AIR_PARS = `uniform vec3 airHaze;
uniform vec3 airHorizon;
uniform vec4 airNear;
uniform vec3 airFar;
uniform vec3 airGlowFade;
vec2 airAmounts( float depth ) {
	float past = max( depth - airNear.x, 0.0 );
	float mood = ( 1.0 - exp( - airNear.y * airNear.y * past * past ) ) * airNear.z;
	float aerial = 1.0 - exp( - pow( max( past - airFar.x, 0.0 ) / airFar.y, airFar.z ) );
	return vec2( mood, aerial ) * airNear.w;
}
vec3 airApply( vec3 color, float depth, float share ) {
	vec2 amounts = airAmounts( depth ) * share;
	color = mix( color, airHaze, amounts.x );
	return mix( color, airHorizon, amounts.y );
}
vec3 airGlow( vec3 glow, float depth ) {
	float faded = smoothstep( airGlowFade.x, airGlowFade.y, depth - airNear.x ) * airNear.w;
	return airApply( glow * mix( 1.0, airGlowFade.z, faded ), depth, mix( ${GLOW_SHARE.toFixed(3)}, 1.0, faded ) );
}`;

interface AirShader {
  uniforms: Record<string, IUniform>;
  fragmentShader: string;
}

function receive(shader: AirShader, applied: string): void {
  Object.assign(shader.uniforms, airUniforms);
  shader.fragmentShader = shader.fragmentShader.replace('#include <fog_pars_fragment>', `#include <fog_pars_fragment>\n${AIR_PARS}`).replace('#include <fog_fragment>', `#ifdef USE_FOG
	gl_FragColor.rgb = ${applied};
#endif`);
}

export const receiveAir = (shader: AirShader, share = 1): void => receive(shader, `airApply( gl_FragColor.rgb, vFogDepth, ${share.toFixed(3)} )`);

export const receiveGlowAir = (shader: AirShader): void => receive(shader, 'airGlow( gl_FragColor.rgb, vFogDepth )');
