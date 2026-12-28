import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  attacksLeft,
  attacksPerTrace,
  bestTrace,
  burnTrace,
  fire,
  forceOf,
  createStartingSkills,
  experienceForLevel,
  feeDue,
  findChargeIssues,
  GAME_CONTENT,
  healedBy,
  hitChance,
  playerAttackProfile,
  skillGuide,
  skillGuideLabel,
  TRACE_UNITS,
  creatureDefence,
  type ChargeDefinition,
  type ChargeKind,
  type CreatureDefinition,
  type InventoryState,
  type TraceGrade,
  type WeaponKind,
} from '../src/index.ts';
import { ladderWeaponId, MATERIAL_LADDER } from '../src/content/catalog/items.ts';
import { FIXTURE_CONTENT } from './fixtures/world/index.ts';
import { lineGear, supplyOf, TICK_SECONDS, type Style } from './pacingModel.ts';

const at = (psionics: number) => createStartingSkills({ psionics: experienceForLevel(psionics) });
const holding = (...stacks: readonly (readonly [string, number])[]): InventoryState => [...stacks.map(([itemId, quantity]) => ({ itemId, quantity })), null];
const chargeOf = <K extends ChargeKind>(kind: K) => [...GAME_CONTENT.charges.values()].find((charge): charge is Extract<ChargeDefinition, { kind: K }> => charge.kind === kind)!;
const gradeAt = (level: number): TraceGrade => GAME_CONTENT.traceGrades.filter((grade) => grade.level <= level).at(-1)!;

test('one trace lasts twice as long in a Psi Focus as in a Resonator', () => {
  assert.equal(attacksPerTrace('focus'), TRACE_UNITS);
  assert.equal(attacksPerTrace('resonator'), TRACE_UNITS / 2);
});

test('a trace is opened when it is needed and used to the last attack', () => {
  const first = burnTrace(null, 'gel-sac', 2, holding(['gel-sac', 2]))!;
  assert.deepEqual(first.open, { itemId: 'gel-sac', units: TRACE_UNITS - 2 });
  assert.equal(first.inventory[0]?.quantity, 1);
  let state = first;
  for (let attack = 1; attack < attacksPerTrace('resonator'); attack++) state = burnTrace(state.open, 'gel-sac', 2, state.inventory)!;
  assert.deepEqual(state.open, { itemId: 'gel-sac', units: 0 });
  assert.equal(state.inventory[0]?.quantity, 1);
  assert.equal(burnTrace({ itemId: 'gel-sac', units: 0 }, 'gel-sac', 2, holding()), null);
  assert.deepEqual(burnTrace({ itemId: 'gel-sac', units: 1 }, 'gel-sac', 2, holding(['gel-sac', 1]))?.open, { itemId: 'gel-sac', units: TRACE_UNITS - 1 }, 'an odd half is carried over');
  assert.deepEqual(burnTrace({ itemId: 'gel-sac', units: 15 }, 'alloy-plate', 2, holding(['alloy-plate', 1]))?.open, { itemId: 'alloy-plate', units: TRACE_UNITS - 2 });
  assert.equal(attacksLeft({ itemId: 'gel-sac', units: 4 }, 'gel-sac', 'resonator', holding(['gel-sac', 2])), 22);
});

test('the best trace is the strongest one carried that the level allows', () => {
  const grades = FIXTURE_CONTENT.traceGrades;
  assert.equal(bestTrace(grades, at(9), holding(['gel-sac', 1], ['alloy-plate', 1]))?.itemId, 'alloy-plate');
  assert.equal(bestTrace(grades, at(9), holding(['gel-sac', 1]))?.itemId, 'gel-sac');
  assert.equal(bestTrace(grades, at(2), holding(['alloy-plate', 1]))?.itemId, 'gel-sac');
  assert.equal(bestTrace(grades, at(9), holding())?.itemId, 'alloy-plate');
});

test('the charge sets how hard a psionic weapon hits, and the weapon sets how often', () => {
  const profile = (primary: string, charge: ChargeDefinition | null = null) =>
    playerAttackProfile(at(50), { primary }, GAME_CONTENT.items, {}, charge ? fire({ charge, grade: gradeAt(50) }) : null);
  const scrap = profile('scrap-resonator', chargeOf('citation'));
  const vault = profile('vault-glass-resonator', chargeOf('citation'));
  assert.equal(scrap.maxHit, vault.maxHit);
  assert.ok(vault.accuracy > scrap.accuracy + 30);
  assert.ok(profile('vault-glass-resonator').maxHit < vault.maxHit);
  assert.equal(profile('vault-glass-resonator').charge?.name, 'Verbal Warning');
  assert.equal(profile('vault-glass-monoblade').charge, undefined);
});

