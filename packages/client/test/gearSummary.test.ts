import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStartingSkills, experienceForLevel, GAME_CONTENT, type EquipmentState, type ItemDefinition, type ItemId, type SkillExperience } from '@containment/shared';
import { gearSummary, kindLine, type GearSummary, type GearWearer } from '../src/ui/gearSummary.ts';

const CATALOG = GAME_CONTENT.items;
const GEAR = [...CATALOG.values()].filter((item) => item.equipment);
const LONGEST_KIND_LINE = 44;

const item = (id: ItemId): ItemDefinition => CATALOG.get(id)!;
const wearing = (equipment: EquipmentState, skills: Partial<SkillExperience> = {}): GearWearer => ({ equipment, skills: { ...createStartingSkills(), ...skills } });
const summaryOf = (id: ItemId, wearer: GearWearer | null = null): GearSummary => gearSummary(item(id), wearer, CATALOG)!;
const changesOf = ({ rows }: GearSummary) => Object.fromEntries(rows.map(({ label, change }) => [label, change]));

test('one short line says what a piece is', () => {
  assert.equal(kindLine(item('bailiffs-stamp')), 'Classified unique · Two-handed Power Hammer');
  assert.equal(kindLine(item('scrap-shock-baton')), 'Standard · Shock Baton');
  assert.equal(kindLine(item('hollow-leggings')).startsWith('Anomalous'), true);
  assert.equal(kindLine(item('ferro-harness')), 'Issued · Torso · Breacher');
  assert.equal(kindLine(item('ferro-buckler')), 'Issued · Secondary · Bulwark');
  for (const gear of GEAR) assert.ok(kindLine(gear).length <= LONGEST_KIND_LINE, `${gear.id}: ${kindLine(gear)}`);
});

test('no piece needs more than three stats and two weapon facts', () => {
  for (const gear of GEAR) {
    const { rows } = gearSummary(gear, null, CATALOG)!;
    assert.ok(rows.length >= 1 && rows.length <= (gear.equipment!.weapon ? 5 : 3), gear.id);
    assert.ok(rows.every(({ change }) => change === 0), gear.id);
  }
});

test('changes are measured against what is worn in the same slot, including stats that would be lost', () => {
  assert.deepEqual(changesOf(summaryOf('hollow-leggings', wearing({ legs: 'scrap-legguards' }))), { Armor: 5, Deflection: -1, 'Cognitive Ward': 27 });
  assert.deepEqual(changesOf(summaryOf('hollow-leggings', wearing({}))), { Armor: 0, 'Cognitive Ward': 0 });
});

test('a weapon is only measured against one of its own style', () => {
  assert.deepEqual(changesOf(summaryOf('bailiffs-stamp', wearing({ primary: 'scrap-shock-baton' }))), { Armor: -1, Power: 56, Speed: -1 });
  const pistol = GEAR.find((gear) => gear.equipment!.weapon?.kind === 'pistol')!;
  assert.deepEqual(changesOf(summaryOf('bailiffs-stamp', wearing({ primary: pistol.id }))), { Power: 0, Speed: 0 });
});

test('a worn piece says so and has nothing to compare', () => {
  const worn = summaryOf('scrap-helmet', wearing({ head: 'scrap-helmet' }));
  assert.equal(worn.equipped, true);
  assert.ok(worn.rows.every(({ change }) => change === 0));
  assert.equal(summaryOf('scrap-helmet', wearing({})).equipped, false);
});

test('a requirement is flagged only while it is out of reach', () => {
  const trained = { closeQuarters: experienceForLevel(35) };
  assert.equal(summaryOf('bailiffs-stamp', wearing({})).requirement, 'Requires Close Quarters 35');
  assert.equal(summaryOf('bailiffs-stamp', wearing({})).unmet, true);
  assert.equal(summaryOf('bailiffs-stamp', wearing({}, trained)).unmet, false);
  assert.equal(summaryOf('scrap-helmet', wearing({})).requirement, null);
});

test('only gear has a gear summary', () => {
  const material = [...CATALOG.values()].find((candidate) => candidate.category === 'material')!;
  assert.equal(gearSummary(material, null, CATALOG), null);
});
