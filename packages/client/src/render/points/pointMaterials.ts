import { BackSide, DataTexture, MeshDepthMaterial, MeshLambertMaterial, NearestFilter, RedFormat, RGBADepthPacking, RGIntegerFormat, UnsignedByteType, UnsignedIntType, Vector4, type IUniform, type Material, type MeshBasicMaterial } from 'three';
import { receiveFieldLights } from '../voxel/fieldLights.ts';
import { emissiveVoxelMaterial } from '../voxel/voxelMaterials.ts';
import { AMBIENT_OCCLUSION, EDGE_LIFT, SURVEY_FACES } from '../voxel/voxelMesher.ts';
import { TILE_RESOLUTION, ZONE_MESH_ORIGIN } from '../world/worldScale.ts';
import { BRICK_LEVELS, BRICK_SIZE, FLAG_CAST, FLAG_FADE, INNER_FLAG_SHIFT, INNER_KIND_SHIFT, INNER_POINTER_SHIFT, LEAF_FACE_SHIFT, LEAF_FLAG_SHIFT, LEAF_KIND_SHIFT, NODE_ROW } from './pointBricks.ts';

export const KIND_SOLID = 1;
export const KIND_EMISSIVE = 2;
export const KIND_GLASS = 4;
const ALL_KINDS = KIND_SOLID | KIND_EMISSIVE | KIND_GLASS;

export const FADE_HIDES = 0;
export const FADE_ONLY = 1;
export const FADE_IGNORED = 2;

const SEARCH_STEPS = 256;
const LOD_FLOOR = 2;
const NUDGE = 1 / 1024;
const ORTHO_BACKOFF = 32;
const EDGE = NUDGE * 1.5;

export interface PointPass {
  readonly kinds: number;
  readonly fade: number;
  readonly cast: boolean;
  readonly lit: boolean;
}

export const pointSpread: IUniform<number> = { value: 0 };

export function setPointSpread(fovDegrees: number, viewportHeight: number): void {
  pointSpread.value = (2 * Math.tan((fovDegrees * Math.PI) / 360)) / Math.max(1, viewportHeight);
}

const glslList = (values: readonly number[], format: (value: number) => string): string => values.map(format).join(', ');
const PROBES = SURVEY_FACES.flatMap((face) => face.probes);
const CORNERS = SURVEY_FACES.flatMap((face) => face.corners.map(([u, v]) => `vec2( ${u.toFixed(1)}, ${v.toFixed(1)} )`));

const VERTEX_PARS = `
attribute vec4 pointBrick;
attribute vec3 pointBoxMin;
attribute vec3 pointBoxMax;
flat varying vec4 vPointBrick;
flat varying vec3 vPointBoxMin;
flat varying vec3 vPointBoxMax;
varying vec3 vPointWorld;`;

const VERTEX_MAIN = `
vPointBrick = pointBrick;
vPointBoxMin = pointBoxMin;
vPointBoxMax = pointBoxMax;
vPointWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;`;

