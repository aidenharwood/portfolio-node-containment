import { HalfFloatType, MathUtils, Matrix4, NoBlending, ShaderMaterial, UniformsUtils, UnsignedByteType, Vector2, WebGLRenderTarget, type Camera, type Texture, type WebGLRenderer } from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { fieldWaterUniforms } from './surface/fieldLights.ts';
import { ACTOR_MASK } from './surface/hdSurface.ts';
import { RAIN_RINGS } from './surface/rainRings.ts';
import { BROKEN_PIXEL, HEALED_PIXEL } from './surface/soundPixels.ts';
import { LONG_WAVES, WATER_WAVES, WAVE_COUNT } from './surface/waterWaves.ts';
import { CELL } from './world/worldScale.ts';

const OCCLUSION_RADIUS = 1;
const OCCLUSION_SAMPLES = 16;
const OCCLUSION_STRENGTH = 1.5;
const OCCLUSION_BIAS = 0.08;
const OCCLUSION_MIN_PIXELS = 3;
const OCCLUSION_MAX_PIXELS = 96;
const OCCLUSION_FADE = { from: 45, to: 140 } as const;
const BLUR_DEPTH_TOLERANCE = 0.04;
const RIDGE_GAIN = 0.45;
const VALLEY_GAIN = 0.3;
const RIDGE_SILHOUETTE = { from: 2.5, to: 4.5 } as const;
const RIDGE_PIXELS = { from: 6, to: 14 } as const;
const BEVEL_SHARE = 0.22;
const BEVEL_MAX_PIXELS = 3;
const BEVEL_NOTICE = 0.04;
const EXPOSED = { from: 3, to: 6 } as const;
const BEVEL_TURN = { from: 0.16, to: 0.45 } as const;
const ACTOR_SHARE = { from: 1 + (ACTOR_MASK - 1) * 0.05, to: 1 + (ACTOR_MASK - 1) * 0.3 } as const;
const GLOW_FROM = 0.95;
const GLOW_TO = 1.6;
const MIRROR_STEPS = 48;
const MIRROR_REFINE = 5;
export const MIRROR_REACH = 8;
export const MIRROR_DRY_REACH = 1.5;
const MIRROR_WET = { from: 0.08, to: 0.4 } as const;
const MIRROR_MAX_PIXELS = 360;
const MIRROR_START_PIXELS = 2;
const MIRROR_THICKNESS = 0.3;
const MIRROR_BACKFACE = 0.1;
const MIRROR_EDGE = 0.08;
const MIRROR_FAR_FADE = 0.6;
const MIRROR_RESPONSE = 0.4;
const MIRROR_BLUR = 0.08;
const MIRROR_BLUR_MIN_PIXELS = 1;
const MIRROR_BLUR_MAX_PIXELS = 10;
const MIRROR_MINIMUM = 0.004;
const MIRROR_BRIGHTEST = 6;
const MIRROR_SMEAR = 0.11;
const MIRROR_SMEAR_PIXELS = { from: 3, to: 26 } as const;
const MIRROR_SCALE = 0.5;
export const WATER_REACH = 26;
const WATER_MAX_PIXELS = 620;
const WATER_RESPONSE = { least: 0.42, power: 2 } as const;
const WATER_COVER = 0.75;
const POOLED = { from: 0.5, to: 0.75 } as const;
const RIPPLE_REACH = { water: 1.5, puddle: 0.55 } as const;
const RIPPLE_SHIFT = 0.05;
const RIPPLE_CALM = 2.4;
const RIPPLE_TAPS = [[0.2, 0.15], [0.6, 0.22], [1, 0.26], [1.4, 0.22], [1.8, 0.15]] as const;

