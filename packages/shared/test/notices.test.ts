import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  amend,
  amendedItemId,
  amendmentOf,
  downgradedDefence,
  finalDamage,
  isCreatureNotice,
  isOverdue,
  isWrittenNotice,
  oneNotice,
  sharedDamage,
  wornClause,
  addressName,
  addressRefusal,
  addressSlots,
  createStartingSkills,
  experienceForLevel,
  findNoticeIssues,
  GAME_CONTENT,
  levelForExperience,
  locate,
  locateAddress,
  nextSkillUnlocks,
  noticeBlocker,
  noticeOfKind,
  payForNotice,
  registerAddress,
  rushedCount,
  skillGuide,
  skillGuideLabel,
  type InventoryState,
  type NoticeDefinition,
} from '../src/index.ts';
import { FIXTURE_CONTENT } from './fixtures/world/index.ts';
import { bestFarm, supplyOf } from './pacingModel.ts';

const at = (psionics: number, refining = 1) => createStartingSkills({ psionics: experienceForLevel(psionics), refining: experienceForLevel(refining) });
const holding = (...stacks: readonly (readonly [string, number])[]): InventoryState => [...stacks.map(([itemId, quantity]) => ({ itemId, quantity })), null, null];

const stay = noticeOfKind(FIXTURE_CONTENT.notices, 'stay')!;
const address = noticeOfKind(FIXTURE_CONTENT.notices, 'address')!;
const rush = noticeOfKind(FIXTURE_CONTENT.notices, 'rush')!;
const downgrade = noticeOfKind(FIXTURE_CONTENT.notices, 'downgrade')!;
const liability = noticeOfKind(FIXTURE_CONTENT.notices, 'liability')!;
const final = noticeOfKind(FIXTURE_CONTENT.notices, 'final')!;
const amendment = noticeOfKind(FIXTURE_CONTENT.notices, 'amendment')!;
const plating = FIXTURE_CONTENT.recipes.get('refinery:alloy-plate')!;

test('a notice needs the level and the trace it is written in', () => {
  const { items } = FIXTURE_CONTENT;
  assert.match(noticeBlocker(stay, at(stay.level - 1), holding(['gel-sac', 5]), items) ?? '', /Psionics level 3/);
  assert.match(noticeBlocker(stay, at(stay.level), holding(), items) ?? '', /1 × Gel Sac/);
  assert.equal(noticeBlocker(stay, at(stay.level), holding(['gel-sac', 1]), items), null);
  assert.equal(payForNotice(address, holding(['gel-sac', 3]))?.[0]?.quantity, 1);
  assert.equal(payForNotice(address, holding(['gel-sac', 1])), null);
});

test('a rush order takes a full batch at most, and only what the operative could refine', () => {
  const { items } = FIXTURE_CONTENT;
  assert.equal(rushedCount(rush, plating, at(9), holding(['scrap-alloy', 20], ['gel-sac', 1]), items), rush.batch);
  assert.equal(rushedCount(rush, plating, at(9), holding(['scrap-alloy', 5], ['gel-sac', 1]), items), 2);
  assert.equal(rushedCount(rush, plating, at(9), holding(['scrap-alloy', 1]), items), 0);
  assert.equal(rushedCount(rush, { ...plating, level: 5 }, at(9, 4), holding(['scrap-alloy', 20]), items), 0);
});

test('an address is a safe place at street level', () => {
  const plaza = locate(FIXTURE_CONTENT, 'fx-hub', { x: FIXTURE_CONTENT.districts.get('fx-hub')!.rooms!.plaza!.x + 6, y: FIXTURE_CONTENT.districts.get('fx-hub')!.rooms!.plaza!.y + 5 })!;
  const lane = FIXTURE_CONTENT.districts.get('fx-field')!.rooms!.lane!;
  assert.equal(addressRefusal(FIXTURE_CONTENT, plaza), null);
  assert.match(addressRefusal(FIXTURE_CONTENT, locate(FIXTURE_CONTENT, 'fx-field', { x: lane.x + 18, y: lane.y + 4 })!) ?? '', /somewhere safe/);
  assert.match(addressRefusal(FIXTURE_CONTENT, locate(FIXTURE_CONTENT, 'fx-arena', { x: 6, y: 6 })!) ?? '', /street level/);
  assert.equal(addressSlots(address, at(5)), 0);
  assert.equal(addressSlots(address, at(6)), 1);
  assert.equal(addressSlots(address, at(20)), 2);
});

test('registering fills one slot and leaves the others alone', () => {
  const home = { districtId: 'fx-hub', position: { x: 1, y: 1 } };
  const away = { districtId: 'fx-outpost', position: { x: 2, y: 2 } };
  assert.deepEqual(registerAddress([], 1, home), [null, home]);
  assert.deepEqual(registerAddress([home], 1, away), [home, away]);
  assert.deepEqual(registerAddress([home, away], 0, away), [away, away]);
  assert.equal(locateAddress(FIXTURE_CONTENT, { districtId: 'long-gone', position: { x: 1, y: 1 } }), null);
  assert.equal(addressName(FIXTURE_CONTENT, { districtId: 'long-gone', position: { x: 1, y: 1 } }), 'Struck off');
});

test('no place in the shipped city can be registered from Reception, a site or an upper floor', () => {
  for (const level of GAME_CONTENT.levels.values()) {
    const refused = addressRefusal(GAME_CONTENT, { levelId: level.id, position: level.spawn });
    assert.equal(refused === null, level.definition.depth === 0 && !level.definition.storey, level.id);
  }
});

