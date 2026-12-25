import type { Camera, Scene } from 'three';
import type { FramePipeline } from '../framePipeline.ts';
import type { PropPool } from '../world/propPool.ts';
import { isConstrained } from '../../state/deviceBudget.ts';
import { WebglPreview, type PreviewRenderer } from '../previewRenderer.ts';
import { WebglFrame } from '../webglFrame.ts';
import { askedBackend, backendFor, chosenBackend, chooseBackend, drawsWithNodes, type GpuAdapter } from './choice.ts';

type GpuModules = typeof import('./gpuFrame.ts') & typeof import('./gpuPreview.ts') & typeof import('./gpuPropPool.ts');

let gpu: GpuModules | null = null;
let pools = false;

async function findAdapter(): Promise<GpuAdapter | null> {
  try {
    const { gpu: entry } = navigator as Navigator & { readonly gpu?: { requestAdapter(options: object): Promise<GpuAdapter | null> } };
    return (await entry?.requestAdapter({ powerPreference: 'high-performance' })) ?? null;
  } catch {
    return null;
  }
}

const throughWebgl = (): boolean => chosenBackend() === 'webgpu-gl2';

export async function prepareRenderer(): Promise<void> {
  const asked = askedBackend(location.search);
  chooseBackend(backendFor(asked, asked === 'webgl' ? null : await findAdapter(), isConstrained()));
  if (!drawsWithNodes()) return;
  try {
    const [frames, previews, props] = await Promise.all([import('./gpuFrame.ts'), import('./gpuPreview.ts'), import('./gpuPropPool.ts')]);
    pools = await previews.openPreviews(throughWebgl());
    gpu = { ...frames, ...previews, ...props };
  } catch (error) {
    console.warn('WebGPU did not start, so WebGL draws instead.', error);
    chooseBackend('webgl');
  }
}

export const createFrame = (canvas: HTMLCanvasElement, scene: Scene, camera: Camera, exposure: number): FramePipeline =>
  gpu ? new gpu.GpuFrame(canvas, scene, camera, exposure, throughWebgl()) : new WebglFrame(canvas, scene, camera, exposure);

export const createPreview = (exposure: number): PreviewRenderer => (gpu ? new gpu.GpuPreview(exposure) : new WebglPreview(exposure));

export const createPropPool = (): PropPool | null => (gpu && pools ? new gpu.PropSet() : null);
