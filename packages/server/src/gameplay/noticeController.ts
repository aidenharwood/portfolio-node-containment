import {
  amendmentOf,
  countItem,
  describeClause,
  isCreatureNotice,
  isWrittenNotice,
  oneNotice,
  wornClause,
  addressAt,
  addressName,
  addressRefusal,
  addressSlots,
  levelForExperience,
  locateAddress,
  NOTICE_SKILL,
  noticeBlocker,
  noticeOfKind,
  payForNotice,
  registerAddress,
  rushableRecipe,
  rushedCount,
  SKILL_INFO,
  type AddressNotice,
  type AmendmentNotice,
  type CreatureNotice,
  type ClientMessageOf,
  type EntityCue,
  type GameContent,
  type InstanceId,
  type NoticeDefinition,
  type NoticeTone,
  type RecipeDefinition,
  type QuestEvent,
  type RegisteredAddress,
  type RepossessionNotice,
  type RushNotice,
  type UnlistedNotice,
  type WorldLocation,
  type WrittenNotice,
} from '@containment/shared';
import type { Player } from '../world/player.ts';
import type { EffectRunner } from './effectRunner.ts';

export type NoticeOrder = ClientMessageOf<'psionics.serve'>['on'];

export interface NoticeHost {
  notify(player: Player, tone: NoticeTone, text: string): void;
  cue(player: Player, cue: EntityCue): void;
  sendActivity(player: Player, label: string | null, ticksPerAction?: number, remaining?: number | null): void;
  teleport(player: Player, location: WorldLocation): void;
  turnedAway(player: Player, location: WorldLocation): boolean;
  withdrawFromCombat(player: Player): void;
  isFighting(player: Player): boolean;
  serveOnCreature(player: Player, instanceId: InstanceId, notice: CreatureNotice): void;
  repossess(player: Player, groundItemId: string, notice: RepossessionNotice): void;
  strikeOff(player: Player, notice: UnlistedNotice): void;
  raiseQuestEvent(player: Player, event: QuestEvent): void;
  craftBatch(player: Player, recipe: RecipeDefinition, count: number): number;
}

export const WRONG_FORM = 'That is the wrong form for that.';
export const NOT_MID_FIGHT = 'You cannot move house in the middle of a fight.';
export const NOTHING_TO_RUSH = 'You are not carrying enough to refine that.';
export const NOT_WHILE_SEEN = 'Too many witnesses. Finish the fight first.';
export const NOTHING_TO_AMEND = 'You are not carrying that. Take it off first if you are wearing it.';
export const NOT_AMENDABLE = 'There is nowhere on that to staple a clause.';
export const INK_STILL_WET = 'Give the ink a moment to dry.';

const REPOSSESSION_RECOVERY_TICKS = 3;

export class NoticeController {
  private readonly content: GameContent;
  private readonly effects: EffectRunner;
  private readonly host: NoticeHost;
  private readonly random: () => number;

  constructor(content: GameContent, effects: EffectRunner, host: NoticeHost, random: () => number) {
    this.content = content;
    this.effects = effects;
    this.host = host;
    this.random = random;
  }

  serve(player: Player, noticeId: string, order: NoticeOrder, tick: number): void {
    const notice = this.content.notices.get(noticeId);
    if (!notice) return;
    const refusal = this.refusal(player, notice, order);
    if (refusal) {
      this.host.notify(player, 'warning', refusal);
      return;
    }
    if (isCreatureNotice(notice)) {
      if (order.kind === 'creature') this.host.serveOnCreature(player, order.instanceId, notice);
      return;
    }
    if (!isWrittenNotice(notice)) {
      if (order.kind === 'groundItem') this.repossess(player, notice, order.groundItemId, tick);
      return;
    }
    if (notice.kind === 'address' && order.kind === 'address' && this.destination(player, notice, order.slot) === null) return;
    player.path = [];
    player.pendingInteraction = null;
    this.host.withdrawFromCombat(player);
    player.activity = { kind: 'notice', noticeId, order, dueTick: tick + notice.castTicks };
    this.host.sendActivity(player, `Writing ${oneNotice(notice)}`, notice.castTicks);
  }