const VIEW_RECONSTRUCTION = `uniform sampler2D tDepth;
uniform mat4 projectionInverse;
uniform vec2 texel;
vec3 viewAt( vec2 uv ) {
	float depth = texture2D( tDepth, uv ).x;
	vec4 view = projectionInverse * vec4( uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 );
	return view.xyz / view.w;
}
bool isSky( vec2 uv ) {
	return texture2D( tDepth, uv ).x >= 1.0;
}
vec3 normalAt( vec2 uv, vec3 centre ) {
	vec3 left = viewAt( uv - vec2( texel.x, 0.0 ) );
	vec3 right = viewAt( uv + vec2( texel.x, 0.0 ) );
	vec3 below = viewAt( uv - vec2( 0.0, texel.y ) );
	vec3 above = viewAt( uv + vec2( 0.0, texel.y ) );
	vec3 across = abs( left.z - centre.z ) < abs( right.z - centre.z ) ? centre - left : right - centre;
	vec3 up = abs( below.z - centre.z ) < abs( above.z - centre.z ) ? centre - below : above - centre;
	return normalize( cross( across, up ) );
}
float bayer4( vec2 pixel ) {
	ivec2 cell = ivec2( mod( pixel, 4.0 ) );
	int index = cell.x + cell.y * 4;
	int pattern[ 16 ] = int[ 16 ]( 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 );
	return ( float( pattern[ index ] ) + 0.5 ) / 16.0;
}`;

const WATER_RECONSTRUCTION = `uniform mat4 viewInverse;
uniform float fieldTime;
uniform float fieldWetness;
uniform float fieldHd;
${WATER_WAVES}
${RAIN_RINGS}
vec3 worldAt( vec3 view ) {
	return ( viewInverse * vec4( view, 1.0 ) ).xyz;
}
vec3 turnedToView( vec3 direction ) {
	return direction * mat3( viewInverse );
}
float mirrorShare( float mask ) {
	return mask < 0.0 ? min( - mask, 1.0 ) : clamp( 1.0 - mask, 0.0, 1.0 );
}`;

const OCCLUSION_SHADER = {
  uniforms: {
    tDepth: { value: null as Texture | null },
    projectionInverse: { value: new Matrix4() },
    texel: { value: new Vector2(1, 1) },
    pixelsPerUnit: { value: 1 },
  },
  vertexShader: `varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = vec4( position.xy, 0.0, 1.0 );
}`,
  fragmentShader: `${VIEW_RECONSTRUCTION}
uniform float pixelsPerUnit;
varying vec2 vUv;
void main() {
	if ( isSky( vUv ) ) {
		gl_FragColor = vec4( 1.0 );
		return;
	}
	vec3 centre = viewAt( vUv );
	vec3 normal = normalAt( vUv, centre );
	float distance = - centre.z;
	float reach = clamp( ${OCCLUSION_RADIUS.toFixed(3)} * pixelsPerUnit / max( distance, 1e-3 ), ${OCCLUSION_MIN_PIXELS.toFixed(1)}, ${OCCLUSION_MAX_PIXELS.toFixed(1)} );
	float spin = bayer4( gl_FragCoord.xy ) * 6.2831853;
	float stride = bayer4( gl_FragCoord.yx + 2.0 );
	float occluded = 0.0;
	for ( int index = 0; index < ${OCCLUSION_SAMPLES}; index ++ ) {
		float along = ( float( index ) + stride ) / ${OCCLUSION_SAMPLES.toFixed(1)};
		along *= along;
		float angle = spin + float( index ) * 2.3999632;
		vec2 offset = vec2( cos( angle ), sin( angle ) ) * along * reach;
		vec3 probe = viewAt( vUv + offset * texel );
		vec3 toward = probe - centre;
		float span = dot( toward, toward );
		float rise = dot( toward, normal ) * inversesqrt( span + 1e-6 );
		float falloff = 1.0 - smoothstep( 0.25, 1.0, span / ${(OCCLUSION_RADIUS * OCCLUSION_RADIUS).toFixed(4)} );
		occluded += max( rise - ${OCCLUSION_BIAS.toFixed(3)}, 0.0 ) * falloff;
	}
	float occlusion = occluded / ${OCCLUSION_SAMPLES.toFixed(1)};
	float fade = 1.0 - smoothstep( ${OCCLUSION_FADE.from.toFixed(1)}, ${OCCLUSION_FADE.to.toFixed(1)}, distance );
	gl_FragColor = vec4( 1.0 - min( 1.0, occlusion * ${(OCCLUSION_STRENGTH * 2).toFixed(3)} ) * fade, 0.0, 0.0, 1.0 );
}`,
};

