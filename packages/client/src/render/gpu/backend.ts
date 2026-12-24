import type { Camera, Scene } from 'three';
import type { FramePipeline } from '../framePipeline.ts';
import { WebglFrame } from '../webglFrame.ts';
import { chosenBackend, chooseBackend, drawsWithNodes } from './choice.ts';

let gpu: typeof import('./gpuFrame.ts') | null = null;

async function hasAdapter(): Promise<boolean> {
  try {
    const { gpu: entry } = navigator as Navigator & { readonly gpu?: { requestAdapter(options: object): Promise<unknown> } };
    return (await entry?.requestAdapter({ powerPreference: 'high-performance' })) != null;
  } catch {
    return false;
  }
}

export async function prepareRenderer(): Promise<void> {
  chooseBackend(location.search, await hasAdapter());
  if (drawsWithNodes()) gpu = await import('./gpuFrame.ts');
}

export const createFrame = (canvas: HTMLCanvasElement, scene: Scene, camera: Camera, exposure: number): FramePipeline =>
  gpu ? new gpu.GpuFrame(canvas, scene, camera, exposure, chosenBackend() === 'webgpu-gl2') : new WebglFrame(canvas, scene, camera, exposure);