function fragmentPars(pass: PointPass): string {
  return `
#define POINT_KINDS ${pass.kinds}u
#define POINT_FADE ${pass.fade}
#define POINT_CAST ${pass.cast ? 1 : 0}
${pass.lit ? '#define POINT_LIT' : ''}
#define POINT_LEVELS ${BRICK_LEVELS}
#define POINT_SIZE ${BRICK_SIZE.toFixed(1)}
#define POINT_STEPS ${SEARCH_STEPS}
#define POINT_LOD_FLOOR ${LOD_FLOOR}
#define POINT_NUDGE ${NUDGE.toFixed(6)}
#define POINT_EDGE ${EDGE.toFixed(6)}
#define POINT_ROW_MASK ${NODE_ROW - 1}u
#define POINT_ROW_SHIFT ${Math.log2(NODE_ROW)}u
#define POINT_VOXELS ${TILE_RESOLUTION.toFixed(1)}
uniform usampler2D pointNodes;
uniform sampler2D pointFade;
uniform vec4 pointFadeArea;
uniform float pointSpread;
uniform mat4 projectionMatrix;
#if defined( POINT_LIT ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
#endif
flat varying vec4 vPointBrick;
flat varying vec3 vPointBoxMin;
flat varying vec3 vPointBoxMax;
varying vec3 vPointWorld;
const vec3 POINT_ORIGIN = vec3( ${glslList(ZONE_MESH_ORIGIN, (value) => value.toFixed(4))} );
const int POINT_PROBES[ ${PROBES.length} ] = int[ ${PROBES.length} ]( ${PROBES.join(', ')} );
const vec2 POINT_CORNERS[ ${CORNERS.length} ] = vec2[ ${CORNERS.length} ]( ${CORNERS.join(', ')} );
const float POINT_AO[ 4 ] = float[ 4 ]( ${glslList(AMBIENT_OCCLUSION, (value) => value.toFixed(4))} );
struct PointHit {
	vec3 world;
	vec3 normal;
	vec3 color;
};
uvec2 pointNode( uint index ) {
	return texelFetch( pointNodes, ivec2( int( index & POINT_ROW_MASK ), int( index >> POINT_ROW_SHIFT ) ), 0 ).xy;
}
uint pointCount( uint bits ) {
	bits = bits - ( ( bits >> 1u ) & 0x55u );
	bits = ( bits & 0x33u ) + ( ( bits >> 2u ) & 0x33u );
	return ( bits + ( bits >> 4u ) ) & 0x0fu;
}
float pointLinear( uint channel ) {
	float c = float( channel ) / 255.0;
	return c < 0.04045 ? c * 0.0773993808 : pow( c * 0.9478672986 + 0.0521327014, 2.4 );
}
vec3 pointColour( uint word ) {
	return vec3( pointLinear( ( word >> 16u ) & 255u ), pointLinear( ( word >> 8u ) & 255u ), pointLinear( word & 255u ) );
}
bool pointFaded( vec3 cell ) {
	vec2 tile = floor( cell.xz / POINT_VOXELS ) - pointFadeArea.xy;
	if ( tile.x < 0.0 || tile.y < 0.0 || tile.x >= pointFadeArea.z || tile.y >= pointFadeArea.w ) return false;
	return texelFetch( pointFade, ivec2( tile ), 0 ).r > 0.5;
}
uint pointEntry( vec3 cellMin, vec3 origin, vec3 dir, vec3 inv, vec3 heading ) {
	vec3 enter = ( cellMin + 1.0 - heading - origin ) * inv;
	float first = max( max( enter.x, enter.y ), enter.z );
	if ( first < 0.0 ) return 0u;
	uint entry = 0u;
	for ( int axis = 0; axis < 3; axis ++ ) {
		if ( enter[ axis ] >= first - POINT_EDGE ) entry |= 1u << uint( axis * 2 + ( dir[ axis ] > 0.0 ? 1 : 0 ) );
	}
	return entry;
}
bool pointLeaf( uvec2 leaf, vec3 cell, uint entry ) {
	uint kind = ( leaf.x >> ${LEAF_KIND_SHIFT}u ) & 3u;
	if ( kind == 0u || ( POINT_KINDS & ( 1u << ( kind - 1u ) ) ) == 0u ) return false;
	uint flags = leaf.y >> ${LEAF_FLAG_SHIFT}u;
#if POINT_CAST == 1
	if ( ( flags & ${FLAG_CAST}u ) == 0u ) return false;
#else
	if ( entry == 0u ) return false;
	if ( ( flags & ${FLAG_FADE}u ) != 0u && ( ( leaf.x >> ${LEAF_FACE_SHIFT}u ) & entry ) == 0u ) return false;
#endif
#if POINT_FADE == ${FADE_HIDES}
	if ( ( flags & ${FLAG_FADE}u ) != 0u && pointFaded( cell ) ) return false;
#elif POINT_FADE == ${FADE_ONLY}
	if ( ( flags & ${FLAG_FADE}u ) == 0u || ! pointFaded( cell ) ) return false;
#endif
	return true;
}
bool pointInner( uvec2 node ) {
	if ( ( ( node.x >> ${INNER_KIND_SHIFT}u ) & 7u & POINT_KINDS ) == 0u ) return false;
#if POINT_CAST == 1
	if ( ( ( node.x >> ${INNER_FLAG_SHIFT}u ) & ${FLAG_CAST}u ) == 0u ) return false;
#endif
#if POINT_FADE == ${FADE_ONLY}
	if ( ( ( node.x >> ${INNER_FLAG_SHIFT}u ) & ${FLAG_FADE}u ) == 0u ) return false;
#endif
	return true;
}
vec3 pointBary( vec2 p, vec2 a, vec2 b, vec2 c ) {
	vec2 v0 = b - a;
	vec2 v1 = c - a;
	vec2 v2 = p - a;
	float d = v0.x * v1.y - v1.x * v0.y;
	float v = ( v2.x * v1.y - v1.x * v2.y ) / d;
	float w = ( v0.x * v2.y - v2.x * v0.y ) / d;
	return vec3( 1.0 - v - w, v, w );
}
float pointShade( int face, uint occluders, vec2 uv ) {
	float shade[ 4 ];
	int occlusion[ 4 ];
	for ( int corner = 0; corner < 4; corner ++ ) {
		int at = ( face * 4 + corner ) * 5;
		uint edgeU = ( occluders >> uint( POINT_PROBES[ at ] ) ) & 1u;
		uint edgeV = ( occluders >> uint( POINT_PROBES[ at + 1 ] ) ) & 1u;
		uint sideU = ( occluders >> uint( POINT_PROBES[ at + 2 ] ) ) & 1u;
		uint sideV = ( occluders >> uint( POINT_PROBES[ at + 3 ] ) ) & 1u;
		uint diagonal = ( occluders >> uint( POINT_PROBES[ at + 4 ] ) ) & 1u;
		int level = ( sideU & sideV ) == 1u ? 0 : 3 - int( sideU + sideV + diagonal );
		occlusion[ corner ] = level;
		shade[ corner ] = POINT_AO[ level ] * ( ( edgeU & edgeV ) == 1u ? 1.0 : ${EDGE_LIFT.toFixed(4)} );
	}
	bool flip = occlusion[ 0 ] + occlusion[ 2 ] < occlusion[ 1 ] + occlusion[ 3 ];
	int a = flip ? 1 : 0;
	int b = flip ? 2 : 1;
	int c = flip ? 3 : 2;
	int d = flip ? 0 : 3;
	vec2 pa = POINT_CORNERS[ face * 4 + a ];
	vec2 pb = POINT_CORNERS[ face * 4 + b ];
	vec2 pc = POINT_CORNERS[ face * 4 + c ];
	vec2 pd = POINT_CORNERS[ face * 4 + d ];
	vec3 w = pointBary( uv, pa, pb, pc );
	if ( min( w.x, min( w.y, w.z ) ) >= -1e-4 ) return dot( w, vec3( shade[ a ], shade[ b ], shade[ c ] ) );
	w = pointBary( uv, pa, pc, pd );
	return dot( w, vec3( shade[ a ], shade[ c ], shade[ d ] ) );
}
bool pointCast( out PointHit hit ) {
	hit.world = vec3( 0.0 );
	hit.normal = vec3( 0.0, 1.0, 0.0 );
	hit.color = vec3( 0.0 );
	vec3 brick = vPointBrick.yzw;
	uint root = uint( vPointBrick.x + 0.5 );
	if ( ! pointInner( pointNode( root ) ) ) return false;
	bool ortho = projectionMatrix[ 3 ][ 3 ] == 1.0;
	vec3 worldDir = ortho ? - vec3( viewMatrix[ 0 ][ 2 ], viewMatrix[ 1 ][ 2 ], viewMatrix[ 2 ][ 2 ] ) : normalize( vPointWorld - cameraPosition );
	vec3 start = ortho ? vPointWorld - worldDir * ${ORTHO_BACKOFF.toFixed(1)} : cameraPosition;
	vec3 origin = ( start - POINT_ORIGIN ) * POINT_VOXELS - brick;
	vec3 dir = vec3(
		abs( worldDir.x ) < 1e-6 ? ( worldDir.x < 0.0 ? -1e-6 : 1e-6 ) : worldDir.x,
		abs( worldDir.y ) < 1e-6 ? ( worldDir.y < 0.0 ? -1e-6 : 1e-6 ) : worldDir.y,
		abs( worldDir.z ) < 1e-6 ? ( worldDir.z < 0.0 ? -1e-6 : 1e-6 ) : worldDir.z );
	vec3 inv = 1.0 / dir;
	vec3 heading = step( 0.0, dir );
	vec3 boxMin = vPointBoxMin - brick;
	vec3 boxMax = vPointBoxMax - brick;
	vec3 lo = ( boxMin - origin ) * inv;
	vec3 hi = ( boxMax - origin ) * inv;
	vec3 tNear = min( lo, hi );
	vec3 tFar = max( lo, hi );
	float t = max( max( tNear.x, tNear.y ), tNear.z );
	float leave = min( min( tFar.x, tFar.y ), tFar.z );
	int axis = t == tNear.x ? 0 : t == tNear.y ? 1 : 2;
	bool inside = t <= 0.0;
	if ( inside ) {
		t = 0.0;
		vec3 reach = abs( dir );
		axis = reach.x >= reach.y && reach.x >= reach.z ? 0 : reach.y >= reach.z ? 1 : 2;
	}
	if ( t >= leave ) return false;
	vec3 p = origin + dir * ( t + POINT_NUDGE );
	if ( ! inside ) p[ axis ] = ( dir[ axis ] > 0.0 ? boxMin[ axis ] + POINT_NUDGE : boxMax[ axis ] - POINT_NUDGE );
	p = clamp( p, boxMin, boxMax - POINT_NUDGE );
	float spread = ortho ? 0.0 : pointSpread;
	uint stack[ POINT_LEVELS + 1 ];
	stack[ 0 ] = root;
	int depth = 0;
	float size = POINT_SIZE;
	vec3 cellMin = vec3( 0.0 );
	for ( int searched = 0; searched < POINT_STEPS; searched ++ ) {
		uvec2 node = pointNode( stack[ depth ] );
		vec3 emptyMin = cellMin;
		float emptySize = size;
		for ( int level = 0; level <= POINT_LEVELS; level ++ ) {
			bool leaf = depth == POINT_LEVELS;
			if ( leaf || ( depth >= POINT_LOD_FLOOR && size < t * spread ) ) {
				vec3 hitLocal = origin + dir * t;
#if POINT_CAST != 1
				if ( leaf ) {
					uint shown = pointEntry( cellMin, origin, dir, inv, heading ) & ( node.x >> ${LEAF_FACE_SHIFT}u );
					if ( shown != 0u && ( shown & ( 3u << uint( axis * 2 ) ) ) == 0u ) axis = ( shown & 3u ) != 0u ? 0 : ( shown & 12u ) != 0u ? 1 : 2;
				}
#endif
				int face = axis * 2 + ( dir[ axis ] > 0.0 ? 1 : 0 );
				hit.normal = vec3( 0.0 );
				hit.normal[ axis ] = dir[ axis ] > 0.0 ? -1.0 : 1.0;
				if ( leaf ) {
					vec3 within = clamp( hitLocal - cellMin, 0.0, 1.0 );
					int uAxis = axis == 2 ? 0 : axis + 1;
					int vAxis = axis == 0 ? 2 : axis - 1;
					uint kind = ( node.x >> ${LEAF_KIND_SHIFT}u ) & 3u;
					float shade = kind == 2u ? 1.0 : pointShade( face, node.y, vec2( within[ uAxis ], within[ vAxis ] ) );
					hit.color = pointColour( node.x ) * shade;
				} else {
					hit.color = pointColour( node.y );
				}
#if POINT_CAST == 1
				vec3 outs = ( cellMin + heading * size - origin ) * inv;
				hitLocal = origin + dir * min( min( outs.x, outs.y ), outs.z );
#endif
				hit.world = ( hitLocal + brick ) / POINT_VOXELS + POINT_ORIGIN;
				return true;
			}
			float halfSize = size * 0.5;
			vec3 side = step( cellMin + halfSize, p );
			uint octant = uint( side.x ) | ( uint( side.y ) << 1u ) | ( uint( side.z ) << 2u );
			vec3 childMin = cellMin + side * halfSize;
			uint mask = node.x & 255u;
			emptyMin = childMin;
			emptySize = halfSize;
			if ( ( mask & ( 1u << octant ) ) == 0u ) break;
			uint childIndex = root + ( node.x >> ${INNER_POINTER_SHIFT}u ) + pointCount( mask & ( ( 1u << octant ) - 1u ) );
			uvec2 child = pointNode( childIndex );
			if ( depth + 1 == POINT_LEVELS ) {
				if ( ! pointLeaf( child, brick + childMin, pointEntry( childMin, origin, dir, inv, heading ) ) ) break;
			} else if ( ! pointInner( child ) ) {
				break;
			}
			depth ++;
			stack[ depth ] = childIndex;
			size = halfSize;
			cellMin = childMin;
			node = child;
		}
		vec3 across = ( emptyMin + heading * emptySize - origin ) * inv;
		float next = min( min( across.x, across.y ), across.z );
		axis = across.x == next ? 0 : across.y == next ? 1 : 2;
		t = max( t, next );
		if ( t >= leave ) return false;
		p = origin + dir * ( t + POINT_NUDGE );
		p[ axis ] = dir[ axis ] > 0.0 ? emptyMin[ axis ] + emptySize + POINT_NUDGE : emptyMin[ axis ] - POINT_NUDGE;
		if ( p[ axis ] < boxMin[ axis ] || p[ axis ] >= boxMax[ axis ] ) return false;
		p = clamp( p, boxMin, boxMax - POINT_NUDGE );
		for ( int up = 0; up < POINT_LEVELS; up ++ ) {
			if ( depth == 0 || ( all( greaterThanEqual( p, cellMin ) ) && all( lessThan( p, cellMin + size ) ) ) ) break;
			depth --;
			size *= 2.0;
			cellMin = floor( cellMin / size ) * size;
		}
	}
	return false;
}
`;
}

