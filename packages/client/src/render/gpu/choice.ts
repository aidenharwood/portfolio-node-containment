export const RENDER_BACKENDS = ['webgl', 'webgpu', 'webgpu-gl2'] as const;
export type RenderBackend = (typeof RENDER_BACKENDS)[number];

let chosen: RenderBackend = 'webgl';

export const askedBackend = (search: string): RenderBackend => {
  const asked = new URLSearchParams(search).get('renderer');
  return RENDER_BACKENDS.find((backend) => backend === asked) ?? 'webgl';
};

export const backendFor = (asked: RenderBackend, hasWebGpu: boolean): RenderBackend => (asked === 'webgpu' && !hasWebGpu ? 'webgl' : asked);

export function chooseBackend(backend: RenderBackend): void {
  chosen = backend;
}

export const chosenBackend = (): RenderBackend => chosen;

export const drawsWithNodes = (): boolean => chosen !== 'webgl';
