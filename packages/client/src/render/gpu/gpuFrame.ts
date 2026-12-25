import { DepthTexture, HalfFloatType, LinearSRGBColorSpace, NoToneMapping, PCFShadowMap, PerspectiveCamera, RenderTarget, UnsignedByteType, Vector2, type Camera, type DirectionalLight, type Object3D, type Scene } from 'three';
import { NodeMaterial, QuadMesh, WebGPURenderer, type Node } from 'three/webgpu';
import { float, Fn, mix, PCFShadowFilter, texture, uniform } from 'three/tsl';
import BloomNode from 'three/addons/tsl/display/BloomNode.js';
import { createFrameLook, type FrameLook, type FramePipeline } from '../framePipeline.ts';
import { MIRROR_SCALE, pixelsPerUnitAt } from '../hdPass.ts';
import { SHADOW_RIM } from '../surface/fieldLights.ts';
import { reopenWithWebglOnLoss } from './deviceLoss.ts';
import { uploadFieldTextures } from './fieldNodes.ts';
import { preparePropPool, SHADOW_ONLY_LAYER } from './gpuPropPool.ts';
import { drawDescribedMaterials } from './materialLibrary.ts';
import type { Float, Vec3, Vec4 } from './nodes.ts';
import { createBrightPass, createHdNodes, finishedNode, gradedNode } from './screenNodes.ts';

function screenMaterial(name: string, fragmentNode: Node): NodeMaterial {
  const material = new NodeMaterial();
  material.name = name;
  material.fragmentNode = fragmentNode;
  material.depthTest = false;
  material.depthWrite = false;
  return material;
}

const plainTarget = (type: typeof HalfFloatType | typeof UnsignedByteType): RenderTarget => new RenderTarget(1, 1, { type, depthBuffer: false });

type ShadowInput = {
  readonly depthTexture: unknown;
  readonly shadowCoord: Vec3;
  readonly shadow: unknown;
  readonly depthLayer: unknown;
};

const rimmedShadow = Fn(({ depthTexture, shadowCoord, shadow, depthLayer }: ShadowInput) => {
  const { x, y } = shadowCoord;
  const rim = x.min(x.oneMinus()).min(y.min(y.oneMinus())).smoothstep(0, SHADOW_RIM);
  return mix(float(1), (PCFShadowFilter as unknown as (given: ShadowInput) => Float)({ depthTexture, shadowCoord, shadow, depthLayer }), rim);
});

class HdStage {
  readonly output = plainTarget(HalfFloatType);
  private readonly occlusion = plainTarget(UnsignedByteType);
  private readonly mirror = plainTarget(HalfFloatType);
  private readonly smear = plainTarget(HalfFloatType);
  private readonly nodes: ReturnType<typeof createHdNodes>;
  private readonly steps: readonly { readonly material: NodeMaterial; readonly target: RenderTarget }[];

  constructor(scene: RenderTarget, bevelled: boolean) {
    this.nodes = createHdNodes({ color: scene.texture, depth: scene.depthTexture!, occlusion: this.occlusion.texture, mirror: this.mirror.texture, smear: this.smear.texture });
    const { passes, uniforms } = this.nodes;
    uniforms.bevelled.value = bevelled ? 1 : 0;
    this.steps = [
      { material: screenMaterial('hd-occlusion', passes.occlusion), target: this.occlusion },
      { material: screenMaterial('hd-mirror', passes.mirror), target: this.mirror },
      { material: screenMaterial('hd-smear-across', passes.smearAcross), target: this.smear },
      { material: screenMaterial('hd-smear-down', passes.smearDown), target: this.mirror },
      { material: screenMaterial('hd-composite', passes.composite), target: this.output },
    ];
    this.setSize(scene.width, scene.height);
  }

  setBevel(on: boolean): void {
    this.nodes.uniforms.bevelled.value = on ? 1 : 0;
  }

  setSize(width: number, height: number): void {
    this.occlusion.setSize(width, height);
    this.output.setSize(width, height);
    for (const target of [this.mirror, this.smear]) target.setSize(Math.max(1, Math.round(width * MIRROR_SCALE)), Math.max(1, Math.round(height * MIRROR_SCALE)));
    this.nodes.uniforms.size.value.set(width, height);
    this.nodes.uniforms.texel.value.set(1 / width, 1 / height);
  }

  render(camera: Camera, draw: (material: NodeMaterial, target: RenderTarget) => void): void {
    const { uniforms } = this.nodes;
    uniforms.projection.value.copy(camera.projectionMatrix);
    uniforms.projectionInverse.value.copy(camera.projectionMatrixInverse);
    uniforms.viewInverse.value.copy(camera.matrixWorld);
    uniforms.pixelsPerUnit.value = pixelsPerUnitAt(camera.projectionMatrix.elements[5] ?? 1, this.output.height);
    if (camera instanceof PerspectiveCamera) uniforms.near.value = camera.near;
    for (const { material, target } of this.steps) draw(material, target);
  }

  dispose(): void {
    for (const { material, target } of this.steps) {
      material.dispose();
      target.dispose();
    }
  }
}

export class GpuFrame implements FramePipeline {
  readonly look: FrameLook;
  private readonly renderer: WebGPURenderer;
  private readonly quad = new QuadMesh(new NodeMaterial());
  private readonly texel = uniform(new Vector2(1, 1));
  private readonly graded = plainTarget(HalfFloatType);
  private scene: Scene;
  private camera: Camera;
  private samples = 4;
  private bevelled = true;
  private sceneTarget: RenderTarget;
  private hdStage: HdStage | null = null;
  private bloom: BloomNode | null = null;
  private grading: { readonly glowing: NodeMaterial; readonly plain: NodeMaterial };
  private readonly finish: NodeMaterial;
  private started = false;
  private light: DirectionalLight | null = null;
  private warming = 0;