const MIRROR_SHADER = {
  uniforms: {
    tDiffuse: { value: null as Texture | null },
    tDepth: { value: null as Texture | null },
    projectionInverse: { value: new Matrix4() },
    projection: { value: new Matrix4() },
    texel: { value: new Vector2(1, 1) },
    pixelsPerUnit: { value: 1 },
  },
  vertexShader: OCCLUSION_SHADER.vertexShader,
  fragmentShader: `${VIEW_RECONSTRUCTION}
${WATER_RECONSTRUCTION}
uniform sampler2D tDiffuse;
uniform mat4 projection;
uniform float pixelsPerUnit;
varying vec2 vUv;
${BROKEN_PIXEL}
bool onScreen( vec2 uv ) {
	return all( greaterThanEqual( uv, vec2( 0.0 ) ) ) && all( lessThanEqual( uv, vec2( 1.0 ) ) );
}
vec4 mirrorHit( vec3 centre, vec3 normal, float footprint, float range, float most ) {
	vec3 ray = reflect( normalize( centre ), normal );
	vec3 origin = centre + ray * footprint * ${MIRROR_START_PIXELS.toFixed(1)};
	float near = projection[ 3 ][ 2 ] / ( projection[ 2 ][ 2 ] - 1.0 );
	float reach = ray.z > 0.0 ? min( range, ( - origin.z - near * 1.05 ) / ray.z ) : range;
	if ( reach <= 0.0 ) return vec4( 0.0 );
	vec3 end = origin + ray * reach;
	vec4 clipFrom = projection * vec4( origin, 1.0 );
	vec4 clipTo = projection * vec4( end, 1.0 );
	float scaleFrom = 1.0 / clipFrom.w;
	float scaleTo = 1.0 / clipTo.w;
	vec2 screenFrom = clipFrom.xy * scaleFrom * 0.5 + 0.5;
	vec2 screenTo = clipTo.xy * scaleTo * 0.5 + 0.5;
	float pixels = length( ( screenTo - screenFrom ) / texel );
	float limit = min( 1.0, most / max( pixels, 1.0 ) );
	float depthFrom = origin.z * scaleFrom;
	float depthTo = end.z * scaleTo;
	float last = 0.0;
	float lastZ = origin.z;
	for ( int index = 1; index <= ${MIRROR_STEPS}; index ++ ) {
		float along = limit * float( index ) / ${MIRROR_STEPS.toFixed(1)};
		vec2 uv = mix( screenFrom, screenTo, along );
		if ( !onScreen( uv ) ) break;
		float rayZ = mix( depthFrom, depthTo, along ) / mix( scaleFrom, scaleTo, along );
		float sceneZ = viewAt( uv ).z;
		float thickness = max( ${MIRROR_THICKNESS.toFixed(2)}, abs( rayZ - lastZ ) * 2.0 );
		if ( rayZ < sceneZ && rayZ > sceneZ - thickness ) {
			float before = last;
			float after = along;
			for ( int halving = 0; halving < ${MIRROR_REFINE}; halving ++ ) {
				float middle = 0.5 * ( before + after );
				vec2 at = mix( screenFrom, screenTo, middle );
				float middleZ = mix( depthFrom, depthTo, middle ) / mix( scaleFrom, scaleTo, middle );
				if ( middleZ < viewAt( at ).z ) after = middle;
				else before = middle;
			}
			vec2 hit = mix( screenFrom, screenTo, after );
			if ( dot( normalAt( hit, viewAt( hit ) ), ray ) > ${MIRROR_BACKFACE.toFixed(2)} ) return vec4( 0.0 );
			float edge = smoothstep( 0.0, ${MIRROR_EDGE.toFixed(2)}, min( min( hit.x, 1.0 - hit.x ), min( hit.y, 1.0 - hit.y ) ) );
			float fade = 1.0 - smoothstep( ${MIRROR_FAR_FADE.toFixed(2)}, 1.0, after * reach / range );
			return vec4( hit, edge * fade, 1.0 );
		}
		last = along;
		lastZ = rayZ;
	}
	return vec4( 0.0 );
}
vec3 mirrored( vec2 hit ) {
	vec2 spread = texel * clamp( length( ( hit - vUv ) / texel ) * ${MIRROR_BLUR.toFixed(3)}, ${MIRROR_BLUR_MIN_PIXELS.toFixed(1)}, ${MIRROR_BLUR_MAX_PIXELS.toFixed(1)} );
	vec3 sum = texture2D( tDiffuse, hit ).rgb * 2.0;
	sum += texture2D( tDiffuse, hit + spread ).rgb;
	sum += texture2D( tDiffuse, hit - spread ).rgb;
	sum += texture2D( tDiffuse, hit + vec2( spread.x, - spread.y ) ).rgb;
	sum += texture2D( tDiffuse, hit + vec2( - spread.x, spread.y ) ).rgb;
	return sum / 6.0;
}
void main() {
	gl_FragColor = vec4( 0.0 );
	float mask = texture2D( tDiffuse, vUv ).a;
	float mirror = mirrorShare( mask );
	if ( isSky( vUv ) || mirror <= ${MIRROR_MINIMUM.toFixed(3)} ) return;
	vec3 centre = viewAt( vUv );
	float footprint = - centre.z / pixelsPerUnit;
	vec3 normal = normalAt( vUv, centre );
	float range = mix( ${MIRROR_DRY_REACH.toFixed(2)}, ${MIRROR_REACH.toFixed(1)}, smoothstep( ${MIRROR_WET.from.toFixed(2)}, ${MIRROR_WET.to.toFixed(2)}, mirror ) );
	float most = ${MIRROR_MAX_PIXELS.toFixed(1)};
	if ( mask < 0.0 ) {
		vec2 slope = waterWaves( worldAt( centre ).xz, fieldTime, footprint, 0, ${LONG_WAVES} ).xy;
		normal = turnedToView( normalize( vec3( - slope.x, 1.0, - slope.y ) ) );
		range = ${WATER_REACH.toFixed(1)};
		most = ${WATER_MAX_PIXELS.toFixed(1)};
	}
	vec4 hit = mirrorHit( centre, normal, footprint, range, most );
	if ( hit.w <= 0.0 ) return;
	vec3 seen = mirrored( hit.xy );
	if ( ! brokenPixel( seen ) ) gl_FragColor = vec4( min( seen, vec3( ${MIRROR_BRIGHTEST.toFixed(1)} ) ) * hit.z, hit.z );
}`,
};

