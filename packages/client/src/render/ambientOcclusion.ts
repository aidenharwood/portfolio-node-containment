import { DepthTexture, LinearFilter, Matrix4, RedFormat, ShaderMaterial, UnsignedByteType, UnsignedIntType, Vector2, WebGLRenderTarget, type PerspectiveCamera, type WebGLRenderer } from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

export const OCCLUSION_SAMPLES = 16;
const OCCLUSION_RADIUS = 0.55;
const OCCLUSION_STRENGTH = 1.1;
const OCCLUSION_BIAS = 0.012;
const OCCLUSION_FADE = { from: 28, to: 60 } as const;
const OCCLUSION_BRIGHT = { from: 0.9, to: 1.6 } as const;
const OCCLUSION_DEPTH_SHARPNESS = 24;

const QUAD_VERTEX = `varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`;

const OCCLUSION_FRAGMENT = `uniform sampler2D tDepth;
uniform mat4 cameraProjection;
uniform mat4 cameraInverseProjection;
uniform vec2 depthTexel;
varying vec2 vUv;
vec3 viewAt( vec2 uv ) {
  float depth = texture2D( tDepth, uv ).x;
  vec4 view = cameraInverseProjection * vec4( vec3( uv, depth ) * 2.0 - 1.0, 1.0 );
  return view.xyz / view.w;
}
void main() {
  float depth = texture2D( tDepth, vUv ).x;
  if ( depth >= 1.0 ) {
    gl_FragColor = vec4( 1.0 );
    return;
  }
  vec3 centre = viewAt( vUv );
  float distance = - centre.z;
  if ( distance > ${OCCLUSION_FADE.to.toFixed(1)} ) {
    gl_FragColor = vec4( 1.0 );
    return;
  }
  vec3 right = viewAt( vUv + vec2( depthTexel.x, 0.0 ) ) - centre;
  vec3 left = centre - viewAt( vUv - vec2( depthTexel.x, 0.0 ) );
  vec3 up = viewAt( vUv + vec2( 0.0, depthTexel.y ) ) - centre;
  vec3 down = centre - viewAt( vUv - vec2( 0.0, depthTexel.y ) );
  vec3 normal = normalize( cross( abs( right.z ) < abs( left.z ) ? right : left, abs( up.z ) < abs( down.z ) ? up : down ) );
  vec2 reach = vec2( cameraProjection[ 0 ][ 0 ], cameraProjection[ 1 ][ 1 ] ) * ( 0.5 * ${OCCLUSION_RADIUS.toFixed(3)} / distance );
  float turn = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
  float occlusion = 0.0;
  for ( int i = 0; i < ${OCCLUSION_SAMPLES}; i ++ ) {
    float along = ( float( i ) + 0.5 ) / ${OCCLUSION_SAMPLES.toFixed(1)};
    float angle = turn + float( i ) * 2.3999632;
    vec2 offset = vec2( cos( angle ), sin( angle ) ) * reach * sqrt( along );
    vec3 toward = viewAt( vUv + offset ) - centre;
    float span = dot( toward, toward );
    float range = 1.0 - smoothstep( ${(OCCLUSION_RADIUS * OCCLUSION_RADIUS).toFixed(4)}, ${(4 * OCCLUSION_RADIUS * OCCLUSION_RADIUS).toFixed(4)}, span );
    occlusion += range * max( 0.0, dot( toward, normal ) - ${OCCLUSION_BIAS.toFixed(4)} * distance ) / ( span + 0.02 );
  }
  float open = clamp( 1.0 - ${(OCCLUSION_STRENGTH * 2).toFixed(3)} * ${OCCLUSION_RADIUS.toFixed(3)} * occlusion / ${OCCLUSION_SAMPLES.toFixed(1)}, 0.0, 1.0 );
  open = mix( open, 1.0, smoothstep( ${OCCLUSION_FADE.from.toFixed(1)}, ${OCCLUSION_FADE.to.toFixed(1)}, distance ) );
  gl_FragColor = vec4( open, open, open, 1.0 );
}`;

