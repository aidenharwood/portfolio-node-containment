import { isBuildingWall, WALL_MATERIALS, type TileKindId, type WallMaterialId } from '@containment/shared';
import { Color } from 'three';
import { darken, noise3 } from '../voxel/palette.ts';
import { DARK_WINDOWS, inRibbon, isWindowed, litWindowGlow, NEON_RUN, NEON_SHARE, RIBBON, rooflineNeonGlow, SIDE_SALT, STOREY_SALT, type Side } from '../world/wallFaces.ts';
import type { OwnedLayout } from '../world/ownedLayout.ts';
import { towerBlockAt } from '../world/towerMassing.ts';
import { ROOFLINE_GLOWS, TOWER_FACE, TOWER_GLOWS, TOWER_SIGNS, WALL_FACE, WALL_PALETTE, WINDOW_GLOWS } from '../world/wallPalette.ts';
import { FLOOR_LAYERS, STEP_VOXELS, TILE_RESOLUTION } from '../world/worldScale.ts';

const R = TILE_RESOLUTION;
export const FACADE_STOREY = 8;
export const FACADE_GROUND_FLOOR = 12;
export const FACADE_PANE = 4;
export const FACADE_MASSING_RISE = 2 * STEP_VOXELS;
export const BUILT_CROWN = 7;
const BLOCK_TILES = 24;
const DARK_STOREYS = 0.16;
const LIT_FADE = 0.05;
const FAR_CROWN_DROP = 2;

export { TOWER_FACE, TOWER_SIGNS };

export interface FacadeVoxel {
  readonly color: number;
  readonly emissive: boolean;
}

const VOXELS = new Map<number, FacadeVoxel>();
const DIMMED = new Map<number, number>();

function voxelOf(color: number, emissive: boolean): FacadeVoxel {
  const key = emissive ? -1 - color : color;
  const known = VOXELS.get(key);
  if (known) return known;
  const voxel = { color, emissive };
  VOXELS.set(key, voxel);
  return voxel;
}

function dim(color: number, amount: number): number {
  const key = color * 100 + Math.round(amount * 100);
  const known = DIMMED.get(key);
  if (known !== undefined) return known;
  const dimmed = darken(color, amount);
  DIMMED.set(key, dimmed);
  return dimmed;
}

const solid = (color: number): FacadeVoxel => voxelOf(color, false);
const glowing = (color: number): FacadeVoxel => voxelOf(color, true);
const wrap = (value: number, size: number): number => ((value % size) + size) % size;
const pick = <T>(list: readonly T[], value: number): T => list[Math.floor(value * list.length)] ?? (list[0] as T);

export const facadeStyleOf = (kind: TileKindId): number => (isBuildingWall(kind) ? WALL_MATERIALS.indexOf(kind) + 1 : 0);
export const materialOfStyle = (style: number): WallMaterialId | null => WALL_MATERIALS[style - 1] ?? null;
export const towerBlock = (tx: number, ty: number): number => (Math.floor(tx / BLOCK_TILES) * 31 + Math.floor(ty / BLOCK_TILES) * 17) % 997;

export function towerShare(storey: number, block: number, salt: number): number {
  if (noise3(storey, block, salt, 731) < DARK_STOREYS) return 0;
  return (0.15 + 0.6 * noise3(storey, block, salt, 733)) / (1 + LIT_FADE * Math.max(0, -storey));
}

export function towerFacade(material: WallMaterialId, side: Side, along: number, vy: number, street: number, top: number, block: number): FacadeVoxel {
  const salt = SIDE_SALT[side];
  const above = vy - street - FLOOR_LAYERS;
  if (above < 2) return solid(TOWER_FACE.plinth);
  if (above < FACADE_GROUND_FLOOR) {
    const bay = Math.floor(along / R);
    if (above >= FACADE_GROUND_FLOOR - 2) return noise3(bay, block, salt, 719) < 0.68 ? glowing(pick(TOWER_SIGNS, noise3(Math.floor(bay / 3), block, salt, 721))) : solid(TOWER_FACE.fascia);
    if (wrap(along, R) === 0) return solid(TOWER_FACE.mullion);
    if (above === 2) return solid(TOWER_FACE.sill);
    if (noise3(bay, block, salt, 727) < 0.5) return solid(TOWER_FACE.shop);
    const glow = pick(TOWER_GLOWS, noise3(bay, block, salt, 729));
    return glowing(above === FACADE_GROUND_FLOOR - 3 ? dim(glow, 0.3) : glow);
  }
  const level = top - 1 - vy;
  const storey = Math.floor(level / FACADE_STOREY);
  const row = level - storey * FACADE_STOREY;
  if (row === 0 || row >= 6) return solid(WALL_PALETTE[material].body);
  if (row === 5) return solid(TOWER_FACE.sill);
  if (wrap(along, FACADE_PANE) === 0) return solid(TOWER_FACE.mullion);
  const pane = Math.floor(along / FACADE_PANE);
  if (noise3(pane, storey, block + salt, 739) >= towerShare(storey, block, salt)) return solid(TOWER_FACE.glass);
  return glowing(pick(TOWER_GLOWS, noise3(Math.floor(pane / 5), storey, block + salt, 743)));
}

