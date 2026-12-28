import { builtInText } from '../state/charges.ts';
import {
  attackPace,
  describeClause,
  EQUIPMENT_SLOT_LABELS,
  GEAR_LINE_INFO,
  gearSubLineOf,
  isTwoHandedWeapon,
  SKILL_INFO,
  STAT_IDS,
  STAT_INFO,
  unmetRequirements,
  WEAPON_KIND_INFO,
  type EquipmentProperties,
  type EquipmentState,
  type ItemCatalog,
  type ItemDefinition,
  type SkillExperience,
  type SkillId,
  type WeaponProfile,
} from '@containment/shared';

export interface GearWearer {
  readonly equipment: EquipmentState;
  readonly skills: SkillExperience;
}

export interface GearRow {
  readonly label: string;
  readonly value: string;
  readonly change: number;
  readonly counted: boolean;
}

export interface GearSummary {
  readonly rows: readonly GearRow[];
  readonly power: string | null;
  readonly requirement: string | null;
  readonly unmet: boolean;
  readonly equipped: boolean;
}

const capitalised = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

export function kindLine(item: ItemDefinition): string {
  const rarity = `${capitalised(item.rarity)}${item.unique ? ' unique' : ''}`;
  const { equipment } = item;
  if (!equipment) return `${rarity} · ${capitalised(item.category)}`;
  if (equipment.weapon) return `${rarity} · ${isTwoHandedWeapon(equipment.weapon) ? 'Two-handed ' : ''}${WEAPON_KIND_INFO[equipment.weapon.kind].name}`;
  const line = gearSubLineOf(item);
  return [rarity, EQUIPMENT_SLOT_LABELS[equipment.slot], ...(line ? [GEAR_LINE_INFO[line].name] : [])].join(' · ');
}

const styleOf = ({ weapon }: EquipmentProperties) => weapon && WEAPON_KIND_INFO[weapon.kind].style;

function rivalOf(item: ItemDefinition, gear: EquipmentProperties, wearer: GearWearer | null, catalog: ItemCatalog): EquipmentProperties | undefined {
  const wornId = wearer?.equipment[gear.slot];
  const worn = wornId && wornId !== item.id ? catalog.get(wornId)?.equipment : undefined;
  return worn && styleOf(worn) === styleOf(gear) ? worn : undefined;
}

function statRows(gear: EquipmentProperties, rival: EquipmentProperties | undefined): GearRow[] {
  return STAT_IDS.flatMap((stat) => {
    const value = gear.stats[stat] ?? 0;
    const against = rival?.stats[stat] ?? 0;
    return value === 0 && against === 0 ? [] : [{ label: STAT_INFO[stat].name, value: String(value), change: rival ? value - against : 0, counted: true }];
  });
}

function weaponRows(weapon: WeaponProfile, rival: WeaponProfile | undefined): GearRow[] {
  const force: GearRow[] = weapon.charge ? [{ label: 'Force', value: String(weapon.charge.force), change: rival?.charge ? weapon.charge.force - rival.charge.force : 0, counted: true }] : [];
  const speed: GearRow = { label: 'Speed', value: attackPace(weapon.speedTicks), change: rival ? rival.speedTicks - weapon.speedTicks : 0, counted: false };
  if (Math.max(weapon.range, rival?.range ?? 0) <= 1) return [...force, speed];
  return [...force, speed, { label: 'Range', value: String(weapon.range), change: rival ? weapon.range - rival.range : 0, counted: true }];
}

function powerOf({ unique }: ItemDefinition, { weapon, clause }: EquipmentProperties): string | null {
  if (clause) return describeClause(clause);
  return unique && weapon?.charge ? builtInText(weapon.charge) : null;
}

export function gearSummary(item: ItemDefinition, wearer: GearWearer | null, catalog: ItemCatalog): GearSummary | null {
  const gear = item.equipment;
  if (!gear) return null;
  const rival = rivalOf(item, gear, wearer, catalog);
  const needed = Object.entries(gear.requirements?.skills ?? {}).map(([skill, level]) => `${SKILL_INFO[skill as SkillId].name} ${level}`);
  return {
    rows: [...statRows(gear, rival), ...(gear.weapon ? weaponRows(gear.weapon, rival?.weapon) : [])],
    power: powerOf(item, gear),
    requirement: needed.length > 0 ? `Requires ${needed.join(', ')}` : null,
    unmet: wearer !== null && unmetRequirements(gear.requirements, wearer).length > 0,
    equipped: wearer?.equipment[gear.slot] === item.id,
  };
}
