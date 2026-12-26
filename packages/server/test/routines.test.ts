import assert from 'node:assert/strict';
import { test } from 'node:test';
import { locate, samePoint, STROLL_TICKS_PER_TILE, tileKey, type GameContent, type NpcPlacement } from '@containment/shared';
import { STREET_BENCH, STREET_SPAWN, streetContent, walker } from '@containment/shared/fixtures/street';
import type { Npc } from '../src/world/npc.ts';
import { createHarness, type Harness } from './support/testHarness.ts';

const street = (...npcs: readonly NpcPlacement[]) => laidOut(streetContent(npcs));

function laidOut(content: GameContent): { readonly harness: Harness; readonly person: (id: string) => Npc } {
  const harness = createHarness({ content, prepare: (record) => ({ ...record, location: locate(content, 'test-street', STREET_SPAWN)! }) });
  const level = harness.gameplay.world.levelOf(harness.player);
  return { harness, person: (id) => level.npcs.get(id)! };
}

const greet = ({ send }: Harness, instanceId: string): void => send({ type: 'world.interact', targetKind: 'npc', instanceId, interactionIndex: 0 });

const activities = ({ sink }: Harness): (string | null)[] => sink.messages.flatMap((message) => (message.type === 'world.entityActivity' ? [message.activity] : []));

test('a passer-by strolls at half the pace of a runner and says how long each step takes', () => {
  const { harness, person } = street(walker('stroller', [{ x: 2, y: 4, waitTicks: 1 }, { x: 8, y: 4, waitTicks: 40 }]));
  const stroller = person('stroller');
  harness.ticksUntil(() => stroller.position.x === 3);
  for (let tick = 0; tick < 4 * STROLL_TICKS_PER_TILE; tick++) harness.gameplay.tick();
  assert.equal(stroller.position.x, 7);
  const step = harness.sink.last('world.tick')?.movements.find(({ entityId }) => entityId === stroller.entityId);
  assert.equal(step?.ticks, STROLL_TICKS_PER_TILE);
});

test('a diagonal step takes longer than a straight one, so nobody speeds up on a corner', () => {
  const { harness, person } = street(walker('stroller', [{ x: 2, y: 1, waitTicks: 1 }, { x: 6, y: 5, waitTicks: 40 }]));
  const stroller = person('stroller');
  harness.ticksUntil(() => stroller.position.x === 3);
  const step = harness.sink.last('world.tick')?.movements.find(({ entityId }) => entityId === stroller.entityId);
  assert.equal(step?.ticks, STROLL_TICKS_PER_TILE + 1);
  for (let tick = 0; tick < 3 * (STROLL_TICKS_PER_TILE + 1); tick++) harness.gameplay.tick();
  assert.deepEqual(stroller.position, { x: 6, y: 5 });
});

test('somebody sits down on a bench, is seen sitting, and gets up from the front', () => {
  const { harness, person } = street(walker('sitter', [{ x: 2, y: 4, waitTicks: 1 }, { ...STREET_BENCH, waitTicks: 6, doing: 'sit' }]));
  const sitter = person('sitter');
  harness.ticksUntil(() => sitter.activity === 'sit');
  assert.deepEqual(sitter.position, STREET_BENCH);
  assert.deepEqual(sitter.heading, { x: 0, y: 1 }, 'they face the way the bench does');
  assert.equal(sitter.snapshot().activity, 'sit');
  assert.deepEqual(activities(harness), ['sit']);
  harness.ticksUntil(() => !samePoint(sitter.position, STREET_BENCH));
  assert.deepEqual(sitter.position, { x: STREET_BENCH.x, y: STREET_BENCH.y + 1 });
  assert.equal(sitter.activity, null);
});

test('somebody who starts on a seat is already sitting when a player arrives', () => {
  const { harness, person } = street(walker('sitter', [{ ...STREET_BENCH, waitTicks: 50, doing: 'sit' }]));
  const seen = harness.sink.last('world.entered')?.entities.find(({ id }) => id === person('sitter').entityId);
  assert.equal(seen?.activity, 'sit');
  for (let tick = 0; tick < 120; tick++) harness.gameplay.tick();
  assert.deepEqual(activities(harness), [], 'staying put sends nothing');
});

test('a loop with as many people as stops keeps moving, and nobody settles on another', () => {
  const stops = [{ x: 2, y: 4, waitTicks: 5 }, { x: 5, y: 4, waitTicks: 5 }, { x: 8, y: 4, waitTicks: 5 }, { x: 11, y: 4, waitTicks: 5 }];
  const { harness, person } = street(...stops.map((_, index) => walker(`p${index}`, [...stops.slice(index), ...stops.slice(0, index)])));
  const people = stops.map((_, index) => person(`p${index}`));
  const visited = people.map(() => new Set<string>());
  for (let tick = 0; tick < 600; tick++) {
    harness.gameplay.tick();
    const resting = people.filter(({ resting }) => resting).map(({ position }) => tileKey(position));
    assert.equal(new Set(resting).size, resting.length, `two people rest on one tile at tick ${tick}`);
    people.forEach(({ position }, index) => visited[index]!.add(tileKey(position)));
  }
  for (const seen of visited) for (const stop of stops) assert.ok(seen.has(tileKey(stop)));
});