  register(player: Player, slot: number): void {
    const notice = noticeOfKind(this.content.notices, 'address');
    if (!notice) return;
    const refusal = this.registrationRefusal(player, notice, slot);
    const address = addressAt(this.content, this.whereabouts(player));
    if (refusal || !address) {
      this.host.notify(player, 'warning', refusal ?? 'The register cannot find this place.');
      return;
    }
    player.update({ addresses: registerAddress(player.record.addresses ?? [], slot, address) });
    this.host.notify(player, 'success', `Registered: ${addressName(this.content, address)}.`);
  }

  tick(tick: number, players: Iterable<Player>): void {
    for (const player of players) {
      const { activity } = player;
      if (activity?.kind !== 'notice' || tick < activity.dueTick) continue;
      this.stop(player);
      const notice = this.content.notices.get(activity.noticeId);
      if (!notice || !isWrittenNotice(notice)) continue;
      const refusal = this.refusal(player, notice, activity.order);
      if (refusal) this.host.notify(player, 'warning', refusal);
      else this.complete(player, notice, activity.order);
    }
  }

  stop(player: Player): boolean {
    if (player.activity?.kind !== 'notice') return false;
    player.activity = null;
    this.host.sendActivity(player, null);
    return true;
  }

  pay(player: Player, notice: NoticeDefinition): boolean {
    const blocker = noticeBlocker(notice, player.record.skills, player.record.inventory, this.content.items);
    const inventory = blocker ? null : payForNotice(notice, player.record.inventory);
    if (!inventory) {
      this.host.notify(player, 'warning', blocker ?? WRONG_FORM);
      return false;
    }
    const copy = wornClause(player.record.equipment, this.content.items, 'copy');
    const copied = copy !== undefined && this.random() < copy.chance;
    if (!copied) player.update({ inventory });
    this.effects.awardExperience(player, NOTICE_SKILL, notice.experience, false);
    player.send({ type: 'chat.message', channel: 'system', text: `You serve ${oneNotice(notice)}. (+${notice.experience} ${SKILL_INFO[NOTICE_SKILL].name} XP)${copied ? ' The carbon copy did the job, so you keep the trace.' : ''}` });
    this.host.cue(player, 'serve');
    return true;
  }

  private complete(player: Player, notice: WrittenNotice, order: NoticeOrder): void {
    if (notice.kind === 'address' && order.kind === 'address') this.moveHouse(player, notice, order.slot);
    if (notice.kind === 'rush' && order.kind === 'recipe') this.rush(player, notice, order.recipeId);
    if (notice.kind === 'amendment' && order.kind === 'item') this.amend(player, notice, order.itemId);
    if (notice.kind === 'unlisted' && this.pay(player, notice)) this.host.strikeOff(player, notice);
  }

  private repossess(player: Player, notice: RepossessionNotice, groundItemId: string, tick: number): void {
    if (tick < player.nextServeTick) {
      this.host.notify(player, 'warning', INK_STILL_WET);
      return;
    }
    player.nextServeTick = tick + REPOSSESSION_RECOVERY_TICKS;
    this.host.repossess(player, groundItemId, notice);
  }

  private amend(player: Player, notice: AmendmentNotice, itemId: string): void {
    const amended = amendmentOf(notice, itemId, this.content.items);
    const clause = amended?.equipment?.clause;
    if (!amended || !clause || !this.pay(player, notice)) return;
    const at = player.record.inventory.findIndex((slot) => slot?.itemId === itemId);
    player.update({ inventory: player.record.inventory.map((slot, index) => (index === at ? { itemId: amended.id, quantity: 1 } : slot)) });
    this.host.notify(player, 'success', `Amended. ${describeClause(clause)}`);
    this.host.raiseQuestEvent(player, { type: 'loadoutChanged' });
  }

