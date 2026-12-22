import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDistrict, findContentIssues, parseLayout, type DistrictDefinition, type DistrictLayout } from '@containment/shared';
import { FIXTURE_CONTENT, FIXTURE_LAYOUT_SOURCES } from '@containment/shared/fixtures';
import { contentWith } from '../src/editor/contentWith.ts';

const edited = (id: string, change: (layout: DistrictLayout) => DistrictLayout) => {
  return new Map([[id, buildDistrict(change(parseLayout(FIXTURE_LAYOUT_SOURCES[id])))]]);
};

test('an object dropped into a wall of an edited district is reported, and the base content stays clean', () => {
  const content = contentWith(FIXTURE_CONTENT, edited('fx-hub', (layout) => ({ ...layout, objects: [...layout.objects, { id: 'stray-planter', object: 'planter', at: { x: 0, y: 0 } }] })));
  assert.ok(findContentIssues(content).some((issue) => issue.includes('stray-planter')));
  assert.equal(findContentIssues(FIXTURE_CONTENT).some((issue) => issue.includes('stray-planter')), false);
});

test('levels are resolved again from the edited districts', () => {
  const field = FIXTURE_CONTENT.districts.get('fx-field') as DistrictDefinition;
  const paved: DistrictDefinition = { ...field, map: field.map.map((row, y) => (y === 16 ? `${row.slice(0, 20)}K${row.slice(21)}` : row)) };
  const content = contentWith(FIXTURE_CONTENT, new Map([['fx-field', paved]]));
  const tileIn = (from: typeof FIXTURE_CONTENT) => from.levels.get('fx-floor')?.layout.tileAt({ x: 50, y: 16 });
  assert.equal(tileIn(content), 'brick');
  assert.notEqual(tileIn(FIXTURE_CONTENT), 'brick');
  assert.equal(content.districts.get('fx-field'), paved);
  assert.equal(content.levelOfDistrict.get('fx-field'), 'fx-floor');
});

test('with nothing edited the base content comes back unchanged', () => {
  assert.equal(contentWith(FIXTURE_CONTENT, new Map()), FIXTURE_CONTENT);
});
