const DRAG = 0.22;
const TURN = 2.399963;
const FIRST = { length: 5.2, slope: 0.036, speed: 0.8 } as const;
const STEP = { frequency: 1.52, slope: 0.98, speed: 1.17 } as const;
const FADE = { from: 0.7, to: 2 } as const;
const BREEZE = { broad: 0.8, fine: 2.1, stray: 1.15, lull: 0.45, gust: 1.5 } as const;
export const WAVE_COUNT = 10;
export const LONG_WAVES = 5;

export const WATER_WAVES = `float waterHash( vec2 p ) {
	p = fract( p * vec2( 0.1031, 0.1137 ) );
	p += dot( p, p.yx + 33.33 );
	return fract( ( p.x + p.y ) * p.x * 7.13 );
}
float waterNoise( vec2 p ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	vec2 u = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( waterHash( i ), waterHash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( waterHash( i + vec2( 0.0, 1.0 ) ), waterHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}
vec3 waterWaves( vec2 at, float time, float footprint, int from, int to ) {
	vec2 slope = vec2( 0.0 );
	float height = 0.0;
	float frequency = ${((Math.PI * 2) / FIRST.length).toFixed(4)};
	float steep = ${FIRST.slope.toFixed(4)};
	float speed = ${FIRST.speed.toFixed(3)};
	float bearing = 0.6;
	vec2 breeze = vec2( waterNoise( at * ${BREEZE.broad.toFixed(2)} + time * 0.11 ), waterNoise( at * ${BREEZE.fine.toFixed(2)} - time * 0.17 ) );
	float gust = mix( ${BREEZE.lull.toFixed(2)}, ${BREEZE.gust.toFixed(2)}, waterNoise( at * 0.23 - time * 0.06 ) );
	for ( int index = 0; index < to; index ++ ) {
		vec2 along = vec2( cos( bearing ), sin( bearing ) );
		float phase = dot( along, at ) * frequency + time * speed + bearing * 3.1 + dot( breeze, vec2( cos( bearing * 1.7 ), sin( bearing * 2.3 ) ) ) * float( index ) * ${BREEZE.stray.toFixed(2)};
		float swell = exp( sin( phase ) - 1.0 );
		float lean = swell * cos( phase );
		float keep = 1.0 - smoothstep( ${FADE.from.toFixed(2)}, ${FADE.to.toFixed(2)}, frequency * footprint );
		if ( index >= from ) {
			slope += along * lean * steep * 2.0 * keep;
			height += ( swell - 0.45 ) * steep * 14.0 * keep;
		}
		at += along * lean * ${DRAG.toFixed(2)} / frequency;
		frequency *= ${STEP.frequency.toFixed(3)};
		steep *= ${STEP.slope.toFixed(3)};
		speed *= ${STEP.speed.toFixed(3)};
		bearing += ${TURN.toFixed(6)};
	}
	return vec3( slope, height ) * gust;
}`;

export { BREEZE, DRAG, FADE as WAVE_FADE, FIRST, STEP, TURN };
