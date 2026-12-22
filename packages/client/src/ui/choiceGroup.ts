import { h } from './dom.ts';

export interface Choice<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly content?: readonly (Node | string)[];
  readonly style?: Partial<CSSStyleDeclaration> & Record<`--${string}`, string>;
}

export interface ChoiceGroupOptions<T extends string> {
  readonly label: string;
  readonly className: string;
  readonly choices: readonly Choice<T>[];
  readonly selected: T;
  readonly onSelect: (value: T) => void;
}

export interface ChoiceGroup<T extends string> {
  readonly element: HTMLElement;
  select(value: T): void;
}

const STEPS: Readonly<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export function steppedIndex(key: string, index: number, count: number): number | null {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  const step = STEPS[key];
  return step ? (index + step + count) % count : null;
}

export function createChoiceGroup<T extends string>({ label, className, choices, selected, onSelect }: ChoiceGroupOptions<T>): ChoiceGroup<T> {
  const buttons = choices.map(({ value, label: name, content, style }, index) =>
    h(
      'button',
      {
        type: 'button',
        role: 'radio',
        className: 'choice',
        ariaLabel: name,
        ...(content ? { title: name } : {}),
        ...(style ? { style } : {}),
        onclick: () => choose(value),
        onkeydown: (event) => {
          const next = steppedIndex(event.key, index, choices.length);
          if (next === null) return;
          event.preventDefault();
          buttons[next]!.focus();
          choose(choices[next]!.value);
        },
      },
      ...(content ?? [name]),
    ),
  );
  const select = (value: T): void => {
    choices.forEach((choice, index) => {
      const chosen = choice.value === value;
      const button = buttons[index]!;
      button.ariaChecked = String(chosen);
      button.tabIndex = chosen ? 0 : -1;
    });
  };
  const choose = (value: T): void => {
    select(value);
    onSelect(value);
  };
  select(selected);
  return { element: h('div', { className: `choice-group ${className}`, role: 'radiogroup', ariaLabel: label }, ...buttons), select };
}
