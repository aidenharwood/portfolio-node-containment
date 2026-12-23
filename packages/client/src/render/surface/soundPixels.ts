import { GLSL3, type ShaderMaterial } from 'three';

export const BROKEN_PIXEL = `bool brokenPixel( vec3 value ) {
	highp uvec3 bits = floatBitsToUint( value ) & uvec3( 0x7f800000u );
	return any( equal( bits, uvec3( 0x7f800000u ) ) );
}`;

export const HEALED_PIXEL = `${BROKEN_PIXEL}
vec4 healedPixel( sampler2D source, vec2 uv, vec2 pixel ) {
	vec4 here = texture2D( source, uv );
	if ( ! brokenPixel( here.rgb ) ) return here;
	vec2 steps[ 4 ] = vec2[ 4 ]( vec2( 1.0, 0.0 ), vec2( -1.0, 0.0 ), vec2( 0.0, 1.0 ), vec2( 0.0, -1.0 ) );
	vec3 sum = vec3( 0.0 );
	float found = 0.0;
	for ( int index = 0; index < 4; index ++ ) {
		vec3 near = texture2D( source, uv + steps[ index ] * pixel ).rgb;
		if ( brokenPixel( near ) ) continue;
		sum += near;
		found += 1.0;
	}
	return vec4( sum / max( found, 1.0 ), 1.0 );
}`;

const MODERN_VERTEX = `#define attribute in
#define varying out
`;

const MODERN_FRAGMENT = `precision highp float;
precision highp int;
layout( location = 0 ) out highp vec4 modernColor;
#define varying in
#define texture2D texture
#define gl_FragColor modernColor
`;

export function modernise(material: ShaderMaterial): void {
  material.glslVersion = GLSL3;
  material.vertexShader = MODERN_VERTEX + material.vertexShader;
  material.fragmentShader = MODERN_FRAGMENT + material.fragmentShader;
}