export interface TowerSpot {
  readonly top: number;
  readonly street: number;
  readonly roof: number;
  readonly crown: number;
}

export function towerSpotAt(layout: OwnedLayout, tx: number, ty: number): TowerSpot | null {
  const block = towerBlockAt(layout, tx, ty);
  if (!block) return null;
  let roof = block.top;
  let last = false;
  block.tiers.forEach((tier, index) => {
    const { rect } = tier;
    if (tx < rect.x || ty < rect.y || tx >= rect.x + rect.width || ty >= rect.y + rect.height) return;
    roof = tier.to;
    last = index === block.tiers.length - 1;
  });
  const crown = last && block.neon !== null ? TOWER_SIGNS.indexOf(block.neon as (typeof TOWER_SIGNS)[number]) + 1 : 0;
  return { top: block.top, street: block.street, roof, crown };
}

export function towerPaneGlow(pane: number, storey: number, block: number, side: Side): number | null {
  const salt = SIDE_SALT[side];
  if (noise3(pane, storey, block + salt, 739) >= towerShare(storey, block, salt)) return null;
  return pick(TOWER_GLOWS, noise3(Math.floor(pane / 5), storey, block + salt, 743));
}

export const FACADE_ROWS = 24;
const STRIP = { low: 10, high: 18 } as const;
const BAYS: Readonly<Record<Exclude<WallMaterialId, 'wall'>, readonly [low: number, high: number]>> = { cladding: [7, 17], blockwork: [8, 16], brick: [8, 16] };
const BAND = [8, 9] as const;
const NEON = [20, 21] as const;
const PANE_DIM = 0.5;

export interface FacadeSpot {
  readonly material: WallMaterialId;
  readonly tx: number;
  readonly ty: number;
  readonly side: Side;
  readonly storey: number;
  readonly topmost: boolean;
}

export function wallFacade({ material, tx, ty, side, storey, topmost }: FacadeSpot, row: number, u: number): FacadeVoxel | null {
  if (row <= 1) return solid(WALL_PALETTE[material].plinth);
  if (row >= FACADE_ROWS - 1) return solid(WALL_PALETTE[material].cap);
  if (material === 'wall') {
    const along = side === 'north' || side === 'south' ? tx : ty;
    if (row >= STRIP.low && row <= STRIP.high && inRibbon(along)) {
      if (row === STRIP.low || row === STRIP.high) return solid(TOWER_FACE.mullion);
      return row === STRIP.high - 1 ? glowing(WALL_FACE.slit) : solid(TOWER_FACE.glass);
    }
    return row >= BAND[0] && row <= BAND[1] ? solid(WALL_FACE.band) : null;
  }
  const [low, high] = BAYS[material];
  if (isWindowed(material, tx, ty) && row >= low && row <= high && u >= 1 && u <= 6) {
    if (row === low || row === high || u === 1 || u === 6) return solid(TOWER_FACE.mullion);
    const glow = litWindowGlow(material, tx, ty, side, storey);
    if (glow === null) return solid(TOWER_FACE.glass);
    return glowing(row === high - 1 ? glow : dim(glow, PANE_DIM));
  }
  const neon = topmost && row >= NEON[0] && row <= NEON[1] ? rooflineNeonGlow(material, tx, ty, side) : null;
  return neon === null ? null : glowing(neon);
}

const linear = (hex: number): string => {
  const color = new Color(hex);
  return `vec3( ${color.r.toFixed(5)}, ${color.g.toFixed(5)}, ${color.b.toFixed(5)} )`;
};

const table = (name: string, colors: readonly number[]): string => `const vec3 ${name}[ ${colors.length} ] = vec3[ ${colors.length} ]( ${colors.map(linear).join(', ')} );`;

