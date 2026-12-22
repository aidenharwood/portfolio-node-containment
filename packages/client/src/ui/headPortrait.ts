import type { CharacterAppearance, ItemId } from '@containment/shared';
import { portraitStudio } from '../render/portraitStudio.ts';

export interface HeadPortrait {
  readonly element: HTMLCanvasElement;
  show(appearance: CharacterAppearance, gear?: readonly ItemId[]): void;
}

export function createHeadPortrait(size: number): HeadPortrait {
  const element = document.createElement('canvas');
  const pixels = Math.round(size * Math.min(window.devicePixelRatio || 1, 2));
  element.className = 'head-portrait';
  element.width = pixels;
  element.height = pixels;
  element.setAttribute('aria-hidden', 'true');
  return { element, show: (appearance, gear = []) => portraitStudio().headShot(element, { appearance, gear }) };
}