const SOFTEN_SHADER = {
  uniforms: {
    tMirror: { value: null as Texture | null },
    tDepth: { value: null as Texture | null },
    projectionInverse: { value: new Matrix4() },
    texel: { value: new Vector2(1, 1) },
    pixelsPerUnit: { value: 1 },
    along: { value: new Vector2(1, 0) },
  },
  vertexShader: OCCLUSION_SHADER.vertexShader,
  fragmentShader: `${VIEW_RECONSTRUCTION}
uniform sampler2D tMirror;
uniform float pixelsPerUnit;
uniform vec2 along;
varying vec2 vUv;
void main() {
	float reach = clamp( ${MIRROR_SMEAR.toFixed(3)} * pixelsPerUnit / max( - viewAt( vUv ).z, 1e-3 ), ${MIRROR_SMEAR_PIXELS.from.toFixed(1)}, ${MIRROR_SMEAR_PIXELS.to.toFixed(1)} );
	vec4 sum = vec4( 0.0 );
	float total = 0.0;
	for ( int index = - 4; index <= 4; index ++ ) {
		float at = float( index ) / 4.0;
		float share = exp( - 3.0 * at * at );
		sum += texture2D( tMirror, vUv + along * texel * at * reach ) * share;
		total += share;
	}
	gl_FragColor = sum / total;
}`,
};

