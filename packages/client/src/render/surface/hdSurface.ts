import { MathUtils } from 'three';

const GRAIN_FREQUENCY = 12;
const GRAIN_OCTAVE = 2.5;
const GRAIN_OCTAVE_WEIGHT = 0.55;
const GRAIN_FADE = { from: 0.25, to: 0.5 } as const;
const GRAIN_RELIEF = 0.006;
const GRAIN_TINT = 0.1;
const STEEPEST = 0.1;
const CAVITY = { from: 0.04, to: 0.095 } as const;
const GLOSS_GRAIN = 0.45;
const GLOSS_DARK = 0.04;
const GLOSS_LIGHT = 0.4;
const ROUGH = 0.7;
const SMOOTH = 0.36;
const DIELECTRIC = 0.04;
const METAL_TINT = 0.12;
const SHEEN = 0.35;
const TURN_SHARE = 0.5;
const TURN_LIMIT = 0.18;
const SHINE_LIMIT = 0.9;
const FLOOR_MIRROR = 0.1;
const COLOURED_FLOOR_MIRROR = 0.35;
const WET_MIRROR = 0.8;
const SOAK_SHARE = { least: 0.08, damp: 0.26 } as const;
const GLOSS_MIRROR = 0.25;
export const MIRROR_LIMIT = 0.9;
const FLAT = { from: 0.9, to: 0.98 } as const;

export interface SurfaceFinish {
  readonly neutral: number;
  readonly gloss: number;
  readonly shininess: number;
}

export function surfaceFinishOf(red: number, green: number, blue: number): SurfaceFinish {
  const peak = Math.max(red, green, blue);
  const chroma = peak > 1e-4 ? 1 - Math.min(red, green, blue) / peak : 0;
  const neutral = 1 - chroma;
  const gloss = neutral * neutral * MathUtils.smoothstep(peak, GLOSS_DARK, GLOSS_LIGHT);
  const roughness = ROUGH + (SMOOTH - ROUGH) * gloss;
  const alpha = roughness * roughness;
  return { neutral, gloss, shininess: 2 / (alpha * alpha) - 2 };
}

export const grainFadeOf = (cellsPerPixel: number): readonly [number, number] => [
  1 - MathUtils.smoothstep(cellsPerPixel, GRAIN_FADE.from, GRAIN_FADE.to),
  1 - MathUtils.smoothstep(cellsPerPixel, GRAIN_FADE.from / GRAIN_OCTAVE, GRAIN_FADE.to / GRAIN_OCTAVE),
];

export function soakedOf(wetness: number, skyExposure: number, damp: number, puddle: number): number {
  const ground = SOAK_SHARE.least + (SOAK_SHARE.damp - SOAK_SHARE.least) * damp;
  return wetness * skyExposure * (ground + (1 - ground) * puddle);
}

export function mirrorOf(upward: number, red: number, green: number, blue: number, soaked: number): number {
  const { neutral, gloss } = surfaceFinishOf(red, green, blue);
  const floor = MathUtils.smoothstep(upward, FLAT.from, FLAT.to);
  const dry = FLOOR_MIRROR * (COLOURED_FLOOR_MIRROR + (1 - COLOURED_FLOOR_MIRROR) * neutral);
  return Math.min(floor * (dry + gloss * GLOSS_MIRROR + WET_MIRROR * soaked), MIRROR_LIMIT);
}

export const HD_SURFACE_VERTEX_DECLARATIONS = 'varying vec3 vFieldLocal;';

export const HD_SURFACE_VERTEX = `#ifdef USE_SKINNING
vFieldLocal = position;
#else
vFieldLocal = transformed;
#endif`;

