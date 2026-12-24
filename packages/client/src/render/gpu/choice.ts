export const RENDER_BACKENDS = ['webgl', 'webgpu', 'webgpu-gl2'] as const;
export type RenderBackend = (typeof RENDER_BACKENDS)[number];

let chosen: RenderBackend = 'webgl';

export function backendFor(search: string, hasWebGpu: boolean): RenderBackend {
  const asked = new URLSearchParams(search).get('renderer');
  return RENDER_BACKENDS.find((backend) => backend === asked && (backend !== 'webgpu' || hasWebGpu)) ?? (hasWebGpu ? 'webgpu' : 'webgl');
}

export function chooseBackend(search: string, hasWebGpu: boolean): void {
  chosen = backendFor(search, hasWebGpu);
}

export const chosenBackend = (): RenderBackend => chosen;

export const drawsWithNodes = (): boolean => chosen !== 'webgl';
