import assert from 'node:assert/strict';
import { test } from 'node:test';
import { columnCells, columnHeight, glyphInterior, glyphOutline, KANA, LETTERS, SYMBOLS, textCells, textWidth } from '../src/lowpoly/glyphs.ts';

test('letters are three by five and words lay out with a gap between them', () => {
  for (const [char, glyph] of Object.entries(LETTERS)) {
    assert.equal(glyph.length, 5, char);
    for (const row of glyph) assert.equal(row.length, 3, char);
  }
  assert.equal(textWidth('BAR'), 11);
  assert.equal(Math.max(...textCells('BAR').map((cell) => cell.x)), 10);
  assert.equal(columnHeight([LETTERS.B!, LETTERS.A!]), 11);
  assert.equal(Math.max(...columnCells([LETTERS.B!, LETTERS.A!]).map((cell) => cell.y)), 10);
  assert.throws(() => textCells('Q?'));
});

test('a symbol splits into a lit outline and a filled interior', () => {
  for (const [name, glyph] of Object.entries({ ...SYMBOLS, kana: KANA[0]! })) {
    const outline = glyphOutline(glyph);
    const inside = glyphInterior(glyph);
    const total = glyph.join('').split('').filter((cell) => cell === '#').length;
    assert.equal(outline.length + inside.length, total, name);
    assert.ok(outline.length > 0, name);
  }
  assert.ok(glyphInterior(SYMBOLS.heart!).length > 0);
});
