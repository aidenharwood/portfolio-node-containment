import type { WebGPURenderer } from 'three/webgpu';
import { addressWith } from './choice.ts';

export function reopenWithWebglOnLoss(renderer: WebGPURenderer): void {
  const report = renderer.onDeviceLost;
  renderer.onDeviceLost = (info) => {
    report.call(renderer, info);
    location.replace(addressWith('webgl', location.href));
  };
}
