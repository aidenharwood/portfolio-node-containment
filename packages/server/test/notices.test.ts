import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  countItem,
  createStartingSkills,
  experienceForLevel,
  maxIntegrityFor,
  noticeOfKind,
  type CharacterRecord,
  type ItemStack,
  type WorldLocation,
} from '@containment/shared';
import { FILE_FOUND, SINGLE_WAY_UNDER_ATTACK, SPOTTED } from '../src/gameplay/combatController.ts';
import { INK_STILL_WET, NOT_AMENDABLE, NOT_MID_FIGHT, NOT_WHILE_SEEN, NOTHING_TO_AMEND, NOTHING_TO_RUSH } from '../src/gameplay/noticeController.ts';
import { selfStateOf } from '../src/gameplay/playerContext.ts';
import { CONTENT, createHarness, districtOf, inRoom, RecordingSink, type Harness } from './support/testHarness.ts';

const PLAZA: WorldLocation = inRoom('fx-hub', 'plaza', { x: 6, y: 5 });
const POST: WorldLocation = inRoom('fx-outpost', 'post');
const NEAR_MITE: WorldLocation = inRoom('fx-field', 'lane', { x: 18, y: 4 });
const QUIET_LANE: WorldLocation = inRoom('fx-field', 'lane', { x: 34, y: 4 });
const DEN: WorldLocation = inRoom('fx-field', 'den', { x: 6, y: 9 });
const NEAR_LINT: WorldLocation = inRoom('fx-field', 'range', { x: 6, y: 9 });
const ARENA: WorldLocation = inRoom('fx-arena', 'arena', { x: 9, y: 5 });
const MITE = 'field-mite-a';

const stay = noticeOfKind(CONTENT.notices, 'stay')!;
const address = noticeOfKind(CONTENT.notices, 'address')!;
const rush = noticeOfKind(CONTENT.notices, 'rush')!;
const repossession = noticeOfKind(CONTENT.notices, 'repossession')!;
const downgrade = noticeOfKind(CONTENT.notices, 'downgrade')!;
const unlisting = noticeOfKind(CONTENT.notices, 'unlisted')!;
const amendment = noticeOfKind(CONTENT.notices, 'amendment')!;
const liability = noticeOfKind(CONTENT.notices, 'liability')!;
const final = noticeOfKind(CONTENT.notices, 'final')!;

function operative(location: WorldLocation, psionics: number, stacks: readonly ItemStack[], changes: Partial<CharacterRecord> = {}): Harness {
  const skills = createStartingSkills({ psionics: experienceForLevel(psionics), fortitude: experienceForLevel(40) });
  return createHarness({
    prepare: (record) => ({ ...record, location, skills, vitals: { integrity: maxIntegrityFor(skills) }, inventory: [...stacks, ...record.inventory.slice(stacks.length)], ...changes }),
  });
}

const trace = (quantity: number): ItemStack => ({ itemId: 'gel-sac', quantity });
const held = (h: Harness, itemId: string) => countItem(h.player.record.inventory, itemId);
const run = (h: Harness, ticks: number) => { for (let n = 0; n < ticks; n++) h.gameplay.tick(); };
const lastNotice = (h: Harness) => h.sink.last('notice')?.text ?? '';
const mite = (h: Harness, instanceId = MITE) => h.gameplay.world.levelOf(h.player).creatureByInstance(instanceId)!;
const serveOn = (h: Harness, noticeId: string, instanceId: string) => h.send({ type: 'psionics.serve', noticeId, on: { kind: 'creature', instanceId } });
const serveStay = (h: Harness, instanceId = MITE) => serveOn(h, stay.id, instanceId);
const strikeOff = (h: Harness) => h.send({ type: 'psionics.serve', noticeId: unlisting.id, on: { kind: 'self' } });
const amend = (h: Harness, itemId: string) => h.send({ type: 'psionics.serve', noticeId: amendment.id, on: { kind: 'item', itemId } });
const fight = (h: Harness, instanceId: string) => h.send({ type: 'world.interact', targetKind: 'creature', instanceId, interactionIndex: 0 });
const said = (h: Harness, pattern: RegExp) => h.sink.messages.some((message) => (message.type === 'notice' || message.type === 'chat.message') && pattern.test(message.text));
const goHome = (h: Harness, slot = 0) => h.send({ type: 'psionics.serve', noticeId: address.id, on: { kind: 'address', slot } });
const rushPlates = (h: Harness, recipeId = 'refinery:alloy-plate') => h.send({ type: 'psionics.serve', noticeId: rush.id, on: { kind: 'recipe', recipeId } });