  constructor(canvas: HTMLCanvasElement, scene: Scene, camera: Camera, exposure: number, throughWebgl: boolean) {
    this.look = createFrameLook(exposure);
    this.scene = scene;
    this.camera = camera;
    this.renderer = new WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', forceWebGL: throughWebgl });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    drawDescribedMaterials(this.renderer);
    reopenWithWebglOnLoss(this.renderer);
    this.sceneTarget = this.createSceneTarget(1, 1, false);
    this.grading = this.createGrading();
    this.finish = screenMaterial('finish', finishedNode(this.graded.texture, this.texel, this.look));
    void this.renderer.init().then(() => {
      this.started = true;
      canvas.dataset.backend = 'isWebGPUBackend' in this.renderer.backend ? 'webgpu' : 'webgl2-nodes';
    });
  }

  get ready(): boolean {
    return this.started && this.warming === 0;
  }

  get height(): number {
    return this.renderer.domElement.height;
  }

  get hd(): boolean {
    return this.hdStage !== null;
  }

  setHd(on: boolean): void {
    this.rebuildTargets(on);
  }

  setBevel(on: boolean): void {
    this.bevelled = on;
    this.hdStage?.setBevel(on);
  }

  setSamples(samples: number): void {
    if (samples === this.samples) return;
    this.samples = samples;
    this.rebuildTargets(this.hd);
  }

  setSize(width: number, height: number, pixelRatio: number): void {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    const { width: across, height: down } = this.renderer.getDrawingBufferSize(new Vector2()).max(new Vector2(1, 1));
    this.sceneTarget.setSize(across, down);
    this.graded.setSize(across, down);
    this.hdStage?.setSize(across, down);
    this.texel.value.set(1 / across, 1 / down);
  }

  moveTo(scene: Scene, camera: Camera): void {
    this.scene = scene;
    this.camera = camera;
  }

  prepareLight(light: DirectionalLight): void {
    this.light = light;
    light.shadow.filterNode = rimmedShadow as unknown as typeof light.shadow.filterNode;
    light.shadow.camera.layers.enable(SHADOW_ONLY_LAYER);
  }

  resetShadow(): void {}

  warm(root: Object3D, scene: Scene, camera: Camera): void {
    this.warming++;
    this.renderer.setRenderTarget(this.sceneTarget);
    const compiled = this.renderer.compileAsync(root, camera, scene);
    this.renderer.setRenderTarget(null);
    void compiled.finally(() => {
      this.warming--;
    });
  }

  render(): void {
    if (!this.started) return;
    uploadFieldTextures(this.renderer);
    preparePropPool(this.renderer, this.scene, this.camera, this.light);
    this.renderer.setRenderTarget(this.sceneTarget);
    this.renderer.render(this.scene, this.camera);
    this.hdStage?.render(this.camera, this.draw);
    const glowing = this.look.glow && this.bloom !== null;
    if (glowing) {
      this.bloom!.strength.value = this.look.bloomStrength;
      this.bloom!.radius.value = this.look.bloomRadius;
    }
    this.draw(glowing ? this.grading.glowing : this.grading.plain, this.graded);
    this.draw(this.finish, null);
  }

  renderPlain(scene: Scene, camera: Camera): void {
    if (!this.started) return;
    this.renderer.setRenderTarget(null);
    this.renderer.render(scene, camera);
  }

  dispose(): void {
    this.hdStage?.dispose();
    this.dropGrading();
    this.finish.dispose();
    this.graded.dispose();
    this.sceneTarget.depthTexture?.dispose();
    this.sceneTarget.dispose();
    void this.renderer.init().then(() => this.renderer.dispose());
  }

  release(): void {}

  private readonly draw = (material: NodeMaterial, target: RenderTarget | null): void => {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.quad.render(this.renderer);
  };

  private createSceneTarget(width: number, height: number, sampledDepth: boolean): RenderTarget {
    const target = new RenderTarget(width, height, { type: HalfFloatType, samples: this.samples });
    if (sampledDepth) target.depthTexture = new DepthTexture(width, height);
    return target;
  }

  private rebuildTargets(hd: boolean): void {
    const { width, height } = this.sceneTarget;
    this.hdStage?.dispose();
    this.dropGrading();
    this.sceneTarget.depthTexture?.dispose();
    this.sceneTarget.dispose();
    this.sceneTarget = this.createSceneTarget(width, height, hd);
    this.hdStage = hd ? new HdStage(this.sceneTarget, this.bevelled) : null;
    this.grading = this.createGrading();
  }

  private createGrading(): { readonly glowing: NodeMaterial; readonly plain: NodeMaterial } {
    const source = this.hdStage?.output.texture ?? this.sceneTarget.texture;
    this.bloom = new BloomNode(texture(source) as never, this.look.bloomStrength, this.look.bloomRadius, 0);
    (this.bloom as unknown as { highPassFn: unknown }).highPassFn = createBrightPass(this.texel);
    return {
      glowing: screenMaterial('grade-glowing', gradedNode(source, this.bloom as unknown as Vec4, this.texel, this.look)),
      plain: screenMaterial('grade', gradedNode(source, null, this.texel, this.look)),
    };
  }

  private dropGrading(): void {
    this.bloom?.dispose();
    this.bloom = null;
    this.grading.glowing.dispose();
    this.grading.plain.dispose();
  }
}
