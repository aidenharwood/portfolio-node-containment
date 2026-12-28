import { EQUIPMENT_SLOTS, gearLineOf, innermostArea, type CharacterSummary, type EquipmentState, type GameContent, type GearForm, type GearMotif, type ItemDefinition, type ItemId, type WeaponKind, type WorldLocation } from '@containment/shared';

export interface OperativePlace {
  readonly spot: string;
  readonly district: string;
  readonly city: string;
}

export function placeOf(content: GameContent, location: WorldLocation): OperativePlace {
  const level = content.levels.get(location.levelId);
  const area = level && innermostArea(level.areas, location.position);
  const district = (area && content.districts.get(area.districtId)?.name) ?? level?.name ?? 'Unknown sector';
  return { spot: area?.name ?? district, district, city: level?.name ?? district };
}

export const placeLine = ({ spot, district, city }: OperativePlace): string => [...new Set([spot, ...(city.includes(district) ? [] : [district]), city])].join(' · ');

export const barefacedGear = (equipment: EquipmentState): ItemId[] =>
  EQUIPMENT_SLOTS.flatMap((slot) => (slot !== 'head' && slot !== 'eyes' && equipment[slot] ? [equipment[slot]] : []));

export const latestFile = (roster: readonly CharacterSummary[]): CharacterSummary | undefined =>
  roster.reduce<CharacterSummary | undefined>((latest, file) => (!latest || file.lastPlayedAt > latest.lastPlayedAt ? file : latest), undefined);

const SPANS = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
] as const;

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export function sinceLabel(then: number, now: number): string {
  const seconds = Math.max(0, (now - then) / 1000);
  for (const [unit, span] of SPANS) if (seconds >= span) return relative.format(-Math.floor(seconds / span), unit);
  return 'just now';
}

const FITTING_FORM: GearForm = 'plasteel';

export const FITTING_WEAPONS: Readonly<Record<GearMotif, WeaponKind>> = { bulwark: 'maul', skirmisher: 'carbine', warden: 'focus' };

export function fittingFor(content: GameContent, line: GearMotif): ItemDefinition[] {
  return [...content.items.values()].filter((item) => {
    const equipment = item.equipment;
    if (!equipment || equipment.visual.form !== FITTING_FORM || equipment.visual.cut || equipment.slot === 'head' || equipment.slot === 'secondary') return false;
    return equipment.weapon ? equipment.weapon.kind === FITTING_WEAPONS[line] : gearLineOf(item) === line;
  });
}
