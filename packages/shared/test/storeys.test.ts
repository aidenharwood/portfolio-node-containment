import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  buildLevelIndex,
  findLevelIssues,
  findStoreyIssues,
  frontTileOf,
  levelRegions,
  planTransit,
  stackOf,
  STOREY_STEPS,
  storeyFrom,
  tilesReachableOnFoot,
  transitHops,
  type GameContent,
  type LevelId,
} from '../src/index.ts';
import { walkGridOf } from '../src/content/levelIntegrity.ts';
import { STAIRS, storeyContent, type StoreyFixture } from './fixtures/storeys.ts';

const towerIssues = (fixture?: StoreyFixture): string[] => [...findLevelIssues(storeyContent(fixture)), ...findStoreyIssues(storeyContent(fixture))].filter((issue) => /tower/.test(issue));

const levelOf = (content: GameContent, id: LevelId) => {
  const level = content.levels.get(id);
  assert.ok(level, `no level ${id}`);
  return level;
};

describe('storeys', () => {
  test('a stack lists its storeys from the street up', () => {
    const { levels } = storeyContent();
    assert.deepEqual(stackOf(levels, 'tower-3').map((level) => level.id), ['tower', 'tower-2', 'tower-3']);
    assert.equal(levels.get('tower-2')?.name, 'Tower Street · Level 2');
    assert.equal(storeyFrom(levels, levelOf(storeyContent(), 'tower-2'), 1)?.id, 'tower-3');
    assert.equal(storeyFrom(levels, levelOf(storeyContent(), 'tower-3'), 1), undefined);
  });

  test('storeys share the street coordinates and stand one storey above the ground under them', () => {
    const content = storeyContent({ ground: ['222222222222', ...Array.from({ length: 7 }, () => '222222222222')] });
    const inside = { x: 7, y: 7 };
    assert.equal(levelOf(content, 'tower').layout.heightAt(inside), 2);
    assert.equal(levelOf(content, 'tower-2').layout.tileAt(inside), 'boards');
    assert.equal(levelOf(content, 'tower-2').layout.heightAt(inside), 2 + STOREY_STEPS);
    assert.equal(levelOf(content, 'tower-3').layout.heightAt(inside), 2 + 2 * STOREY_STEPS);
  });

  test('a storey over an unknown street is refused', () => {
    const content = storeyContent();
    const upper = levelOf(content, 'tower-2').definition;
    assert.throws(() => buildLevelIndex([upper], content.districts), /storey over "tower"/);
  });

  test('stairs open towards the side they face', () => {
    const stairs = STAIRS[0];
    const position = { x: 3, y: 2 };
    assert.deepEqual(frontTileOf(stairs, { position }), { x: 3, y: 4 });
    assert.deepEqual(frontTileOf(stairs, { position, facing: 'north' }), { x: 3, y: 1 });
    assert.deepEqual(frontTileOf(stairs, { position, facing: 'east' }), { x: 5, y: 2 });
    assert.deepEqual(frontTileOf(stairs, { position, facing: 'west' }), { x: 2, y: 2 });
  });

  test('every storey is reached on foot through its stairs', () => {
    assert.deepEqual(towerIssues(), []);
    const content = storeyContent();
    assert.ok(tilesReachableOnFoot(content, levelOf(content, 'tower-3')).size >= 20);
  });

  test('a storey nobody can climb to is reported', () => {
    const issues = towerIssues({ upperStairs: 'tower-stairs-down' });
    assert.ok(issues.some((issue) => /level tower-3: \d+ walkable tiles are unreachable/.test(issue)), issues.join('\n'));
    assert.ok(issues.some((issue) => /level tower-3: "tower-roof-stairs" has nothing at 7,5 on tower-2 to climb back with/.test(issue)), issues.join('\n'));
  });

  test('stairs to nowhere are reported', () => {
    const roofObjects = [{ instanceId: 'tower-roof-stairs', objectId: 'tower-stairs', position: { x: 3, y: 2 } }];
    assert.ok(towerIssues({ roofObjects }).some((issue) => /climbs 1 storeys to nowhere/.test(issue)));
  });

  test('a floor that ends in thin air is reported', () => {
    const roof = ['            ', ' BBBBBBBB   ', ' BPPPPPPB   ', ' BPPPPPPP   ', ' BPPPPPPB   ', ' BPPPPPPB   ', ' BBBBBBBB   ', '            '];
    assert.ok(towerIssues({ roof }).some((issue) => /level tower-3: the floor at \d+,\d+ ends in thin air/.test(issue)));
  });

  test('a floor with nothing under it is reported', () => {
    const upper = [' CCCCCCCC   ', ' CCCCCCCCBBB', ' C------CPPB', ' C------DPPB', ' C------CPPB', ' C------CBBB', ' CCCCCCCC   ', '            '];
    const roof = ['            ', ' BBBBBBBB   ', ' BPPPPPPB   ', ' BPPPPPPB   ', ' BPPPPPPB   ', ' BPPPPPPB   ', ' BBBBBBBB   ', 'BBB         '];
    assert.deepEqual(towerIssues({ upper }).filter((issue) => /hangs in the air/.test(issue)), []);
    assert.ok(towerIssues({ upper, roof: [...roof.slice(0, 7), '         BBB'] }).some((issue) => /level tower-3: the floor at 13,10 hangs in the air/.test(issue)));
  });

  test('guidance climbs the stairs to a goal two storeys up', () => {
    const content = storeyContent();
    const hops = transitHops(content, { knowsStation: () => true, canUsePassage: () => true });
    const regions = (id: LevelId) => {
      const level = content.levels.get(id);
      return level && levelRegions(level, walkGridOf(content, level));
    };
    const plan = planTransit({ levelId: 'tower', position: { x: 4, y: 10 } }, [{ levelId: 'tower-3', goal: { point: { x: 9, y: 8 }, arriveAdjacent: false } }], hops, regions);
    assert.deepEqual(plan?.hops.map((hop) => [hop.levelId, hop.label, hop.arrive.levelId]), [
      ['tower', 'Climb up the Stairs', 'tower-2'],
      ['tower-2', 'Climb up the Stairs', 'tower-3'],
    ]);
  });
});
