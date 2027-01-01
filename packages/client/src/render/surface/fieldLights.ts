import { Color, DataTexture, MathUtils, NearestFilter, RGBAFormat, ShaderChunk, UnsignedByteType, Vector2, Vector3, Vector4, type Material, type Matrix4, type Texture } from 'three';
import { describe } from '../gpu/materialSpecs.ts';
import { receiveAir } from '../sky/air.ts';
import { STEP_HEIGHT } from '../world/worldScale.ts';
import { HOLD_LEVELS, LIQUID_HOLD, PUDDLE_FIELD, puddleMap } from './puddles.ts';
import { NOISE_VOLUME, noiseVolume } from './noiseVolume.ts';
import { RAIN_RINGS } from './rainRings.ts';
import { BROKEN_PIXEL } from './soundPixels.ts';
import { HD_LAMBERT_DIRECT, HD_SURFACE_DECLARATIONS, HD_SURFACE_SHINE, HD_SURFACE_VERTEX, HD_SURFACE_VERTEX_DECLARATIONS, hdSurfaceDetail, hdSurfaceMask } from './hdSurface.ts';

export const FIELD_LIGHT_LIMIT = 96;
const GRID_CELL = 2;
const GRID_CELLS = 64;
const CELL_TEXELS = 4;
export const FIELD_LIGHTS_PER_CELL = CELL_TEXELS * 4;
const EMPTY_SLOT = 255;
const LIT_KNEE = 0.5;
const LIT_CEILING = 0.85;
const SKY_MASK_TEXELS = 128;
const SKY_MASK_FADE = 14;
const FACING_SHADE = 0.18;
export const KEY_LIGHT_OFFSET: readonly [number, number, number] = [-4, 12, 9];
const KEY_FACING = new Vector2(KEY_LIGHT_OFFSET[0], KEY_LIGHT_OFFSET[2]).normalize();
const FOG_STEPS = 8;
const FOG_CEILING = 3;
const FOG_REACH = 12;
const FOG_THICKNESS = 1.5;
const FOG_OPACITY = 0.55;
const FOG_FALLOFF = 0.85;
const FOG_JITTER = 0.4;
const FOG_DETAIL = { until: 0.5, gone: 1.3 } as const;
const FOG_SCALE_XZ = 0.32;
const FOG_SCALE_Y = 0.7;
const FOG_WIND_X = 0.16;
const FOG_WIND_Z = 0.09;
const PUDDLE_RISE = 0.08;
const LEVEL = { from: 0.985, to: 0.997 } as const;
const BRINK = 0.012;
const POOL_DEEP = 0.16;
const MENISCUS = { at: 0.02, reach: 0.05, tilt: 0.06 } as const;
const WET_DARKEN = 0.1;
const DAMP_DARKEN = 0.22;
const PUDDLE_DARKEN = 0.5;
const SOAK_INDIRECT = 0.85;
const RIM_GLINT = { width: 0.035, strength: 0.22, scatter: 0.05 } as const;
const POOL_GLOSS = { across: 160, along: 10, share: 0.035 } as const;
const DRY_STREAK = 0.1;
const DAMP_STREAK = 0.34;
const PUDDLE_STREAK = 0.85;
const PUDDLE_SKY = { least: 0.26, most: 0.64, gain: 1.6, scatter: 0.007, cloud: 0.9 } as const;
const STREAK_ACROSS = 1950;
const STREAK_ALONG = 24;
const STREAK_LIMIT = 8;
const STREAK_WEIGHT = 0.09;
const MIRROR_STREAK_WEIGHT = 0.04;
const HD_STREAK_GAIN = 1.6;
const HORIZON_SHEEN = 0.4;
const MIST_SCATTER = 0.03;
const RIM = { power: 2.6, scatter: 0.055, tint: 0.45 } as const;
const SHADOW_RIM = 0.09;

