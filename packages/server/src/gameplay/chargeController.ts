import {
  bestTrace,
  burnTrace,
  canLoad,
  canPress,
  NOTICE_SKILL,
  SKILL_INFO,
  unitsPerAttack,
  type GameContent,
  fire,
  markOf,
  type ChargeMark,
  type FiredCharge,
  type LoadedCharge,
  type NoticeTone,
  type PressedCharge,
  type WeaponProfile,
} from '@containment/shared';
import type { Player } from '../world/player.ts';

export interface DrawnCharge {
  readonly fired: FiredCharge;
  readonly mark: ChargeMark;
}

export interface ChargeHost {
  notify(player: Player, tone: NoticeTone, text: string): void;
}

export class ChargeController {
  private readonly content: GameContent;
  private readonly host: ChargeHost;

  constructor(content: GameContent, host: ChargeHost) {
    this.content = content;
    this.host = host;
  }

  press(player: Player, chargeId: string | null, itemId: string | null): void {
    if (chargeId === null) {
      player.update({ charge: null });
      return;
    }
    const { skills, inventory } = player.record;
    const { name } = SKILL_INFO[NOTICE_SKILL];
    const charge = this.content.charges.get(chargeId);
    const grade = itemId === null ? bestTrace(this.content.traceGrades, skills, inventory) : this.content.traceGrades.find((candidate) => candidate.itemId === itemId);
    if (!charge || !grade) return;
    if (!canPress(charge, skills)) {
      this.host.notify(player, 'warning', `You need ${name} level ${charge.level} to press ${charge.name}.`);
      return;
    }
    if (!canLoad(grade, skills)) {
      this.host.notify(player, 'warning', `You need ${name} level ${grade.level} to write a charge in ${this.nameOf(grade.itemId)}.`);
      return;
    }
    player.outOfTrace = false;
    player.update({ charge: { chargeId, itemId: grade.itemId } });
  }

  draw(player: Player, weapon: WeaponProfile): DrawnCharge | null {
    const loaded = weapon.charge?.takesCharges === false ? null : this.loaded(player.record.charge);
    if (!loaded || !canPress(loaded.charge, player.record.skills) || !canLoad(loaded.grade, player.record.skills)) return null;
    const { itemId } = loaded.grade;
    const burnt = burnTrace(player.record.openTrace, itemId, unitsPerAttack(weapon.kind), player.record.inventory);
    if (!burnt) {
      if (!player.outOfTrace) this.host.notify(player, 'warning', `You are out of ${this.nameOf(itemId)}. ${loaded.charge.name} is dropped until you have more.`);
      player.outOfTrace = true;
      return null;
    }
    player.outOfTrace = false;
    player.update({ openTrace: burnt.open, inventory: burnt.inventory });
    return { fired: fire(loaded), mark: markOf(loaded) };
  }

  private loaded(pressed: PressedCharge | null | undefined): LoadedCharge | null {
    const charge = pressed ? this.content.charges.get(pressed.chargeId) : undefined;
    const grade = pressed ? this.content.traceGrades.find(({ itemId }) => itemId === pressed.itemId) : undefined;
    return charge && grade ? { charge, grade } : null;
  }

  private nameOf(itemId: string): string {
    return this.content.items.get(itemId)?.name ?? itemId;
  }
}
