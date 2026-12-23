import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findSignIssues } from '../src/content/signIntegrity.ts';
import { GAME_CONTENT, type BuildingSign, type ResolvedLevel } from '../src/index.ts';

const withSign = (levelId: string, areaId: string, sign: BuildingSign) => {
  const level = GAME_CONTENT.levels.get(levelId)!;
  const changed: ResolvedLevel = { ...level, areas: level.areas.map((area) => (area.id === areaId ? { ...area, sign } : area)) };
  return findSignIssues({ levels: new Map([...GAME_CONTENT.levels, [levelId, changed]]) });
};

test('every sign in the city hangs on one building, at street level', () => {
  assert.deepEqual(findSignIssues(GAME_CONTENT), []);
});

test('a sign hung twice, or on an upper storey, is refused', () => {
  const twice = withSign('floodline', 'pillow-office', 'cat');
  assert.equal(twice.length, 1);
  assert.match(twice[0]!, /"cat" already hangs on/);
  const storey = GAME_CONTENT.levels.get('floodline-2')!.areas[0]!;
  assert.ok(withSign('floodline-2', storey.id, 'cat').some((issue) => issue.includes('hangs off the street')));
});
