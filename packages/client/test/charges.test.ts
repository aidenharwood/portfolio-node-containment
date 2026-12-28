import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStartingSkills, experienceForLevel, fire, GAME_CONTENT, type SelfState } from '@containment/shared';
import { builtInText, counterpartOf, chargedAttacksLeft, chargeText, effectText, firing, hardestHit, pressedCharge, psionicWeapon, takesCharges } from '../src/state/charges.ts';

const VAULT = GAME_CONTENT.traceGrades.at(-1)!;
const written = (id: string) => fire({ charge: GAME_CONTENT.charges.get(id)!, grade: VAULT });
const wielding = (primary: string | undefined, changes: Partial<SelfState> = {}) =>
  ({ skills: createStartingSkills({ psionics: experienceForLevel(50) }), boosts: [], equipment: primary ? { primary } : {}, inventory: [{ itemId: VAULT.itemId, quantity: 3 }], charge: null, openTrace: null, ...changes }) as unknown as SelfState;
const CITATION = { charge: { chargeId: 'citation', itemId: VAULT.itemId } };

test('a charge says how hard it hits from the weapon in hand, and what it leaves behind', () => {
  const resonator = wielding('vault-glass-resonator');
  assert.equal(chargeText(resonator, written('citation')), `Hits up to ${hardestHit(resonator, written('citation'))}.`);
  assert.ok(hardestHit(resonator, written('citation')) > hardestHit(wielding('vault-glass-psi-focus'), written('citation')));
  assert.match(chargeText(resonator, written('garnishment')), /^Hits up to \d+, and 16% of what it loses heals you\.$/);
  assert.match(effectText(written('contempt').effect) ?? '', /42% less accurate for 9s$/);
  assert.equal(effectText(null), null);
});

test('the attacks left depend on what the trace is fired from', () => {
  assert.equal(chargedAttacksLeft(wielding('vault-glass-psi-focus'), VAULT), 60);
  assert.equal(chargedAttacksLeft(wielding('vault-glass-antenna'), VAULT), 30);
  assert.equal(chargedAttacksLeft(wielding('vault-glass-resonator', { openTrace: { itemId: VAULT.itemId, units: 6 } }), VAULT), 33);
  assert.equal(psionicWeapon(wielding('vault-glass-resonator'))?.kind, 'resonator');
  assert.equal(psionicWeapon(wielding('vault-glass-monoblade')), null);
  assert.equal(psionicWeapon(wielding(undefined)), null);
});

test('a charge that no longer exists is not pressed', () => {
  assert.equal(pressedCharge(wielding(undefined)), null);
  assert.equal(pressedCharge(wielding(undefined, { charge: { chargeId: 'retired', itemId: VAULT.itemId } })), null);
  assert.equal(pressedCharge(wielding(undefined, CITATION))?.charge.name, 'Citation');
});

test('what is fired is the pressed charge, unless the weapon only has its own', () => {
  assert.equal(firing(wielding('vault-glass-resonator', CITATION))?.name, 'Citation');
  assert.equal(firing(wielding('vault-glass-resonator', { ...CITATION, inventory: [] }))?.name, 'Verbal Warning');
  assert.equal(firing(wielding('standing-charge', CITATION))?.name, 'Paid in Full');
  assert.equal(firing(wielding('foremans-whistle', CITATION))?.name, 'Citation');
  assert.equal(firing(wielding('foremans-whistle'))?.name, 'Overtime');
  assert.equal(firing(wielding('vault-glass-monoblade', CITATION)), null);
  assert.equal(takesCharges(null), false);
});

test('a tooltip says what is built in and whether the weapon takes anything else', () => {
  const textOf = (id: string) => builtInText(GAME_CONTENT.items.get(id)!.equipment!.weapon!.charge!);
  assert.equal(textOf('standing-charge'), 'Paid in Full, free to fire: 20% of what it loses heals you. Takes no other charge.');
  assert.equal(textOf('foremans-whistle'), 'Overtime, free to fire: 20% of each hit lands again over time.');
  assert.equal(textOf('wake-aerial'), 'Wake-Up Call, free to fire.');
});

test('every charge a weapon has built in has its counterpart in the tab', () => {
  const pairs = [...GAME_CONTENT.items.values()].flatMap(({ id, unique, equipment }) => (unique && equipment?.weapon?.charge ? [[id, counterpartOf(equipment.weapon.charge)?.name]] : []));
  assert.deepEqual(Object.fromEntries(pairs), { 'foremans-whistle': 'Late Fees', 'point-of-order': 'Contempt', 'standing-charge': 'Garnishment', 'wake-aerial': 'Citation' });
  for (const { id, equipment } of GAME_CONTENT.items.values()) if (equipment?.weapon?.charge) assert.ok(counterpartOf(equipment.weapon.charge), id);
});
