import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStartingSkills, experienceForLevel } from '../src/character/skills.ts';
import { hitChance, playerAttackProfile } from '../src/combat/combatMath.ts';
import { COMBAT_STYLE_INFO, WEAPON_KIND_INFO, WEAPON_KINDS, type CombatStyle } from '../src/combat/weapons.ts';
import { ARMOUR_SLOTS, ladderArmourId, ladderWeaponId, MATERIAL_LADDER, type Material } from '../src/content/catalog/items.ts';
import { cutArmourId } from '../src/content/catalog/specialistGear.ts';
import { creatureDefence } from '../src/combat/guard.ts';
import type { CreatureDefinition } from '../src/combat/creatures.ts';
import { equipmentStats, type EquipmentState } from '../src/gear/equipment.ts';
import { GEAR_CUT_INFO, GEAR_CUTS } from '../src/gear/items.ts';
import { GAME_CONTENT, isTwoHandedWeapon } from '../src/index.ts';
import { farmable, fightWith, outfitsFor } from './pacingModel.ts';

const items = GAME_CONTENT.items;
const STYLES = ['melee', 'ranged'] as const satisfies readonly CombatStyle[];
const styleOfCut = (motif: string): CombatStyle => STYLES.find((style) => COMBAT_STYLE_INFO[style].line === motif)!;

const damagePerTick = (style: CombatStyle, tier: Material, equipment: EquipmentState): number => {
  const attack = playerAttackProfile(createStartingSkills({ [COMBAT_STYLE_INFO[style].skill]: experienceForLevel(tier.level) }), equipment, items);
  return (hitChance(attack.accuracy, tier.level) * (attack.maxHit + 1)) / 2 / attack.speedTicks;
};

const kindsOf = (style: CombatStyle) => WEAPON_KINDS.filter((kind) => kind !== 'unarmed' && WEAPON_KIND_INFO[kind].style === style);

const SCRAP_FITTED = ['head', 'torso', 'hands'];

