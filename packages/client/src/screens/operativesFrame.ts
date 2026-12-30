import { lineIcon } from '../hud/skillIcons.ts';
import type { FreeArea } from '../render/stage/framing.ts';
import type { OperativeStage } from '../render/stage/operativeStage.ts';
import { h } from '../ui/dom.ts';

export function stageWindow(stage: OperativeStage): { readonly element: HTMLElement } {
  const element = h('div', { className: 'operative-window' });
  stage.within((): FreeArea => {
    const bounds = element.getBoundingClientRect();
    const origin = stage.element.getBoundingClientRect();
    return { left: bounds.left - origin.left, top: bounds.top - origin.top, right: bounds.right - origin.left, bottom: bounds.bottom - origin.top };
  });
  return { element };
}

export const operativesHeader = (title: string, account: string, ...actions: Node[]): HTMLElement =>
  h('header', { className: 'operatives-header' },
    h('img', { src: './favicon.svg', alt: '', width: 40, height: 30 }),
    h('div', {}, h('p', { className: 'eyebrow' }, 'MCorp · New Meridian'), h('h1', {}, title)),
    h('span', { className: 'operatives-account' }, account),
    ...actions,
  );

export const objectiveCard = (label: string, quest: string, step: string): HTMLElement =>
  h('section', { className: 'file-objective' },
    h('h3', { className: 'file-objective-tab' }, lineIcon(['M12 2l10 10-10 10L2 12z', 'M12 8l4 4-4 4-4-4z'], 'objective-icon'), label),
    h('div', { className: 'file-objective-body' }, h('strong', {}, quest), h('p', {}, step)),
  );