const COMPOSITE_SHADER = {
  uniforms: {
    tDiffuse: { value: null as Texture | null },
    tOcclusion: { value: null as Texture | null },
    tDepth: { value: null as Texture | null },
    projectionInverse: { value: new Matrix4() },
    tMirror: { value: null as Texture | null },
    texel: { value: new Vector2(1, 1) },
    pixelsPerUnit: { value: 1 },
    bevelled: { value: 1 },
  },
  vertexShader: OCCLUSION_SHADER.vertexShader,
  fragmentShader: `${VIEW_RECONSTRUCTION}
${WATER_RECONSTRUCTION}
uniform sampler2D tDiffuse;
uniform sampler2D tOcclusion;
uniform sampler2D tMirror;
uniform float pixelsPerUnit;
uniform float bevelled;
varying vec2 vUv;
${HEALED_PIXEL}
vec2 rippleShift( vec3 centre, float footprint, bool water, float pooled ) {
	vec2 at = worldAt( centre ).xz;
	vec2 slope = fieldRainSlope( at, min( fieldWetness, 1.0 ), footprint * 1.4 ) * ( water ? 1.0 : pooled );
	if ( water ) slope += waterWaves( at, fieldTime, footprint * ${RIPPLE_CALM.toFixed(2)}, ${LONG_WAVES}, ${WAVE_COUNT} ).xy;
	vec3 moved = turnedToView( vec3( slope.x, 0.0, slope.y ) ) * ( water ? ${RIPPLE_REACH.water.toFixed(2)} : ${RIPPLE_REACH.puddle.toFixed(2)} );
	vec2 shift = moved.xy / footprint * texel;
	return shift * min( 1.0, ${RIPPLE_SHIFT.toFixed(3)} / max( length( shift ), 1e-5 ) );
}
float edgeLift( vec2 along, vec3 centre, vec3 normal, float span, inout float exposed ) {
	vec2 near = vUv + along;
	vec2 far = near + along;
	if ( isSky( near ) || isSky( far ) ) {
		exposed = 0.0;
		return 0.0;
	}
	vec3 beside = viewAt( near );
	float lift = dot( beside - centre, normal ) / span;
	float size = abs( lift );
	float further = dot( viewAt( far ) - centre, normal ) / ( span * 2.0 );
	exposed *= 1.0 - smoothstep( ${EXPOSED.from.toFixed(1)}, ${EXPOSED.to.toFixed(1)}, max( size, abs( further ) ) );
	if ( size < ${BEVEL_NOTICE.toFixed(2)} ) return 0.0;
	if ( lift * further <= 0.0 ) return 0.0;
	float turn = smoothstep( ${BEVEL_TURN.from.toFixed(2)}, ${BEVEL_TURN.to.toFixed(2)}, 1.0 - dot( normal, normalAt( near, beside ) ) );
	return sign( lift ) * min( size, abs( further ) ) * turn * ( 1.0 - smoothstep( ${RIDGE_SILHOUETTE.from.toFixed(2)}, ${RIDGE_SILHOUETTE.to.toFixed(2)}, size ) );
}
void main() {
	vec4 color = healedPixel( tDiffuse, vUv, texel );
	if ( isSky( vUv ) ) {
		gl_FragColor = color;
		return;
	}
	vec3 centre = viewAt( vUv );
	float distance = - centre.z;
	float total = 0.0;
	float weight = 0.0;
	for ( int y = -2; y < 2; y ++ ) {
		for ( int x = -2; x < 2; x ++ ) {
			vec2 uv = vUv + vec2( float( x ) + 0.5, float( y ) + 0.5 ) * texel;
			float depthGap = abs( viewAt( uv ).z - centre.z ) / max( distance, 1e-3 );
			float tap = exp( - depthGap / ${BLUR_DEPTH_TOLERANCE.toFixed(3)} );
			total += texture2D( tOcclusion, uv ).r * tap;
			weight += tap;
		}
	}
	float occlusion = weight > 0.0 ? total / weight : 1.0;
	vec3 normal = normalAt( vUv, centre );
	float footprint = distance / pixelsPerUnit;
	float cellPixels = ${CELL.toFixed(4)} / footprint;
	float bevel = clamp( cellPixels * ${BEVEL_SHARE.toFixed(3)}, 1.0, ${BEVEL_MAX_PIXELS.toFixed(1)} );
	vec2 reach = texel * bevel;
	float exposed = 1.0;
	float curvature = 0.0;
	for ( int index = 0; index < 2; index ++ ) {
		vec2 along = index == 0 ? vec2( reach.x, 0.0 ) : vec2( 0.0, reach.y );
		float ahead = edgeLift( along, centre, normal, footprint * bevel, exposed );
		float behind = edgeLift( - along, centre, normal, footprint * bevel, exposed );
		if ( ahead * behind <= 0.0 ) curvature += ahead + behind;
	}
	curvature *= exposed;
	float crisp = smoothstep( ${RIDGE_PIXELS.from.toFixed(2)}, ${RIDGE_PIXELS.to.toFixed(2)}, cellPixels ) * ( 1.0 - smoothstep( ${ACTOR_SHARE.from.toFixed(2)}, ${ACTOR_SHARE.to.toFixed(2)}, color.a ) );
	float ridge = clamp( - curvature * 0.5, 0.0, 1.0 ) * crisp * bevelled;
	float valley = clamp( curvature * 0.5, 0.0, 1.0 ) * crisp * bevelled;
	float peak = max( max( color.r, color.g ), color.b );
	float lit = 1.0 - smoothstep( ${GLOW_FROM.toFixed(2)}, ${GLOW_TO.toFixed(2)}, peak );
	float shade = occlusion * ( 1.0 + ${RIDGE_GAIN.toFixed(3)} * ridge ) * ( 1.0 - ${VALLEY_GAIN.toFixed(3)} * valley );
	vec3 shaded = color.rgb * mix( 1.0, shade, lit );
	bool water = color.a < 0.0;
	float mirror = mirrorShare( color.a );
	if ( mirror > ${MIRROR_MINIMUM.toFixed(3)} ) {
		float facing = 1.0 - clamp( dot( - normalize( centre ), normal ), 0.0, 1.0 );
		float response = ${MIRROR_RESPONSE.toFixed(2)} + ${(1 - MIRROR_RESPONSE).toFixed(2)} * pow( facing, 5.0 );
		float pooled = fieldWetness > 0.0 ? smoothstep( ${POOLED.from.toFixed(2)}, ${POOLED.to.toFixed(2)}, mirror ) : 0.0;
		vec4 seen = vec4( 0.0 );
		if ( water || pooled > 0.0 ) {
			vec2 shift = rippleShift( centre, footprint, water, pooled );
			seen = ${RIPPLE_TAPS.map(([along, weight]) => `texture2D( tMirror, vUv + shift * ${along.toFixed(2)} ) * ${weight.toFixed(2)}`).join(' + ')};
		} else seen = texture2D( tMirror, vUv );
		if ( water ) {
			response = ${WATER_RESPONSE.least.toFixed(2)} + ${(1 - WATER_RESPONSE.least).toFixed(2)} * pow( facing, ${WATER_RESPONSE.power.toFixed(1)} );
			shaded *= 1.0 - seen.a * mirror * response * ${WATER_COVER.toFixed(2)};
		}
		shaded += seen.rgb * mirror * response;
	}
	gl_FragColor = vec4( brokenPixel( shaded ) ? color.rgb : shaded, 1.0 );
}`,
};