const SHADOW_FADED = ShaderChunk.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );', `vec2 shadowRim = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
		return mix( 1.0, shadow, shadowIntensity * smoothstep( 0.0, ${SHADOW_RIM.toFixed(2)}, min( shadowRim.x, shadowRim.y ) ) );`);

const FIELD_PLACEMENT = `#ifdef USE_INSTANCING
mat4 fieldPlacement = modelMatrix * instanceMatrix;
#else
mat4 fieldPlacement = modelMatrix;
#endif
vFieldWorld = ( fieldPlacement * vec4( transformed, 1.0 ) ).xyz;
vFieldNormal = normalize( mat3( fieldPlacement ) * objectNormal );`;
const UNBROKEN_SHADE = 0.25;
const UNBROKEN_FRAGMENT = `if ( brokenPixel( gl_FragColor.rgb ) || brokenPixel( gl_FragColor.aaa ) ) gl_FragColor = vec4( brokenPixel( diffuseColor.rgb ) ? vec3( 0.0 ) : diffuseColor.rgb * ${UNBROKEN_SHADE.toFixed(2)}, 1.0 );`;

export type FieldSurface = 'ground' | 'mirror';

export interface FieldLight {
  readonly position: Vector3;
  readonly color: Color;
  reach: number;
}

const gridData = new Uint8Array(GRID_CELLS * CELL_TEXELS * GRID_CELLS * 4).fill(EMPTY_SLOT);
const gridTexture = new DataTexture(gridData, GRID_CELLS * CELL_TEXELS, GRID_CELLS, RGBAFormat, UnsignedByteType);
gridTexture.magFilter = NearestFilter;
gridTexture.minFilter = NearestFilter;
gridTexture.generateMipmaps = false;
gridTexture.needsUpdate = true;

export const fieldUniforms = {
  fieldLightPositions: { value: new Float32Array(FIELD_LIGHT_LIMIT * 4) },
  fieldLightColors: { value: new Float32Array(FIELD_LIGHT_LIMIT * 3) },
  fieldLightGrid: { value: gridTexture },
  fieldLightGridOrigin: { value: new Vector2() },
  fieldLightGridEnabled: { value: 0 },
  fieldGroundFog: { value: 0 },
  fieldMistColor: { value: new Color() },
  fieldTime: { value: 0 },
  fieldWetness: { value: 0 },
  fieldSkyMask: { value: null as Texture | null },
  fieldSkyOrigin: { value: new Vector2() },
  fieldPuddleMap: { value: null as Texture | null },
  fieldNoiseVolume: { value: noiseVolume },
  fieldHd: { value: 0 },
  fieldMirrorMask: { value: 0 },
  fieldAmbientGlow: { value: new Color(0.2, 0.2, 0.2) },
};

const uniforms = fieldUniforms;

interface LampVectors {
  readonly positions: Vector4[];
  readonly colors: Vector3[];
}

let lampVectors: LampVectors | null = null;

export function fieldLampVectors(): LampVectors {
  return (lampVectors ??= { positions: Array.from({ length: FIELD_LIGHT_LIMIT }, () => new Vector4()), colors: Array.from({ length: FIELD_LIGHT_LIMIT }, () => new Vector3()) });
}

export const fieldSkylight = { sky: { value: new Color() }, ground: { value: new Color() } };

export const fieldGlowUniforms = {
  fieldLightPositions: uniforms.fieldLightPositions,
  fieldLightColors: uniforms.fieldLightColors,
  fieldLightGrid: uniforms.fieldLightGrid,
  fieldLightGridOrigin: uniforms.fieldLightGridOrigin,
  fieldLightGridEnabled: uniforms.fieldLightGridEnabled,
  fieldAmbientGlow: uniforms.fieldAmbientGlow,
};

export const fieldWaterUniforms = { fieldTime: uniforms.fieldTime, fieldWetness: uniforms.fieldWetness, fieldHd: uniforms.fieldHd, fieldMirrorMask: uniforms.fieldMirrorMask, fieldGroundFog: uniforms.fieldGroundFog };

export const FIELD_GLOW_VERTEX = `uniform vec4 fieldLightPositions[ ${FIELD_LIGHT_LIMIT} ];
uniform vec3 fieldLightColors[ ${FIELD_LIGHT_LIMIT} ];
uniform sampler2D fieldLightGrid;
uniform vec2 fieldLightGridOrigin;
uniform int fieldLightGridEnabled;
uniform vec3 fieldAmbientGlow;
vec3 fieldGlowAt( vec3 world, vec3 view ) {
	ivec2 cell = ivec2( floor( ( world.xz - fieldLightGridOrigin ) / ${GRID_CELL.toFixed(1)} ) );
	vec3 sum = vec3( 0.0 );
	if ( fieldLightGridEnabled == 0 || cell.x < 0 || cell.y < 0 || cell.x >= ${GRID_CELLS} || cell.y >= ${GRID_CELLS} ) return sum;
	for ( int slot = 0; slot < ${FIELD_LIGHTS_PER_CELL}; slot ++ ) {
		int index = int( texelFetch( fieldLightGrid, ivec2( cell.x * ${CELL_TEXELS} + slot / 4, cell.y ), 0 )[ slot % 4 ] * 255.0 + 0.5 );
		if ( index >= ${FIELD_LIGHT_LIMIT} ) break;
		vec4 light = fieldLightPositions[ index ];
		float ratio = min( 1.0, distance( light.xyz, view ) / max( light.w, 1e-3 ) );
		float falloff = 1.0 - ratio * ratio;
		sum += fieldLightColors[ index ] * falloff * falloff;
	}
	return sum;
}`;

export function setFieldAmbientGlow(color: Color): void {
  uniforms.fieldAmbientGlow.value.copy(color);
}

export function setFieldHd(on: boolean): void {
  uniforms.fieldHd.value = on ? 1 : 0;
}

export function setFieldMirrorMask(on: boolean): void {
  uniforms.fieldMirrorMask.value = on ? 1 : 0;
}

export interface FieldAtmosphere {
  readonly groundFog: number;
  readonly mistColor: Color;
  readonly wetness: number;
}

export function setFieldAtmosphere(atmosphere: FieldAtmosphere): void {
  uniforms.fieldGroundFog.value = atmosphere.groundFog;
  uniforms.fieldMistColor.value.copy(atmosphere.mistColor);
  uniforms.fieldWetness.value = atmosphere.wetness;
  if (atmosphere.wetness > 0) uniforms.fieldPuddleMap.value = puddleMap();
}

export function setFieldTime(time: number): void {
  uniforms.fieldTime.value = time;
}

export function setFieldSkyMask(texture: Texture, originX: number, originZ: number): void {
  uniforms.fieldSkyMask.value = texture;
  uniforms.fieldSkyOrigin.value.set(originX, originZ);
}

export const fieldLightFootprint = (light: FieldLight): number => light.reach;

const cellCandidates: { index: number; distance: number }[][] = Array.from({ length: GRID_CELLS * GRID_CELLS }, () => []);

export function buildFieldLightGrid(lights: readonly FieldLight[], centre: Vector3): void {
  const originX = Math.round(centre.x) - (GRID_CELLS * GRID_CELL) / 2;
  const originZ = Math.round(centre.z) - (GRID_CELLS * GRID_CELL) / 2;
  uniforms.fieldLightGridOrigin.value.set(originX, originZ);
  for (const cell of cellCandidates) cell.length = 0;
  const count = Math.min(lights.length, FIELD_LIGHT_LIMIT);
  for (let index = 0; index < count; index++) {
    const light = lights[index]!;
    const footprint = fieldLightFootprint(light);
    if (footprint <= 0) continue;
    const minX = Math.max(0, Math.floor((light.position.x - footprint - originX) / GRID_CELL));
    const maxX = Math.min(GRID_CELLS - 1, Math.floor((light.position.x + footprint - originX) / GRID_CELL));
    const minZ = Math.max(0, Math.floor((light.position.z - footprint - originZ) / GRID_CELL));
    const maxZ = Math.min(GRID_CELLS - 1, Math.floor((light.position.z + footprint - originZ) / GRID_CELL));
    for (let cellZ = minZ; cellZ <= maxZ; cellZ++) {
      for (let cellX = minX; cellX <= maxX; cellX++) {
        const nearestX = MathUtils.clamp(light.position.x, originX + cellX * GRID_CELL, originX + (cellX + 1) * GRID_CELL);
        const nearestZ = MathUtils.clamp(light.position.z, originZ + cellZ * GRID_CELL, originZ + (cellZ + 1) * GRID_CELL);
        const distance = Math.hypot(nearestX - light.position.x, nearestZ - light.position.z);
        if (distance > footprint) continue;
        cellCandidates[cellZ * GRID_CELLS + cellX]!.push({ index, distance });
      }
    }
  }
  gridData.fill(EMPTY_SLOT);
  cellCandidates.forEach((cell, cellIndex) => {
    if (cell.length === 0) return;
    if (cell.length > FIELD_LIGHTS_PER_CELL) cell.sort((a, b) => a.distance - b.distance);
    const base = cellIndex * FIELD_LIGHTS_PER_CELL;
    cell.slice(0, FIELD_LIGHTS_PER_CELL).forEach(({ index }, slot) => {
      gridData[base + slot] = index;
    });
  });
  gridTexture.needsUpdate = true;
}

export function fieldLightsAt(x: number, z: number): number[] {
  const { x: originX, y: originZ } = uniforms.fieldLightGridOrigin.value;
  const cellX = Math.floor((x - originX) / GRID_CELL);
  const cellZ = Math.floor((z - originZ) / GRID_CELL);
  if (cellX < 0 || cellZ < 0 || cellX >= GRID_CELLS || cellZ >= GRID_CELLS) return [];
  const base = (cellZ * GRID_CELLS + cellX) * FIELD_LIGHTS_PER_CELL;
  return [...gridData.subarray(base, base + FIELD_LIGHTS_PER_CELL)].filter((slot) => slot !== EMPTY_SLOT);
}

export function setFieldLights(lights: readonly FieldLight[], viewMatrix: Matrix4): void {
  const count = Math.min(lights.length, FIELD_LIGHT_LIMIT);
  const m = viewMatrix.elements;
  const positions = uniforms.fieldLightPositions.value;
  const colors = uniforms.fieldLightColors.value;
  for (let index = 0; index < count; index++) {
    const light = lights[index]!;
    const { x, y, z } = light.position;
    const at = index * 4;
    positions[at] = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
    positions[at + 1] = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
    positions[at + 2] = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
    positions[at + 3] = light.reach;
    const ink = index * 3;
    colors[ink] = light.color.r;
    colors[ink + 1] = light.color.g;
    colors[ink + 2] = light.color.b;
    lampVectors?.positions[index]!.fromArray(positions, at);
    lampVectors?.colors[index]!.fromArray(colors, ink);
  }
  uniforms.fieldLightGridEnabled.value = count > 0 ? 1 : 0;
}

export function clearFieldLights(): void {
  uniforms.fieldLightGridEnabled.value = 0;
}

const ALONG = 'vec3 fieldAlong = normalize( geometryViewDir - fieldLevel * dot( geometryViewDir, fieldLevel ) + vec3( 1e-4 ) );';

const LYING_WATER = `vec3 fieldLevel = normalize( mat3( viewMatrix ) * vFieldNormal );
${ALONG}
float fieldRimGlint = 0.0;
vec4 fieldSpan = vec4( dFdx( vFieldWorld.xz ), dFdy( vFieldWorld.xz ) );
float fieldPuddle = 0.0;
float fieldDamp = 0.0;
float fieldPoolDepth = 0.0;
vec3 fieldWetNormal = geometryNormal;
if ( fieldWetness > 0.0 && vFieldNormal.y > 0.9 && fieldGroundHere.x > 0.0 ) {
	vec2 fieldPooled = fieldPool( vFieldWorld.xz, fieldGroundHere.zw, fieldWetness, fieldSpan );
	float fieldLies = step( abs( vFieldWorld.y - fieldGroundHere.y ), ${PUDDLE_RISE.toFixed(2)} ) * smoothstep( ${LEVEL.from.toFixed(3)}, ${LEVEL.to.toFixed(3)}, vFieldNormal.y );
	float fieldBrink = max( ${BRINK.toFixed(3)}, fieldGrainSpan * 0.5 );
	fieldPuddle = smoothstep( - fieldBrink, fieldBrink, fieldPooled.x ) * fieldLies;
	fieldDamp = max( fieldPooled.y, fieldPuddle );
	fieldPoolDepth = smoothstep( 0.0, ${POOL_DEEP.toFixed(2)}, fieldPooled.x ) * fieldLies;
	fieldWetNormal = normalize( fieldLevel + fieldAlong * ( fieldNoise( vFieldWorld.xz * 9.0 ) - 0.5 ) * 0.2 * ( 1.0 - fieldPuddle ) );
	if ( fieldPuddle > 0.02 ) {
		fieldRimGlint = ( 1.0 - smoothstep( 0.0, max( ${RIM_GLINT.width.toFixed(3)}, fieldBrink * 2.0 ), abs( fieldPooled.x - ${(RIM_GLINT.width / 2).toFixed(3)} ) ) ) * fieldPuddle;
		vec2 fieldBank = fieldPoolSlope( vFieldWorld.xz );
		fieldRimGlint *= smoothstep( 0.1, 1.0, dot( normalize( fieldBank + vec2( 1e-4 ) ), normalize( cameraPosition.xz - vFieldWorld.xz + vec2( 1e-4 ) ) ) ) * smoothstep( 0.35, 0.7, fieldNoise( vFieldWorld.xz * 2.3 ) );
		vec2 fieldRings = fieldRainSlope( vFieldWorld.xz, min( fieldWetness, 1.0 ), fieldGrainSpan ) * mix( 0.45, 1.0, fieldPoolDepth );
		float fieldRim = fieldHd * ( 1.0 - smoothstep( 0.0, ${MENISCUS.reach.toFixed(3)}, abs( fieldPooled.x - ${MENISCUS.at.toFixed(3)} ) ) );
		if ( fieldRim > 0.0 ) fieldRings -= fieldBank * fieldRim * ${MENISCUS.tilt.toFixed(3)};
		fieldWetNormal = normalize( fieldWetNormal + mat3( viewMatrix ) * vec3( fieldRings.x, 0.0, fieldRings.y ) * fieldPuddle );
	}
}`;

const OPEN_WATER = `vec3 fieldLevel = geometryNormal;
${ALONG}
vec3 fieldWetNormal = normalize( geometryNormal + fieldAlong * ( fieldNoise( vFieldWorld.xz * 9.0 ) - 0.5 ) * mix( 0.16, 0.05, fieldHd ) );`;

const LYING_SHINE = `if ( fieldWetness > 0.0 && vFieldNormal.y > 0.9 ) {
	float fieldWet = fieldWetness * fieldGroundHere.x;
	float fieldSoak = fieldWet * ( ${WET_DARKEN.toFixed(3)} + ${DAMP_DARKEN.toFixed(3)} * fieldDamp + ${PUDDLE_DARKEN.toFixed(3)} * fieldPoolDepth );
	float fieldSettled = mix( 1.0, fieldShoulder( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ), min( fieldWet, 1.0 ) );
	reflectedLight.directDiffuse *= fieldSettled * ( 1.0 - min( fieldSoak, 0.8 ) );
	reflectedLight.indirectDiffuse *= fieldSettled * ( 1.0 - min( fieldSoak, 0.8 ) * ${SOAK_INDIRECT.toFixed(2)} );
	float fieldShown = fieldWet * mix( mix( ${DRY_STREAK.toFixed(3)}, ${DAMP_STREAK.toFixed(3)}, fieldDamp ), ${PUDDLE_STREAK.toFixed(3)}, fieldPuddle );
	reflectedLight.directDiffuse += min( fieldSheen, vec3( 6.0 ) ) * 0.035 * fieldWet * mix( 0.05 + 0.17 * fieldDamp, 1.0, fieldPuddle );
	reflectedLight.directDiffuse += min( fieldStreak, vec3( ${STREAK_LIMIT.toFixed(1)} ) ) * ${STREAK_WEIGHT.toFixed(3)} * fieldShown;
#ifdef USE_FOG
	float fieldFacing = 1.0 - clamp( dot( fieldWetNormal, geometryViewDir ), 0.0, 1.0 );
	float fieldFresnel = fieldWet * mix( pow( fieldFacing, 3.0 ) * ${HORIZON_SHEEN.toFixed(3)} * ( 0.3 + 0.7 * fieldDamp ), ${PUDDLE_SKY.least.toFixed(3)} + ${PUDDLE_SKY.most.toFixed(3)} * pow( fieldFacing, 2.5 ), fieldPuddle );
	vec3 fieldMirrored = reflect( normalize( vFieldWorld - cameraPosition ), normalize( vec3( 0.0, 1.0, 0.0 ) + ( fieldWetNormal * mat3( viewMatrix ) - vFieldNormal ) ) );
	float fieldCloud = 1.0 - ${(PUDDLE_SKY.cloud / 2).toFixed(2)} * fieldPuddle + ${PUDDLE_SKY.cloud.toFixed(2)} * fieldPuddle * fieldNoise( fieldMirrored.xz * 4.0 / max( fieldMirrored.y, 0.25 ) + vFieldWorld.xz * 0.12 );
	vec3 fieldOverhead = ( fogColor * mix( 1.0, ${PUDDLE_SKY.gain.toFixed(2)}, fieldPuddle ) + min( fieldScatter * ${PUDDLE_SKY.scatter.toFixed(3)}, vec3( 0.2 ) ) * fieldPuddle ) * fieldCloud;
	reflectedLight.directDiffuse += ( fieldOverhead - reflectedLight.directDiffuse - reflectedLight.indirectDiffuse ) * min( fieldFresnel, 0.9 );
	reflectedLight.directDiffuse += ( fogColor + min( fieldScatter * ${RIM_GLINT.scatter.toFixed(3)}, vec3( 0.7 ) ) ) * fieldRimGlint * fieldWet * ${RIM_GLINT.strength.toFixed(2)};
#endif
}`;

const WATER_LIES: Readonly<Record<FieldSurface, string>> = { ground: LYING_WATER, mirror: OPEN_WATER };
const PANE = { sharpness: 140, glint: 0.3, limit: 1.6, least: 0.01, most: 0.24, power: 4, scatter: 0.06, brightest: 0.4, sky: 1.5, sweep: 0.21, swing: 0.6, wide: 0.2, gap: 0.27, thin: 0.31, band: 0.06 } as const;
const GLOSS: Readonly<Record<FieldSurface, string>> = { ground: `fieldLobe += fieldPuddle * ${POOL_GLOSS.share.toFixed(3)} * exp( - ${POOL_GLOSS.across.toFixed(1)} * fieldAcrossOffset * fieldAcrossOffset - ${POOL_GLOSS.along.toFixed(1)} * fieldAlongOffset * fieldAlongOffset );`, mirror: '' };
const WET_SHINE: Readonly<Record<FieldSurface, string>> = { ground: LYING_SHINE, mirror: '' };

const PANE_GLINTS = `fieldPane += fieldIncident.color * pow( saturate( dot( geometryNormal, normalize( fieldIncident.direction + geometryViewDir ) ) ), ${PANE.sharpness.toFixed(1)} );`;

const PANE_SHINE = `float paneSheen = ${PANE.least.toFixed(3)} + ${PANE.most.toFixed(3)} * pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), ${PANE.power.toFixed(1)} );
vec3 paneSky = min( fieldScatter * ${PANE.scatter.toFixed(3)}, vec3( ${PANE.brightest.toFixed(2)} ) );
#ifdef USE_FOG
	paneSky += fogColor * ${PANE.sky.toFixed(2)};
