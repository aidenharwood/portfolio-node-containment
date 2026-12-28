import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStartingSkills, experienceForLevel } from '../src/character/skills.ts';
import { hitChance, playerAttackProfile } from '../src/combat/combatMath.ts';
import { COMBAT_STYLE_INFO, WEAPON_KIND_INFO, WEAPON_KINDS, type CombatStyle } from '../src/combat/weapons.ts';
import { ARMOUR_SLOTS, ladderArmourId, ladderWeaponId, MATERIAL_LADDER, type Material } from '../src/content/catalog/items.ts';
import { cutArmourId } from '../src/content/catalog/specialistGear.ts';
import { equipmentStats, type EquipmentState } from '../src/gear/equipment.ts';
import { GEAR_CUT_INFO, GEAR_CUTS } from '../src/gear/items.ts';
import { GAME_CONTENT, isTwoHandedWeapon } from '../src/index.ts';

const items = GAME_CONTENT.items;
const STYLES = ['melee', 'ranged'] as const satisfies readonly CombatStyle[];
const styleOfCut = (motif: string): CombatStyle => STYLES.find((style) => COMBAT_STYLE_INFO[style].line === motif)!;

const damagePerTick = (style: CombatStyle, tier: Material, equipment: EquipmentState): number => {
  const attack = playerAttackProfile(createStartingSkills({ [COMBAT_STYLE_INFO[style].skill]: experienceForLevel(tier.level) }), equipment, items);
  return (hitChance(attack.accuracy, tier.level) * (attack.maxHit + 1)) / 2 / attack.speedTicks;
};

const kindsOf = (style: CombatStyle) => WEAPON_KINDS.filter((kind) => kind !== 'unarmed' && WEAPON_KIND_INFO[kind].style === style);

test('a specialist set gives up defence for offence, in every slot and at every tier', () => {
  for (const cut of GEAR_CUTS) {
    const { motif } = GEAR_CUT_INFO[cut];
    const { offenceStat, defenceStat } = COMBAT_STYLE_INFO[styleOfCut(motif)];
    for (const tier of MATERIAL_LADDER) {
      const setOf = (idOf: (slot: (typeof ARMOUR_SLOTS)[number]) => string) => equipmentStats(Object.fromEntries(ARMOUR_SLOTS.map((slot) => [slot, idOf(slot)])), items);
      const [plain, special] = [setOf((slot) => ladderArmourId(tier, motif, slot)), setOf((slot) => cutArmourId(tier, cut, slot))];
      assert.ok(special[offenceStat] > plain[offenceStat], `${tier.name} ${cut}`);
      const kept = special[defenceStat] / plain[defenceStat];
      assert.ok(kept >= 0.5 && kept <= 0.75, `${tier.name} ${cut} keeps ${kept.toFixed(2)} of its ${defenceStat}`);
      for (const slot of ARMOUR_SLOTS) assert.ok((items.get(cutArmourId(tier, cut, slot))!.equipment!.stats[offenceStat] ?? 0) > 0, `${tier.name} ${cut} ${slot}`);
    }
  }
});

test('every weapon kind has a place at every tier, and none runs away with the damage', () => {
  for (const style of STYLES) for (const tier of MATERIAL_LADDER) {
    const dealt = kindsOf(style).map((kind) => ({ kind, amount: damagePerTick(style, tier, { primary: ladderWeaponId(tier, kind) }) }));
    const best = Math.max(...dealt.map(({ amount }) => amount));
    for (const { kind, amount } of dealt) assert.ok(amount >= best * 0.6, `${tier.name} ${kind} deals ${(amount / best).toFixed(2)} of the best ${style} weapon`);
  }
});

test('no two weapons of a style share their speed, reach and grip without a stat to choose between them', () => {
  for (const style of STYLES) for (const tier of MATERIAL_LADDER) {
    const gear = kindsOf(style).map((kind) => items.get(ladderWeaponId(tier, kind))!.equipment!);
    for (const one of gear) for (const other of gear) {
      if (one === other || one.weapon!.speedTicks !== other.weapon!.speedTicks || one.weapon!.range !== other.weapon!.range || isTwoHandedWeapon(one.weapon) !== isTwoHandedWeapon(other.weapon)) continue;
      assert.ok(Object.entries(one.stats).some(([stat, value]) => (value ?? 0) > (other.stats[stat as keyof typeof other.stats] ?? 0)), `${tier.name} ${one.weapon!.kind} is a worse ${other.weapon!.kind}`);
    }
  }
});

test('an off-hand makes a one-handed weapon worth carrying without beating the two-handed ones', () => {
  for (const tier of MATERIAL_LADDER) {
    const drone = { secondary: `${tier.key}-spotter-drone` };
    const twoHanded = Math.max(...(['carbine', 'rifle', 'scattergun'] as const).map((kind) => damagePerTick('ranged', tier, { primary: ladderWeaponId(tier, kind) })));
    for (const kind of ['pistol', 'needler'] as const) {
      const [bare, paired] = [{ primary: ladderWeaponId(tier, kind) }, { primary: ladderWeaponId(tier, kind), ...drone }].map((worn) => damagePerTick('ranged', tier, worn));
      assert.ok(paired! >= bare!, `${tier.name} ${kind}`);
      if (tier.level > 1) assert.ok(paired! <= twoHanded, `${tier.name} ${kind} with a drone deals ${paired!.toFixed(2)} against ${twoHanded.toFixed(2)}`);
    }
    assert.ok((items.get(`${tier.key}-buckler`)!.equipment!.stats.armor ?? 0) > 0);
  }
});
