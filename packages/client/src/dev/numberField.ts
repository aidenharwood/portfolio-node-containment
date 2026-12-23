import { h } from '../ui/dom.ts';

export interface NumberField {
  readonly element: HTMLInputElement;
  readonly value: number;
  show(value: number): void;
}

export const clampedInteger = (text: string, minimum: number, maximum: number, fallback: number): number => {
  const value = Math.floor(Number(text));
  return text.trim() === '' || !Number.isFinite(value) ? fallback : Math.min(maximum, Math.max(minimum, value));
};

export function numberField(label: string, minimum: number, maximum: number, onChange?: (value: number) => void): NumberField {
  let shown = minimum;
  const element = h('input', { className: 'dev-number', type: 'number', min: String(minimum), max: String(maximum), value: String(minimum), ariaLabel: label });
  const commit = () => {
    const value = clampedInteger(element.value, minimum, maximum, shown);
    element.value = String(value);
    if (value === shown) return;
    shown = value;
    onChange?.(value);
  };
  element.addEventListener('change', commit);
  element.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') element.blur();
  });
  return {
    element,
    get value() {
      return clampedInteger(element.value, minimum, maximum, shown);
    },
    show: (value) => {
      if (document.activeElement === element) return;
      shown = value;
      element.value = String(value);
    },
  };
}