const COMPOSITE_FRAGMENT = `uniform sampler2D tDiffuse;
uniform sampler2D tOcclusion;
uniform sampler2D tDepth;
uniform vec2 occlusionTexel;
uniform float cameraNear;
uniform float cameraFar;
varying vec2 vUv;
float distanceAt( vec2 uv ) {
  float ndc = texture2D( tDepth, uv ).x * 2.0 - 1.0;
  return 2.0 * cameraNear * cameraFar / ( cameraFar + cameraNear - ndc * ( cameraFar - cameraNear ) );
}
void main() {
  vec4 color = texture2D( tDiffuse, vUv );
  float centre = distanceAt( vUv );
  float total = 0.0;
  float weight = 0.0;
  for ( int y = -1; y <= 1; y ++ ) {
    for ( int x = -1; x <= 1; x ++ ) {
      vec2 at = vUv + vec2( float( x ), float( y ) ) * occlusionTexel;
      float w = ( x == 0 ? 2.0 : 1.0 ) * ( y == 0 ? 2.0 : 1.0 ) * exp( - ${OCCLUSION_DEPTH_SHARPNESS.toFixed(1)} * abs( distanceAt( at ) - centre ) / centre );
      total += texture2D( tOcclusion, at ).r * w;
      weight += w;
    }
  }
  float open = total / max( weight, 1e-4 );
  float peak = max( max( color.r, color.g ), color.b );
  open = mix( open, 1.0, smoothstep( ${OCCLUSION_BRIGHT.from.toFixed(2)}, ${OCCLUSION_BRIGHT.to.toFixed(2)}, peak ) );
  gl_FragColor = vec4( color.rgb * open, color.a );
}`;

export class AmbientOcclusionPass extends Pass {
  private readonly camera: PerspectiveCamera;
  private readonly target = new WebGLRenderTarget(1, 1, { type: UnsignedByteType, format: RedFormat, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly occlusion = new ShaderMaterial({
    uniforms: { tDepth: { value: null }, cameraProjection: { value: new Matrix4() }, cameraInverseProjection: { value: new Matrix4() }, depthTexel: { value: new Vector2(1, 1) } },
    vertexShader: QUAD_VERTEX,
    fragmentShader: OCCLUSION_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
  private readonly composite = new ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, tOcclusion: { value: this.target.texture }, tDepth: { value: null }, occlusionTexel: { value: new Vector2(1, 1) }, cameraNear: { value: 1 }, cameraFar: { value: 1000 } },
    vertexShader: QUAD_VERTEX,
    fragmentShader: COMPOSITE_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
  private readonly quad = new FullScreenQuad();

  constructor(camera: PerspectiveCamera) {
    super();
    this.camera = camera;
  }

  override setSize(width: number, height: number): void {
    const halfWidth = Math.max(1, Math.round(width / 2));
    const halfHeight = Math.max(1, Math.round(height / 2));
    this.target.setSize(halfWidth, halfHeight);
    this.occlusion.uniforms.depthTexel!.value.set(1 / Math.max(1, width), 1 / Math.max(1, height)).multiplyScalar(2);
    this.composite.uniforms.occlusionTexel!.value.set(1 / halfWidth, 1 / halfHeight);
  }

  override render(renderer: WebGLRenderer, writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget): void {
    const depth = readBuffer.depthTexture;
    if (!depth) return;
    const occlusion = this.occlusion.uniforms;
    occlusion.tDepth!.value = depth;
    occlusion.cameraProjection!.value.copy(this.camera.projectionMatrix);
    occlusion.cameraInverseProjection!.value.copy(this.camera.projectionMatrixInverse);
    this.quad.material = this.occlusion;
    renderer.setRenderTarget(this.target);
    this.quad.render(renderer);
    const composite = this.composite.uniforms;
    composite.tDiffuse!.value = readBuffer.texture;
    composite.tDepth!.value = depth;
    composite.cameraNear!.value = this.camera.near;
    composite.cameraFar!.value = this.camera.far;
    this.quad.material = this.composite;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  override dispose(): void {
    this.target.dispose();
    this.occlusion.dispose();
    this.composite.dispose();
    this.quad.dispose();
  }
}

export function attachDepth(target: WebGLRenderTarget, on: boolean): void {
  if (on === (target.depthTexture !== null)) return;
  target.depthTexture?.dispose();
  target.depthTexture = on ? new DepthTexture(target.width, target.height, UnsignedIntType) : null;
  target.dispose();
}