test('a walker goes round a player who stands in the way', () => {
  const { harness, person } = street(walker('stroller', [{ x: 2, y: 3, waitTicks: 12 }, { x: 12, y: 3, waitTicks: 40 }]));
  const inTheWay = { x: 7, y: 3 };
  harness.gameplay.teleport(harness.player, { levelId: harness.player.levelId, position: inTheWay });
  const stroller = person('stroller');
  harness.ticksUntil(() => {
    assert.notDeepEqual(stroller.position, inTheWay);
    return stroller.position.x === 12;
  });
});

test('greeting a passer-by gets a line overhead, and they carry on afterwards', () => {
  const { harness, person } = street(walker('stroller', [{ x: 2, y: 4, waitTicks: 1 }, { x: 12, y: 4, waitTicks: 10 }]));
  const stroller = person('stroller');
  greet(harness, 'stroller');
  harness.ticksUntil(() => harness.sink.last('world.speech') !== undefined);
  assert.equal(harness.sink.last('world.speech')?.text, 'Morning.');
  assert.equal(harness.sink.last('dialogue.opened'), undefined);
  const stoppedAt = stroller.position;
  harness.gameplay.tick();
  greet(harness, 'stroller');
  assert.equal(harness.sink.messages.filter(({ type }) => type === 'world.speech').length, 1, 'nobody can be made to talk over themselves');
  assert.deepEqual(stroller.position, stoppedAt);
  harness.ticksUntil(() => stroller.position.x === 12);
});

test('a sitter answers without getting up, and somebody at work turns and then goes back to it', () => {
  const { harness, person } = street(walker('sitter', [{ ...STREET_BENCH, waitTicks: 90, doing: 'sit' }]), walker('worker', [{ x: 3, y: 1, waitTicks: 90, doing: 'lean', facing: 'south' }]));
  greet(harness, 'sitter');
  harness.ticksUntil(() => harness.sink.last('world.speech') !== undefined);
  assert.equal(person('sitter').activity, 'sit');
  greet(harness, 'worker');
  harness.ticksUntil(() => person('worker').activity === null);
  harness.ticksUntil(() => person('worker').activity === 'lean');
  assert.deepEqual(activities(harness), [null, 'lean']);
  assert.deepEqual(person('worker').heading, { x: 0, y: 1 });
});

const TWO_GAPS = ['CCCCCCCCCCCCCCCC', 'CPPPPPPPPPPPPPPC', ...Array.from({ length: 5 }, () => 'CPPPPPPPCPPPPPPC'), 'CPPPPPPPPPPPPPPC', 'CCCCCCCCCCCCCCCC'];

test('somebody standing in a narrow gap is squeezed past, not walked all the way round', () => {
  const { harness, person } = laidOut(streetContent([walker('stroller', [{ x: 5, y: 1, waitTicks: 12 }, { x: 11, y: 1, waitTicks: 40 }])], { map: TWO_GAPS, objects: [] }));
  harness.gameplay.teleport(harness.player, { levelId: harness.player.levelId, position: { x: 8, y: 1 } });
  const stroller = person('stroller');
  harness.ticksUntil(() => {
    assert.ok(stroller.position.y <= 3, `went round by ${tileKey(stroller.position)}`);
    return stroller.position.x === 11;
  });
});

test('two people who meet in a narrow gap both get where they are going', () => {
  const [west, east] = [{ x: 5, y: 1, waitTicks: 4 }, { x: 11, y: 1, waitTicks: 4 }];
  const { harness, person } = laidOut(streetContent([walker('eastbound', [west, east]), walker('westbound', [east, west])], { map: TWO_GAPS, objects: [] }));
  const people = [person('eastbound'), person('westbound')];
  for (let tick = 0; tick < 200; tick++) {
    harness.gameplay.tick();
    for (const { position } of people) assert.ok(position.y <= 3, `went round by ${tileKey(position)}`);
  }
});

test('greeting somebody the moment they reach a seat sits them down', () => {
  const { harness, person } = street(walker('sitter', [{ x: 6, y: 5, waitTicks: 1 }, { ...STREET_BENCH, waitTicks: 40, doing: 'sit' }]));
  const sitter = person('sitter');
  harness.ticksUntil(() => samePoint(sitter.position, STREET_BENCH));
  assert.equal(sitter.activity, null);
  harness.gameplay.world.greet(sitter, harness.player);
  assert.equal(sitter.activity, 'sit');
  assert.deepEqual(activities(harness), ['sit']);
});

test('a walker whose spot is taken can still be greeted', () => {
  const { harness, person } = street(walker('displaced', [{ x: 4, y: 4, waitTicks: 2 }, { x: 5, y: 4, waitTicks: 2 }]));
  const displaced = person('displaced');
  displaced.retryTicks = 15;
  harness.gameplay.world.greet(displaced, harness.player);
  assert.equal(harness.sink.last('world.speech')?.text, 'Morning.');
});

test('a walker whose next two stops are both taken settles on neither', () => {
  const [first, second] = [{ x: 8, y: 3, waitTicks: 30 }, { x: 8, y: 4, waitTicks: 30 }];
  const { harness, person } = street(walker('one', [first]), walker('two', [second]), walker('stroller', [{ x: 2, y: 3, waitTicks: 3 }, first, second]));
  const people = ['one', 'two', 'stroller'].map(person);
  for (let tick = 0; tick < 400; tick++) {
    harness.gameplay.tick();
    assert.equal(new Set(people.map(({ position }) => tileKey(position))).size, 3, `somebody stands on somebody at tick ${tick}`);
  }
});
