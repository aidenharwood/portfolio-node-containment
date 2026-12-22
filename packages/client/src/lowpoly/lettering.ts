import { library } from '../cache/library.ts';
import type { Letter } from '../cache/records.ts';

const letterOf = (char: string): Letter => {
  const letter = library().font.letters.find((entry) => entry.char === char);
  if (!letter) throw new Error(`no lettering for ${char}`);
  return letter;
};

export interface Spaced {
  readonly char: string;
  readonly letter: Letter | null;
  readonly at: number;
}

export function spaced(text: string, size: number): { readonly letters: readonly Spaced[]; readonly width: number } {
  const { rise, gap, space } = library().font;
  const scale = size / rise;
  let pen = 0;
  const letters = [...text].map((char): Spaced => {
    const letter = char === ' ' ? null : letterOf(char);
    const at = pen * scale;
    pen += letter ? letter.width + gap : space;
    return { char, letter, at };
  });
  return { letters, width: (pen - gap) * scale };
}
