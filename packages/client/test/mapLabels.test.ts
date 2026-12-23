import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, storeyIndexOf, type ResolvedLevel } from '@containment/shared';
import { mapLabels, type MapLabel } from '../src/hud/mapLabels.ts';

const levels = [...GAME_CONTENT.levels.values()];
const measure = (text: string): number => text.length * 6.4;
const labelsAt = (level: ResolvedLevel, width: number): MapLabel[] => mapLabels(level, { offsetX: 0, offsetY: 0, scale: width / level.layout.width }, measure);

const collisions = (labels: readonly MapLabel[]): string[] =>
  labels.flatMap((a, index) => labels.slice(index + 1).filter((b) => Math.abs(a.x - b.x) * 2 < a.width + b.width && Math.abs(a.y - b.y) * 2 < a.height + b.height).map((b) => `${a.lines.join(' ')} / ${b.lines.join(' ')}`));

test('no two names overlap on any map, from a phone to a wide screen', () => {
  for (const level of levels) for (const width of [360, 760, 1200, 2400]) assert.deepEqual(collisions(labelsAt(level, width)), [], `${level.id} at ${width}`);
});

test('a wide screen names every place once, and a phone brings the rest back when it zooms in', () => {
  for (const level of levels) {
    const places = new Set(level.areas.filter(({ id }) => !['district', 'central', 'spill', 'sleep-floor', 'reservoir'].includes(id)).map(({ name }) => name));
    const [wide, phone, zoomed] = [1200, 360, 2400].map((width) => labelsAt(level, width));
    const texts = wide!.map(({ lines }) => lines.join(' '));
    assert.equal(new Set(texts).size, texts.length, level.id);
    assert.equal(wide!.length, places.size, `${level.id} leaves out ${[...places].filter((name) => !texts.some((text) => name.toUpperCase().startsWith(text.split(' ')[0]!)))}`);
    assert.equal(zoomed!.length, places.size, level.id);
    assert.ok(phone!.length > 0 && phone!.length <= places.size, level.id);
  }
});

test('upper floors name the building over the room, and leave out a bare floor number', () => {
  const third = labelsAt(GAME_CONTENT.levels.get('floodline-3')!, 1200).map(({ lines }) => lines);
  assert.ok(third.some((lines) => lines.length === 1 && lines[0] === 'BLOCK 12'));
  assert.ok(third.some((lines) => lines.join('/') === 'MARKET HOUSE/ROOF BAR'));
  for (const level of levels.filter((each) => storeyIndexOf(each) === 0)) assert.ok(labelsAt(level, 1200).every(({ lines }) => lines.length === 1), level.id);
});

test('hostile places are told apart from safe ones', () => {
  const street = labelsAt(GAME_CONTENT.levels.get('floodline')!, 1200);
  assert.equal(street.find(({ lines }) => lines[0] === 'SCRAP ROW')?.safe, false);
  assert.equal(street.find(({ lines }) => lines[0] === 'BLOCK 12')?.safe, true);
});