export const mirrorRangeOf = (mirror: number): number => MIRROR_DRY_REACH + (MIRROR_REACH - MIRROR_DRY_REACH) * MathUtils.smoothstep(mirror, MIRROR_WET.from, MIRROR_WET.to);

export const edgeShareOf = (turnedDegrees: number): number => MathUtils.smoothstep(1 - Math.cos(MathUtils.degToRad(turnedDegrees)), BEVEL_TURN.from, BEVEL_TURN.to);

export const pixelsPerUnitAt = (projectionScaleY: number, heightPixels: number): number => (projectionScaleY * heightPixels) / 2;

export class HdPass extends Pass {
  private readonly occlusionTarget = new WebGLRenderTarget(1, 1, { type: UnsignedByteType, depthBuffer: false });
  private readonly occlusion = new ShaderMaterial({ ...OCCLUSION_SHADER, uniforms: UniformsUtils.clone(OCCLUSION_SHADER.uniforms), blending: NoBlending, depthTest: false, depthWrite: false });
  private readonly mirrorTargets = [0, 1].map(() => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false })) as [WebGLRenderTarget, WebGLRenderTarget];
  private readonly mirror = new ShaderMaterial({ ...MIRROR_SHADER, uniforms: UniformsUtils.clone(MIRROR_SHADER.uniforms), blending: NoBlending, depthTest: false, depthWrite: false });
  private readonly soften = new ShaderMaterial({ ...SOFTEN_SHADER, uniforms: UniformsUtils.clone(SOFTEN_SHADER.uniforms), blending: NoBlending, depthTest: false, depthWrite: false });
  private readonly composite = new ShaderMaterial({ ...COMPOSITE_SHADER, uniforms: UniformsUtils.clone(COMPOSITE_SHADER.uniforms), blending: NoBlending, depthTest: false, depthWrite: false });
  private readonly copy = new ShaderMaterial({ ...CopyShader, uniforms: UniformsUtils.clone(CopyShader.uniforms), blending: NoBlending, depthTest: false, depthWrite: false });
  private readonly quad = new FullScreenQuad(this.occlusion);
  private readonly viewInverse = { value: new Matrix4() };
  private height = 1;
  private camera: Camera | null = null;

  constructor() {
    super();
    this.enabled = false;
    for (const material of [this.mirror, this.composite]) Object.assign(material.uniforms, fieldWaterUniforms, { viewInverse: this.viewInverse });
  }

  watch(camera: Camera): void {
    this.camera = camera;
  }

  setBevel(on: boolean): void {
    this.composite.uniforms.bevelled!.value = on ? 1 : 0;
  }

  override setSize(width: number, height: number): void {
    this.height = Math.max(1, height);
    this.occlusionTarget.setSize(Math.max(1, width), Math.max(1, height));
    for (const target of this.mirrorTargets) target.setSize(Math.max(1, Math.round(width * MIRROR_SCALE)), Math.max(1, Math.round(height * MIRROR_SCALE)));
    for (const material of this.measured) material.uniforms.texel!.value.set(1 / Math.max(1, width), 1 / Math.max(1, height));
  }

  override render(renderer: WebGLRenderer, writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget): void {
    const depth = readBuffer.depthTexture;
    const target = this.renderToScreen ? null : writeBuffer;
    if (!depth || !this.camera) {
      this.copy.uniforms.tDiffuse!.value = readBuffer.texture;
      this.draw(renderer, this.copy, target);
      return;
    }
    const projection = this.camera.projectionMatrix.elements[5] ?? 1;
    const pixelsPerUnit = pixelsPerUnitAt(projection, this.height);
    for (const material of this.measured) {
      material.uniforms.tDepth!.value = depth;
      material.uniforms.projectionInverse!.value.copy(this.camera.projectionMatrixInverse);
      material.uniforms.pixelsPerUnit!.value = pixelsPerUnit;
    }
    this.viewInverse.value.copy(this.camera.matrixWorld);
    this.draw(renderer, this.occlusion, this.occlusionTarget);
    const [traced, smeared] = this.mirrorTargets;
    this.mirror.uniforms.projection!.value.copy(this.camera.projectionMatrix);
    this.mirror.uniforms.tDiffuse!.value = readBuffer.texture;
    this.draw(renderer, this.mirror, traced);
    for (const [from, to, x, y] of [[traced, smeared, 1, 0], [smeared, traced, 0, 1]] as const) {
      this.soften.uniforms.tMirror!.value = from.texture;
      this.soften.uniforms.along!.value.set(x, y);
      this.draw(renderer, this.soften, to);
    }
    this.composite.uniforms.tMirror!.value = traced.texture;
    this.composite.uniforms.tDiffuse!.value = readBuffer.texture;
    this.composite.uniforms.tOcclusion!.value = this.occlusionTarget.texture;
    this.draw(renderer, this.composite, target);
  }

  private get measured(): readonly ShaderMaterial[] {
    return [this.occlusion, this.mirror, this.soften, this.composite];
  }

  private draw(renderer: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.quad.material = material;
    renderer.setRenderTarget(target);
    this.quad.render(renderer);
  }

  override dispose(): void {
    this.occlusionTarget.dispose();
    for (const target of this.mirrorTargets) target.dispose();
    for (const material of this.measured) material.dispose();
    this.copy.dispose();
    this.quad.dispose();
  }
}