describe('Stay of Action', () => {
  test('holds a creature on its tile until it runs out, and pays Psionics experience', () => {
    const h = operative(NEAR_MITE, 10, [trace(3)]);
    const before = h.player.record.skills.psionics;
    serveStay(h);
    h.ticksUntil(() => mite(h).isStayed);
    const tile = mite(h).position;
    assert.equal(held(h, 'gel-sac'), 2);
    assert.equal(h.player.record.skills.psionics, before + stay.experience);
    assert.deepEqual(h.sink.last('world.entityMarks'), { type: 'world.entityMarks', entityId: mite(h).entityId, marks: ['stayed'] });
    assert.deepEqual(mite(h).snapshot().marks, ['stayed']);
    assert.equal(h.player.combatTargetId, null, 'serving somebody you were not fighting does not start the fight for you');

    const away = { x: tile.x + 6, y: tile.y };
    h.send({ type: 'world.walk', target: away });
    for (let tick = 1; tick < stay.holdTicks; tick++) {
      h.gameplay.tick();
      assert.deepEqual(mite(h).position, tile, `tick ${tick}`);
    }
    h.ticksUntil(() => !mite(h).isStayed, 2);
    assert.deepEqual(h.sink.last('world.entityMarks')?.marks, []);
  });

  test('a creature appeals before it can be tied up again', () => {
    const h = operative(NEAR_MITE, 10, [trace(3)]);
    serveStay(h);
    h.ticksUntil(() => mite(h).isStayed);
    serveStay(h);
    assert.match(lastNotice(h), /already tied up/);
    h.ticksUntil(() => !mite(h).isStayed);
    serveStay(h);
    assert.match(lastNotice(h), /appealing/);
    assert.equal(held(h, 'gel-sac'), 2);
    run(h, stay.immuneTicks);
    serveStay(h);
    h.ticksUntil(() => mite(h).isStayed);
    assert.equal(held(h, 'gel-sac'), 1);
  });

  test('a fight carries on around the paperwork', () => {
    const h = operative(NEAR_MITE, 10, [trace(1)]);
    h.send({ type: 'world.interact', targetKind: 'creature', instanceId: MITE, interactionIndex: 0 });
    serveStay(h);
    h.ticksUntil(() => mite(h).isStayed);
    assert.equal(h.player.combatTargetId, mite(h).entityId);
    h.ticksUntil(() => !mite(h).isAlive, 400);
    assert.equal(mite(h).isStayed, false);
  });

  test('is refused without the level, the trace or a creature that respects forms', () => {
    const novice = operative(NEAR_MITE, 1, [trace(1)]);
    serveStay(novice);
    assert.match(lastNotice(novice), /Psionics level 3/);
    const broke = operative(NEAR_MITE, 10, []);
    broke.player.update({ inventory: broke.player.record.inventory.map((stack) => (stack?.itemId === 'gel-sac' ? null : stack)) });
    serveStay(broke);
    assert.match(lastNotice(broke), /Test Stay: this form is written in 1 × Gel Sac/);
    const boss = operative(PLAZA, 10, [trace(1)]);
    const placed = [...CONTENT.levels.values()].flatMap((level) => level.creatures.map((creature) => ({ level, creature }))).find(({ creature }) => creature.creatureId === 'hollow-warden')!;
    boss.gameplay.teleport(boss.player, { levelId: placed.level.id, position: { x: placed.creature.position.x + 5, y: placed.creature.position.y } });
    serveStay(boss, placed.creature.instanceId);
    assert.match(lastNotice(boss), /does not recognise the authority/);
    assert.equal(held(boss, 'gel-sac'), 1);
  });
});