export const HD_SURFACE_DECLARATIONS = `varying vec3 vFieldLocal;
float fieldGloss = 0.0;
float fieldNeutral = 0.0;
float fieldCavity = 0.0;
float fieldReflectivity = 0.0;
float fieldShininess = 2.0;
vec3 fieldSpecular = vec3( ${DIELECTRIC.toFixed(3)} );
void fieldFinish( vec3 albedo ) {
	float peak = max( max( albedo.r, albedo.g ), albedo.b );
	float chroma = peak > 1e-4 ? 1.0 - min( min( albedo.r, albedo.g ), albedo.b ) / peak : 0.0;
	float neutral = 1.0 - chroma;
	fieldNeutral = neutral;
	fieldGloss = neutral * neutral * smoothstep( ${GLOSS_DARK.toFixed(3)}, ${GLOSS_LIGHT.toFixed(3)}, peak ) * ( 1.0 - fieldCavity );
	float roughness = mix( ${ROUGH.toFixed(3)}, ${SMOOTH.toFixed(3)}, fieldGloss );
	float alpha = roughness * roughness;
	fieldShininess = 2.0 / ( alpha * alpha ) - 2.0;
	fieldSpecular = mix( vec3( ${DIELECTRIC.toFixed(3)} ), albedo, fieldGloss * ${METAL_TINT.toFixed(3)} );
}
float fieldGrain( vec3 at, vec2 keep ) {
	return ( fieldNoise3( at ) - 0.5 ) * keep.x + ( fieldNoise3( at * ${GRAIN_OCTAVE.toFixed(2)} + vec3( 17.0, 31.0, 7.0 ) ) - 0.5 ) * keep.y * ${GRAIN_OCTAVE_WEIGHT.toFixed(3)};
}
float fieldSteepness( vec3 tilted, vec3 flat_ ) {
	float level = max( dot( tilted, flat_ ), 1e-3 );
	return smoothstep( ${CAVITY.from.toFixed(2)}, ${CAVITY.to.toFixed(2)}, sqrt( max( 1.0 - level * level, 0.0 ) ) / level );
}
vec3 fieldRelief( vec3 sigmaX, vec3 sigmaY, vec3 normal, vec2 rise, float facing ) {
	vec3 alongY = cross( sigmaY, normal );
	vec3 alongX = cross( normal, sigmaX );
	float determinant = dot( sigmaX, alongY ) * facing;
	vec3 gradient = sign( determinant ) * ( rise.x * alongY + rise.y * alongX );
	float steepest = ${STEEPEST.toFixed(2)} * abs( determinant );
	float steepness = length( gradient );
	if ( steepness > steepest ) gradient *= steepest / steepness;
	vec3 tilted = abs( determinant ) * normal - gradient;
	float span = dot( tilted, tilted );
	return span > 1e-30 && span < 1e30 ? tilted * inversesqrt( span ) : normal;
}`;

export const HD_LAMBERT_DIRECT = `void RE_Direct_FieldLambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	RE_Direct_Lambert( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	if ( fieldHd > 0.0 ) {
		float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
		reflectedLight.directSpecular += fieldGloss * dotNL * directLight.color * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, fieldSpecular, fieldShininess );
	}
}
#undef RE_Direct
#define RE_Direct RE_Direct_FieldLambert`;

const CALMED_SHINE = `if ( fieldHd > 0.0 ) {
	vec3 fieldTurnAcross = dFdx( normal );
	vec3 fieldTurnUp = dFdy( normal );
	float fieldTurn = min( ${TURN_SHARE.toFixed(2)} * ( dot( fieldTurnAcross, fieldTurnAcross ) + dot( fieldTurnUp, fieldTurnUp ) ), ${TURN_LIMIT.toFixed(2)} );
	fieldShininess = 2.0 / min( 2.0 / ( fieldShininess + 2.0 ) + fieldTurn, 1.0 ) - 2.0;
}`;

const FINISH_ONLY = `if ( fieldHd > 0.0 ) fieldFinish( diffuseColor.rgb );
${CALMED_SHINE}`;

const GRAINED_FINISH = `if ( fieldHd > 0.0 ) {
	fieldFinish( diffuseColor.rgb );
	vec3 fieldGrainAt = vFieldLocal * ${GRAIN_FREQUENCY.toFixed(1)};
	vec3 fieldGrainAcross = dFdx( fieldGrainAt );
	vec3 fieldGrainUp = dFdy( fieldGrainAt );
	vec3 fieldSurfaceAcross = dFdx( - vViewPosition );
	vec3 fieldSurfaceUp = dFdy( - vViewPosition );
	vec3 fieldGrainStep = abs( fieldGrainAcross ) + abs( fieldGrainUp );
	float fieldGrainPixel = max( max( fieldGrainStep.x, fieldGrainStep.y ), fieldGrainStep.z );
	vec2 fieldGrainKeep = vec2( 1.0 - smoothstep( ${GRAIN_FADE.from.toFixed(3)}, ${GRAIN_FADE.to.toFixed(3)}, fieldGrainPixel ), 1.0 - smoothstep( ${(GRAIN_FADE.from / GRAIN_OCTAVE).toFixed(3)}, ${(GRAIN_FADE.to / GRAIN_OCTAVE).toFixed(3)}, fieldGrainPixel ) ) * mix( 1.0, ${GLOSS_GRAIN.toFixed(3)}, fieldGloss );
	if ( fieldGrainKeep.x > 0.0 ) {
		float fieldGrainHere = fieldGrain( fieldGrainAt, fieldGrainKeep );
		vec2 fieldGrainRise = vec2( fieldGrain( fieldGrainAt + fieldGrainAcross, fieldGrainKeep ), fieldGrain( fieldGrainAt + fieldGrainUp, fieldGrainKeep ) ) - fieldGrainHere;
		normal = fieldRelief( fieldSurfaceAcross, fieldSurfaceUp, normal, fieldGrainRise * ${GRAIN_RELIEF.toFixed(4)}, faceDirection );
		diffuseColor.rgb *= 1.0 + fieldGrainHere * ${GRAIN_TINT.toFixed(3)};
	}
}
${CALMED_SHINE}`;