const FRAGMENT_MAIN = `
	PointHit pointHit;
	if ( ! pointCast( pointHit ) ) discard;
	vec3 pointWorld = pointHit.world;
	vec3 pointNormal = pointHit.normal;
	vec3 pointColor = pointHit.color;
	vec4 pointView = viewMatrix * vec4( pointWorld, 1.0 );
	vec4 pointClip = projectionMatrix * pointView;
	gl_FragDepth = clamp( 0.5 * pointClip.z / pointClip.w + 0.5, 0.0, 1.0 );
	vec3 pointViewPosition = - pointView.xyz;
	vec3 pointViewNormal = normalize( ( viewMatrix * vec4( pointNormal, 0.0 ) ).xyz );
	float pointFogDepth = - pointView.z;
	vec2 pointDepthZW = pointClip.zw;
#if defined( POINT_LIT ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	vec4 pointShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
	for ( int pointShadow = 0; pointShadow < NUM_DIR_LIGHT_SHADOWS; pointShadow ++ ) {
		pointShadowCoord[ pointShadow ] = directionalShadowMatrix[ pointShadow ] * vec4( pointWorld + pointNormal * directionalLightShadows[ pointShadow ].shadowNormalBias, 1.0 );
	}
#define vDirectionalShadowCoord pointShadowCoord
#endif
#define vViewPosition pointViewPosition
#define vFieldWorld pointWorld
#define vFieldNormal pointNormal
#define vFogDepth pointFogDepth
#define vHighPrecisionZW pointDepthZW
`;

