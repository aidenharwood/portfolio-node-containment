import type { Camera, Scene } from 'three';
import type { FramePipeline } from '../framePipeline.ts';
import { WebglPreview, type PreviewRenderer } from '../previewRenderer.ts';
import { WebglFrame } from '../webglFrame.ts';
import { askedBackend, backendFor, chosenBackend, chooseBackend, drawsWithNodes } from './choice.ts';

type GpuModules = typeof import('./gpuFrame.ts') & typeof import('./gpuPreview.ts');

let gpu: GpuModules | null = null;

async function hasAdapter(): Promise<boolean> {
  try {
    const { gpu: entry } = navigator as Navigator & { readonly gpu?: { requestAdapter(options: object): Promise<unknown> } };
    return (await entry?.requestAdapter({ powerPreference: 'high-performance' })) != null;
  } catch {
    return false;
  }
}

const throughWebgl = (): boolean => chosenBackend() === 'webgpu-gl2';

export async function prepareRenderer(): Promise<void> {
  const asked = askedBackend(location.search);
  chooseBackend(backendFor(asked, asked === 'webgpu' && (await hasAdapter())));
  if (!drawsWithNodes()) return;
  const [frames, previews] = await Promise.all([import('./gpuFrame.ts'), import('./gpuPreview.ts')]);
  await previews.openPreviews(throughWebgl());
  gpu = { ...frames, ...previews };
}

export const createFrame = (canvas: HTMLCanvasElement, scene: Scene, camera: Camera, exposure: number): FramePipeline =>
  gpu ? new gpu.GpuFrame(canvas, scene, camera, exposure, throughWebgl()) : new WebglFrame(canvas, scene, camera, exposure);

export const createPreview = (exposure: number): PreviewRenderer => (gpu ? new gpu.GpuPreview(exposure) : new WebglPreview(exposure));
