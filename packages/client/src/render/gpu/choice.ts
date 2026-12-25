export const RENDER_BACKENDS = ['webgl', 'webgpu', 'webgpu-gl2'] as const;
export type RenderBackend = (typeof RENDER_BACKENDS)[number];

export const POOL_FEATURE = 'indirect-first-instance';

export interface GpuAdapter {
  readonly features: { has(name: string): boolean };
  readonly info?: { readonly isFallbackAdapter?: boolean };
}

let chosen: RenderBackend = 'webgl';

export const askedBackend = (search: string): RenderBackend | null => {
  const asked = new URLSearchParams(search).get('renderer');
  return RENDER_BACKENDS.find((backend) => backend === asked) ?? null;
};

const outrunsWebgl = ({ features, info }: GpuAdapter): boolean => features.has(POOL_FEATURE) && !info?.isFallbackAdapter;

export function backendFor(asked: RenderBackend | null, adapter: GpuAdapter | null, constrained: boolean): RenderBackend {
  if (asked === 'webgl' || asked === 'webgpu-gl2') return asked;
  if (!adapter) return 'webgl';
  return asked === 'webgpu' || (!constrained && outrunsWebgl(adapter)) ? 'webgpu' : 'webgl';
}

export function addressWith(backend: RenderBackend, href: string): string {
  const address = new URL(href);
  address.searchParams.set('renderer', backend);
  return address.href;
}

export function chooseBackend(backend: RenderBackend): void {
  chosen = backend;
}

export const chosenBackend = (): RenderBackend => chosen;

export const drawsWithNodes = (): boolean => chosen !== 'webgl';