describe('Change of Address', () => {
  test('takes an operative back to the place they registered', () => {
    const h = operative(PLAZA, 6, [trace(2)]);
    h.send({ type: 'psionics.register', slot: 0 });
    assert.match(lastNotice(h), /Registered: Test Plaza/);
    assert.equal(selfStateOf(h.player, CONTENT, { tick: 0, tickMs: 300 }).addresses.length, 1);
    const home = h.player.position;
    h.gameplay.teleport(h.player, POST);
    const before = h.player.record.skills.psionics;
    goHome(h);
    assert.equal(h.sink.last('player.activity')?.activity?.label, 'Writing a Test Address');
    run(h, address.castTicks - 1);
    assert.equal(districtOf(h.player), 'fx-outpost');
    h.gameplay.tick();
    assert.equal(districtOf(h.player), 'fx-hub');
    assert.deepEqual(h.player.position, home);
    assert.equal(held(h, 'gel-sac'), 0);
    assert.equal(h.player.record.skills.psionics, before + address.experience);
  });

  test('walking off tears the form up and costs nothing', () => {
    const h = operative(PLAZA, 6, [trace(2)]);
    h.send({ type: 'psionics.register', slot: 0 });
    h.gameplay.teleport(h.player, POST);
    goHome(h);
    h.send({ type: 'world.walk', target: { x: h.player.position.x + 1, y: h.player.position.y } });
    run(h, address.castTicks + 2);
    assert.equal(districtOf(h.player), 'fx-outpost');
    assert.equal(held(h, 'gel-sac'), 2);
  });

  test('nobody moves house in the middle of a fight, and a hit spoils the ink', () => {
    const skills = createStartingSkills({ psionics: experienceForLevel(6), fortitude: experienceForLevel(4) });
    const h = operative(PLAZA, 6, [trace(2)], { skills, vitals: { integrity: maxIntegrityFor(skills) } });
    h.send({ type: 'psionics.register', slot: 0 });
    h.gameplay.teleport(h.player, NEAR_MITE);
    h.ticksUntil(() => mite(h).targetId === h.player.entityId, 60);
    goHome(h);
    assert.equal(h.player.activity?.kind, 'notice');
    run(h, address.castTicks);
    assert.ok(h.sink.messages.some((message) => message.type === 'notice' && /the ink ran/.test(message.text)));
    assert.equal(districtOf(h.player), 'fx-field');
    goHome(h);
    assert.equal(lastNotice(h), NOT_MID_FIGHT);
    assert.equal(held(h, 'gel-sac'), 2);
  });

  test('only safe streets go on the register, and only as many as the level allows', () => {
    const h = operative(NEAR_MITE, 6, [trace(2)]);
    h.send({ type: 'psionics.register', slot: 0 });
    assert.match(lastNotice(h), /somewhere safe/);
    h.gameplay.teleport(h.player, inRoom('fx-arena', 'landing'));
    h.send({ type: 'psionics.register', slot: 0 });
    assert.match(lastNotice(h), /street level/);
    h.gameplay.teleport(h.player, PLAZA);
    h.send({ type: 'psionics.register', slot: 1 });
    assert.match(lastNotice(h), /Psionics level 20/);
    h.send({ type: 'psionics.register', slot: 9 });
    assert.equal(h.player.record.addresses, undefined);
    goHome(h);
    assert.match(lastNotice(h), /no address registered/);
  });
});

describe('Rush Order', () => {
  test('refines a batch in the hand and pays both skills', () => {
    const h = operative(POST, 9, [trace(1), { itemId: 'scrap-alloy', quantity: 9 }]);
    const { psionics, refining } = h.player.record.skills;
    rushPlates(h);
    h.ticksUntil(() => h.player.activity === null);
    assert.equal(held(h, 'alloy-plate'), rush.batch);
    assert.equal(held(h, 'scrap-alloy'), 9 - rush.batch * 2);
    assert.equal(held(h, 'gel-sac'), 0);
    assert.equal(h.player.record.skills.psionics, psionics + rush.experience);
    assert.equal(h.player.record.skills.refining, refining + rush.batch * CONTENT.recipes.get('refinery:alloy-plate')!.experience);
  });

  test('will not do a fabricator’s job, or anything without the goods', () => {
    const h = operative(POST, 9, [trace(1), { itemId: 'scrap-alloy', quantity: 1 }]);
    rushPlates(h);
    assert.equal(lastNotice(h), NOTHING_TO_RUSH);
    rushPlates(h, 'fabricator:stun-baton');
    assert.match(lastNotice(h), /wrong form/);
    h.send({ type: 'psionics.serve', noticeId: rush.id, on: { kind: 'address', slot: 0 } });
    assert.match(lastNotice(h), /wrong form/);
    assert.equal(h.player.activity, null);
    assert.equal(held(h, 'gel-sac'), 1);
  });
});