export const hdSurfaceDetail = (grained: boolean): string => (grained ? GRAINED_FINISH : FINISH_ONLY);

export const HD_SURFACE_SHINE = `if ( fieldHd > 0.0 ) {
	vec3 fieldShine = reflectedLight.directSpecular;
#if NUM_HEMI_LIGHTS > 0
	vec3 fieldReflected = reflect( - geometryViewDir, geometryNormal );
	float fieldGrazing = pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 5.0 );
	vec3 fieldSky = getHemisphereLightIrradiance( hemisphereLights[ 0 ], fieldReflected );
	fieldShine += fieldSky * RECIPROCAL_PI * ( fieldSpecular + ( 1.0 - fieldSpecular ) * fieldGrazing ) * fieldGloss * ${SHEEN.toFixed(3)};
#endif
	reflectedLight.directDiffuse += min( fieldShine, vec3( ${SHINE_LIMIT.toFixed(2)} ) );
	reflectedLight.directSpecular = vec3( 0.0 );
	float fieldFloor = smoothstep( ${FLAT.from.toFixed(2)}, ${FLAT.to.toFixed(2)}, vFieldNormal.y );
	float fieldSoaked = fieldWetness * fieldGroundHere.x * mix( mix( ${SOAK_SHARE.least.toFixed(2)}, ${SOAK_SHARE.damp.toFixed(2)}, fieldDamp ), 1.0, fieldPuddle );
	fieldReflectivity = min( fieldFloor * ( ${FLOOR_MIRROR.toFixed(3)} * mix( ${COLOURED_FLOOR_MIRROR.toFixed(2)}, 1.0, fieldNeutral ) + fieldGloss * ${GLOSS_MIRROR.toFixed(2)} + ${WET_MIRROR.toFixed(2)} * fieldSoaked ), ${MIRROR_LIMIT.toFixed(2)} );
}`;

const FLOOR_MASK = `float fieldClear = 1.0 - fieldMist;
#ifdef USE_FOG
	vec2 fieldAir = airAmounts( vFogDepth );
	fieldClear *= ( 1.0 - fieldAir.x ) * ( 1.0 - fieldAir.y );
#endif
	gl_FragColor.a = 1.0 - fieldReflectivity * fieldClear;`;

export const ACTOR_MASK = 2;
export const WATER_MIRROR = 0.92;

export const hdSurfaceMask = (actor: boolean): string => `#ifdef OPAQUE
if ( fieldHd > 0.0 && fieldMirrorMask > 0.0 ) {
	${actor ? `gl_FragColor.a = ${ACTOR_MASK.toFixed(1)};` : FLOOR_MASK}
}
#endif`;

export {
  CAVITY, COLOURED_FLOOR_MIRROR, DIELECTRIC, FLAT, FLOOR_MIRROR, GLOSS_DARK, GLOSS_GRAIN, GLOSS_LIGHT, GLOSS_MIRROR, GRAIN_FADE, GRAIN_FREQUENCY, GRAIN_OCTAVE, GRAIN_OCTAVE_WEIGHT, GRAIN_RELIEF, GRAIN_TINT, METAL_TINT, ROUGH, SHEEN, SHINE_LIMIT, SMOOTH, SOAK_SHARE, STEEPEST, TURN_LIMIT, TURN_SHARE, WET_MIRROR,
};
