import { h } from '../ui/dom.ts';
import { isCoarsePointer } from '../ui/viewport.ts';

export function fieldNote(text: string): HTMLElement {
  const instruction = isCoarsePointer()
    ? text.replaceAll('Right-click', 'Hold').replaceAll('right-click', 'hold')
        .replaceAll('Click', 'Tap').replaceAll('click', 'tap')
    : text;
  return h('p', { className: 'field-note' }, instruction);
}
