interface RingLayer {
  readonly scale: number;
  readonly rate: number;
  readonly turn: number;
  readonly strength: number;
}

const RING = { reach: 0.46, least: 0.3, crests: 30, front: 0.05, wake: 0.13, silent: 0.22 } as const;
const COARSE: readonly RingLayer[] = [
  { scale: 0.95, rate: 0.9, turn: 0.4, strength: 1 },
  { scale: 1.9, rate: 1.3, turn: 1.3, strength: 0.8 },
];
const FINE: readonly RingLayer[] = [{ scale: 3.7, rate: 1.8, turn: 2.2, strength: 0.6 }];
const TILT = 0.36;
const FADE = 0.055;

const layerSum = ({ scale, rate, turn, strength }: RingLayer): string => {
  const [cos, sin] = [Math.cos(turn).toFixed(4), Math.sin(turn).toFixed(4)];
  return `	keep = ${strength.toFixed(2)} * ( 1.0 - smoothstep( ${((FADE / scale) * 0.5).toFixed(4)}, ${(FADE / scale).toFixed(4)}, grain ) );
	if ( keep > 0.0 ) tilt += keep * ( fieldRainRing( mat2( ${cos}, ${sin}, -${sin}, ${cos} ) * at * ${scale.toFixed(2)}, fieldTime * ${rate.toFixed(2)}, amount ) * mat2( ${cos}, ${sin}, -${sin}, ${cos} ) );`;
};

export const RAIN_RINGS = `float fieldRingHash( vec2 p ) {
	return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
}
vec2 fieldRainRing( vec2 at, float time, float amount ) {
	vec2 cell = floor( at );
	float seed = fieldRingHash( cell );
	float beat = time * ( 0.55 + 0.9 * seed ) + seed * 31.0;
	float life = fract( beat );
	float strike = floor( beat );
	float force = fieldRingHash( cell.yx + strike * 3.1 + 5.9 );
	if ( force > amount * ${(1 - RING.silent).toFixed(2)} ) return vec2( 0.0 );
	float size = mix( ${RING.least.toFixed(2)}, 1.0, pow( fieldRingHash( cell + strike * 5.3 + 1.3 ), 2.2 ) );
	float reach = ${RING.reach.toFixed(2)} * size;
	vec2 centre = mix( vec2( reach ), vec2( 1.0 - reach ), vec2( fieldRingHash( cell + strike * 1.7 + 3.7 ), fieldRingHash( cell - strike * 2.3 + 9.1 ) ) );
	vec2 away = fract( at ) - centre;
	float radius = length( away );
	if ( radius >= reach ) return vec2( 0.0 );
	float front = radius - ( 1.0 - ( 1.0 - life ) * ( 1.0 - life ) ) * reach * 0.82;
	float width = front > 0.0 ? ${RING.front.toFixed(3)} : ${RING.wake.toFixed(3)};
	float wave = sin( front * ${RING.crests.toFixed(1)} / mix( 0.6, 1.0, size ) ) * exp( - front * front / ( width * width * size ) ) * ( 1.0 - smoothstep( reach * 0.85, reach, radius ) );
	return away / max( radius, 1e-3 ) * wave * ( 1.0 - life ) * ( 0.45 + 0.55 * size );
}
vec2 fieldRainSlope( vec2 at, float amount, float grain ) {
	if ( amount <= 0.0 ) return vec2( 0.0 );
	vec2 tilt = vec2( 0.0 );
	float keep = 0.0;
${COARSE.map(layerSum).join('\n')}
	if ( fieldHd > 0.0 ) {
${FINE.map(layerSum).join('\n')}
	}
	return tilt * ${TILT.toFixed(2)};
}
vec3 fieldRainTilt( vec2 at, float amount, float grain ) {
	vec2 slope = fieldRainSlope( at, min( amount, 1.0 ), grain );
	return mat3( viewMatrix ) * vec3( slope.x, 0.0, slope.y );
}`;

export { COARSE, FADE as RING_FADE, FINE, RING, TILT as RING_TILT };