test('a specialist set gives up defence for offence, in every slot once past Scrap', () => {
  for (const cut of GEAR_CUTS) {
    const { motif } = GEAR_CUT_INFO[cut];
    const { offenceStat, defenceStat } = COMBAT_STYLE_INFO[styleOfCut(motif)];
    for (const tier of MATERIAL_LADDER) {
      const setOf = (idOf: (slot: (typeof ARMOUR_SLOTS)[number]) => string) => equipmentStats(Object.fromEntries(ARMOUR_SLOTS.map((slot) => [slot, idOf(slot)])), items);
      const [plain, special] = [setOf((slot) => ladderArmourId(tier, motif, slot)), setOf((slot) => cutArmourId(tier, cut, slot))];
      assert.ok(special[offenceStat] > plain[offenceStat], `${tier.name} ${cut}`);
      const kept = special[defenceStat] / plain[defenceStat];
      assert.ok(kept >= 0.5 && kept <= 0.75, `${tier.name} ${cut} keeps ${kept.toFixed(2)} of its ${defenceStat}`);
      for (const slot of ARMOUR_SLOTS) {
        const sharpened = (items.get(cutArmourId(tier, cut, slot))!.equipment!.stats[offenceStat] ?? 0) > 0;
        assert.equal(sharpened, tier.level > 1 || SCRAP_FITTED.includes(slot), `${tier.name} ${cut} ${slot}`);
      }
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

const BANDS = [[10, 17], [20, 29], [32, 39], [42, 46]] as const;
const wearsCut = (gear: EquipmentState): boolean => items.get(gear.torso!)!.equipment!.visual.cut !== undefined;

interface Showing {
  readonly pace: number;
  readonly lost: number;
}

function showings(style: CombatStyle, [from, to]: readonly [number, number]): Map<string, Showing> {
  const spots = new Map<string, number>();
  for (const district of GAME_CONTENT.districts.values()) for (const { creatureId } of district.creatures ?? []) spots.set(creatureId, (spots.get(creatureId) ?? 0) + 1);
  const foes = farmable().filter(({ level }) => level >= from && level <= to);
  const everywhere = foes.reduce((sum, { id }) => sum + spots.get(id)!, 0);
  const totals = new Map<string, Showing>();
  for (const foe of foes) for (const gear of outfitsFor(style, foe.level)) {
    const fight = fightWith(style, foe.level, foe, 1, null, gear);
    const name = `${items.get(gear.primary!)!.equipment!.weapon!.kind}${wearsCut(gear) ? ' cut' : ''}`;
    const weight = spots.get(foe.id)! / everywhere;
    const known = totals.get(name) ?? { pace: 0, lost: 0 };
    totals.set(name, { pace: known.pace + (fight.experience / fight.ticks) * weight, lost: known.lost + fight.lost * weight });
  }
  return totals;
}

test('both armour sets of a style are worth wearing against what lives in the city', () => {
  for (const style of STYLES) for (const band of BANDS) {
    const all = showings(style, band);
    for (const kind of kindsOf(style)) {
      const [plain, cut] = [all.get(kind)!, all.get(`${kind} cut`)!];
      const where = `${kind} at ${band.join('-')}`;
      assert.ok(Math.abs(cut.pace / plain.pace - 1) <= 0.1, `${where}: the specialist set earns ${(cut.pace / plain.pace).toFixed(2)} of the standard one`);
      assert.ok(cut.lost >= plain.lost - 0.02, `${where}: the standard set loses ${plain.lost.toFixed(2)} and the specialist one ${cut.lost.toFixed(2)}`);
    }
  }
});

test('every weapon of a style earns a living against what lives in the city', () => {
  for (const style of STYLES) for (const band of BANDS) {
    const all = showings(style, band);
    for (const suffix of ['', ' cut']) {
      const paces = kindsOf(style).map((kind) => ({ kind, pace: all.get(`${kind}${suffix}`)!.pace }));
      const best = Math.max(...paces.map(({ pace }) => pace));
      for (const { kind, pace } of paces) assert.ok(pace >= best * 0.83, `${kind}${suffix} at ${band.join('-')} earns ${(pace / best).toFixed(2)} of the best`);
    }
  }
});

test('a unique melee or ranged weapon beats a plain one of its kind for as long as it takes to find', () => {
  const uniques = [...items.values()].filter(({ unique, equipment }) => unique && equipment?.weapon && WEAPON_KIND_INFO[equipment.weapon.kind].style !== 'psionic');
  assert.ok(uniques.length >= 6);
  for (const { id, equipment } of uniques) {
    const { style } = WEAPON_KIND_INFO[equipment!.weapon!.kind];
    const { skill, line } = COMBAT_STYLE_INFO[style];
    const dropped = Math.min(...[...GAME_CONTENT.creatures.values()].filter(({ loot }) => loot.some(({ itemId }) => itemId === id)).map(({ level }) => level));
    const from = equipment!.requirements?.skills?.[skill] ?? dropped;
    const tier = MATERIAL_LADDER.filter(({ level }) => level <= from).at(-1)!;
    const armour = Object.fromEntries(ARMOUR_SLOTS.map((slot) => [slot, ladderArmourId(tier, line, slot)]));
    const foe = (level: number): CreatureDefinition => {
      const { guard: _, ...rest } = farmable().reduce((near, creature) => (Math.abs(creature.level - level) < Math.abs(near.level - level) ? creature : near));
      return rest;
    };
    const dealt = (level: number, primary: string): number => {
      const attack = playerAttackProfile(createStartingSkills({ [skill]: experienceForLevel(level) }), { ...armour, primary }, items);
      return (hitChance(attack.accuracy, creatureDefence(foe(level), style)) * (attack.maxHit + 1)) / 2 / attack.speedTicks;
    };
    const lead = [0, 1, 2].reduce((sum, step) => sum + dealt(from + step, id) / dealt(from + step, ladderWeaponId(tier, equipment!.weapon!.kind)), 0) / 3;
    assert.ok(lead >= 1.14 && lead <= 1.5, `${id} deals ${lead.toFixed(2)} of a plain ${equipment!.weapon!.kind}`);
  }
});

test('something attacks with every style in every band, so no line of armour is dead weight', () => {
  for (const [from, to] of BANDS) {
    const styles = new Set(farmable().filter(({ level }) => level >= from && level <= to).map(({ attack }) => attack.style));
    assert.deepEqual([...styles].sort(), ['melee', 'psionic', 'ranged'], `levels ${from} to ${to}`);
  }
});