const average = (colors: readonly number[]): string => {
  const sum = new Color(0, 0, 0);
  for (const hex of colors) sum.add(new Color(hex));
  return `vec3( ${(sum.r / colors.length).toFixed(5)}, ${(sum.g / colors.length).toFixed(5)}, ${(sum.b / colors.length).toFixed(5)} )`;
};

const palettes = (key: 'body' | 'joint' | 'cap' | 'plinth'): string => table(`FACADE_${key.toUpperCase()}`, WALL_MATERIALS.map((material) => WALL_PALETTE[material][key]));

export const FACADE_GLSL = `${palettes('body')}
${palettes('joint')}
${palettes('cap')}
${palettes('plinth')}
${table('TOWER_GLOWS', TOWER_GLOWS)}
${table('TOWER_GLOWS_DIM', TOWER_GLOWS.map((glow) => darken(glow, 0.3)))}
${table('TOWER_SIGNS', TOWER_SIGNS)}
${table('WINDOW_GLOWS', WINDOW_GLOWS)}
${table('WINDOW_GLOWS_DIM', WINDOW_GLOWS.map((glow) => darken(glow, PANE_DIM)))}
${table('ROOFLINE_GLOWS', ROOFLINE_GLOWS)}
const vec3 TOWER_PLINTH = ${linear(TOWER_FACE.plinth)};
const vec3 TOWER_SHOP = ${linear(TOWER_FACE.shop)};
const vec3 TOWER_FASCIA = ${linear(TOWER_FACE.fascia)};
const vec3 TOWER_SILL = ${linear(TOWER_FACE.sill)};
const vec3 TOWER_MULLION = ${linear(TOWER_FACE.mullion)};
const vec3 TOWER_GLASS = ${linear(TOWER_FACE.glass)};
const vec3 WALL_SLIT = ${linear(WALL_FACE.slit)};
const vec3 WALL_BAND = ${linear(WALL_FACE.band)};
const vec3 TOWER_GLOW_MEAN = ${average(TOWER_GLOWS)};
const vec3 TOWER_SIGN_MEAN = ${average(TOWER_SIGNS)};
const vec3 WINDOW_GLOW_MEAN = ${average(WINDOW_GLOWS)};
const vec3 ROOFLINE_GLOW_MEAN = ${average(ROOFLINE_GLOWS)};
float facadeNoise( int x, int y, int z, int salt ) {
	uint h = uint( x ) * 374761393u + uint( y ) * 668265263u + uint( z ) * 2147483647u + uint( salt ) * 1274126177u;
	h = ( h ^ ( h >> 13u ) ) * 1274126177u;
	h = ( h ^ ( h >> 15u ) ) * 2246822519u;
	return float( h ^ ( h >> 16u ) ) / 4294967295.0;
}
int facadePick( float value, int count ) {
	return min( int( value * float( count ) ), count - 1 );
}
int facadeWrap( int value, int size ) {
	return value - size * int( floor( float( value ) / float( size ) ) );
}
struct FacadeLook {
	vec3 body;
	vec3 glow;
	float cover;
};
FacadeLook facadeSolid( vec3 color ) {
	return FacadeLook( color, vec3( 0.0 ), 0.0 );
}
FacadeLook facadeGlowing( vec3 color ) {
	return FacadeLook( vec3( 0.0 ), color, 1.0 );
}
float towerShare( int storey, int block, int salt ) {
	if ( facadeNoise( storey, block, salt, 731 ) < ${DARK_STOREYS.toFixed(2)} ) return 0.0;
	return ( 0.15 + 0.6 * facadeNoise( storey, block, salt, 733 ) ) / ( 1.0 + ${LIT_FADE.toFixed(3)} * float( max( 0, - storey ) ) );
}
int towerStorey( int level ) {
	return int( floor( float( level ) / ${FACADE_STOREY}.0 ) );
}
FacadeLook towerVoxel( int material, int salt, int along, int vy, int street, int top, int block ) {
	int above = vy - street;
	if ( above < 2 ) return facadeSolid( TOWER_PLINTH );
	if ( above < ${FACADE_GROUND_FLOOR} ) {
		int bay = along / ${R};
		if ( above >= ${FACADE_GROUND_FLOOR - 2} ) {
			if ( facadeNoise( bay, block, salt, 719 ) < 0.68 ) return facadeGlowing( TOWER_SIGNS[ facadePick( facadeNoise( bay / 3, block, salt, 721 ), ${TOWER_SIGNS.length} ) ] );
			return facadeSolid( TOWER_FASCIA );
		}
		if ( facadeWrap( along, ${R} ) == 0 ) return facadeSolid( TOWER_MULLION );
		if ( above == 2 ) return facadeSolid( TOWER_SILL );
		if ( facadeNoise( bay, block, salt, 727 ) < 0.5 ) return facadeSolid( TOWER_SHOP );
		int glow = facadePick( facadeNoise( bay, block, salt, 729 ), ${TOWER_GLOWS.length} );
		return facadeGlowing( above == ${FACADE_GROUND_FLOOR - 3} ? TOWER_GLOWS_DIM[ glow ] : TOWER_GLOWS[ glow ] );
	}
	int level = top - 1 - vy;
	int storey = towerStorey( level );
	int row = level - storey * ${FACADE_STOREY};
	if ( row == 0 || row >= 6 ) return facadeSolid( FACADE_BODY[ material ] );
	if ( row == 5 ) return facadeSolid( TOWER_SILL );
	if ( facadeWrap( along, ${FACADE_PANE} ) == 0 ) return facadeSolid( TOWER_MULLION );
	int pane = along / ${FACADE_PANE};
	if ( facadeNoise( pane, storey, block + salt, 739 ) >= towerShare( storey, block, salt ) ) return facadeSolid( TOWER_GLASS );
	return facadeGlowing( TOWER_GLOWS[ facadePick( facadeNoise( pane / 5, storey, block + salt, 743 ), ${TOWER_GLOWS.length} ) ] );
}
FacadeLook towerShopCell( int material, float lit, vec3 glow, float sign, vec3 signGlow ) {
	vec3 body = ( 2.0 * 8.0 * TOWER_PLINTH + 7.0 * TOWER_SILL + 8.0 * TOWER_MULLION + 49.0 * ( 1.0 - lit ) * TOWER_SHOP + 16.0 * ( 1.0 - sign ) * TOWER_FASCIA ) / max( 1.0, 16.0 + 7.0 + 8.0 + 49.0 * ( 1.0 - lit ) + 16.0 * ( 1.0 - sign ) );
	float cover = ( 49.0 * lit + 16.0 * sign ) / 96.0;
	vec3 light = ( 49.0 * lit * glow + 16.0 * sign * signGlow ) / max( 1e-4, 49.0 * lit + 16.0 * sign );
	return FacadeLook( body, light, cover );
}
FacadeLook towerStoreyCell( int material, float lit, vec3 glow ) {
	vec3 body = ( 12.0 * FACADE_BODY[ material ] + 4.0 * TOWER_SILL + 4.0 * TOWER_MULLION + 12.0 * ( 1.0 - lit ) * TOWER_GLASS ) / ( 20.0 + 12.0 * ( 1.0 - lit ) );
	return FacadeLook( body, glow, 12.0 * lit / 32.0 );
}
FacadeLook towerCell( int material, int salt, int along, int vy, int street, int top, int block ) {
	int above = vy - street;
	if ( above < ${FACADE_GROUND_FLOOR} ) {
		int bay = along / ${R};
		float lit = facadeNoise( bay, block, salt, 727 ) < 0.5 ? 0.0 : 1.0;
		float sign = facadeNoise( bay, block, salt, 719 ) < 0.68 ? 1.0 : 0.0;
		int glow = facadePick( facadeNoise( bay, block, salt, 729 ), ${TOWER_GLOWS.length} );
		vec3 shop = ( TOWER_GLOWS_DIM[ glow ] + 6.0 * TOWER_GLOWS[ glow ] ) / 7.0;
		return towerShopCell( material, lit, shop, sign, TOWER_SIGNS[ facadePick( facadeNoise( bay / 3, block, salt, 721 ), ${TOWER_SIGNS.length} ) ] );
	}
	int storey = towerStorey( top - 1 - vy );
	int pane = along / ${FACADE_PANE};
	float lit = facadeNoise( pane, storey, block + salt, 739 ) >= towerShare( storey, block, salt ) ? 0.0 : 1.0;
	return towerStoreyCell( material, lit, TOWER_GLOWS[ facadePick( facadeNoise( pane / 5, storey, block + salt, 743 ), ${TOWER_GLOWS.length} ) ] );
}
FacadeLook towerMean( int material, int salt, int vy, int street, int top, int block ) {
	if ( vy - street < ${FACADE_GROUND_FLOOR} ) return towerShopCell( material, 0.5, TOWER_GLOW_MEAN, 0.68, TOWER_SIGN_MEAN );
	return towerStoreyCell( material, towerShare( towerStorey( top - 1 - vy ), block, salt ), TOWER_GLOW_MEAN );
}
vec3 wallPlain( int material ) {
	return mix( FACADE_BODY[ material ], FACADE_JOINT[ material ], material == 0 ? 0.15 : 0.3 );
}
bool wallOpen( int material, int side, int tx, int ty ) {
	return material == 0 ? facadeWrap( side < 3 ? tx : ty, ${RIBBON.pitch} ) < ${RIBBON.open} : facadeWrap( tx + ty, 2 ) == 0;
}
bool wallNeon( int material, int side, int tx, int ty, out vec3 glow ) {
	int runX = tx / ${NEON_RUN};
	int runY = ty / ${NEON_RUN};
	glow = ROOFLINE_GLOWS[ facadePick( facadeNoise( runX, runY, side, 313 ), ${ROOFLINE_GLOWS.length} ) ];
	return material >= 2 && facadeNoise( runX, runY, side, 311 ) >= ${(1 - NEON_SHARE).toFixed(2)};
}
FacadeLook wallVoxel( int material, int side, int tx, int ty, int storey, bool topmost, int row, int u ) {
	if ( row <= 1 ) return facadeSolid( FACADE_PLINTH[ material ] );
	if ( row >= ${FACADE_ROWS - 1} ) return facadeSolid( FACADE_CAP[ material ] );
	if ( wallOpen( material, side, tx, ty ) ) {
		if ( material == 0 ) {
			if ( row == ${STRIP.low} || row == ${STRIP.high} ) return facadeSolid( TOWER_MULLION );
			if ( row == ${STRIP.high - 1} ) return facadeGlowing( WALL_SLIT );
			if ( row > ${STRIP.low} && row < ${STRIP.high} ) return facadeSolid( TOWER_GLASS );
		} else {
			int low = material == 3 ? ${BAYS.cladding[0]} : ${BAYS.brick[0]};
			int high = material == 3 ? ${BAYS.cladding[1]} : ${BAYS.brick[1]};
			if ( row >= low && row <= high && u >= 1 && u <= 6 ) {
				if ( row == low || row == high || u == 1 || u == 6 ) return facadeSolid( TOWER_MULLION );
				int salt = side + storey * ${STOREY_SALT};
				if ( facadeNoise( tx, ty, salt, 211 ) <= ${DARK_WINDOWS} ) return facadeSolid( TOWER_GLASS );
				int glow = facadePick( facadeNoise( tx, ty, salt, 307 ), ${WINDOW_GLOWS.length} );
				return facadeGlowing( row == high - 1 ? WINDOW_GLOWS[ glow ] : WINDOW_GLOWS_DIM[ glow ] );
			}
		}
	}
	if ( material == 0 && row >= ${BAND[0]} && row <= ${BAND[1]} ) return facadeSolid( WALL_BAND );
	vec3 neon;
	if ( topmost && row >= ${NEON[0]} && row <= ${NEON[1]} && wallNeon( material, side, tx, ty, neon ) ) return facadeGlowing( neon );
	return facadeSolid( wallPlain( material ) );
}
FacadeLook wallCell( int material, float bay, float lit, vec3 glow, float neon, vec3 neonGlow ) {
	float glass = bay * ( material == 0 ? 48.0 : material == 3 ? 36.0 : 28.0 );
	float frame = bay * ( material == 0 ? 16.0 : material == 3 ? 30.0 : 26.0 );
	float slit = material == 0 ? bay * 8.0 : 0.0;
	float band = material == 0 ? 16.0 : 0.0;
	float litGlass = material == 0 ? 0.0 : glass * lit;
	float glowArea = litGlass + slit + neon * 16.0;
	float plain = 192.0 - 24.0 - glass - frame - slit - band - neon * 16.0;
	vec3 body = ( 16.0 * FACADE_PLINTH[ material ] + 8.0 * FACADE_CAP[ material ] + frame * TOWER_MULLION + ( glass - litGlass ) * TOWER_GLASS + band * WALL_BAND + plain * wallPlain( material ) ) / ( 192.0 - glowArea );
	vec3 light = ( litGlass * glow + slit * WALL_SLIT + neon * 16.0 * neonGlow ) / max( 1e-4, glowArea );
	return FacadeLook( body, light, glowArea / 192.0 );
}
FacadeLook wallTile( int material, int side, int tx, int ty, int storey, bool topmost ) {
	int salt = side + storey * ${STOREY_SALT};
	float bay = wallOpen( material, side, tx, ty ) ? 1.0 : 0.0;
	float lit = facadeNoise( tx, ty, salt, 211 ) > ${DARK_WINDOWS} ? 1.0 : 0.0;
	int glow = facadePick( facadeNoise( tx, ty, salt, 307 ), ${WINDOW_GLOWS.length} );
	vec3 neonGlow;
	float neon = wallNeon( material, side, tx, ty, neonGlow ) && topmost ? 1.0 : 0.0;
	return wallCell( material, bay, lit, 0.15 * WINDOW_GLOWS[ glow ] + 0.85 * WINDOW_GLOWS_DIM[ glow ], neon, neonGlow );
}
FacadeLook wallMean( int material, bool topmost ) {
	float neon = topmost && material >= 2 ? ${NEON_SHARE.toFixed(2)} : 0.0;
	return wallCell( material, 0.5, ${(1 - DARK_WINDOWS).toFixed(2)}, ${(1 - PANE_DIM * 0.85).toFixed(3)} * WINDOW_GLOW_MEAN, neon, ROOFLINE_GLOW_MEAN );
}
FacadeLook facadeBlend( FacadeLook a, FacadeLook b, float t ) {
	float cover = mix( a.cover, b.cover, t );
	vec3 body = mix( a.body * ( 1.0 - a.cover ), b.body * ( 1.0 - b.cover ), t ) / max( 1e-4, 1.0 - cover );
	vec3 glow = mix( a.glow * a.cover, b.glow * b.cover, t ) / max( 1e-4, cover );
	return FacadeLook( body, glow, cover );
}
FacadeLook facadeLook( int packed, vec3 world, vec3 normal, float topVoxel, float streetVoxel, float storeys, float blur ) {
	int material = facadeWrap( packed, 8 ) - 1;
	int crown = packed / 8;
	bool across = abs( normal.z ) > abs( normal.x );
	int salt = across ? ( normal.z > 0.0 ? 2 : 1 ) : ( normal.x > 0.0 ? 3 : 4 );
	vec2 inward = floor( world.xz + 0.5 - normal.xz * 0.5 );
	int tx = int( inward.x );
	int ty = int( inward.y );
	float alongF = ( ( across ? world.x : world.z ) + 0.5 ) * ${R}.0;
	float vyF = world.y * ${R}.0 + ${FLOOR_LAYERS}.0;
	int along = int( floor( alongF ) );
	int vy = int( floor( vyF ) );
	int top = int( topVoxel + 0.5 );
	int street = int( streetVoxel + 0.5 );
	float near = smoothstep( 0.55, 1.35, blur );
	float far = smoothstep( 2.5, 6.0, blur );
	int floors = int( storeys + 0.5 );
	int roof = top + floors * ${FACADE_STOREY};
	bool built = crown == ${BUILT_CROWN};
	if ( ! built && ( floors > 0 || top - ${FACADE_ROWS + 1} - ( street - ${FLOOR_LAYERS} ) >= ${FACADE_MASSING_RISE} ) ) {
		if ( vy >= roof ) return facadeSolid( FACADE_CAP[ material ] );
		if ( crown > 0 && vy >= roof - ${FAR_CROWN_DROP} ) return facadeGlowing( TOWER_SIGNS[ min( crown - 1, ${TOWER_SIGNS.length - 1} ) ] );
		int block = facadeWrap( ( tx / ${BLOCK_TILES} ) * 31 + ( ty / ${BLOCK_TILES} ) * 17, 997 );
		FacadeLook look = towerCell( material, salt, along, vy, street, top, block );
		if ( near < 1.0 ) look = facadeBlend( towerVoxel( material, salt, along, vy, street, top, block ), look, near );
		if ( far > 0.0 ) look = facadeBlend( look, towerMean( material, salt, vy, street, top, block ), far );
		return look;
	}
	int lx = facadeWrap( along, ${R} );
	int u = salt == 2 || salt == 4 ? lx : ${R - 1} - lx;
	int above = vy - ( top - ${FACADE_ROWS - 1} );
	int storey = clamp( above / ${FACADE_ROWS}, 0, floors );
	bool topmost = storey == floors;
	FacadeLook look = wallTile( material, salt, tx, ty, storey, topmost );
	if ( near < 1.0 ) look = facadeBlend( wallVoxel( material, salt, tx, ty, storey, topmost, above - storey * ${FACADE_ROWS}, u ), look, near );
	if ( far > 0.0 ) look = facadeBlend( look, wallMean( material, topmost ), far );
	return look;
}`;