test('broken notices are reported', () => {
  const broken = (notice: NoticeDefinition) => findNoticeIssues({ ...FIXTURE_CONTENT, notices: new Map([[notice.id, notice]]) });
  assert.deepEqual(findNoticeIssues(FIXTURE_CONTENT), []);
  assert.deepEqual(findNoticeIssues(GAME_CONTENT), []);
  assert.match(broken({ ...stay, cost: [] })[0] ?? '', /must cost something/);
  assert.match(broken({ ...stay, cost: [{ itemId: 'moonbeam', count: 1 }] })[0] ?? '', /unknown item "moonbeam"/);
  assert.match(broken({ ...address, slotLevels: [6, 5] })[0] ?? '', /rising levels/);
  assert.match(broken({ ...address, slotLevels: [9] })[0] ?? '', /its own level/);
  assert.match(broken({ ...downgrade, defenceCut: 0 })[0] ?? '', /a cut/);
  assert.match(broken({ ...liability, parties: 0 })[0] ?? '', /parties/);
  assert.match(broken({ ...final, threshold: 1.5 })[0] ?? '', /threshold/);
  assert.match(broken({ ...amendment, clauses: {} })[0] ?? '', /no clause/);
  assert.match(broken({ ...amendment, clauses: { torso: { kind: 'copy', name: 'Coat Tails', chance: 0.5 } } })[0] ?? '', /no amended version/);
});

test('the Psionics guide lists every notice and each extra address', () => {
  const entries = skillGuide(GAME_CONTENT, 'psionics').filter((entry) => entry.kind === 'notice');
  assert.deepEqual(entries.map((entry) => [entry.level, skillGuideLabel(entry)]), [
    [5, 'Serve a Stay of Action'],
    [12, 'Serve a Change of Address'],
    [20, 'Serve a Repossession'],
    [28, 'Serve a Downgrade'],
    [35, 'Serve a Rush Order'],
    [45, 'Keep 2 addresses'],
    [50, 'Serve a No Such Person'],
    [65, 'Serve an Amendment'],
    [80, 'Keep 3 addresses'],
    [80, 'Serve a Joint Liability'],
    [95, 'Serve a Final Notice'],
  ]);
  assert.equal(nextSkillUnlocks(skillGuide(GAME_CONTENT, 'psionics'), 60)[0]?.level, 65);
});

test('what a notice does to a creature', () => {
  assert.equal(downgradedDefence(downgrade, 5), 2);
  assert.equal(sharedDamage(liability, 9), 5);
  assert.equal(sharedDamage(liability, 1), 1);
  assert.equal(sharedDamage(liability, 0), 0);
  assert.equal(isOverdue(final, 10, 40), true);
  assert.equal(isOverdue(final, 11, 40), false);
  assert.equal(isOverdue(final, 0, 40), false);
  assert.equal(finalDamage(final, 13, 27), 33, 'it hits with the force of the trace it is written in');
  assert.equal(oneNotice({ name: 'Amendment' }), 'an Amendment');
});

test('an amended item is the same item with one clause more, and is not amended twice', () => {
  const { items } = FIXTURE_CONTENT;
  const plain = items.get('test-amplifier')!;
  const amended = amendmentOf(amendment, plain.id, items)!;
  assert.equal(amended.id, amendedItemId(plain.id));
  assert.equal(amended.amends, plain.id);
  assert.deepEqual(amended.equipment?.stats, plain.equipment?.stats);
  assert.equal(amend(amendment, amended), null);
  assert.equal(amendmentOf(amendment, 'stun-baton', items), null);
  assert.equal(wornClause({ implant: amended.id }, items, 'reply')?.share, 0.5);
  assert.equal(wornClause({ implant: amended.id }, items, 'copy'), undefined);
  assert.equal(wornClause({ implant: plain.id }, items, 'reply'), undefined);
});

test('every implant and utility item in the city can be amended', () => {
  const notice = noticeOfKind(GAME_CONTENT.notices, 'amendment')!;
  const plain = [...GAME_CONTENT.items.values()].filter(({ amends, equipment }) => !amends && (equipment?.slot === 'implant' || equipment?.slot === 'utility'));
  assert.ok(plain.length > 0);
  for (const { id } of plain) assert.ok(amendmentOf(notice, id, GAME_CONTENT.items), id);
});

const CREATURE_NOTICE_TICKS = 4;
const REPOSSESSION_TICKS = 3;

test('serving notices never trains Psionics faster than fighting does', () => {
  for (const notice of GAME_CONTENT.notices.values()) {
    const writing = isWrittenNotice(notice) ? notice.castTicks : isCreatureNotice(notice) ? CREATURE_NOTICE_TICKS : REPOSSESSION_TICKS;
    const supplies = notice.cost.reduce((ticks, { itemId, count }) => ticks + supplyOf(itemId).ticks * count, 0);
    const farm = bestFarm('psionic', notice.level)!;
    assert.ok(notice.experience / (writing + supplies) < farm.experience / farm.ticks, `${notice.id} pays ${(notice.experience / (writing + supplies)).toFixed(2)} a tick against ${(farm.experience / farm.ticks).toFixed(2)}`);
    assert.ok(levelForExperience(experienceForLevel(notice.level) + notice.experience) === notice.level, `${notice.id} is worth less than a level`);
  }
});