#endif
float paneSweep = dot( vFieldWorld, vec3( ${PANE.sweep.toFixed(3)} ) ) + reflect( - geometryViewDir, geometryNormal ).y * ${PANE.swing.toFixed(2)};
float paneSoft = max( fwidth( paneSweep ), 0.02 );
float paneTurn = fract( paneSweep );
float paneBand = smoothstep( 0.0, paneSoft, paneTurn ) - smoothstep( ${PANE.wide.toFixed(2)}, ${PANE.wide.toFixed(2)} + paneSoft, paneTurn ) + smoothstep( ${PANE.gap.toFixed(2)}, ${PANE.gap.toFixed(2)} + paneSoft, paneTurn ) - smoothstep( ${PANE.thin.toFixed(2)}, ${PANE.thin.toFixed(2)} + paneSoft, paneTurn );
paneSheen = min( paneSheen + max( paneBand, 0.0 ) * ${PANE.band.toFixed(3)}, 0.9 );
float paneCover = 1.0 - ( 1.0 - diffuseColor.a ) * ( 1.0 - paneSheen );
float paneKept = diffuseColor.a * ( 1.0 - paneSheen ) / max( paneCover, 1e-3 );
reflectedLight.indirectDiffuse *= paneKept;
reflectedLight.directDiffuse = reflectedLight.directDiffuse * paneKept + ( paneSky * paneSheen + min( fieldPane, vec3( ${PANE.limit.toFixed(1)} ) ) * ${PANE.glint.toFixed(3)} ) / max( paneCover, 1e-3 );
diffuseColor.a = paneCover;`;

export function receiveFieldLights<T extends Material>(material: T, actorFill = 0, surface: FieldSurface = 'ground', pane = false): T {
  const wetGate = surface === 'ground' ? 'fieldWetness > 0.0 && vFieldNormal.y > 0.9' : 'false';
  const streakGate = surface === 'mirror' ? 'vFieldNormal.y > 0.9' : wetGate;
  const mirror = surface === 'mirror' ? `reflectedLight.directDiffuse += min( fieldStreak, vec3( ${STREAK_LIMIT.toFixed(1)} ) ) * ${MIRROR_STREAK_WEIGHT.toFixed(3)} * mix( 1.0, ${HD_STREAK_GAIN.toFixed(2)}, fieldHd );` : '';
  const fill = actorFill > 0 ? `reflectedLight.indirectDiffuse += diffuseColor.rgb * ${actorFill.toFixed(3)} * ( 0.4 + 0.6 * max( dot( geometryNormal, geometryViewDir ), 0.0 ) );
