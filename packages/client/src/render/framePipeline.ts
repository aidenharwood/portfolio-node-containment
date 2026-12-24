import type { Camera, DirectionalLight, Object3D, Scene } from 'three';

export const HOT_FROM = 2.2;
export const HOT_TO = 4.4;
export const EDGE_FLOOR = 0.045;
export const EDGE_CONTRAST = 0.14;
export const EDGE_SPANS = [1, 1.5, 2, 2, 2, 2, 4, 8] as const;
export const EDGE_DETAIL = 0.45;
export const BLOOM_THRESHOLD = 0.86;
export const BLOOM_KNEE = 0.14;
export const BLOOM_PEAK = 0.8;

export interface FrameLook {
  exposure: number;
  hotCore: number;
  glow: boolean;
  bloomStrength: number;
  bloomRadius: number;
  sharpen: number;
  grade: number;
  saturation: number;
  curve: number;
  toe: number;
  vignette: number;
  grain: number;
  smoothing: number;
  time: number;
}

export const createFrameLook = (exposure: number): FrameLook => ({ exposure, hotCore: 0, glow: true, bloomStrength: 0.6, bloomRadius: 0.35, sharpen: 0, grade: 1, saturation: 1, curve: 0, toe: 0, vignette: 0, grain: 1, smoothing: 1, time: 0 });

export const finishNeeded = ({ grade, vignette, grain, sharpen, smoothing }: FrameLook): boolean => grade > 0 || vignette > 0 || grain > 0 || sharpen > 0 || smoothing > 0;

export interface FramePipeline {
  readonly look: FrameLook;
  readonly ready: boolean;
  readonly height: number;
  readonly hd: boolean;
  setHd(on: boolean): void;
  setBevel(on: boolean): void;
  setSamples(samples: number): void;
  setSize(width: number, height: number, pixelRatio: number): void;
  moveTo(scene: Scene, camera: Camera): void;
  prepareLight(light: DirectionalLight): void;
  resetShadow(light: DirectionalLight): void;
  warm(root: Object3D, scene: Scene, camera: Camera): void;
  render(delta: number): void;
  renderPlain(scene: Scene, camera: Camera): void;
  dispose(): void;
  release(): void;
}
