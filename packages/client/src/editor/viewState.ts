import type { DistrictId, LevelId, TilePoint } from '@containment/shared';

export const PLAN_LAYERS = ['tiles', 'rooms', 'objects', 'dressing', 'npcs', 'lights', 'decals', 'land', 'squares', 'issues', 'roofs'] as const;
export type PlanLayer = (typeof PLAN_LAYERS)[number];

export type ViewMode = 'split' | '2d' | '3d';

export interface ViewState {
  readonly district: DistrictId;
  readonly level?: LevelId;
  readonly land?: string;
  readonly room?: string;
  readonly view: ViewMode;
  readonly yaw: number;
  readonly pitch: number;
  readonly zoom: number;
  readonly focus?: TilePoint;
  readonly layers: readonly PlanLayer[];
  readonly hd?: boolean;
}

const DEFAULTS = { view: 'split' as ViewMode, yaw: 45, pitch: 55, zoom: 1, layers: PLAN_LAYERS };
const MIN_ZOOM = 0.02;
const MAX_ZOOM = 8;
const VIEWS: readonly ViewMode[] = ['split', '2d', '3d'];

const numberOf = (text: string | null, fallback: number): number => {
  if (text === null || text.trim() === '') return fallback;
  const value = Number(text);
  return Number.isFinite(value) ? value : fallback;
};

const focusOf = (text: string | null): TilePoint | undefined => {
  const match = text === null ? null : /^(-?\d+),(-?\d+)$/.exec(text);
  return match ? { x: Number(match[1]), y: Number(match[2]) } : undefined;
};

export function readViewState(search: string, known: ReadonlySet<DistrictId>, levels: ReadonlySet<LevelId> = new Set(), lands: ReadonlySet<string> = new Set()): ViewState {
  const params = new URLSearchParams(search);
  const requested = params.get('district');
  const district = requested !== null && known.has(requested) ? requested : ([...known][0] ?? '');
  const view = VIEWS.find((mode) => mode === params.get('view')) ?? DEFAULTS.view;
  const layersText = params.get('layers');
  const layers = layersText === null ? DEFAULTS.layers : PLAN_LAYERS.filter((layer) => layersText.split(',').includes(layer));
  const room = params.get('room');
  const level = params.get('level');
  const land = params.get('land');
  const knownLevel = level !== null && levels.has(level);
  const focus = focusOf(params.get('focus'));
  return {
    district,
    ...(knownLevel ? { level } : {}),
    ...(!knownLevel && land !== null && lands.has(land) ? { land } : {}),
    ...(room === null || room === '' ? {} : { room }),
    view,
    yaw: numberOf(params.get('yaw'), DEFAULTS.yaw),
    pitch: numberOf(params.get('pitch'), DEFAULTS.pitch),
    zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, numberOf(params.get('zoom'), DEFAULTS.zoom))),
    ...(focus ? { focus } : {}),
    layers,
    ...(params.get('hd') === '1' ? { hd: true } : {}),
  };
}

export function writeViewState(state: ViewState): string {
  const params = new URLSearchParams();
  params.set('district', state.district);
  if (state.level) params.set('level', state.level);
  else if (state.land) params.set('land', state.land);
  if (state.room) params.set('room', state.room);
  params.set('view', state.view);
  params.set('yaw', String(Math.round(state.yaw * 10) / 10));
  params.set('pitch', String(Math.round(state.pitch * 10) / 10));
  params.set('zoom', String(Math.round(state.zoom * 1000) / 1000));
  if (state.focus) params.set('focus', `${state.focus.x},${state.focus.y}`);
  params.set('layers', state.layers.join(','));
  if (state.hd) params.set('hd', '1');
  return `?${params.toString()}`;
}
