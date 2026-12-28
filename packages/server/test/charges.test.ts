import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  fire,
  attacksPerTrace,
  countItem,
  createStartingSkills,
  experienceForLevel,
  maxIntegrityFor,
  type BuiltInCharge,
  type CharacterRecord,
  type ItemStack,
  type ServerMessageOf,
  type WorldLocation,
} from '@containment/shared';
import { selfStateOf } from '../src/gameplay/playerContext.ts';
import { CONTENT, createHarness, inRoom, type Harness, type HarnessOptions } from './support/testHarness.ts';

const ARENA: WorldLocation = inRoom('fx-arena', 'arena', { x: 9, y: 5 });
const DEN: WorldLocation = inRoom('fx-field', 'den', { x: 6, y: 9 });
const BOSS = 'arena-warden';
const SOFTEST = 0.01;
const HARDEST = 0.3;
const MISS = 0.999;

function operative(psionics: number, stacks: readonly ItemStack[], changes: Partial<CharacterRecord> = {}, options: Pick<HarnessOptions, 'combatRandom' | 'content'> = {}): Harness {
  const skills = createStartingSkills({ psionics: experienceForLevel(psionics), fortitude: experienceForLevel(40) });
  return createHarness({
    ...options,
    prepare: (record) => ({ ...record, location: ARENA, skills, vitals: { integrity: maxIntegrityFor(skills) }, equipment: { primary: 'test-focus' }, inventory: [...stacks, ...record.inventory.slice(stacks.length)], ...changes }),
  });
}

const trace = (quantity: number, itemId = 'gel-sac'): ItemStack => ({ itemId, quantity });
const press = (h: Harness, chargeId: string | null, itemId: string | null = null) => h.send({ type: 'psionics.charge', chargeId, itemId });
const fight = (h: Harness, instanceId = BOSS) => h.send({ type: 'world.interact', targetKind: 'creature', instanceId, interactionIndex: 0 });
const target = (h: Harness, instanceId = BOSS) => h.gameplay.world.levelOf(h.player).creatureByInstance(instanceId)!;
const held = (h: Harness, itemId = 'gel-sac') => countItem(h.player.record.inventory, itemId);
const dealt = (h: Harness): ServerMessageOf<'combat.hit'>[] => h.sink.messages.flatMap((message) => (message.type === 'combat.hit' && message.attackerId === h.player.entityId ? [message] : []));
const taken = (h: Harness) => h.sink.messages.flatMap((message) => (message.type === 'combat.hit' && message.targetId === h.player.entityId ? [message] : []));
const lastNotice = (h: Harness) => h.sink.last('notice')?.text ?? '';

describe('pressing a charge', () => {
  test('is kept, shown to the operative and saved with them', () => {
    const h = operative(1, [trace(2)]);
    press(h, 'test-citation');
    assert.deepEqual(h.player.record.charge, { chargeId: 'test-citation', itemId: 'gel-sac' });
    assert.deepEqual(selfStateOf(h.player, CONTENT, { tick: 0, tickMs: 300 }).charge, { chargeId: 'test-citation', itemId: 'gel-sac' });
    assert.deepEqual(h.player.persistableRecord().charge, { chargeId: 'test-citation', itemId: 'gel-sac' });
    press(h, null);
    assert.equal(h.player.record.charge, null);
    assert.equal(held(h), 2);
  });

  test('needs the level for the charge and for the trace', () => {
    const h = operative(3, [trace(2), trace(2, 'alloy-plate')]);
    press(h, 'test-fees');
    assert.match(lastNotice(h), /Psionics level 4 to press Test Fees/);
    press(h, 'test-citation', 'alloy-plate');
    assert.match(lastNotice(h), /Psionics level 8 to write a charge in Alloy Plate/);
    press(h, 'test-citation', 'medgel');
    press(h, 'no-such-charge');
    assert.equal(h.player.record.charge ?? null, null);
  });
});

