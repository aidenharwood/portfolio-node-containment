import { ACESFilmicToneMapping, SRGBColorSpace, WebGLRenderer, type Camera, type Scene } from 'three';
import { programsLinked } from './linking.ts';

export interface PreviewSize {
  readonly width: number;
  readonly height: number;
}

export interface PreviewRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly ready: boolean;
  warm(scene: Scene, camera: Camera): void;
  draw(scene: Scene, camera: Camera, size: PreviewSize): void;
  drawOnto(canvas: HTMLCanvasElement, scene: Scene, camera: Camera): void;
  forget(canvas: HTMLCanvasElement): void;
}

export function copyOnto(canvas: HTMLCanvasElement, preview: PreviewRenderer): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  context.drawImage(preview.canvas, 0, 0, width, height, 0, 0, width, height);
}

export class WebglPreview implements PreviewRenderer {
  private readonly renderer: WebGLRenderer;

  constructor(exposure: number) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(1, 1, false);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = exposure;
    this.renderer.setClearColor(0x000000, 0);
  }

  get canvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  get ready(): boolean {
    return programsLinked(this.renderer);
  }

  warm(scene: Scene, camera: Camera): void {
    this.renderer.compile(scene, camera);
  }

  draw(scene: Scene, camera: Camera, { width, height }: PreviewSize): void {
    const sheet = this.renderer.domElement;
    if (sheet.width < width || sheet.height < height) this.renderer.setSize(Math.max(sheet.width, width), Math.max(sheet.height, height), false);
    this.renderer.setViewport(0, sheet.height - height, width, height);
    this.renderer.setScissor(0, sheet.height - height, width, height);
    this.renderer.setScissorTest(true);
    this.renderer.clear();
    this.renderer.render(scene, camera);
  }

  drawOnto(canvas: HTMLCanvasElement, scene: Scene, camera: Camera): void {
    this.draw(scene, camera, canvas);
    copyOnto(canvas, this);
  }

  forget(): void {}
}