reflectedLight.directDiffuse += min( fieldScatter * ${RIM.scatter.toFixed(3)}, vec3( 0.6 ) ) * mix( vec3( 0.3 ), diffuseColor.rgb, ${RIM.tint.toFixed(2)} ) * pow( 1.0 - clamp( dot( geometryNormal, geometryViewDir ), 0.0, 1.0 ), ${RIM.power.toFixed(1)} );` : '';
  const detailed = surface === 'ground';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vFieldWorld;\nvarying vec3 vFieldNormal;\n${detailed ? HD_SURFACE_VERTEX_DECLARATIONS : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${FIELD_PLACEMENT}\n${detailed ? HD_SURFACE_VERTEX : ''}`);
    if (detailed) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>\n${HD_LAMBERT_DIRECT}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${hdSurfaceDetail(actorFill === 0)}`);
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', SHADOW_FADED)
      .replace(
        '#include <lights_pars_begin>',
        `#include <lights_pars_begin>
#define FIELD_LIGHT_LIMIT ${FIELD_LIGHT_LIMIT}
#define FIELD_GRID_CELL ${GRID_CELL.toFixed(1)}
#define FIELD_GRID_CELLS ${GRID_CELLS}
#define FIELD_CELL_TEXELS ${CELL_TEXELS}
#define FIELD_FOG_STEPS ${FOG_STEPS}
#define FIELD_FOG_CEILING ${FOG_CEILING.toFixed(2)}
#define FIELD_FOG_REACH ${FOG_REACH.toFixed(2)}
#define FIELD_FOG_THICKNESS ${FOG_THICKNESS.toFixed(3)}
#define FIELD_FOG_OPACITY ${FOG_OPACITY.toFixed(3)}
uniform vec4 fieldLightPositions[ FIELD_LIGHT_LIMIT ];
uniform vec3 fieldLightColors[ FIELD_LIGHT_LIMIT ];
uniform sampler2D fieldLightGrid;
uniform vec2 fieldLightGridOrigin;
uniform int fieldLightGridEnabled;
uniform float fieldGroundFog;
uniform vec3 fieldMistColor;
uniform float fieldTime;
uniform float fieldWetness;
uniform sampler2D fieldSkyMask;
uniform vec2 fieldSkyOrigin;
uniform float fieldHd;
uniform float fieldMirrorMask;
varying vec3 vFieldWorld;
varying vec3 vFieldNormal;
${BROKEN_PIXEL}
float fieldHash( vec2 p ) {
	return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
}
float fieldNoise( vec2 p ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	vec2 u = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( fieldHash( i ), fieldHash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( fieldHash( i + vec2( 0.0, 1.0 ) ), fieldHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}
float fieldHash3( vec3 p ) {
	p = fract( p * 0.1031 );
	p += dot( p, p.zyx + 31.32 );
	return fract( ( p.x + p.y ) * p.z );
}
float fieldNoise3( vec3 p ) {
	vec3 i = floor( p );
	vec3 f = fract( p );
	vec3 u = f * f * ( 3.0 - 2.0 * f );
	float a = mix( mix( fieldHash3( i ), fieldHash3( i + vec3( 1.0, 0.0, 0.0 ) ), u.x ), mix( fieldHash3( i + vec3( 0.0, 1.0, 0.0 ) ), fieldHash3( i + vec3( 1.0, 1.0, 0.0 ) ), u.x ), u.y );
	float b = mix( mix( fieldHash3( i + vec3( 0.0, 0.0, 1.0 ) ), fieldHash3( i + vec3( 1.0, 0.0, 1.0 ) ), u.x ), mix( fieldHash3( i + vec3( 0.0, 1.0, 1.0 ) ), fieldHash3( i + vec3( 1.0, 1.0, 1.0 ) ), u.x ), u.y );
	return mix( a, b, u.z );
}
${NOISE_VOLUME}
float fieldFogDensity( vec3 p, float detail ) {
	float t = fieldTime;
	vec3 q = p * vec3( ${FOG_SCALE_XZ.toFixed(3)}, ${FOG_SCALE_Y.toFixed(3)}, ${FOG_SCALE_XZ.toFixed(3)} );
	q.xz += vec2( sin( q.z * 1.3 + t * 0.21 ), cos( q.x * 1.1 + t * 0.17 ) ) * 0.45;
	q += vec3( ${FOG_WIND_X.toFixed(3)}, -0.05, ${FOG_WIND_Z.toFixed(3)} ) * t;
	float body = fieldCloud3( q );
	float curl = mix( 0.5, fieldCloud3( q * 2.7 + vec3( -0.31, 0.12, 0.23 ) * t ), detail );
	float billow = smoothstep( 0.4, 0.78, body * 0.68 + curl * 0.32 );
	return exp( - ${FOG_FALLOFF.toFixed(3)} * max( p.y, 0.0 ) ) * ( 0.04 + 1.6 * billow * billow );
}
float fieldShoulder( vec3 radiance ) {
	float peak = max( max( radiance.r, radiance.g ), radiance.b );
	if ( peak <= ${LIT_KNEE.toFixed(3)} ) return 1.0;
	float range = ${(LIT_CEILING - LIT_KNEE).toFixed(3)};
	return ( ${LIT_KNEE.toFixed(3)} + range * ( 1.0 - exp( - ( peak - ${LIT_KNEE.toFixed(3)} ) / range ) ) ) / peak;
}
${RAIN_RINGS}
${PUDDLE_FIELD}
vec4 fieldGround( vec2 xz ) {
	vec2 at = xz + 0.5 - fieldSkyOrigin;
	float rim = min( min( at.x, at.y ), ${SKY_MASK_TEXELS.toFixed(1)} - max( at.x, at.y ) );
	if ( rim <= 0.0 ) return vec4( 0.0, -1e4, 0.0, 0.0 );
	vec4 ground = texelFetch( fieldSkyMask, ivec2( at ), 0 );
	float holds = ground.b > ${((HOLD_LEVELS + LIQUID_HOLD) / 2 / 255).toFixed(4)} ? - 1.0 : ground.b * ${(255 / HOLD_LEVELS).toFixed(4)};
	return vec4( ground.r * smoothstep( 0.0, ${SKY_MASK_FADE.toFixed(1)}, rim ), ground.g * ${(255 * STEP_HEIGHT).toFixed(2)}, holds, ground.a );
}
${detailed ? HD_SURFACE_DECLARATIONS : ''}`,
      )
      .replace(
        '#include <lights_fragment_begin>',
        `#include <lights_fragment_begin>
vec3 fieldScatter = vec3( 0.0 );
vec3 fieldSheen = vec3( 0.0 );
vec3 fieldStreak = vec3( 0.0 );
${pane ? 'vec3 fieldPane = vec3( 0.0 );' : ''}
vec4 fieldGroundHere = fieldGround( vFieldWorld.xz );
float fieldGrainSpan = length( fwidth( vFieldWorld.xz ) );
${WATER_LIES[surface]}
vec3 fieldEyeRay = normalize( geometryPosition );
vec3 fieldStreakAcross = normalize( cross( fieldLevel, fieldEyeRay ) + vec3( 1e-5 ) );
vec3 fieldStreakAlong = cross( fieldEyeRay, fieldStreakAcross );
ivec2 fieldCell = ivec2( floor( ( vFieldWorld.xz - fieldLightGridOrigin ) / FIELD_GRID_CELL ) );
if ( fieldLightGridEnabled == 1 && fieldCell.x >= 0 && fieldCell.y >= 0 && fieldCell.x < FIELD_GRID_CELLS && fieldCell.y < FIELD_GRID_CELLS ) {
	bool fieldDone = false;
	for ( int fieldTexel = 0; fieldTexel < FIELD_CELL_TEXELS; fieldTexel ++ ) {
		if ( fieldDone ) break;
		vec4 fieldSlots = texelFetch( fieldLightGrid, ivec2( fieldCell.x * FIELD_CELL_TEXELS + fieldTexel, fieldCell.y ), 0 );
		for ( int fieldLane = 0; fieldLane < 4; fieldLane ++ ) {
			int fieldIndex = int( fieldSlots[ fieldLane ] * 255.0 + 0.5 );
			if ( fieldIndex >= FIELD_LIGHT_LIMIT ) {
				fieldDone = true;
				break;
			}
			vec4 fieldLight = fieldLightPositions[ fieldIndex ];
			vec3 fieldVector = fieldLight.xyz - geometryPosition;
			float fieldDistance = length( fieldVector );
			if ( fieldDistance >= fieldLight.w ) continue;
			IncidentLight fieldIncident;
			fieldIncident.direction = fieldVector / max( fieldDistance, 1e-4 );
			float fieldRatio = fieldDistance / fieldLight.w;
			float fieldFalloff = 1.0 - fieldRatio * fieldRatio;
			fieldIncident.color = fieldLightColors[ fieldIndex ] * ( fieldFalloff * fieldFalloff );
			fieldIncident.visible = true;
			fieldScatter += fieldIncident.color;
			${pane ? PANE_GLINTS : ''}
			if ( ${wetGate} ) fieldSheen += fieldIncident.color * pow( max( dot( fieldWetNormal, normalize( fieldIncident.direction + geometryViewDir ) ), 0.0 ), 36.0 );
			float fieldHeight = dot( fieldVector, fieldWetNormal );
			if ( ${streakGate} && fieldHeight > 0.0 ) {
				vec3 fieldMirror = normalize( fieldLight.xyz - 2.0 * fieldHeight * fieldWetNormal ) - fieldEyeRay;
				float fieldAcrossOffset = dot( fieldMirror, fieldStreakAcross );
				float fieldAlongOffset = dot( fieldMirror, fieldStreakAlong );
				float fieldLobe = exp( - ${STREAK_ACROSS.toFixed(1)} * fieldAcrossOffset * fieldAcrossOffset - ${STREAK_ALONG.toFixed(1)} * fieldAlongOffset * fieldAlongOffset );
				${GLOSS[surface]}
				fieldStreak += fieldLightColors[ fieldIndex ] * ( 1.0 - fieldRatio ) * fieldLobe;
			}
			RE_Direct( fieldIncident, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		}
	}
}`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= 1.0 + ${FACING_SHADE.toFixed(2)} * dot( vFieldNormal, vec3( ${KEY_FACING.x.toFixed(3)}, 0.0, ${KEY_FACING.y.toFixed(3)} ) );
${fill}
${WET_SHINE[surface]}
${mirror}
${detailed ? HD_SURFACE_SHINE : ''}
float litScale = fieldShoulder( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse );
reflectedLight.directDiffuse *= litScale;
reflectedLight.indirectDiffuse *= litScale;
${pane ? PANE_SHINE : ''}`,
      )
      .replace(
        '#include <fog_fragment>',
        `float fieldMist = 0.0;
if ( fieldGroundFog > 0.0 && vFieldWorld.y < FIELD_FOG_CEILING ) {
	vec3 fogToEye = cameraPosition - vFieldWorld;
	float fogEyeDistance = length( fogToEye );
	vec3 fogEye = fogToEye / max( fogEyeDistance, 1e-4 );
	float fogSpan = min( min( fogEyeDistance, FIELD_FOG_REACH ), fogEye.y > 1e-3 ? ( FIELD_FOG_CEILING - vFieldWorld.y ) / fogEye.y : FIELD_FOG_REACH );
	float fogStep = fogSpan / float( FIELD_FOG_STEPS );
	float fogJitter = 0.5 + ${FOG_JITTER.toFixed(2)} * ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 );
	float fogDetail = 1.0 - smoothstep( ${FOG_DETAIL.until.toFixed(2)}, ${FOG_DETAIL.gone.toFixed(2)}, fogStep );
	float fogDepth = 0.0;
	for ( int fogIndex = 0; fogIndex < FIELD_FOG_STEPS; fogIndex ++ ) {
		fogDepth += fieldFogDensity( vFieldWorld + fogEye * fogStep * ( float( fogIndex ) + fogJitter ), fogDetail );
	}
	float fieldLow = ( 1.0 - exp( - fogDepth * fogStep * fieldGroundFog * FIELD_FOG_THICKNESS ) ) * FIELD_FOG_OPACITY;
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fieldMistColor + fieldScatter * ${MIST_SCATTER.toFixed(3)}, fieldLow );
	fieldMist = fieldLow;
}
#include <fog_fragment>
${detailed ? hdSurfaceMask(actorFill > 0) : ''}
${UNBROKEN_FRAGMENT}`,
      );
    receiveAir(shader);
  };
  describe(material, { kind: 'field', actorFill, surface, ...(pane ? { pane } : {}) });
  material.customProgramCacheKey = () => `field-light-point-${FIELD_LIGHT_LIMIT}-${GRID_CELLS}-lit-${LIT_KNEE}-${LIT_CEILING}-atmosphere-${SKY_MASK_TEXELS}-facing-${FACING_SHADE}-${KEY_FACING.x.toFixed(3)}-${KEY_FACING.y.toFixed(3)}-actor-${actorFill}-volfog${FOG_STEPS}-${FOG_CEILING}-${FOG_THICKNESS}-${FOG_FALLOFF}-${FOG_JITTER}-puddles-${surface}-streak-${STREAK_ACROSS}-${STREAK_ALONG}-${STREAK_WEIGHT}-air-scatter-${MIST_SCATTER}-hd-sound-rings-rim-masked-level${pane ? '-pane' : ''}`;
  return material;
}