  private moveHouse(player: Player, notice: AddressNotice, slot: number): void {
    const destination = this.destination(player, notice, slot);
    if (!destination || !this.pay(player, notice)) return;
    this.host.teleport(player, destination.location);
    this.host.cue(player, 'serve');
    this.host.notify(player, 'success', `The register was right all along. You are at ${addressName(this.content, destination.address)}.`);
  }

  private rush(player: Player, notice: RushNotice, recipeId: string): void {
    const recipe = this.content.recipes.get(recipeId);
    const count = rushableRecipe(notice, recipe) ? rushedCount(notice, recipe, player.record.skills, player.record.inventory, this.content.items) : 0;
    if (recipe && count > 0 && this.pay(player, notice)) this.host.craftBatch(player, recipe, count);
  }

  private refusal(player: Player, notice: NoticeDefinition, order: NoticeOrder): string | null {
    const { skills, inventory } = player.record;
    const blocker = noticeBlocker(notice, skills, inventory, this.content.items);
    if (blocker) return blocker;
    if (isCreatureNotice(notice)) return order.kind === 'creature' ? null : WRONG_FORM;
    if (notice.kind === 'repossession') return order.kind === 'groundItem' ? null : WRONG_FORM;
    if (notice.kind === 'address') {
      if (order.kind !== 'address') return WRONG_FORM;
      return this.host.isFighting(player) ? NOT_MID_FIGHT : null;
    }
    if (notice.kind === 'unlisted') {
      if (order.kind !== 'self') return WRONG_FORM;
      return this.host.isFighting(player) ? NOT_WHILE_SEEN : null;
    }
    if (notice.kind === 'amendment') {
      if (order.kind !== 'item') return WRONG_FORM;
      if (!amendmentOf(notice, order.itemId, this.content.items)) return NOT_AMENDABLE;
      return countItem(inventory, order.itemId) > 0 ? null : NOTHING_TO_AMEND;
    }
    const recipe = order.kind === 'recipe' ? this.content.recipes.get(order.recipeId) : undefined;
    if (!rushableRecipe(notice, recipe)) return WRONG_FORM;
    if (levelForExperience(skills[recipe.skill]) < recipe.level) return `You need ${SKILL_INFO[recipe.skill].name} level ${recipe.level}.`;
    return rushedCount(notice, recipe, skills, inventory, this.content.items) > 0 ? null : NOTHING_TO_RUSH;
  }

  private destination(player: Player, notice: AddressNotice, slot: number): { readonly address: RegisteredAddress; readonly location: WorldLocation } | null {
    const address = slot < addressSlots(notice, player.record.skills) ? player.record.addresses?.[slot] : undefined;
    if (!address) {
      this.host.notify(player, 'warning', 'You have no address registered there.');
      return null;
    }
    const location = locateAddress(this.content, address);
    if (!location) {
      this.host.notify(player, 'warning', 'That address has been struck off the register.');
      return null;
    }
    return this.host.turnedAway(player, location) ? null : { address, location };
  }

  private registrationRefusal(player: Player, notice: AddressNotice, slot: number): string | null {
    if (levelForExperience(player.record.skills[NOTICE_SKILL]) < notice.level) return `You need ${SKILL_INFO[NOTICE_SKILL].name} level ${notice.level} to register an address.`;
    const opensAt = notice.slotLevels[slot];
    if (opensAt === undefined) return WRONG_FORM;
    if (slot >= addressSlots(notice, player.record.skills)) return `You need ${SKILL_INFO[NOTICE_SKILL].name} level ${opensAt} to keep that many addresses.`;
    return addressRefusal(this.content, this.whereabouts(player));
  }

  private whereabouts(player: Player): WorldLocation {
    return { levelId: player.levelId, position: player.position };
  }
}
