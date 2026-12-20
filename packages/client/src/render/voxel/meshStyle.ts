import type { Renderer } from '../../state/gameSettings.ts';

let current: Renderer = 'voxel';

export const renderStyle = (): Renderer => current;

export function setRenderStyle(style: Renderer): void {
  current = style;
}

export const facetted = (): boolean => current === 'lowpoly' || current === 'hd';
export const shaped = (): boolean => current === 'hd';

export const retro = (): boolean => current === 'retro';

export const groundField = (): boolean => current !== 'voxel';
