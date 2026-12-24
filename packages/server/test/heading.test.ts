import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  createStartingSkills,
  experienceForLevel,
  footprintCentre,
  headingBetween,
  maxIntegrityFor,
  type CharacterRecord,
  type Heading,
  type TilePoint,
} from '@containment/shared';
import type { Creature } from '../src/world/creature.ts';
import { createHarness, inRoom, RecordingSink, type Harness } from './support/testHarness.ts';

const inArena = (record: CharacterRecord): CharacterRecord => {
  const skills = createStartingSkills({ fortitude: experienceForLevel(40) });
  return { ...record, location: inRoom('fx-arena', 'landing'), skills, vitals: { integrity: maxIntegrityFor(skills) } };
};

function facedWarden(): { readonly harness: Harness; readonly warden: Creature } {
  const harness = createHarness({ prepare: inArena });
  const warden = harness.gameplay.world.levelOf(harness.player).creatureByInstance('arena-warden');
  assert.ok(warden);
  return { harness, warden };
}

const interact = ({ send }: Harness, interactionIndex: number): void => send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex });

const towards = ({ player }: Harness, { position, size }: Creature): Heading => headingBetween(player.position, footprintCentre(position, size), player.heading);

const focuses = ({ sink, player }: Harness) => sink.messages.filter((message) => message.type === 'world.entityFocus').filter(({ entityId }) => entityId === player.entityId);

const sidestep = (harness: Harness, creature: Creature): void => {
  const level = harness.gameplay.world.levelOf(harness.player);
  const steps: TilePoint[] = [{ x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 }];
  const next = steps.map(({ x, y }) => ({ x: creature.position.x + x, y: creature.position.y + y })).find((point) => level.creatureGridFor(creature.size).isWalkable(point) && level.isBodyFree(point, creature.size, creature.entityId));
  assert.ok(next);
  level.moveBody(creature, next);
};

describe('where a player faces', () => {
  test('a diagonal walk ends facing the way it was travelling', () => {
    const harness = createHarness();
    const { player, sink } = harness;
    const { x, y } = player.position;
    for (const step of [{ x: 1, y: 1 }, { x: -1, y: -1 }]) {
      harness.gameplay.teleport(player, { levelId: player.levelId, position: { x, y } });
      harness.send({ type: 'world.walk', target: { x: x + step.x * 3, y: y + step.y * 3 } });
      assert.equal(player.path.length, 3);
      harness.ticksUntil(() => player.path.length === 0);
      for (let tick = 0; tick < 5; tick++) harness.gameplay.tick();
      assert.deepEqual(player.heading, step);
      assert.deepEqual(sink.last('world.tick')?.movements.find(({ entityId }) => entityId === player.entityId)?.heading, step);
    }
  });

  test('fighting keeps facing the target between swings, until the player walks off', () => {
    const { harness, warden } = facedWarden();
    interact(harness, 0);
    harness.fightUntil(() => harness.sink.last('combat.hit')?.attackerId === harness.player.entityId);
    assert.deepEqual(focuses(harness).at(-1)?.focus, { targetId: warden.entityId });
    assert.deepEqual(harness.player.heading, towards(harness, warden));

    harness.send({ type: 'world.walk', target: inRoom('fx-arena', 'landing').position });
    harness.gameplay.tick();
    assert.equal(focuses(harness).at(-1)?.focus, null);
  });

  test('a large creature turns to its attacker from the middle of its body', () => {
    const { harness, warden } = facedWarden();
    assert.equal(warden.size, 2);
    interact(harness, 0);
    harness.fightUntil(() => harness.sink.last('combat.hit')?.attackerId === warden.entityId);
    assert.deepEqual(warden.heading, headingBetween(footprintCentre(warden.position, warden.size), harness.player.position, warden.heading));
  });

  test('a target that moves is still faced, and someone who arrives later is told about it', () => {
    const { harness, warden } = facedWarden();
    harness.player.update({ equipment: { primary: 'dart-pistol' } });
    interact(harness, 0);
    harness.fightUntil(() => harness.sink.last('combat.hit')?.attackerId === harness.player.entityId);
    const before = harness.player.heading;
    sidestep(harness, warden);
    const after = towards(harness, warden);
    harness.gameplay.tick();
    assert.deepEqual(harness.player.heading, after);
    assert.notDeepEqual(harness.player.heading, before);
    const sink = new RecordingSink();
    harness.gameplay.enterWorld({ ...harness.player.record, id: 'character-2', name: 'Late Arrival', location: inRoom('fx-arena', 'landing') }, sink);
    const seen = sink.last('world.entered')?.entities.find(({ id }) => id === harness.player.entityId);
    assert.deepEqual(seen?.focus, { targetId: warden.entityId });
  });
});
