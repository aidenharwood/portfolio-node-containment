import { ACESFilmicToneMapping, SRGBColorSpace, type Camera, type Scene } from 'three';
import { CanvasTarget, WebGPURenderer } from 'three/webgpu';
import type { PreviewRenderer, PreviewSize } from '../previewRenderer.ts';
import { uploadFieldTextures } from './fieldNodes.ts';
import { drawDescribedMaterials } from './materialLibrary.ts';

let shared: WebGPURenderer | null = null;

const FIRST_INSTANCE = 'indirect-first-instance';

export async function openPreviews(throughWebgl: boolean): Promise<boolean> {
  const renderer = new WebGPURenderer({ antialias: true, alpha: true, forceWebGL: throughWebgl });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);
  drawDescribedMaterials(renderer);
  await renderer.init();
  shared = renderer;
  return 'isWebGPUBackend' in renderer.backend && renderer.hasFeature(FIRST_INSTANCE);
}

export class GpuPreview implements PreviewRenderer {
  readonly canvas = document.createElement('canvas');
  private readonly renderer: WebGPURenderer;
  private readonly target: CanvasTarget;
  private readonly exposure: number;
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
    const { canvas, renderer, target } = this;
    if (canvas.width < width || canvas.height < height) target.setSize(Math.max(canvas.width, width), Math.max(canvas.height, height), false);
    target.setViewport(0, 0, width, height);
    renderer.toneMappingExposure = this.exposure;
    renderer.setCanvasTarget(target);
    uploadFieldTextures(renderer);
    renderer.render(scene, camera);
  }
}