describe('Repossession', () => {
  const claim = (h: Harness, groundItemId: string) => h.send({ type: 'psionics.serve', noticeId: repossession.id, on: { kind: 'groundItem', groundItemId } });
  const drop = (h: Harness, dx: number, dy = 0, itemId = 'medgel') => {
    h.gameplay.dropToGround(h.player, itemId, 1, { x: h.player.position.x + dx, y: h.player.position.y + dy });
    return h.sink.last('world.groundItemAdded')!.item;
  };

  test('brings something across the room without a step', () => {
    const h = operative(QUIET_LANE, 4, [trace(2)]);
    const item = drop(h, 4);
    const { position } = h.player;
    const before = held(h, 'medgel');
    claim(h, item.id);
    assert.equal(held(h, 'medgel'), before + 1);
    assert.equal(held(h, 'gel-sac'), 1);
    assert.deepEqual(h.player.position, position);
    assert.deepEqual(h.sink.last('world.itemRepossessed'), { type: 'world.itemRepossessed', entityId: h.player.entityId, itemId: 'medgel', from: item.position });
    assert.equal(h.sink.last('world.groundItemRemoved')?.id, item.id);
  });

  test('costs nothing when it is refused', () => {
    const h = operative(QUIET_LANE, 4, [trace(3)]);
    claim(h, drop(h, repossession.range + 1).id);
    assert.match(lastNotice(h), /within 5 tiles/);
    claim(h, 'ground:999');
    assert.equal(lastNotice(h), INK_STILL_WET);
    run(h, 3);
    claim(h, 'ground:999');
    assert.match(lastNotice(h), /no longer there/);
    run(h, 3);
    h.player.update({ inventory: h.player.record.inventory.map((slot) => slot ?? { itemId: 'medgel', quantity: 1 }) });
    claim(h, drop(h, 2).id);
    assert.match(lastNotice(h), /inventory is full/);
    assert.equal(held(h, 'gel-sac'), 3);
  });

  test('will not reach through a wall, or take what is reserved for somebody else', () => {
    const h = operative(inRoom('fx-field', 'safehouse', { x: 8, y: 2 }), 4, [trace(3)]);
    claim(h, drop(h, 4, -5).id);
    assert.match(lastNotice(h), /need to see it/);
    run(h, 3);
    const sink = new RecordingSink();
    const other = h.gameplay.enterWorld({ ...h.player.record, id: 'character-2', name: 'Somebody Else', location: { levelId: h.player.levelId, position: h.player.position } }, sink);
    h.gameplay.dropToGround(other, 'medgel', 1, h.player.position);
    claim(h, sink.last('world.groundItemAdded')!.item.id);
    assert.match(lastNotice(h), /no longer there/);
    assert.equal(held(h, 'gel-sac'), 3);
  });
});

describe('Downgrade', () => {
  test('cuts a boss’s defence for everybody until it runs out', () => {
    const h = operative(ARENA, 5, [trace(2)]);
    const boss = mite(h, 'arena-warden');
    serveOn(h, downgrade.id, 'arena-warden');
    h.ticksUntil(() => boss.marks.includes('downgraded'));
    assert.equal(boss.fightingDefinition.defence, Math.floor(boss.definition.defence / 2));
    assert.equal(boss.fightingDefinition.guard, boss.definition.guard);
    serveOn(h, downgrade.id, 'arena-warden');
    assert.match(lastNotice(h), /already been downgraded/);
    assert.equal(held(h, 'gel-sac'), 1);
    h.fightUntil(() => boss.marks.length === 0, downgrade.holdTicks + 1);
    assert.equal(boss.fightingDefinition, boss.definition);
  });

  test('is forgotten once the creature gives up and goes home', () => {
    const h = operative(NEAR_MITE, 5, [trace(1)]);
    serveOn(h, downgrade.id, MITE);
    h.ticksUntil(() => mite(h).marks.length === 1);
    h.gameplay.teleport(h.player, PLAZA);
    run(h, 2);
    assert.deepEqual(mite(h).marks, []);
  });
});

