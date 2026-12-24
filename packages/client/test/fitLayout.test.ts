import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SKILL_IDS } from '@containment/shared';
import { gridFit, portraitPanelLimit, uiScaleCeiling } from '../src/hud/fitLayout.ts';
import { inventoryColumns } from '../src/hud/tabs/inventoryLayout.ts';
import { skillLayout } from '../src/hud/tabs/skillsLayout.ts';

test('a grid fit reports the rows a count needs and the cell size each axis allows', () => {
  const fit = gridFit({ width: 226, height: 300 }, 28, 4, 4, 64);
  assert.equal(fit.rows, 7);
  assert.equal(fit.cellWidth, 53.5);
  assert.equal(fit.cellHeight, (300 - 24) / 7);
});

test('the inventory goes wide when the panel is short and tall when it is narrow', () => {
  assert.equal(inventoryColumns({ width: 226, height: 300 }), 4);
  assert.equal(inventoryColumns({ width: 337, height: 369 }), 7);
  assert.equal(inventoryColumns({ width: 358, height: 140 }), 7);
});

test('skills keep their names when there is room and shrink to fit when there is not', () => {
  assert.deepEqual(skillLayout({ width: 226, height: 300 }), { columns: 3, rows: 3, mode: 'full' });
  assert.deepEqual(skillLayout({ width: 358, height: 140 }), { columns: 5, rows: 2, mode: 'full' });
  assert.equal(skillLayout({ width: 226, height: 146 }).mode, 'tiny');
  for (const space of [{ width: 226, height: 146 }, { width: 160, height: 100 }, { width: 400, height: 80 }]) {
    const layout = skillLayout(space);
    assert.ok(layout.columns * layout.rows >= SKILL_IDS.length, `${JSON.stringify(space)} holds every skill`);
  }
});

test('portrait drawers borrow camera space only when the phone needs it', () => {
  assert.equal(portraitPanelLimit(610, 1, 200), 410);
  assert.equal(portraitPanelLimit(450, 1, 200), 300);
  assert.equal(portraitPanelLimit(410, 1, 200), 290);
  assert.equal(portraitPanelLimit(450, 1.1, 200), 300);
  assert.equal(portraitPanelLimit(190, 1, 200), 120);
});

test('the interface only scales up as far as both HUD columns still fit', () => {
  assert.equal(uiScaleCeiling({ width: 1440, height: 900 }, false), 1.5);
  assert.equal(uiScaleCeiling({ width: 820, height: 1180 }, false), 1);
  assert.equal(uiScaleCeiling({ width: 1200, height: 1200 }, false), 1.25);
  assert.equal(uiScaleCeiling({ width: 1280, height: 660 }, false), 1.1);
  assert.equal(uiScaleCeiling({ width: 390, height: 844 }, true), 1.1);
  assert.equal(uiScaleCeiling({ width: 844, height: 390 }, true), 1);
});

test('skills keep their names in the drawer of a small landscape phone', () => {
  assert.deepEqual(skillLayout({ width: 338, height: 165 }), { columns: 5, rows: 2, mode: 'full' });
});