export {
  BRINK, CELL_TEXELS, DAMP_DARKEN, DAMP_STREAK, DRY_STREAK, FACING_SHADE, FOG_CEILING, FOG_DETAIL, FOG_FALLOFF, FOG_JITTER, FOG_OPACITY, FOG_REACH, FOG_SCALE_XZ, FOG_SCALE_Y, FOG_STEPS, FOG_THICKNESS, FOG_WIND_X, FOG_WIND_Z,
  GRID_CELL, GRID_CELLS, HD_STREAK_GAIN, HORIZON_SHEEN, KEY_FACING, LEVEL, LIT_CEILING, LIT_KNEE, MENISCUS, MIRROR_STREAK_WEIGHT, MIST_SCATTER, PANE, POOL_DEEP, POOL_GLOSS, PUDDLE_DARKEN, PUDDLE_RISE, PUDDLE_SKY, PUDDLE_STREAK, RIM, RIM_GLINT,
  SHADOW_RIM, SKY_MASK_FADE, SKY_MASK_TEXELS, SOAK_INDIRECT, STREAK_ACROSS, STREAK_ALONG, STREAK_LIMIT, STREAK_WEIGHT, UNBROKEN_SHADE, WET_DARKEN,
};

export const fieldLightFade = (distance: number, edge: number): number => 1 - MathUtils.smoothstep(distance, edge * 0.8, edge);
