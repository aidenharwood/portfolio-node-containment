import { Color, Vector3, type IUniform } from 'three';

export const MOOD_CAP = 0.6;
const MOOD_DENSITY = 0.011;
const DAY_THINNING = 0.55;
const FOCUS_LEAD = 4;
const WINDOW_FROM = 40;
export const WINDOW_EDGE = 128;
const HORIZON_SHARE = 0.99;
const WINDOW_LENGTH = (WINDOW_EDGE - WINDOW_FROM) / Math.sqrt(Math.log(1 / (1 - HORIZON_SHARE)));
export const GLOW_SHARE = 0.35;

export interface AirAmbience {
  readonly darkness: number;
  readonly daylight: number;
  readonly haze: number;
}

export const airDensityFor = (ambience: AirAmbience, night: number): number => MOOD_DENSITY * ambience.haze * (1 - ambience.daylight * (1 - night) * DAY_THINNING);

export interface AirAt {
  readonly mood: number;
  readonly aerial: number;
  readonly total: number;
}

export function fogAt(past: number, density: number): AirAt {
  const distance = Math.max(0, past);
  const mood = (1 - Math.exp(-((density * distance) ** 2))) * MOOD_CAP;
  const aerial = 1 - Math.exp(-((Math.max(0, distance - WINDOW_FROM) / WINDOW_LENGTH) ** 2));
  return { mood, aerial, total: 1 - (1 - mood) * (1 - aerial) };
}

export const focusPlaneOf = (focusDistance: number): number => Math.max(0, focusDistance - FOCUS_LEAD);

export const airUniforms = {
  airHaze: { value: new Color() },
  airHorizon: { value: new Color() },
  airNear: { value: new Vector3(0, MOOD_DENSITY, 1) },
};

export function setAir(density: number, haze: Color, horizon: Color, strength: number): void {
  airUniforms.airHaze.value.copy(haze);
  airUniforms.airHorizon.value.copy(horizon);
  const near = airUniforms.airNear.value;
  near.set(near.x, density, strength);
}

export function setAirFocus(focusDistance: number): void {
  airUniforms.airNear.value.x = focusPlaneOf(focusDistance);
}

export const AIR_PARS = `uniform vec3 airHaze;
uniform vec3 airHorizon;
uniform vec3 airNear;
vec2 airAmounts( float depth ) {
	float past = max( depth - airNear.x, 0.0 );
	float mood = ( 1.0 - exp( - airNear.y * airNear.y * past * past ) ) * ${MOOD_CAP.toFixed(3)};
	float window = max( past - ${WINDOW_FROM.toFixed(1)}, 0.0 ) / ${WINDOW_LENGTH.toFixed(4)};
	return vec2( mood, 1.0 - exp( - window * window ) ) * airNear.z;
}
vec3 airApply( vec3 color, float depth, float share ) {
	vec2 amounts = airAmounts( depth ) * share;
	return mix( mix( color, airHaze, amounts.x ), airHorizon, amounts.y );
}`;

interface AirShader {
  uniforms: Record<string, IUniform>;
  fragmentShader: string;
}

export function receiveAir(shader: AirShader, share = 1): void {
  Object.assign(shader.uniforms, airUniforms);
  shader.fragmentShader = shader.fragmentShader.replace('#include <fog_pars_fragment>', `#include <fog_pars_fragment>\n${AIR_PARS}`).replace('#include <fog_fragment>', `#ifdef USE_FOG
	gl_FragColor.rgb = airApply( gl_FragColor.rgb, vFogDepth, ${share.toFixed(3)} );
#endif`);
}

export const receiveGlowAir = (shader: AirShader): void => receiveAir(shader, GLOW_SHARE);

export { WINDOW_FROM, WINDOW_LENGTH };
