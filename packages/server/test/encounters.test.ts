import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  createDefaultDraft,
  createStartingSkills,
  experienceForLevel,
  isInFootprint,
  maxIntegrityFor,
  tileKey,
  type BossMechanic,
  type CharacterRecord,
  type EncounterDefinition,
  type TilePoint,
} from '@containment/shared';
import { Creature } from '../src/world/creature.ts';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { anchor, CONTENT, createHarness, inRoom, levelPoint, localInRoom, RecordingSink, type Harness } from './support/testHarness.ts';

const veteran = (record: CharacterRecord): CharacterRecord => {
  const skills = createStartingSkills({ fortitude: experienceForLevel(60) });
  return { ...record, location: inRoom('fx-arena', 'arena', { x: 4, y: 4 }), skills, vitals: { integrity: maxIntegrityFor(skills) } };
};

const slam: BossMechanic = { kind: 'telegraph', id: 'slam', shape: 'body', reach: 1, windupTicks: 5, cooldownTicks: 10, style: 'psionic', accuracy: 1000, maxHit: 6 };

function stage(encounter: EncounterDefinition): { harness: Harness; boss: Creature } {
  const harness = createHarness({ prepare: veteran });
  const level = harness.gameplay.world.levelOf(harness.player);
  const original = level.creatureByInstance('arena-warden');
  assert.ok(original);
  const boss = new Creature(original.placement, { ...original.definition, integrity: 10_000, aggressive: true, encounter });
  level.creatures.set(boss.entityId, boss);
  level.rebuildBodies();
  harness.approach('arena-warden');
  boss.targetId = harness.player.entityId;
  return { harness, boss };
}

const psionicHitsOn = (harness: Harness) =>
  harness.sink.messages.filter((message) => message.type === 'combat.hit' && message.targetId === harness.player.entityId && message.style === 'psionic' && message.damage > 0).length;

const summonsOf = (harness: Harness, boss: Creature) =>
  [...harness.gameplay.world.levelOf(harness.player).creatures.values()].filter((creature) => creature.summoner === boss.entityId);

function freeTileOutside(harness: Harness, avoid: ReadonlySet<string>, boss: Creature): TilePoint {
  const level = harness.gameplay.world.levelOf(harness.player);
  for (let radius = 3; radius < 12; radius++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const point = { x: boss.position.x + dx, y: boss.position.y + radius };
      if (level.grid.isWalkable(point) && !level.isSafe(point) && !avoid.has(tileKey(point)) && !isInFootprint(point, boss.position, boss.size)) return point;
    }
  }
  throw new Error('no free tile');
}

