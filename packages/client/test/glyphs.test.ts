import assert from 'node:assert/strict';
import { test } from 'node:test';
import { columnCells, glyphOutline, KANA, LETTERS, SYMBOLS, textCells } from '../models/kit/glyphs.ts';

test('letters are three by five and words lay out with a gap between them', () => {
  for (const [char, glyph] of Object.entries(LETTERS)) {
    assert.equal(glyph.length, 5, char);
    for (const row of glyph) assert.equal(row.length, 3, char);
  }
  assert.equal(Math.max(...textCells('BAR').map((cell) => cell.x)), 10);
  assert.equal(Math.max(...columnCells([LETTERS.B!, LETTERS.A!]).map((cell) => cell.y)), 10);
  assert.throws(() => textCells('Q?'));
});

test('the outline of a symbol is part of it and leaves a filled shape its middle', () => {
  const cells = (glyph: (typeof KANA)[number]): number => glyph.join('').replaceAll('.', '').length;
  for (const [name, glyph] of Object.entries({ ...SYMBOLS, kana: KANA[0]! })) {
    const outline = glyphOutline(glyph).length;
    assert.ok(outline > 0 && outline <= cells(glyph), name);
  }
  assert.ok(glyphOutline(SYMBOLS.heart!).length < cells(SYMBOLS.heart!));
});