describe('attacking with a charge', () => {
  test('burns one trace for a whole run of attacks, whether they land or not', () => {
    const h = operative(1, [trace(2)], {}, { combatRandom: () => MISS });
    press(h, 'test-citation');
    fight(h);
    h.fightUntil(() => dealt(h).length === 1);
    assert.equal(held(h), 1);
    assert.deepEqual(dealt(h)[0]?.charge, { kind: 'citation', itemId: 'gel-sac' });
    h.fightUntil(() => dealt(h).length === attacksPerTrace('focus'), 400);
    assert.equal(held(h), 1);
    h.fightUntil(() => dealt(h).length === attacksPerTrace('focus') + 1, 40);
    assert.equal(held(h), 0);
  });

  test('hits harder than the same attack without one', () => {
    const hardest = (charged: boolean) => {
      const h = operative(20, [trace(2)], {}, { combatRandom: () => HARDEST });
      if (charged) press(h, 'test-citation');
      fight(h);
      h.fightUntil(() => dealt(h).length > 0);
      return dealt(h)[0]!.damage;
    };
    assert.ok(hardest(true) > hardest(false));
  });

  test('carries on for free when the trace runs out, says so once, and picks up again with more', () => {
    const h = operative(1, [trace(1)], { openTrace: { itemId: 'gel-sac', units: 1 }, inventory: [trace(1), ...Array.from({ length: 27 }, () => null)] }, { combatRandom: () => MISS });
    h.player.update({ inventory: h.player.record.inventory.map(() => null) });
    press(h, 'test-citation');
    fight(h);
    h.fightUntil(() => dealt(h).length === 4, 80);
    assert.deepEqual(dealt(h).map(({ charge }) => charge !== undefined), [true, false, false, false]);
    assert.equal(h.sink.messages.filter((message) => message.type === 'notice' && /out of Gel Sac/.test(message.text)).length, 1);
    h.player.update({ inventory: [trace(1), ...h.player.record.inventory.slice(1)] });
    h.fightUntil(() => dealt(h).length === 5, 40);
    assert.ok(dealt(h)[4]?.charge);
  });

  test('only a psionic weapon fires one', () => {
    const h = operative(20, [trace(2)], { equipment: { primary: 'dart-pistol' } });
    press(h, 'test-citation');
    fight(h);
    h.fightUntil(() => dealt(h).length > 1);
    assert.ok(dealt(h).every(({ charge }) => charge === undefined));
    assert.equal(held(h), 2);
  });
});

describe('what each charge leaves behind', () => {
  test('late fees keep arriving after the attack, and are paid for like any other damage', () => {
    const h = operative(20, [trace(2)], {}, { combatRandom: () => HARDEST });
    press(h, 'test-fees');
    fight(h);
    h.fightUntil(() => dealt(h).length > 0);
    const before = h.player.record.skills.psionics;
    h.send({ type: 'world.walk', target: h.player.position });
    h.fightUntil(() => dealt(h).some(({ via }) => via === target(h).entityId), 20);
    const fee = dealt(h).find(({ via }) => via === target(h).entityId)!;
    assert.ok(fee.damage >= 1);
    assert.equal(fee.charge?.kind, 'fees');
    assert.ok(h.player.record.skills.psionics > before);
  });

  test('fees can finish a creature off, and are forgiven if it goes home', () => {
    const h = operative(20, [trace(2)]);
    const creature = target(h);
    creature.fees.set(h.player.entityId, { mark: { kind: 'fees', itemId: 'gel-sac' }, everyTicks: 3, owed: 50, dueTick: 0 });
    creature.integrity = 4;
    h.gameplay.tick();
    assert.equal(creature.isAlive, false);
    assert.equal(creature.fees.size, 0);
    const other = target(operative(20, [trace(2)]));
    other.fees.set('player:gone', { mark: { kind: 'fees', itemId: 'gel-sac' }, everyTicks: 3, owed: 50, dueTick: 0 });
    assert.equal(other.integrity, other.definition.integrity, 'nobody is left to collect them');
  });

  test('fees never end something a quest wants alive', () => {
    const h = operative(20, [trace(2)], { quests: { 'vault-run': { questId: 'vault-run', status: 'active', stepIndex: 4, objectiveProgress: [0] } } });
    const creature = target(h);
    creature.integrity = 12;
    creature.fees.set(h.player.entityId, { mark: { kind: 'fees', itemId: 'gel-sac' }, everyTicks: 1, owed: 500, dueTick: 0 });
    for (let tick = 0; tick < 12; tick++) h.gameplay.tick();
    assert.ok(creature.isAlive && creature.integrity >= 1);
  });

  test('a garnishment heals by part of what it draws, and never past full', () => {
    const h = operative(20, [trace(2)], {}, { combatRandom: () => HARDEST });
    press(h, 'test-garnishment');
    h.player.setIntegrity(h.player.maxIntegrity - 50);
    fight(h);
    h.ticksUntil(() => dealt(h).length > 0);
    const [hit] = dealt(h);
    assert.ok(hit?.drained && hit.drained >= 1 && hit.drained <= hit.damage);
    const full = operative(20, [trace(2)], {}, { combatRandom: () => HARDEST });
    press(full, 'test-garnishment');
    fight(full);
    full.ticksUntil(() => dealt(full).length > 0);
    assert.equal(dealt(full)[0]?.drained, undefined);
    assert.ok(full.player.integrity <= full.player.maxIntegrity);
  });

  test('contempt puts a creature off for as long as it is held in it', () => {
    const h = operative(20, [trace(2)]);
    press(h, 'test-contempt');
    fight(h);
    const creature = target(h);
    h.fightUntil(() => creature.contempt !== null);
    const charge = CONTENT.charges.get('test-contempt')!;
    const { effect } = fire({ charge, grade: CONTENT.traceGrades[0]! });
    assert.equal(creature.contempt?.cut, effect?.kind === 'contempt' ? effect.cut : 0);
    assert.ok(creature.marks.includes('contempt'));
    assert.ok(creature.snapshot().marks?.includes('contempt'));
    press(h, null);
    h.fightUntil(() => creature.contempt === null, 60);
    assert.ok(!creature.marks.includes('contempt'));
  });

  test('a creature in contempt misses attacks that would have landed', () => {
    const landed = (contempt: boolean) => {
      const skills = createStartingSkills({ psionics: experienceForLevel(20) });
      const h = operative(20, [trace(2)], { skills, vitals: { integrity: maxIntegrityFor(skills) } }, { combatRandom: () => 0.6 });
      const creature = target(h);
      if (contempt) creature.contempt = { cut: 0.9, untilTick: Infinity };
      fight(h);
      h.fightUntil(() => taken(h).length >= 3, 200);
      return taken(h).slice(0, 3).filter(({ outcome }) => outcome === 'hit').length;
    };
    assert.ok(landed(true) < landed(false));
  });

  test('joint liability passes a charge’s extra damage on to the neighbours', () => {
    const h = operative(20, [trace(4)], { location: DEN }, { combatRandom: () => SOFTEST });
    press(h, 'test-citation');
    h.send({ type: 'psionics.serve', noticeId: 'test-liability', on: { kind: 'creature', instanceId: 'den-mite-b' } });
    h.ticksUntil(() => target(h, 'den-mite-b').marks.includes('liable'));
    fight(h, 'den-mite-b');
    h.fightUntil(() => dealt(h).some(({ via }) => via === target(h, 'den-mite-b').entityId));
    assert.equal(dealt(h).find(({ via }) => via !== undefined)?.charge?.kind, 'citation');
  });
});