test('a better psionic weapon has a better warning built in, and any trace beats it', () => {
  const warnings = MATERIAL_LADDER.map((rung) => GAME_CONTENT.items.get(ladderWeaponId(rung, 'focus'))!.equipment!.weapon!.charge!);
  warnings.slice(1).forEach((warning, index) => assert.ok(warning.force > warnings[index]!.force));
  MATERIAL_LADDER.forEach(({ level }, index) => {
    for (const charge of GAME_CONTENT.charges.values()) if (charge.level <= level) assert.ok(fire({ charge, grade: gradeAt(level) }).force > warnings[index]!.force, `${charge.id} at ${level}`);
  });
});

test('fees are collected in instalments and stop when there is nothing left worth billing', () => {
  assert.equal(feeDue(0.9), 0);
  assert.equal(feeDue(1), 1);
  assert.equal(feeDue(9), 3);
  let owed = 12;
  let paid = 0;
  for (let round = 0; round < 40 && feeDue(owed) > 0; round++) {
    const due = feeDue(owed);
    owed -= due;
    paid += due;
  }
  assert.equal(paid, 12);
});

test('only a garnishment heals, and only when it draws something', () => {
  const grade = gradeAt(50);
  const effect = (kind: ChargeKind) => fire({ charge: chargeOf(kind), grade }).effect;
  assert.equal(healedBy(effect('citation'), 30), 0);
  assert.equal(healedBy(effect('garnishment'), 0), 0);
  assert.equal(healedBy(effect('garnishment'), 1), 1);
  assert.ok(healedBy(effect('garnishment'), 40) >= 5);
  assert.equal(forceOf(GAME_CONTENT.traceGrades, 'scrap-metal'), 0);
});

test('broken charges are reported', () => {
  const broken = (charge: ChargeDefinition) => findChargeIssues({ ...FIXTURE_CONTENT, charges: new Map([[charge.id, charge]]) });
  assert.deepEqual(findChargeIssues(FIXTURE_CONTENT), []);
  assert.deepEqual(findChargeIssues(GAME_CONTENT), []);
  assert.match(broken({ ...chargeOf('citation'), damageScale: 0 })[0] ?? '', /add some damage/);
  assert.match(broken({ ...chargeOf('fees'), everyTicks: 0 })[0] ?? '', /ticks between/);
  assert.match(broken({ ...chargeOf('contempt'), level: 120 })[0] ?? '', /outside 1-/);
  const [weak, strong] = FIXTURE_CONTENT.traceGrades;
  assert.match(findChargeIssues({ ...FIXTURE_CONTENT, traceGrades: [strong!, weak!] })[0] ?? '', /higher level and hit harder/);
  assert.match(findChargeIssues({ ...FIXTURE_CONTENT, traceGrades: [] })[0] ?? '', /no trace/);
  const focus = FIXTURE_CONTENT.items.get('test-focus')!;
  const { charge: _, ...bare } = focus.equipment!.weapon!;
  const silent = { ...focus, equipment: { ...focus.equipment!, weapon: bare } };
  assert.match(findChargeIssues({ ...FIXTURE_CONTENT, items: new Map([...FIXTURE_CONTENT.items, [focus.id, silent]]) })[0] ?? '', /needs a built-in charge/);
});

test('the Psionics guide lists every charge', () => {
  assert.deepEqual(skillGuide(GAME_CONTENT, 'psionics').filter(({ kind }) => kind === 'charge').map((entry) => [entry.level, skillGuideLabel(entry)]), [
    [1, 'Press Citation'],
    [25, 'Press Late Fees'],
    [40, 'Press Garnishment'],
    [60, 'Press Contempt'],
  ]);
});

const unguarded = (level: number): CreatureDefinition => {
  const nearest = [...GAME_CONTENT.creatures.values()].filter(({ encounter }) => !encounter).sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level))[0]!;
  const { guard: _, ...rest } = nearest;
  return rest;
};

function damagePerTick(style: Style, level: number, charge: ChargeDefinition | null = null, weapon?: WeaponKind | { readonly id: string }): number {
  const rung = MATERIAL_LADDER.filter((candidate) => candidate.level <= level).at(-1)!;
  const primary = typeof weapon === 'string' ? ladderWeaponId(rung, weapon) : weapon?.id;
  const gear = { ...lineGear(style, level), ...(primary ? { primary } : {}) };
  const skill = { melee: 'closeQuarters', ranged: 'marksmanship', psionic: 'psionics' } as const;
  const attack = playerAttackProfile(createStartingSkills({ [skill[style]]: experienceForLevel(level) }), gear, GAME_CONTENT.items, {}, charge ? fire({ charge, grade: gradeAt(level) }) : null);
  const direct = (hitChance(attack.accuracy, creatureDefence(unguarded(level), style)) * (1 + attack.maxHit)) / 2;
  const effect = attack.charge?.effect;
  return (direct * (effect?.kind === 'fees' ? 1 + effect.share : 1)) / attack.speedTicks;
}

