import { ACESFilmicToneMapping, SRGBColorSpace, Vector2, type Camera, type Scene } from 'three';
import { CanvasTarget, WebGPURenderer } from 'three/webgpu';
import { copyOnto, type PreviewRenderer, type PreviewSize } from '../previewRenderer.ts';
import { POOL_FEATURE } from './choice.ts';
import { reopenWithWebglOnLoss } from './deviceLoss.ts';
import { uploadFieldTextures } from './fieldNodes.ts';
import { drawDescribedMaterials } from './materialLibrary.ts';

let shared: WebGPURenderer | null = null;

export async function openPreviews(throughWebgl: boolean): Promise<boolean> {
  const renderer = new WebGPURenderer({ antialias: true, alpha: true, forceWebGL: throughWebgl });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);
  drawDescribedMaterials(renderer);
  await renderer.init();
  const native = 'isWebGPUBackend' in renderer.backend;
  if (!native && !throughWebgl) throw new Error('The browser gave no WebGPU device.');
  reopenWithWebglOnLoss(renderer);
  shared = renderer;
  return native && renderer.hasFeature(POOL_FEATURE);
}

export class GpuPreview implements PreviewRenderer {
  readonly canvas = document.createElement('canvas');
  private readonly renderer: WebGPURenderer;
  private readonly target: CanvasTarget;
  private readonly exposure: number;
  private readonly size = new Vector2();
  private readonly live = new Map<HTMLCanvasElement, CanvasTarget>();
  private warming = 0;

  constructor(exposure: number) {
    if (!shared) throw new Error('Previews are drawn before the renderer is prepared.');
    this.renderer = shared;
    this.exposure = exposure;
    this.target = new CanvasTarget(this.canvas);
    this.target.setPixelRatio(1);
    this.target.setSize(1, 1, false);
  }

  get ready(): boolean {
    return this.warming === 0;
  }

  warm(scene: Scene, camera: Camera): void {
    this.warming++;
    this.renderer.setCanvasTarget(this.target);
    void this.renderer.compileAsync(scene, camera).finally(() => {
      this.warming--;
    });
  }

  draw(scene: Scene, camera: Camera, { width, height }: PreviewSize): void {
    const { canvas, target } = this;
    if (canvas.width < width || canvas.height < height) target.setSize(Math.max(canvas.width, width), Math.max(canvas.height, height), false);
    target.setViewport(0, 0, width, height);
    this.render(target, scene, camera);
  }

  drawOnto(canvas: HTMLCanvasElement, scene: Scene, camera: Camera): void {
    if (!('isWebGPUBackend' in this.renderer.backend)) {
      this.draw(scene, camera, canvas);
      copyOnto(canvas, this);
      return;
    }
    let target = this.live.get(canvas);
    if (!target) this.live.set(canvas, (target = new CanvasTarget(canvas)));
    const { width, height } = target.getSize(this.size);
    if (width !== canvas.width || height !== canvas.height) target.setSize(canvas.width, canvas.height, false);
    this.render(target, scene, camera);
  }

  forget(canvas: HTMLCanvasElement): void {
    this.live.get(canvas)?.dispose();
    this.live.delete(canvas);
  }

  private render(target: CanvasTarget, scene: Scene, camera: Camera): void {
    const { renderer } = this;
    renderer.toneMappingExposure = this.exposure;
    renderer.setCanvasTarget(target);
    uploadFieldTextures(renderer);
    renderer.render(scene, camera);
  }
}