describe('No Such Person', () => {
  test('creatures look straight through an operative until they start something', () => {
    const h = operative(QUIET_LANE, 10, [trace(2)]);
    strikeOff(h);
    run(h, unlisting.castTicks);
    assert.deepEqual(h.player.snapshot().marks, ['unlisted']);
    assert.equal(selfStateOf(h.player, CONTENT, { tick: h.player.unlisted!.startedAtTick, tickMs: 300 }).unlisted?.remainingMs, unlisting.holdTicks * 300);
    h.gameplay.teleport(h.player, NEAR_LINT);
    run(h, 10);
    assert.equal(mite(h, 'range-lint-mite').targetId, null);
    fight(h, 'range-lint-mite');
    h.ticksUntil(() => h.player.unlisted === null);
    assert.ok(said(h, new RegExp(SPOTTED)));
    assert.deepEqual(h.sink.messages.findLast((message) => message.type === 'world.entityMarks' && message.entityId === h.player.entityId), { type: 'world.entityMarks', entityId: h.player.entityId, marks: [] });
  });

  test('wears off, and then they notice', () => {
    const h = operative(NEAR_LINT, 10, [trace(1)]);
    h.player.unlisted = { noticeId: unlisting.id, startedAtTick: 0, expiresAtTick: 6 };
    run(h, 5);
    assert.equal(mite(h, 'range-lint-mite').targetId, null);
    h.ticksUntil(() => mite(h, 'range-lint-mite').targetId === h.player.entityId, 5);
    assert.ok(said(h, new RegExp(FILE_FOUND)));
  });

  test('does not fool a boss, and cannot be written under its nose', () => {
    const h = operative(PLAZA, 10, [trace(2)], { skills: createStartingSkills({ psionics: experienceForLevel(10) }), vitals: { integrity: 24 } });
    strikeOff(h);
    run(h, unlisting.castTicks);
    h.gameplay.teleport(h.player, ARENA);
    const boss = mite(h, 'arena-warden');
    h.fightUntil(() => boss.targetId === h.player.entityId, 60);
    h.fightUntil(() => h.player.unlisted === null, 60);
    strikeOff(h);
    assert.equal(lastNotice(h), NOT_WHILE_SEEN);
    assert.equal(held(h, 'gel-sac'), 1);
  });
});

describe('Amendment', () => {
  const AMPLIFIER = 'test-amplifier';
  const BADGE = 'warden-badge';

  test('staples a clause to an implant, which answers back when its wearer is hurt', () => {
    const skills = createStartingSkills({ psionics: experienceForLevel(11) });
    const h = operative(PLAZA, 11, [trace(1), { itemId: AMPLIFIER, quantity: 1 }], { skills, vitals: { integrity: maxIntegrityFor(skills) } });
    amend(h, AMPLIFIER);
    run(h, amendment.castTicks);
    assert.equal(held(h, AMPLIFIER), 0);
    assert.equal(held(h, `${AMPLIFIER}-amended`), 1);
    assert.equal(held(h, 'gel-sac'), 0);
    assert.match(lastNotice(h), /Test Reply: 50% of the damage/);
    h.equipItem(`${AMPLIFIER}-amended`);
    h.gameplay.teleport(h.player, NEAR_LINT);
    const lint = mite(h, 'range-lint-mite');
    const replies = () => h.sink.messages.flatMap((message) => (message.type === 'combat.hit' && message.via === h.player.entityId ? [message] : []));
    h.ticksUntil(() => replies().length > 0);
    assert.equal(replies()[0]!.damage, 1);
    assert.equal(replies()[0]!.targetId, lint.entityId);
    run(h, 120);
    assert.ok(replies().every(({ vitals }) => vitals.integrity >= 1), 'a reply never finishes anything off');
  });

  test('a carbon copy keeps the trace a notice would have used', () => {
    const h = operative(NEAR_MITE, 11, [trace(1), { itemId: BADGE, quantity: 1 }]);
    amend(h, BADGE);
    run(h, amendment.castTicks);
    h.equipItem(`${BADGE}-amended`);
    h.player.update({ inventory: [trace(1), ...h.player.record.inventory.slice(1)] });
    const before = h.player.record.skills.psionics;
    serveStay(h);
    h.ticksUntil(() => mite(h).isStayed);
    assert.equal(held(h, 'gel-sac'), 1);
    assert.equal(h.player.record.skills.psionics, before + stay.experience);
    assert.ok(said(h, /carbon copy did the job/));
  });

  test('only takes an implant or a utility item, once, and out of the bag', () => {
    const h = operative(PLAZA, 11, [trace(1), { itemId: 'stun-baton', quantity: 1 }, { itemId: `${AMPLIFIER}-amended`, quantity: 1 }]);
    amend(h, 'stun-baton');
    assert.equal(lastNotice(h), NOT_AMENDABLE);
    amend(h, `${AMPLIFIER}-amended`);
    assert.equal(lastNotice(h), NOT_AMENDABLE);
    amend(h, AMPLIFIER);
    assert.equal(lastNotice(h), NOTHING_TO_AMEND);
    assert.equal(held(h, 'gel-sac'), 1);
  });
});