test('Citation brings Psionics level with melee in the twenties, and a little ahead for the price of vault trace', () => {
  const lead = (level: number, charge: ChargeDefinition | null) => damagePerTick('psionic', level, charge) / damagePerTick('melee', level);
  const citation = chargeOf('citation');
  for (const level of [10, 20, 25]) assert.ok(Math.abs(lead(level, citation) - 1) < 0.08, `level ${level}: ${lead(level, citation).toFixed(2)}`);
  for (const level of [50, 60, 95]) assert.ok(lead(level, citation) > 1.1 && lead(level, citation) < 1.27, `level ${level}: ${lead(level, citation).toFixed(2)}`);
  for (const level of [10, 30, 50, 95]) assert.ok(lead(level, null) > 0.55 && lead(level, null) < 0.8, `the built-in warning is weak, but it is an attack: ${lead(level, null).toFixed(2)} at ${level}`);
});

test('no charge does everything: the ones with an effect give up damage for it', () => {
  for (const level of [60, 95]) {
    const citation = damagePerTick('psionic', level, chargeOf('citation'));
    const free = damagePerTick('psionic', level);
    for (const kind of ['garnishment', 'contempt'] as const) {
      const charged = damagePerTick('psionic', level, chargeOf(kind));
      assert.ok(charged > free && charged < citation, `${kind} at ${level}`);
    }
    assert.ok(damagePerTick('psionic', level, chargeOf('fees')) < citation * 1.1, 'late fees are for long fights, not for every fight');
  }
});

test('each kind of psionic weapon has its own job', () => {
  const weapon = (kind: WeaponKind) => GAME_CONTENT.items.get(ladderWeaponId(MATERIAL_LADDER.at(-1)!, kind))!.equipment!.weapon!;
  const damage = (kind: WeaponKind) => damagePerTick('psionic', 60, chargeOf('citation'), kind);
  assert.ok(damage('resonator') > damage('focus') && damage('resonator') > damage('antenna'), 'the resonator hits hardest');
  assert.ok(weapon('antenna').range > weapon('resonator').range + 2, 'the antenna reaches furthest');
  assert.ok(attacksPerTrace('focus') > attacksPerTrace('antenna'), 'the focus is thrifty');
});

const UNIQUES = [...GAME_CONTENT.items.values()].filter(({ unique, equipment }) => unique && equipment?.weapon?.charge);

test('a unique psionic weapon fires something for free that is worth finding', () => {
  assert.deepEqual(UNIQUES.map(({ id }) => id).sort(), ['foremans-whistle', 'point-of-order', 'standing-charge', 'wake-aerial']);
  for (const { id, equipment } of UNIQUES) {
    const level = equipment!.requirements!.skills!.psionics!;
    const own = equipment!.weapon!.charge!;
    const free = damagePerTick('psionic', level, null, { id });
    assert.ok(free > damagePerTick('psionic', level, null, equipment!.weapon!.kind) * 1.15, `${id} beats the plain weapon of its level`);
    const later = level + 3;
    if (own.effect) assert.ok(damagePerTick('psionic', later, null, { id }) < damagePerTick('psionic', later, chargeOf('citation'), 'resonator'), `${id} does not replace the best trace for long`);
  }
});

test('the Landlord’s weapon heals best and the best trace still hits hardest', () => {
  const own = GAME_CONTENT.items.get('standing-charge')!.equipment!.weapon!.charge!;
  const written = fire({ charge: chargeOf('garnishment'), grade: gradeAt(50) });
  assert.ok(own.effect?.kind === 'garnishment' && written.effect?.kind === 'garnishment' && own.effect.share > written.effect.share);
  assert.ok(own.force > written.force && own.force < gradeAt(50).force);
  assert.equal(own.takesCharges, false);
});

test('a charged Psi Focus beats a Resonator that is not charged', () => {
  for (const level of [30, 40, 50, 60, 95]) assert.ok(damagePerTick('psionic', level, chargeOf('citation'), 'focus') > damagePerTick('psionic', level, null, 'resonator'), String(level));
});

test('gathering the trace takes less time than the fight it is burnt in', () => {
  for (const level of [1, 10, 20, 30, 40, 50, 95]) {
    const creature = unguarded(level);
    const fight = (creature.integrity / damagePerTick('psionic', level, chargeOf('citation'))) * TICK_SECONDS;
    const traces = fight / TICK_SECONDS / 6 / attacksPerTrace('resonator');
    const gathering = traces * supplyOf(gradeAt(level).itemId).ticks * TICK_SECONDS;
    assert.ok(gathering < fight * 0.35, `level ${level}: ${gathering.toFixed(1)}s of gathering for a ${fight.toFixed(1)}s fight`);
  }
});