export { ACTOR_SHARE, BEVEL_MAX_PIXELS, BEVEL_NOTICE, BEVEL_SHARE, BEVEL_TURN, BLUR_DEPTH_TOLERANCE, EXPOSED, GLOW_FROM, GLOW_TO, MIRROR_BACKFACE, MIRROR_BLUR, MIRROR_BLUR_MAX_PIXELS, MIRROR_BLUR_MIN_PIXELS, MIRROR_BRIGHTEST, MIRROR_EDGE, MIRROR_FAR_FADE, MIRROR_MAX_PIXELS, MIRROR_MINIMUM, MIRROR_REFINE, MIRROR_RESPONSE, MIRROR_SCALE, MIRROR_SMEAR, MIRROR_SMEAR_PIXELS, MIRROR_START_PIXELS, MIRROR_STEPS, MIRROR_THICKNESS, MIRROR_WET, OCCLUSION_BIAS, OCCLUSION_FADE, OCCLUSION_MAX_PIXELS, OCCLUSION_MIN_PIXELS, OCCLUSION_RADIUS, OCCLUSION_SAMPLES, OCCLUSION_STRENGTH, POOLED, RIDGE_GAIN, RIDGE_PIXELS, RIDGE_SILHOUETTE, RIPPLE_CALM, RIPPLE_REACH, RIPPLE_SHIFT, RIPPLE_TAPS, VALLEY_GAIN, WATER_COVER, WATER_MAX_PIXELS, WATER_RESPONSE };
