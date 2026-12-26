import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findRoutineIssues, SHORTEST_STAY_TICKS, type NpcPlacement, type Routine } from '../src/index.ts';
import { BEHIND_THE_WALL, STREET_BENCH, STREET_STALL, STREET_STOOL, streetContent, walker } from './fixtures/street.ts';

const issuesOf = (...npcs: readonly NpcPlacement[]): string[] => findRoutineIssues(streetContent(npcs));
const one = (routine: Routine): string => {
  const issues = issuesOf(walker('someone', routine));
  assert.equal(issues.length, 1, issues.join('\n'));
  return issues[0]!;
};

const atTheStall = { x: STREET_STALL.x, y: STREET_STALL.y + 1, waitTicks: SHORTEST_STAY_TICKS };

test('a round that sits, perches, browses and leans where it can reports nothing', () => {
  assert.deepEqual(
    issuesOf(
      walker('regular', [
        { ...STREET_BENCH, waitTicks: SHORTEST_STAY_TICKS, doing: 'sit' },
        { ...atTheStall, doing: 'browse', facing: 'north' },
        { ...STREET_STOOL, waitTicks: SHORTEST_STAY_TICKS, doing: 'perch' },
        { x: 3, y: 1, waitTicks: SHORTEST_STAY_TICKS, doing: 'lean', facing: 'south' },
        { x: 3, y: 4, waitTicks: SHORTEST_STAY_TICKS, doing: 'sweep' },
      ]),
      walker('left', [{ x: 10, y: 4, waitTicks: SHORTEST_STAY_TICKS, doing: 'chat', facing: 'east' }]),
      walker('right', [{ x: 11, y: 4, waitTicks: SHORTEST_STAY_TICKS, doing: 'chat', facing: 'west' }]),
    ),
    [],
  );
});

test('people sit on seats and nowhere else, in the way the seat is made for', () => {
  assert.match(one([{ x: 4, y: 4, waitTicks: SHORTEST_STAY_TICKS, doing: 'sit' }]), /no seat/);
  assert.match(one([{ ...STREET_STOOL, waitTicks: SHORTEST_STAY_TICKS, doing: 'sit' }]), /should perch/);
  assert.match(one([{ ...STREET_BENCH, waitTicks: SHORTEST_STAY_TICKS, doing: 'perch' }]), /should sit/);
});

test('two people never share a seat or a standing spot', () => {
  const sitting: Routine = [{ ...STREET_BENCH, waitTicks: SHORTEST_STAY_TICKS, doing: 'sit' }];
  assert.match(issuesOf(walker('first', sitting), walker('second', sitting)).join('\n'), /belongs to/);
  const post: Routine = [{ x: 4, y: 4, waitTicks: SHORTEST_STAY_TICKS }];
  assert.match(issuesOf(walker('post', post), walker('visitor', [{ x: 4, y: 4, waitTicks: 0 }, { x: 8, y: 4, waitTicks: SHORTEST_STAY_TICKS }])).join('\n'), /belongs to "post"/);
});

test('what somebody does has to have something there to do it with', () => {
  assert.match(one([{ x: 4, y: 4, waitTicks: SHORTEST_STAY_TICKS, doing: 'browse', facing: 'north' }]), /nothing in front of them to browse/);
  assert.match(one([{ x: 4, y: 4, waitTicks: SHORTEST_STAY_TICKS, doing: 'lean', facing: 'south' }]), /nothing behind them/);
  assert.match(one([{ x: 4, y: 4, waitTicks: SHORTEST_STAY_TICKS, doing: 'chat', facing: 'south' }]), /nobody in front of them/);
  assert.match(one([{ ...atTheStall, doing: 'lean' }]), /needs a facing/);
});

test('somebody stands where their round starts', () => {
  const astray = { ...walker('astray', [{ x: 4, y: 4, waitTicks: SHORTEST_STAY_TICKS }]), position: { x: 5, y: 4 } };
  assert.match(issuesOf(astray).join('\n'), /stands at 5,4 but starts their round at 4,4/);
});

test('a stop is walked past or stayed at, never a short pause', () => {
  assert.match(one([{ x: 4, y: 4, waitTicks: 0 }, { x: 8, y: 4, waitTicks: SHORTEST_STAY_TICKS - 1 }]), /pauses for 99 ticks/);
  assert.deepEqual(issuesOf(walker('someone', [{ x: 4, y: 4, waitTicks: 0 }, { x: 8, y: 4, waitTicks: SHORTEST_STAY_TICKS }])), []);
});

test('every stop can be walked to, and is somewhere safe', () => {
  assert.match(one([{ x: 4, y: 4, waitTicks: SHORTEST_STAY_TICKS }, { ...BEHIND_THE_WALL, waitTicks: SHORTEST_STAY_TICKS }]), /cannot be reached/);
  assert.match(one([{ x: 4, y: 4, waitTicks: SHORTEST_STAY_TICKS }, { x: 0, y: 0, waitTicks: SHORTEST_STAY_TICKS }]), /nobody can walk on/);
  const unsafe = findRoutineIssues(streetContent([walker('someone', [{ x: 4, y: 4, waitTicks: SHORTEST_STAY_TICKS }])], { areas: [] }));
  assert.match(unsafe.join('\n'), /outside a safe area/);
});