describe('Joint Liability', () => {
  const NEIGHBOURS = ['den-mite-a', 'den-mite-c'];
  const billed = (h: Harness) => h.sink.messages.filter((message) => message.type === 'combat.hit' && message.via === mite(h, 'den-mite-b').entityId);
  const named = (h: Harness) => {
    serveOn(h, liability.id, 'den-mite-b');
    h.ticksUntil(() => mite(h, 'den-mite-b').marks.includes('liable'));
  };

  test('everybody standing near pays half, and everybody named may object', () => {
    const h = operative(DEN, 12, [trace(1)]);
    named(h);
    assert.ok(NEIGHBOURS.every((id) => mite(h, id).integrity === mite(h, id).definition.integrity));
    fight(h, 'den-mite-b');
    h.ticksUntil(() => NEIGHBOURS.some((id) => mite(h, id).integrity < mite(h, id).definition.integrity));
    assert.ok(billed(h).length > 0);
    const attackers = new Set<string>();
    h.fightUntil(() => {
      for (const message of h.sink.messages) if (message.type === 'combat.hit' && message.targetId === h.player.entityId) attackers.add(message.attackerId);
      return attackers.size >= 2;
    }, liability.holdTicks);
  });

  test('without the notice, one creature at a time is still the rule', () => {
    const h = operative(DEN, 12, [trace(1)]);
    fight(h, 'den-mite-b');
    h.ticksUntil(() => mite(h, 'den-mite-b').integrity < mite(h, 'den-mite-b').definition.integrity);
    assert.ok(NEIGHBOURS.every((id) => mite(h, id).integrity === mite(h, id).definition.integrity));
    fight(h, 'den-mite-a');
    assert.equal(lastNotice(h), SINGLE_WAY_UNDER_ATTACK);
  });

  test('somebody else’s fight is left out of it', () => {
    const h = operative(DEN, 12, [trace(1)]);
    const other = h.gameplay.enterWorld({ ...h.player.record, id: 'character-2', name: 'Somebody Else' }, new RecordingSink());
    named(h);
    for (const id of NEIGHBOURS) {
      mite(h, id).engagedWith = other.entityId;
      mite(h, id).engagedUntilTick = Infinity;
    }
    fight(h, 'den-mite-b');
    h.ticksUntil(() => !mite(h, 'den-mite-b').isAlive);
    assert.equal(billed(h).length, 0);
  });
});

describe('Final Notice', () => {
  const boss = (h: Harness) => mite(h, 'arena-warden');

  test('is only for a creature that is overdue, and lands once', () => {
    const h = operative(ARENA, 13, [trace(3)]);
    serveOn(h, final.id, 'arena-warden');
    assert.match(lastNotice(h), /not overdue yet. Bring it down to 9 integrity/);
    boss(h).integrity = 9;
    const before = h.player.record.skills.psionics;
    serveOn(h, final.id, 'arena-warden');
    h.ticksUntil(() => boss(h).integrity < 9);
    const hit = h.sink.messages.findLast((message) => message.type === 'combat.hit' && message.attackerId === h.player.entityId);
    assert.ok(hit?.type === 'combat.hit' && hit.damage === 9 && hit.style === 'psionic', 'it never pays for more than the creature had left');
    assert.equal(boss(h).isAlive, false);
    assert.ok(h.player.record.skills.psionics >= before + final.experience + 9);
    assert.equal(held(h, 'gel-sac'), 2);
  });

  test('a creature that survives one is never served another', () => {
    const h = operative(ARENA, 13, [trace(3)]);
    boss(h).served.set('final', { notice: final, by: h.player.entityId, untilTick: Infinity });
    boss(h).integrity = 5;
    serveOn(h, final.id, 'arena-warden');
    assert.match(lastNotice(h), /Nobody gets a second one/);
    assert.equal(held(h, 'gel-sac'), 3);
  });

  test('will not end something a quest wants alive', () => {
    const h = operative(ARENA, 13, [trace(1)], { quests: { 'vault-run': { questId: 'vault-run', status: 'active', stepIndex: 4, objectiveProgress: [0] } } });
    boss(h).integrity = 5;
    serveOn(h, final.id, 'arena-warden');
    assert.match(lastNotice(h), /wanted alive/);
  });
});