export interface PointUniforms {
  readonly pointNodes: IUniform<DataTexture>;
  readonly pointFade: IUniform<DataTexture>;
  readonly pointFadeArea: IUniform<Vector4>;
}

export function castPoints<T extends Material>(material: T, pass: PointPass, uniforms: PointUniforms): T {
  const previous = material.onBeforeCompile.bind(material);
  const previousKey = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    Object.assign(shader.uniforms, uniforms, { pointSpread });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>${VERTEX_PARS}`).replace('#include <project_vertex>', `#include <project_vertex>${VERTEX_MAIN}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${fragmentPars(pass)}`)
      .replace('void main() {', `void main() {${FRAGMENT_MAIN}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= pointColor;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n\tnormal = pointViewNormal;');
  };
  material.customProgramCacheKey = () => `${previousKey}|points-${pass.kinds}-${pass.fade}-${pass.cast}-${pass.lit}-${SEARCH_STEPS}-${LOD_FLOOR}`;
  material.side = BackSide;
  material.shadowSide = BackSide;
  return material;
}

export interface PointMaterials {
  readonly solid: MeshLambertMaterial;
  readonly emissive: MeshBasicMaterial;
  readonly glass: MeshLambertMaterial;
  readonly faded: MeshLambertMaterial;
  readonly fadedAll: MeshLambertMaterial;
  readonly depth: MeshDepthMaterial;
  readonly uniforms: PointUniforms;
  dispose(): void;
}

export function nodeTexture(data: Uint32Array<ArrayBuffer>, rows: number): DataTexture {
  const texture = new DataTexture(data, NODE_ROW, rows, RGIntegerFormat, UnsignedIntType);
  texture.internalFormat = 'RG32UI';
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.flipY = false;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

export function fadeTexture(width: number, height: number): DataTexture {
  const texture = new DataTexture(new Uint8Array(Math.max(1, width * height)), Math.max(1, width), Math.max(1, height), RedFormat, UnsignedByteType);
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

const lambert = (transparent: boolean, opacity: number): MeshLambertMaterial =>
  receiveFieldLights(transparent ? new MeshLambertMaterial({ transparent: true, opacity, depthWrite: false }) : new MeshLambertMaterial());

export function createPointMaterials(uniforms: PointUniforms): PointMaterials {
  const solid = castPoints(lambert(false, 1), { kinds: KIND_SOLID, fade: FADE_HIDES, cast: false, lit: true }, uniforms);
  const emissive = castPoints(emissiveVoxelMaterial({ vertexColors: false }), { kinds: KIND_EMISSIVE, fade: FADE_HIDES, cast: false, lit: false }, uniforms);
  const glass = castPoints(lambert(true, 0.32), { kinds: KIND_GLASS, fade: FADE_HIDES, cast: false, lit: true }, uniforms);
  const faded = castPoints(lambert(true, 0.16), { kinds: ALL_KINDS, fade: FADE_ONLY, cast: false, lit: true }, uniforms);
  const fadedAll = castPoints(lambert(true, 0.16), { kinds: ALL_KINDS, fade: FADE_IGNORED, cast: false, lit: true }, uniforms);
  const depth = castPoints(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), { kinds: KIND_SOLID, fade: FADE_HIDES, cast: true, lit: false }, uniforms);
  const all = [solid, emissive, glass, faded, fadedAll, depth];
  return { solid, emissive, glass, faded, fadedAll, depth, uniforms, dispose: () => all.forEach((material) => material.dispose()) };
}

export const pointUniformsOf = (nodes: DataTexture, fade: DataTexture, area: Vector4): PointUniforms => ({ pointNodes: { value: nodes }, pointFade: { value: fade }, pointFadeArea: { value: area } });