describe('boss encounters', () => {
  test('a telegraph hits a player who stays on its tiles', () => {
    const { harness, boss } = stage({ mechanics: [slam] });
    harness.ticksUntil(() => harness.sink.messages.some((message) => message.type === 'encounter.telegraph'), 40);
    const telegraph = harness.sink.last('encounter.telegraph');
    assert.ok(telegraph && telegraph.tiles.some((tile) => tileKey(tile) === tileKey(harness.player.position)));
    harness.ticksUntil(() => harness.sink.messages.some((message) => message.type === 'encounter.resolved'), 10);
    assert.ok(psionicHitsOn(harness) > 0);
    assert.ok(boss.isAlive);
  });

  test('a telegraph misses a player who steps off before it lands', () => {
    const { harness, boss } = stage({ mechanics: [slam] });
    harness.ticksUntil(() => harness.sink.messages.some((message) => message.type === 'encounter.telegraph'), 40);
    const telegraph = harness.sink.last('encounter.telegraph')!;
    const away = freeTileOutside(harness, new Set(telegraph.tiles.map(tileKey)), boss);
    harness.gameplay.teleport(harness.player, { levelId: harness.player.levelId, position: away });
    harness.player.path = [];
    harness.ticksUntil(() => harness.sink.messages.some((message) => message.type === 'encounter.resolved'), 10);
    assert.equal(psionicHitsOn(harness), 0);
  });

  test('a phase swaps the attack and announces itself', () => {
    const { harness, boss } = stage({
      mechanics: [],
      phases: [{ belowIntegrity: 0.5, announce: 'It turns its gaze inward.', attack: { style: 'psionic', accuracy: 20, maxHit: 4, range: 5, speedTicks: 5 }, enables: [] }],
    });
    assert.equal(boss.attackProfile().style, boss.definition.attack.style);
    boss.integrity = 4000;
    harness.gameplay.tick();
    const phase = harness.sink.last('encounter.phase');
    assert.equal(phase?.phase, 1);
    assert.equal(phase?.announce, 'It turns its gaze inward.');
    assert.equal(boss.attackProfile().style, 'psionic');
    assert.equal(boss.snapshot().phase, 1);
  });

  test('summoned adds join the fight and vanish when the boss resets', () => {
    const { harness, boss } = stage({ mechanics: [{ kind: 'summon', id: 'mites', creatureId: 'gloam-mite', count: 2, maxAlive: 2 }] });
    harness.gameplay.tick();
    assert.equal(summonsOf(harness, boss).length, 2);
    assert.ok(summonsOf(harness, boss).every((add) => add.targetId === harness.player.entityId));
    harness.gameplay.teleport(harness.player, anchor('fx-hub', 'recovery'));
    harness.ticksUntil(() => boss.encounter?.engaged === false, 20);
    assert.equal(summonsOf(harness, boss).length, 0);
  });

  test('a boss keeps its target when its own adds engage the player outside a multi-combat area', () => {
    const { harness, boss } = stage({ mechanics: [{ kind: 'summon', id: 'mites', creatureId: 'gloam-mite', count: 2, maxAlive: 2 }] });
    const level = harness.gameplay.world.levelOf(harness.player);
    harness.gameplay.teleport(harness.player, inRoom('fx-arena', 'nook', { x: 0, y: 1 }));
    level.vacate(boss);
    boss.position = levelPoint('fx-arena', localInRoom('fx-arena', 'nook', { x: 1, y: 1 }));
    level.occupy(boss);
    boss.targetId = harness.player.entityId;
    boss.engagedWith = harness.player.entityId;
    boss.engagedUntilTick = Number.MAX_SAFE_INTEGER;
    assert.ok(!harness.gameplay.combatIsMulti(level, boss.position));
    for (let tick = 0; tick < 120; tick++) {
      harness.player.setIntegrity(harness.player.maxIntegrity);
      harness.gameplay.tick();
      assert.equal(boss.targetId, harness.player.entityId, `the boss lost its target at tick ${tick}`);
      assert.ok(!boss.returningHome, `the boss went home at tick ${tick}`);
    }
    const adds = new Set(summonsOf(harness, boss).map((add) => add.entityId));
    assert.ok(harness.sink.messages.some((message) => message.type === 'combat.hit' && adds.has(message.attackerId)), 'the adds attacked the player');
  });

  test('an add a second operative engages outside a multi-combat area turns on that operative', () => {
    const { harness, boss } = stage({ mechanics: [{ kind: 'summon', id: 'mites', creatureId: 'gloam-mite', count: 1, maxAlive: 1 }] });
    const level = harness.gameplay.world.levelOf(harness.player);
    harness.gameplay.teleport(harness.player, inRoom('fx-arena', 'nook', { x: 0, y: 1 }));
    level.vacate(boss);
    boss.position = levelPoint('fx-arena', localInRoom('fx-arena', 'nook', { x: 1, y: 1 }));
    level.occupy(boss);
    boss.targetId = harness.player.entityId;
    boss.engagedWith = harness.player.entityId;
    boss.engagedUntilTick = Number.MAX_SAFE_INTEGER;
    harness.gameplay.tick();
    const [add] = summonsOf(harness, boss);
    assert.ok(add);
    const second = new RecordingSink();
    const record = veteran(createCharacterRecord({ ...createDefaultDraft(), name: 'Second Operative' }, { id: 'character-2', accountId: 'account-2' }, CONTENT));
    const other = harness.gameplay.enterWorld({ ...record, location: inRoom('fx-arena', 'nook', { x: 0, y: 2 }) }, second);
    assert.ok(!harness.gameplay.combatIsMulti(level, add.position));
    add.engagedWith = null;
    add.nextAttackTick = Number.MAX_SAFE_INTEGER;
    harness.gameplay.handle(other, { type: 'world.interact', targetKind: 'creature', instanceId: add.placement.instanceId, interactionIndex: 0 });
    harness.ticksUntil(() => add.engagedWith === other.entityId, 40);
    assert.equal(add.targetId, harness.player.entityId);
    add.nextAttackTick = 0;
    for (let tick = 0; tick < 40 && add.isAlive; tick++) {
      harness.player.setIntegrity(harness.player.maxIntegrity);
      other.setIntegrity(other.maxIntegrity);
      harness.gameplay.tick();
    }
    assert.ok(!second.messages.some((message) => message.type === 'notice' && /already fighting/.test(message.text)), 'the second operative was refused');
    assert.ok(!add.isAlive || add.targetId === other.entityId, 'the add kept attacking the first operative');
  });

  test('adds vanish when the boss falls', () => {
    const { harness, boss } = stage({ mechanics: [{ kind: 'summon', id: 'mites', creatureId: 'gloam-mite', count: 2, maxAlive: 2 }] });
    harness.gameplay.tick();
    assert.equal(summonsOf(harness, boss).length, 2);
    boss.integrity = 1;
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
    harness.ticksUntil(() => !boss.isAlive, 40);
    assert.equal(summonsOf(harness, boss).length, 0);
    assert.ok(harness.sink.messages.some((message) => message.type === 'encounter.cleared'));
  });

  test('hazards burn players standing on them and clear on reset', () => {
    const hazard: BossMechanic = { kind: 'hazard', id: 'seep', hazard: 'coolant', seedTiles: 3, spreadEveryTicks: 3, damagePerTick: 2, maxTiles: 10 };
    const { harness, boss } = stage({ mechanics: [hazard] });
    harness.ticksUntil(() => boss.encounter!.hazards.has('seep'), 20);
    const tiles = boss.encounter!.hazards.get('seep')!;
    assert.ok(harness.sink.messages.some((message) => message.type === 'encounter.hazard'));
    harness.gameplay.teleport(harness.player, { levelId: harness.player.levelId, position: tiles[0]! });
    harness.player.path = [];
    const before = harness.player.integrity;
    harness.gameplay.tick();
    assert.ok(harness.player.integrity < before);
    boss.targetId = null;
    harness.gameplay.teleport(harness.player, anchor('fx-hub', 'recovery'));
    harness.ticksUntil(() => boss.encounter?.engaged === false, 20);
    assert.equal(boss.encounter!.hazards.size, 0);
  });

  test('enrage quickens attacks once the fight runs long', () => {
    const { harness, boss } = stage({ mechanics: [{ kind: 'enrage', id: 'fury', afterTicks: 10, speedFactor: 2 }] });
    const base = boss.attackProfile().speedTicks;
    harness.ticksUntil(() => boss.encounter?.enraged === true, 30);
    assert.equal(boss.attackProfile().speedTicks, Math.max(1, Math.round(base / 2)));
    assert.ok(harness.sink.messages.some((message) => message.type === 'encounter.enraged'));
    assert.equal(boss.snapshot().enraged, true);
  });
});