describe('weapons with a charge of their own', () => {
  const carrying = (charge: BuiltInCharge) => {
    const focus = CONTENT.items.get('test-focus')!;
    const unique = { ...focus, id: 'test-unique', unique: true, equipment: { ...focus.equipment!, weapon: { ...focus.equipment!.weapon!, charge } } };
    return { ...CONTENT, items: new Map([...CONTENT.items, [unique.id, unique]]) };
  };
  const wielder = (charge: BuiltInCharge, options: Pick<HarnessOptions, 'combatRandom'> = {}) =>
    operative(20, [trace(2)], { equipment: { primary: 'test-unique' } }, { ...options, content: carrying(charge) });

  test('fire it for free, with its effect', () => {
    const h = wielder({ name: 'Paid in Test', force: 40, effect: { kind: 'garnishment', share: 0.5 }, takesCharges: false }, { combatRandom: () => HARDEST });
    h.player.setIntegrity(h.player.maxIntegrity - 60);
    fight(h);
    h.ticksUntil(() => dealt(h).length > 0);
    const [hit] = dealt(h);
    assert.deepEqual(hit?.charge, { kind: 'garnishment', itemId: 'test-unique' });
    assert.ok(hit?.drained && hit.drained > 1);
    assert.equal(held(h), 2);
  });

  test('one that takes no charges ignores the tab and burns no trace', () => {
    const h = wielder({ name: 'Order', force: 40, effect: null, takesCharges: false });
    press(h, 'test-garnishment');
    fight(h);
    h.fightUntil(() => dealt(h).length >= 2);
    assert.ok(dealt(h).every(({ charge }) => charge?.kind === 'citation' && charge.itemId === 'test-unique'));
    assert.equal(held(h), 2);
  });

  test('one that does take them fires whatever is pressed instead of its own', () => {
    const h = wielder({ name: 'Overtime', force: 40, effect: { kind: 'fees', share: 1, everyTicks: 3 }, takesCharges: true });
    press(h, 'test-citation');
    fight(h);
    h.fightUntil(() => dealt(h).length > 0);
    assert.deepEqual(dealt(h)[0]?.charge, { kind: 'citation', itemId: 'gel-sac' });
    assert.equal(target(h).fees.size, 0);
    assert.equal(held(h), 1);
  });

  test('a plain weapon’s warning is not marked as anything special', () => {
    const h = operative(20, [trace(2)]);
    fight(h);
    h.fightUntil(() => dealt(h).length > 0);
    assert.equal(dealt(h)[0]?.charge, undefined);
  });
});
