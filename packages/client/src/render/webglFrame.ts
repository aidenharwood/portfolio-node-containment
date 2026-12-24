import { ACESFilmicToneMapping, CustomBlending, DepthTexture, HalfFloatType, OneFactor, PCFShadowMap, SRGBColorSpace, Vector2, WebGLRenderer, WebGLRenderTarget, ZeroFactor, type Camera, type DirectionalLight, type Object3D, type Scene } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BLOOM_KNEE, BLOOM_PEAK, BLOOM_THRESHOLD, createFrameLook, EDGE_CONTRAST, EDGE_FLOOR, EDGE_SPAN, finishNeeded, HOT_FROM, HOT_TO, type FrameLook, type FramePipeline } from './framePipeline.ts';
import { HdPass } from './hdPass.ts';
import { programsLinked } from './linking.ts';
import { BROKEN_PIXEL, HEALED_PIXEL, modernise } from './surface/soundPixels.ts';

const SMOOTH_EDGES = `float edgeLuma( vec3 c ) { return dot( c, vec3( 0.299, 0.587, 0.114 ) ); }
vec3 smoothEdge( vec2 uv, vec3 here ) {
  vec2 half_ = texel * 0.5;
  float nw = edgeLuma( texture2D( tDiffuse, uv + vec2( -half_.x, half_.y ) ).rgb );
  float ne = edgeLuma( texture2D( tDiffuse, uv + half_ ).rgb );
  float sw = edgeLuma( texture2D( tDiffuse, uv - half_ ).rgb );
  float se = edgeLuma( texture2D( tDiffuse, uv + vec2( half_.x, -half_.y ) ).rgb );
  float middle = edgeLuma( texture2D( tDiffuse, uv ).rgb );
  float low = min( middle, min( min( nw, ne ), min( sw, se ) ) );
  float high = max( middle, max( max( nw, ne ), max( sw, se ) ) );
  if ( high - low < max( ${EDGE_FLOOR.toFixed(3)}, high * ${EDGE_CONTRAST.toFixed(3)} ) ) return here;
  vec2 along = vec2( ( sw + se ) - ( nw + ne ), ( nw + sw ) - ( ne + se ) );
  float shrink = max( ( nw + ne + sw + se ) * 0.03125, 0.0078125 );
  along = clamp( along / ( min( abs( along.x ), abs( along.y ) ) + shrink ), - ${EDGE_SPAN.toFixed(1)}, ${EDGE_SPAN.toFixed(1)} ) * texel;
  vec3 close = 0.5 * ( texture2D( tDiffuse, uv - along / 6.0 ).rgb + texture2D( tDiffuse, uv + along / 6.0 ).rgb );
  vec3 wide = close * 0.5 + 0.25 * ( texture2D( tDiffuse, uv - along * 0.5 ).rgb + texture2D( tDiffuse, uv + along * 0.5 ).rgb );
  float found = edgeLuma( wide );
  return found < low || found > high ? close : wide;
}`;
const FINISH_SHADER = {
  uniforms: { tDiffuse: { value: null }, texel: { value: new Vector2(1, 1) }, sharpen: { value: 0.15 }, grade: { value: 1 }, saturation: { value: 1 }, curve: { value: 0 }, toe: { value: 0 }, vignette: { value: 0 }, grain: { value: 1 }, time: { value: 0 }, smoothing: { value: 1 } },
  vertexShader: `varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,
  fragmentShader: `uniform sampler2D tDiffuse;
uniform vec2 texel;
uniform float sharpen;
uniform float grade;
uniform float saturation;
uniform float curve;
uniform float toe;
uniform float vignette;
uniform float grain;
uniform float time;
uniform float smoothing;
varying vec2 vUv;
${SMOOTH_EDGES}
float hash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
void main() {
  vec3 c = texture2D( tDiffuse, vUv ).rgb;
  vec3 n = texture2D( tDiffuse, vUv + vec2( texel.x, 0.0 ) ).rgb + texture2D( tDiffuse, vUv - vec2( texel.x, 0.0 ) ).rgb + texture2D( tDiffuse, vUv + vec2( 0.0, texel.y ) ).rgb + texture2D( tDiffuse, vUv - vec2( 0.0, texel.y ) ).rgb;
  c = max( c + ( c * 4.0 - n ) * sharpen, 0.0 );
  if ( smoothing > 0.0 ) c = smoothEdge( vUv, c );
  float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
  vec3 g = mix( vec3( l ), c, saturation );
  g = mix( g, g * g * ( 3.0 - 2.0 * g ), curve );
  g += vec3( -0.012, 0.004, 0.014 ) * ( 1.0 - smoothstep( 0.0, 0.45, l ) );
  g += vec3( 0.012, -0.004, 0.010 ) * smoothstep( 0.55, 1.0, l );
  g += toe * ( 1.0 - smoothstep( 0.0, 0.5, l ) );
  c = mix( c, g, grade );
  vec2 v = vUv - 0.5;
  c *= 1.0 - vignette * smoothstep( 0.35, 0.95, dot( v, v ) * 2.0 );
  float d = hash( gl_FragCoord.xy + fract( time ) * 61.0 ) + hash( gl_FragCoord.xy * 1.7 + 19.0 + fract( time ) * 37.0 ) - 1.0;
  gl_FragColor = vec4( c + d * mix( 0.5, 1.0, grain ) / 255.0, 1.0 );
}`,
};

const BRIGHT_PASS_SHADER = `uniform sampler2D tDiffuse;
uniform vec2 sourceTexel;
uniform float luminosityThreshold;
uniform float smoothWidth;
varying vec2 vUv;
${BROKEN_PIXEL}
vec3 brightPart( vec2 uv ) {
  vec3 c = texture2D( tDiffuse, uv ).rgb;
  if ( brokenPixel( c ) ) return vec3( 0.0 );
  float peak = max( c.r, max( c.g, c.b ) );
  float soft = clamp( peak - luminosityThreshold + smoothWidth, 0.0, 2.0 * smoothWidth );
  soft = soft * soft / ( 4.0 * smoothWidth + 1e-5 );
  float excess = max( soft, peak - luminosityThreshold );
  float kept = min( excess, ${BLOOM_PEAK.toFixed(2)} );
  return c * ( kept / max( peak, 1e-4 ) );
}
void main() {
  vec2 o = sourceTexel;
  vec3 c = brightPart( vUv + vec2( -o.x, -o.y ) ) + brightPart( vUv + vec2( o.x, -o.y ) ) + brightPart( vUv + vec2( -o.x, o.y ) ) + brightPart( vUv + vec2( o.x, o.y ) );
  gl_FragColor = vec4( c * 0.25, 1.0 );
}`;

const BUILT_IN_BLOOM_GAIN = 3;

export class WebglFrame implements FramePipeline {
  readonly look: FrameLook;
  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly scenePass: RenderPass;
  private readonly hdPass = new HdPass();
  private readonly bloom: UnrealBloomPass;
  private readonly output = new OutputPass();
  private readonly finish = new ShaderPass(FINISH_SHADER);
  private readonly hotCore = { value: 0 };
  private readonly healTexel = { value: new Vector2(1, 1) };

  constructor(canvas: HTMLCanvasElement, scene: Scene, camera: Camera, exposure: number) {
    this.look = createFrameLook(exposure);
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = exposure;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.bloom = new UnrealBloomPass(new Vector2(256, 256), this.look.bloomStrength, this.look.bloomRadius, BLOOM_THRESHOLD);
    this.composer = new EffectComposer(this.renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
    this.scenePass = new RenderPass(scene, camera);
    this.composer.addPass(this.scenePass);
    this.composer.addPass(this.hdPass);
    this.composer.addPass(this.bloom);
    Object.assign(this.output.uniforms, { hotCore: this.hotCore, healTexel: this.healTexel });
    this.output.material.fragmentShader = this.output.material.fragmentShader
      .replace('uniform sampler2D tDiffuse;', `uniform sampler2D tDiffuse;\nuniform float hotCore;\nuniform vec2 healTexel;\n${HEALED_PIXEL}`)
      .replace('gl_FragColor = texture2D( tDiffuse, vUv );', `gl_FragColor = healedPixel( tDiffuse, vUv, healTexel );\nfloat hotPeak = max( max( gl_FragColor.r, gl_FragColor.g ), gl_FragColor.b );\ngl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( hotPeak ), smoothstep( ${HOT_FROM.toFixed(2)}, ${HOT_TO.toFixed(2)}, hotPeak ) * hotCore );`);
    modernise(this.output.material);
    this.composer.addPass(this.output);
    this.composer.addPass(this.finish);
    const highPass = this.bloom.materialHighPassFilter;
    highPass.uniforms['smoothWidth']!.value = BLOOM_KNEE;
    highPass.uniforms['sourceTexel'] = { value: new Vector2(1, 1) };
    highPass.fragmentShader = BRIGHT_PASS_SHADER;
    highPass.needsUpdate = true;
    const blend = this.bloom.blendMaterial;
    blend.blending = CustomBlending;
    blend.blendSrc = OneFactor;
    blend.blendDst = OneFactor;
    blend.blendSrcAlpha = ZeroFactor;
    blend.blendDstAlpha = OneFactor;
  }

  get ready(): boolean {
    return programsLinked(this.renderer);
  }

  get height(): number {
    return this.renderer.domElement.height;
  }

  get hd(): boolean {
    return this.hdPass.enabled;
  }

  setHd(on: boolean): void {
    this.hdPass.enabled = on;
    for (const target of [this.composer.renderTarget1, this.composer.renderTarget2]) {
      target.depthTexture?.dispose();
      target.depthTexture = on ? new DepthTexture(target.width, target.height) : null;
      target.dispose();
    }
  }

  setBevel(on: boolean): void {
    this.hdPass.setBevel(on);
  }

  setSamples(samples: number): void {
    for (const target of [this.composer.renderTarget1, this.composer.renderTarget2]) {
      if (target.samples === samples) continue;
      target.samples = samples;
      target.dispose();
    }
  }

  setSize(width: number, height: number, pixelRatio: number): void {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    for (const texel of [this.finish.uniforms.texel!, this.bloom.materialHighPassFilter.uniforms['sourceTexel']!, this.healTexel]) texel.value.set(1 / Math.max(1, width * pixelRatio), 1 / Math.max(1, height * pixelRatio));
  }

  moveTo(scene: Scene, camera: Camera): void {
    this.scenePass.scene = scene;
    this.scenePass.camera = camera;
    this.hdPass.watch(camera);
  }

  prepareLight(): void {}

  resetShadow(light: DirectionalLight): void {
    light.shadow.map?.dispose();
    light.shadow.map = null;
  }

  warm(root: Object3D, scene: Scene, camera: Camera): void {
    const target = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.composer.renderTarget1);
    this.renderer.compile(root, camera, scene);
    this.renderer.setRenderTarget(target);
  }

  render(delta: number): void {
    this.applyLook();
    this.composer.render(delta);
  }

  renderPlain(scene: Scene, camera: Camera): void {
    this.renderer.render(scene, camera);
  }

  dispose(): void {
    this.hdPass.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }

  release(): void {
    this.renderer.forceContextLoss();
  }

  private applyLook(): void {
    const { look } = this;
    this.renderer.toneMappingExposure = look.exposure;
    this.hotCore.value = look.hotCore;
    this.bloom.enabled = look.glow;
    this.bloom.strength = look.bloomStrength / BUILT_IN_BLOOM_GAIN;
    this.bloom.radius = look.bloomRadius;
    this.finish.enabled = finishNeeded(look);
    for (const name of ['sharpen', 'grade', 'saturation', 'curve', 'toe', 'vignette', 'grain', 'smoothing', 'time'] as const) this.finish.uniforms[name]!.value = look[name];
  }
}
