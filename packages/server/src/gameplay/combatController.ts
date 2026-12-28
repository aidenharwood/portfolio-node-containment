import {
  chebyshevDistance,
  chunkKeyOf,
  chunkOf,
  interestSet,
  type ChunkKey,
  combatExperience,
  combatLevel,
  awaitsContainment,
  REGENERATION_INTERVAL_TICKS,
  regenerationPerInterval,
  activeQuestWantsItem,
  countItem,
  type LootEntry,
  containmentThreshold,
  isWeakened,
  isWithinContainmentReach,
  ignoresOutclassedPlayer,
  defeatExperience,
  creatureDefence,
  defenceAgainst,
  scaledRespawnTicks,
  boostedLevels,
  hasLineOfSight,
  feeDue,
  forceOf,
  levelForExperience,
  NOTICE_SKILL,
  weaponOf,
  finalDamage,
  healedBy,
  ignoresForms,
  isOverdue,
  sharedDamage,
  wornClause,
  isBodyWithinAttackRange,
  bodyDistance,
  facingTiles,
  nearestFootprintTile,
  playerAttackProfile,
  rollAttack,
  samePoint,
  type AttackOutcome,
  type AttackProfile,
  type CombatStyle,
  type GameContent,
  type InstanceId,
  type NoticeTone,
  type CreatureNotice,
  type ChargeEffect,
  type ChargeMark,
  type WeaponProfile,
  type UnlistedNotice,
  type WeaponKind,
  type ProjectileKind,
  type QuestEvent,
  type TilePoint,
} from '@containment/shared';
import type { Creature } from '../world/creature.ts';
import type { Player } from '../world/player.ts';
import type { World } from '../world/world.ts';
import type { LevelInstance } from '../world/levelInstance.ts';
import type { DrawnCharge } from './chargeController.ts';
import type { EffectRunner } from './effectRunner.ts';
import { EncounterController, type EncounterHost } from './encounterController.ts';

export interface CombatHost {
  raiseQuestEvent(player: Player, event: QuestEvent): void;
  notify(player: Player, tone: NoticeTone, text: string): void;
  recoverIncapacitated(player: Player): void;
  onIncapacitated(player: Player): void;
  onAttacked(player: Player): void;
  onDamaged(player: Player): void;
  dropToGround(owner: Player, itemId: string, quantity: number, position: TilePoint): void;
  partyMatesOf(player: Player): readonly Player[];
  payForNotice(player: Player, notice: CreatureNotice): boolean;
  drawCharge(player: Player, weapon: WeaponProfile): DrawnCharge | null;
}

interface Blow {
  readonly style: CombatStyle;
  readonly weapon?: WeaponKind;
  readonly charge?: ChargeMark;
  readonly drained?: number;
}

const DEATH_ANIMATION_TICKS = 3;
export const PLAYER_RECOVERY_TICKS = 7;
const CHASE_REPATH_TICKS = 2;
const CREATURE_PATH_SEARCH_LIMIT = 400;
const OUT_OF_COMBAT_TICKS = 16;
const ENGAGEMENT_TICKS = 12;
const NOTICE_RECOVERY_TICKS = 4;
const ENGAGED_CHASE_EXTRA_TILES = 10;

const sameEncounter = (one: Creature, other: Creature): boolean => (one.summoner ?? one.entityId) === (other.summoner ?? other.entityId);

const sameCase = (one: Creature, other: Creature, tick: number): boolean =>
  one.jointCase !== null && one.jointCase.id === other.jointCase?.id && tick < one.jointCase.untilTick;

export const SINGLE_WAY_TARGET_TAKEN = 'Someone else is already fighting that.';
export const SINGLE_WAY_UNDER_ATTACK = "You're already under attack.";
export const SPOTTED = 'You have drawn attention to yourself. You are back on the register.';
export const FILE_FOUND = 'Somebody has found your file. Creatures can see you again.';

export class CombatController implements EncounterHost {
  private readonly content: GameContent;
  private readonly world: World;
  private readonly effects: EffectRunner;
  private readonly host: CombatHost;
  private readonly random: () => number;
  private readonly encounters: EncounterController;

  constructor(content: GameContent, world: World, effects: EffectRunner, host: CombatHost, random: () => number) {
    this.content = content;
    this.world = world;
    this.effects = effects;
    this.host = host;
    this.random = random;
    this.encounters = new EncounterController(content, this, random);
  }

  engage(player: Player, instanceId: InstanceId, tick: number): void {
    const level = this.world.levelOf(player);
    const creature = level.creatureByInstance(instanceId);
    if (!creature?.isAlive || !level.isInterestOf(player, creature.position)) return;
    const refusal = this.singleWayRefusal(player, creature, level, tick);
    if (refusal) {
      this.host.notify(player, 'warning', refusal);
      return;
    }
    const finishing = player.heldFireOn === creature.entityId && isWeakened(creature.integrity, creature.definition.integrity);
    player.pendingInteraction = null;
    player.combatTargetId = creature.entityId;
    player.containTargetId = null;
    player.heldFireOn = null;
    player.noticeOrder = null;
    player.finishingTargetId = finishing ? creature.entityId : null;
    player.lastChaseTarget = null;
    player.sendVitals();
  }

  contain(player: Player, instanceId: InstanceId, tick: number): void {
    const level = this.world.levelOf(player);
    const creature = level.creatureByInstance(instanceId);
    if (!creature?.isAlive || !level.isInterestOf(player, creature.position)) return;
    const blocker = this.containmentBlocker(player, creature);
    if (blocker) {
      this.host.notify(player, 'warning', blocker);
      return;
    }
    const refusal = this.singleWayRefusal(player, creature, level, tick);
    if (refusal) {
      this.host.notify(player, 'warning', refusal);
      return;
    }
    player.pendingInteraction = null;
    player.combatTargetId = creature.entityId;
    player.containTargetId = creature.entityId;
    player.noticeOrder = null;
    player.lastChaseTarget = null;
    player.sendVitals();
  }

  serve(player: Player, instanceId: InstanceId, notice: CreatureNotice, tick: number): void {
    const level = this.world.levelOf(player);
    const creature = level.creatureByInstance(instanceId);
    if (!creature?.isAlive || !level.isInterestOf(player, creature.position)) return;
    const refusal = this.noticeRefusal(player, creature, notice, tick) ?? this.singleWayRefusal(player, creature, level, tick);
    if (refusal) {
      this.host.notify(player, 'warning', refusal);
      return;
    }
    const fighting = player.combatTargetId === creature.entityId;
    if (!fighting) this.disengage(player);
    player.pendingInteraction = null;
    player.combatTargetId = creature.entityId;
    player.noticeOrder = { targetId: creature.entityId, notice, fighting };
    player.lastChaseTarget = null;
    player.sendVitals();
  }

  isFighting(player: Player, tick: number): boolean {
    return tick - player.lastCombatTick < OUT_OF_COMBAT_TICKS;
  }

  strikeOff(player: Player, notice: UnlistedNotice, tick: number): void {
    const level = this.world.levelOf(player);
    player.unlisted = { noticeId: notice.id, startedAtTick: tick, expiresAtTick: tick + notice.holdTicks };
    for (const creature of level.creatures.values()) {
      if (creature.targetId === player.entityId && creature.isAlive && !ignoresForms(creature.definition)) this.sendHome(creature, level);
    }
    this.shareStanding(player);
  }

  private relist(player: Player, reason: string): void {
    if (!player.unlisted) return;
    player.unlisted = null;
    this.shareStanding(player);
    this.host.notify(player, 'info', reason);
  }

  private shareStanding(player: Player): void {
    player.markStateDirty();
    this.world.levelOf(player).broadcastNear(player.position, { type: 'world.entityMarks', entityId: player.entityId, marks: player.marks });
  }

  disengage(player: Player): void {
    player.containTargetId = null;
    player.noticeOrder = null;
    player.heldFireOn = null;
    player.finishingTargetId = null;
    if (player.combatTargetId === null) return;
    player.combatTargetId = null;
    player.lastChaseTarget = null;
    player.sendVitals();
  }

  dismiss(creature: Creature, level: LevelInstance): void {
    this.encounters.reset(creature, level);
    level.removeCreature(creature);
    for (const player of level.players.values()) {
      if (player.combatTargetId === creature.entityId) this.disengage(player);
    }
  }

  tick(tick: number): void {
    for (const level of this.world.instances()) {
      const watched = level.watchedChunks();
      for (const creature of level.creatures.values()) this.updateCreature(creature, level, tick, watched);
      for (const player of [...level.players.values()]) {
        if (level.players.has(player.entityId)) this.updatePlayer(player, level, tick);
      }
      if (tick % REGENERATION_INTERVAL_TICKS === 0) this.regenerate(level, tick);
    }
  }

  private updatePlayer(player: Player, level: LevelInstance, tick: number): void {
    if (player.incapacitatedAtTick !== null) {
      if (tick >= player.incapacitatedAtTick + PLAYER_RECOVERY_TICKS) this.recover(player);
      return;
    }
    if (player.unlisted && tick >= player.unlisted.expiresAtTick) this.relist(player, FILE_FOUND);
    if (player.combatTargetId === null) return;
    const creature = level.creatures.get(player.combatTargetId);
    if (!creature?.isAlive) {
      this.disengage(player);
      return;
    }

    const sightline = (from: TilePoint, to: TilePoint) => hasLineOfSight(level.layout, from, to);
    if (player.containTargetId === creature.entityId) {
      if (isWithinContainmentReach(player.position, { position: creature.position, size: creature.size }, sightline) && !level.isSafe(player.position)) {
        player.path = [];
        player.lastChaseTarget = null;
        this.containCreature(player, creature, level, tick);
      } else this.chase(player, creature);
      return;
    }

    if (player.noticeOrder?.targetId === creature.entityId) {
      const reach = { style: 'psionic', range: player.noticeOrder.notice.range } as const;
      if (isBodyWithinAttackRange(reach, { position: player.position, size: 1 }, creature, sightline) && !level.isSafe(player.position)) {
        player.path = [];
        player.lastChaseTarget = null;
        if (tick >= player.nextAttackTick) this.serveOn(player, creature, level, tick);
      } else this.chase(player, creature);
      return;
    }

    const attack = playerAttackProfile(player.record.skills, player.record.equipment, this.content.items, boostedLevels(player.boosts));
    if (isBodyWithinAttackRange(attack, { position: player.position, size: 1 }, creature, sightline) && !level.isSafe(player.position)) {
      player.path = [];
      player.lastChaseTarget = null;
      if (tick < player.nextAttackTick) return;
      const refusal = this.singleWayRefusal(player, creature, level, tick);
      if (refusal) {
        this.host.notify(player, 'warning', refusal);
        this.disengage(player);
        return;
      }
      const restrained = this.pullsBlows(player, creature);
      if (restrained && isWeakened(creature.integrity, creature.definition.integrity)) {
        this.holdFire(player, creature);
        return;
      }
      this.engageBoth(player, creature, tick);
      this.world.faceBody(player, creature);
      player.nextAttackTick = tick + attack.speedTicks;
      player.lastCombatTick = tick;
      const drawn = attack.style === 'psionic' ? this.host.drawCharge(player, weaponOf(player.record.equipment, this.content.items)) : null;
      const armed = drawn ? playerAttackProfile(player.record.skills, player.record.equipment, this.content.items, boostedLevels(player.boosts), drawn.fired) : attack;
      const outcome = rollAttack(armed, creatureDefence(creature.fightingDefinition, attack.style), this.random);
      const damage = restrained ? Math.min(outcome.damage, creature.integrity - 1) : outcome.damage;
      const charge = drawn?.mark ?? this.builtInMark(player, armed);
      this.strikeWithCharge(player, creature, { hit: outcome.hit, damage }, { style: armed.style, ...(armed.weapon ? { weapon: armed.weapon } : {}), ...(charge ? { charge } : {}) }, armed.charge?.effect ?? null, level, tick);
      return;
    }

    this.chase(player, creature);
  }

  private builtInMark(player: Player, { charge }: AttackProfile): ChargeMark | null {
    const itemId = player.record.equipment.primary;
    return charge && itemId && this.content.items.get(itemId)?.unique ? { kind: charge.effect?.kind ?? 'citation', itemId } : null;
  }

  private strikeWithCharge(player: Player, creature: Creature, outcome: AttackOutcome, blow: Blow, effect: ChargeEffect | null, level: LevelInstance, tick: number): void {
    const drained = Math.min(healedBy(effect, Math.min(outcome.damage, creature.integrity)), player.maxIntegrity - player.integrity);
    if (drained > 0) player.setIntegrity(player.integrity + drained);
    this.strikeCreature(player, creature, outcome, drained > 0 ? { ...blow, drained } : blow, level, tick);
    if (!effect || !blow.charge || !outcome.hit || outcome.damage <= 0 || !creature.isAlive || !level.creatures.has(creature.entityId)) return;
    if (effect.kind === 'fees') {
      const ledger = creature.fees.get(player.entityId) ?? { owed: 0, dueTick: tick + effect.everyTicks };
      creature.fees.set(player.entityId, { mark: blow.charge, everyTicks: effect.everyTicks, dueTick: ledger.dueTick, owed: ledger.owed + outcome.damage * effect.share });
    }
    if (effect.kind === 'contempt') {
      const held = creature.contempt;
      creature.contempt = { cut: Math.max(held?.cut ?? 0, effect.cut), untilTick: tick + effect.holdTicks };
      if (!held) this.shareMarks(creature, level);
    }
  }

  private collectFees(creature: Creature, level: LevelInstance, tick: number): void {
    for (const [entityId, ledger] of creature.fees) {
      if (tick < ledger.dueTick) continue;
      const player = level.players.get(entityId);
      const due = feeDue(ledger.owed);
      const restrained = player !== undefined && this.pullsBlows(player, creature);
      if (!player || due === 0 || (restrained && isWeakened(creature.integrity, creature.definition.integrity))) {
        creature.fees.delete(entityId);
        continue;
      }
      ledger.owed -= due;
      ledger.dueTick = tick + ledger.everyTicks;
      const damage = Math.min(due, restrained ? creature.integrity - 1 : creature.integrity);
      this.woundCreature(player, creature, { hit: true, damage }, { style: 'psionic', charge: ledger.mark }, level, creature);
      if (creature.integrity <= 0) {
        this.defeatCreature(creature, level, player, tick);
        return;
      }
    }
  }

  private strikeCreature(player: Player, creature: Creature, outcome: AttackOutcome, attack: Blow, level: LevelInstance, tick: number): void {
    this.woundCreature(player, creature, outcome, attack, level);
    const liability = creature.servedNotice('liability');
    if (liability?.by === player.entityId) this.billNeighbours(player, creature, sharedDamage(liability.notice, outcome.damage), attack, level, tick);
    if (creature.integrity <= 0 && level.creatures.has(creature.entityId)) this.defeatCreature(creature, level, player, tick);
  }

  private woundCreature(player: Player, creature: Creature, { hit, damage }: AttackOutcome, attack: Blow, level: LevelInstance, via?: Creature): void {
    creature.integrity = Math.max(0, creature.integrity - damage);
    if (damage > 0) creature.contributors.add(player.entityId);
    level.broadcastNear(creature.position, {
      type: 'combat.hit',
      attackerId: player.entityId,
      targetId: creature.entityId,
      outcome: hit ? 'hit' : 'miss',
      damage,
      style: attack.style,
      ...(attack.weapon ? { weapon: attack.weapon } : {}),
      ...(attack.charge ? { charge: attack.charge } : {}),
      ...(attack.drained && !via ? { drained: attack.drained } : {}),
      ...(via ? { via: via.entityId } : {}),
      vitals: creature.vitals(),
    });
    for (const award of combatExperience(attack.style, damage)) {
      this.effects.awardExperience(player, award.skill, award.amount, false);
    }
    this.provoke(creature, player);
  }

  private provoke(creature: Creature, player: Player): void {
    if (creature.targetId !== null) return;
    creature.targetId = player.entityId;
    creature.returningHome = false;
  }

  private billNeighbours(player: Player, creature: Creature, damage: number, attack: Blow, level: LevelInstance, tick: number): void {
    const liability = creature.servedNotice('liability');
    if (!liability || damage <= 0) return;
    const { radius, parties } = liability.notice;
    const named = [...level.creatures.values()]
      .filter((other) => other !== creature && other.isAlive && bodyDistance(creature, other) <= radius && this.isWithinSight(creature, other, level) && !this.isTaken(player, other, level, tick))
      .sort((a, b) => bodyDistance(creature, a) - bodyDistance(creature, b))
      .slice(0, parties);
    for (const other of named) {
      if (!other.isAlive || !level.creatures.has(other.entityId)) continue;
      const restrained = this.pullsBlows(player, other);
      if (restrained && isWeakened(other.integrity, other.definition.integrity)) continue;
      other.jointCase = creature.jointCase;
      this.woundCreature(player, other, { hit: true, damage: Math.min(damage, restrained ? other.integrity - 1 : other.integrity) }, attack, level, creature);
      if (other.integrity <= 0) this.defeatCreature(other, level, player, tick);
    }
  }

  private isWithinSight(from: Creature, to: Creature, level: LevelInstance): boolean {
    const tiles = facingTiles(from, to);
    return hasLineOfSight(level.layout, tiles.from, tiles.to);
  }

  private noticeRefusal(player: Player, creature: Creature, notice: CreatureNotice, tick: number): string | null {
    const { name, integrity } = creature.definition;
    switch (notice.kind) {
      case 'stay':
        if (ignoresForms(creature.definition)) return `${name} does not recognise the authority of the form.`;
        if (creature.isStayed) return `${name} is already tied up.`;
        return tick < creature.stayImmuneUntilTick ? `${name} is appealing the last one. Give it a moment.` : null;
      case 'downgrade':
        return creature.served.has('downgrade') ? `${name} has already been downgraded.` : null;
      case 'liability':
        return creature.served.has('liability') ? `${name} is already named in a dispute.` : null;
      case 'final':
        if (this.wantedAlive(player, creature)) return `${name} is wanted alive. A ${notice.name} would be final.`;
        if (creature.served.has('final')) return `${name} has had its ${notice.name}. Nobody gets a second one.`;
        return isOverdue(notice, creature.integrity, integrity) ? null : `${name} is not overdue yet. Bring it down to ${Math.floor(integrity * notice.threshold)} integrity first.`;
    }
  }

  private serveOn(player: Player, creature: Creature, level: LevelInstance, tick: number): void {
    const order = player.noticeOrder;
    player.noticeOrder = null;
    if (!order) return;
    const { notice } = order;
    const refusal = this.noticeRefusal(player, creature, notice, tick) ?? this.singleWayRefusal(player, creature, level, tick);
    if (refusal) this.host.notify(player, 'warning', refusal);
    else if (this.host.payForNotice(player, notice)) {
      this.world.faceBody(player, creature);
      this.engageBoth(player, creature, tick);
      player.nextAttackTick = tick + NOTICE_RECOVERY_TICKS;
      player.lastCombatTick = tick;
      this.provoke(creature, player);
      this.enforce(player, creature, notice, level, tick);
    }
    if (!order.fighting) this.disengage(player);
  }

  private enforce(player: Player, creature: Creature, notice: CreatureNotice, level: LevelInstance, tick: number): void {
    const untilTick = notice.kind === 'final' ? Infinity : tick + notice.holdTicks;
    creature.served.set(notice.kind, { notice, by: player.entityId, untilTick });
    this.shareMarks(creature, level);
    switch (notice.kind) {
      case 'stay':
        creature.path = [];
        creature.stayImmuneUntilTick = untilTick + notice.immuneTicks;
        return;
      case 'liability':
        creature.jointCase = { id: creature.entityId, untilTick };
        return;
      case 'final': {
        const psionics = levelForExperience(player.record.skills[NOTICE_SKILL]);
        const damage = Math.min(creature.integrity, finalDamage(notice, psionics, forceOf(this.content.traceGrades, notice.cost[0]?.itemId)));
        this.strikeCreature(player, creature, { hit: true, damage }, { style: 'psionic', weapon: 'focus' }, level, tick);
        return;
      }
    }
  }

  private expireNotices(creature: Creature, level: LevelInstance, tick: number): void {
    if (creature.jointCase && tick >= creature.jointCase.untilTick) creature.jointCase = null;
    const expired = [...creature.served].filter(([, { untilTick }]) => tick >= untilTick);
    for (const [kind] of expired) creature.served.delete(kind);
    const purged = creature.contempt !== null && tick >= creature.contempt.untilTick;
    if (purged) creature.contempt = null;
    if (expired.length > 0 || purged) this.shareMarks(creature, level);
  }

  private withdrawNotices(creature: Creature, level: LevelInstance, keepStay = false): void {
    const before = creature.marks.length;
    creature.jointCase = null;
    creature.forgiveCharges();
    for (const kind of [...creature.served.keys()]) if (!keepStay || kind !== 'stay') creature.served.delete(kind);
    if (creature.marks.length !== before) this.shareMarks(creature, level);
  }

  private shareMarks(creature: Creature, level: LevelInstance): void {
    level.broadcastNear(creature.position, { type: 'world.entityMarks', entityId: creature.entityId, marks: creature.marks });
  }

  private chase(player: Player, creature: Creature): void {
    const chaseStale = !player.lastChaseTarget || !samePoint(player.lastChaseTarget, creature.position);
    if (player.path.length === 0 || chaseStale) {
      if (!this.world.approachBody(player, creature)) {
        this.host.notify(player, 'warning', "You can't reach that.");
        this.disengage(player);
        return;
      }
      player.lastChaseTarget = creature.position;
    }
  }

  private wantedAlive(player: Player, creature: Creature): boolean {
    return awaitsContainment(player.record.quests, this.content.quests, creature.definition.id);
  }

  private containmentBlocker(player: Player, creature: Creature): string | null {
    const { name, integrity } = creature.definition;
    if (!this.wantedAlive(player, creature)) return `Nobody has asked you to take ${name} alive.`;
    if (!isWeakened(creature.integrity, integrity)) return `${name} is too strong to contain. Wear it down to ${containmentThreshold(integrity)} integrity first.`;
    return null;
  }

  private pullsBlows(player: Player, creature: Creature): boolean {
    return player.finishingTargetId !== creature.entityId && this.wantedAlive(player, creature);
  }

  private holdFire(player: Player, creature: Creature): void {
    player.path = [];
    if (player.heldFireOn === creature.entityId) return;
    player.heldFireOn = creature.entityId;
    this.host.notify(player, 'info', `${creature.definition.name} is weak enough to take alive. Contain it now. Attack it again only if you mean to finish it.`);
  }

  private containCreature(player: Player, creature: Creature, level: LevelInstance, tick: number): void {
    player.containTargetId = null;
    const blocker = this.containmentBlocker(player, creature);
    if (blocker) {
      this.host.notify(player, 'warning', blocker);
      this.disengage(player);
      return;
    }
    this.world.faceBody(player, creature);
    this.relist(player, SPOTTED);
    player.lastCombatTick = tick;
    this.defeatCreature(creature, level, player, tick, player);
  }

  private updateCreature(creature: Creature, level: LevelInstance, tick: number, watched: ReadonlySet<ChunkKey>): void {
    if (creature.state === 'dying' && tick >= creature.diedAtTick + DEATH_ANIMATION_TICKS) {
      creature.state = 'despawned';
      if (creature.transient) level.removeCreature(creature);
      else level.broadcastNear(creature.position, { type: 'world.entityDespawned', entityId: creature.entityId });
      return;
    }
    if (creature.state === 'despawned' && tick >= creature.diedAtTick + creature.respawnDelayTicks) {
      creature.respawn(level.freeAnchorNear(creature, creature.home));
      level.occupy(creature);
      level.broadcastNear(creature.position, { type: 'world.entitySpawned', entity: creature.snapshot() });
      return;
    }
    if (!creature.isAlive) return;
    this.expireNotices(creature, level, tick);
    this.collectFees(creature, level, tick);
    if (!creature.isAlive) return;

    const isWatched = watched.has(chunkKeyOf(creature.position));
    if (creature.targetId && this.targetAbandoned(creature, level)) {
      if (isWatched) this.sendHome(creature, level);
      else {
        this.resetHome(creature, level);
        level.broadcastNear(creature.position, { type: 'world.entitySpawned', entity: creature.snapshot() });
      }
    }
    if (!isWatched) {
      if (creature.encounter?.engaged) this.encounters.reset(creature, level);
      return;
    }

    const definition = creature.definition;
    if (!creature.returningHome && this.beyondLeash(creature, tick)) this.sendHome(creature, level);
    if (creature.returningHome) {
      if (samePoint(creature.position, creature.home) || creature.path.length === 0) creature.returningHome = false;
      return;
    }

    const rival = this.engagedRival(creature, level, tick);
    if (rival) creature.targetId = rival.entityId;
    let target = creature.targetId ? level.players.get(creature.targetId) : undefined;
    if (target && this.playerBusyElsewhere(target, creature, level, tick)) target = undefined;
    if (creature.targetId && (!target || target.isIncapacitated || target.isRidingTram)) {
      creature.targetId = null;
      target = undefined;
    }
    if (!target && definition.aggressive) {
      target = this.findAggroTarget(creature, level, tick);
      if (target) creature.targetId = target.entityId;
    }
    if (!target) {
      if (creature.encounter?.engaged) this.encounters.reset(creature, level);
      return;
    }
    if (level.isSafe(target.position)) {
      this.sendHome(creature, level);
      return;
    }

    this.encounters.update(creature, level, target, tick);
    if (!creature.isAlive || target.isIncapacitated) return;
    const attack = creature.attackProfile();
    const sightline = (from: TilePoint, to: TilePoint) => hasLineOfSight(level.layout, from, to);
    if (isBodyWithinAttackRange(attack, creature, { position: target.position, size: 1 }, sightline)) {
      creature.path = [];
      if (tick < creature.nextAttackTick) return;
      creature.nextAttackTick = tick + attack.speedTicks;
      this.world.faceNpc(creature, target.position, level, creature.size);
      this.resolveCreatureAttack(creature, target, attack, level, tick, true);
      return;
    }

    if (tick - creature.lastPathTick >= CHASE_REPATH_TICKS) {
      creature.lastPathTick = tick;
      creature.path = level.creaturePathBetween(creature, target.position, true, CREATURE_PATH_SEARCH_LIMIT, creature.blockedStep) ?? [];
      creature.blockedStep = false;
    }
  }

  strike(creature: Creature, player: Player, attack: AttackProfile, level: LevelInstance, tick: number): void {
    this.resolveCreatureAttack(creature, player, attack, level, tick, false);
  }

  scorch(creature: Creature, player: Player, damage: number, level: LevelInstance, tick: number): void {
    this.landOnPlayer(creature, player, { hit: true, damage }, creature.definition.attack.style, level, tick);
  }

  private resolveCreatureAttack(creature: Creature, player: Player, attack: AttackProfile, level: LevelInstance, tick: number, engage: boolean): void {
    const profile = player.combatProfile(this.content.items);
    const composed = creature.contempt ? { ...attack, accuracy: Math.floor(attack.accuracy * (1 - creature.contempt.cut)) } : attack;
    const outcome = rollAttack(composed, defenceAgainst(profile, attack.style), this.random);
    if (engage) this.engageBoth(player, creature, tick);
    this.landOnPlayer(creature, player, outcome, attack.style, level, tick, attack.projectile);
    this.replyTo(creature, player, outcome.damage, level);
  }

  private replyTo(creature: Creature, player: Player, damage: number, level: LevelInstance): void {
    const reply = wornClause(player.record.equipment, this.content.items, 'reply');
    if (!reply || damage <= 0 || player.isIncapacitated) return;
    const returned = Math.min(Math.max(1, Math.round(damage * reply.share)), creature.integrity - 1);
    if (returned <= 0) return;
    creature.integrity -= returned;
    level.broadcastNear(creature.position, {
      type: 'combat.hit',
      attackerId: player.entityId,
      targetId: creature.entityId,
      outcome: 'hit',
      damage: returned,
      style: 'psionic',
      via: player.entityId,
      vitals: creature.vitals(),
    });
  }

  private landOnPlayer(creature: Creature, player: Player, outcome: AttackOutcome, style: CombatStyle, level: LevelInstance, tick: number, projectile?: ProjectileKind): void {
    player.lastCombatTick = tick;
    player.setIntegrity(player.integrity - outcome.damage);
    this.host.onAttacked(player);
    if (outcome.damage > 0) this.host.onDamaged(player);
    level.broadcastNear(player.position, {
      type: 'combat.hit',
      attackerId: creature.entityId,
      targetId: player.entityId,
      outcome: outcome.hit ? 'hit' : 'miss',
      damage: outcome.damage,
      style,
      ...(projectile ? { projectile } : {}),
      vitals: player.vitals(),
    });

    if (player.isIncapacitated) {
      this.incapacitate(player, level, tick);
      return;
    }
    const idle = player.combatTargetId === null && player.path.length === 0 && !player.pendingInteraction && !player.dialogue;
    if (idle) {
      player.combatTargetId = creature.entityId;
      player.heldFireOn = null;
      player.finishingTargetId = null;
      player.sendVitals();
    }
  }

  private defeatCreature(creature: Creature, level: LevelInstance, killer: Player, tick: number, container: Player | null = null): void {
    this.encounters.reset(creature, level);
    this.withdrawNotices(creature, level);
    level.vacate(creature);
    creature.state = 'dying';
    creature.diedAtTick = tick;
    creature.respawnDelayTicks = scaledRespawnTicks(creature.definition.respawnTicks, level.players.size);
    creature.targetId = null;
    creature.engagedWith = null;
    creature.path = [];
    level.broadcastNear(creature.position, {
      type: 'combat.death',
      entityId: creature.entityId,
      ...(container ? { containedBy: container.entityId } : {}),
    });

    for (const player of level.players.values()) {
      if (player.combatTargetId === creature.entityId) this.disengage(player);
    }
    this.forgetFinishing(creature, level);

    const credited = new Set([...creature.contributors, killer.entityId]);
    creature.contributors.clear();
    for (const entityId of credited) {
      const player = level.players.get(entityId);
      if (player) this.rewardDefeat(player, creature, nearestFootprintTile(creature.position, creature.size, player.position), container !== null);
    }
    this.creditPartyMates(credited, creature, level, container !== null);
    if (container) {
      this.host.notify(container, 'success', `${creature.definition.name} contained.`);
      this.host.raiseQuestEvent(container, { type: 'contained', creatureId: creature.definition.id });
    }
  }

  private creditPartyMates(credited: ReadonlySet<string>, creature: Creature, level: LevelInstance, contained: boolean): void {
    const shared = new Set<string>();
    for (const entityId of credited) {
      const player = level.players.get(entityId);
      if (!player) continue;
      for (const mate of this.host.partyMatesOf(player)) {
        if (credited.has(mate.entityId) || shared.has(mate.entityId)) continue;
        if (level.players.get(mate.entityId) !== mate || !level.isInterestOf(mate, creature.position)) continue;
        shared.add(mate.entityId);
        this.host.raiseQuestEvent(mate, { type: 'defeated', creatureId: creature.definition.id, contained });
      }
    }
  }

  private lootFor(player: Player, entries: readonly LootEntry[]): LootEntry[] {
    return entries.filter((entry) => {
      if (this.content.items.get(entry.itemId)?.category !== 'quest') return this.random() < entry.chance;
      const held = countItem(player.record.inventory, entry.itemId);
      return activeQuestWantsItem(player.record.quests, this.content.quests, entry.itemId, held) && this.random() < entry.chance;
    });
  }

  private rewardDefeat(player: Player, creature: Creature, position: TilePoint, contained: boolean): void {
    const style = playerAttackProfile(player.record.skills, player.record.equipment, this.content.items).style;
    for (const award of defeatExperience(style, creature.definition.experience)) {
      this.effects.awardExperience(player, award.skill, award.amount, false);
    }
    const loot = creature.transient ? [] : this.lootFor(player, creature.definition.loot);
    if (loot.length > 0) {
      for (const entry of loot) this.host.dropToGround(player, entry.itemId, entry.count, position);
      const names = loot.map((entry) => `${entry.count > 1 ? `${entry.count} × ` : ''}${this.content.items.get(entry.itemId)?.name ?? entry.itemId}`);
      player.send({ type: 'chat.message', channel: 'system', text: `Loot dropped: ${names.join(', ')}` });
    }
    this.host.raiseQuestEvent(player, { type: 'defeated', creatureId: creature.definition.id, style, contained });
  }

  recover(player: Player): void {
    if (player.incapacitatedAtTick === null) return;
    player.incapacitatedAtTick = null;
    this.host.recoverIncapacitated(player);
  }

  private incapacitate(player: Player, level: LevelInstance, tick: number): void {
    level.broadcastNear(player.position, { type: 'combat.death', entityId: player.entityId });
    for (const creature of level.creatures.values()) {
      if (creature.targetId === player.entityId) this.sendHome(creature, level);
    }
    player.combatTargetId = null;
    player.containTargetId = null;
    player.heldFireOn = null;
    player.finishingTargetId = null;
    player.noticeOrder = null;
    player.lastChaseTarget = null;
    player.path = [];
    player.pendingInteraction = null;
    player.incapacitatedAtTick = tick;
    this.relist(player, SPOTTED);
    this.host.onIncapacitated(player);
  }

  private targetAbandoned(creature: Creature, level: LevelInstance): boolean {
    const target = creature.targetId ? level.players.get(creature.targetId) : undefined;
    return !target || !interestSet(chunkOf(creature.position)).has(chunkKeyOf(target.position));
  }

  private beyondLeash(creature: Creature, tick: number): boolean {
    const distance = chebyshevDistance(creature.position, creature.home);
    const leash = creature.definition.leashRadius;
    if (distance <= leash) return false;
    const engaged = creature.targetId !== null && creature.engagedWith === creature.targetId && tick < creature.engagedUntilTick;
    return !engaged || distance > leash + ENGAGED_CHASE_EXTRA_TILES;
  }

  private resetHome(creature: Creature, level: LevelInstance): void {
    this.encounters.reset(creature, level);
    this.forgetFinishing(creature, level);
    creature.targetId = null;
    creature.engagedWith = null;
    creature.contributors.clear();
    creature.returningHome = false;
    creature.integrity = creature.definition.integrity;
    creature.path = [];
    creature.served.clear();
    creature.forgiveCharges();
    creature.jointCase = null;
    level.vacate(creature);
    creature.position = level.freeAnchorNear(creature, creature.home);
    level.occupy(creature);
  }

  private forgetFinishing(creature: Creature, level: LevelInstance): void {
    for (const player of level.players.values()) {
      if (player.finishingTargetId === creature.entityId) player.finishingTargetId = null;
      if (player.heldFireOn === creature.entityId) player.heldFireOn = null;
    }
  }

  private sendHome(creature: Creature, level: LevelInstance): void {
    this.encounters.reset(creature, level);
    this.forgetFinishing(creature, level);
    creature.targetId = null;
    creature.engagedWith = null;
    creature.contributors.clear();
    creature.returningHome = true;
    creature.integrity = creature.definition.integrity;
    this.withdrawNotices(creature, level, true);
    creature.path = level.creaturePathBetween(creature, creature.home, false, CREATURE_PATH_SEARCH_LIMIT) ?? [];
  }

  isMultiCombat(level: LevelInstance, point: TilePoint): boolean {
    return level.areasAt(point).some((area) => area.multiCombat === true);
  }

  private singleWayRefusal(player: Player, creature: Creature, level: LevelInstance, tick: number): string | null {
    if (this.isTaken(player, creature, level, tick)) return SINGLE_WAY_TARGET_TAKEN;
    return this.playerBusyElsewhere(player, creature, level, tick) ? SINGLE_WAY_UNDER_ATTACK : null;
  }

  private isTaken(player: Player, creature: Creature, level: LevelInstance, tick: number): boolean {
    const rival = creature.engagedWith;
    if (!rival || rival === player.entityId || tick >= creature.engagedUntilTick) return false;
    return !this.isMultiCombat(level, creature.position) && level.players.get(rival)?.isIncapacitated === false;
  }

  private playerBusyElsewhere(player: Player, creature: Creature, level: LevelInstance, tick: number): boolean {
    if (this.isMultiCombat(level, creature.position)) return false;
    const other = player.engagedWith;
    if (!other || other === creature.entityId || tick >= player.engagedUntilTick) return false;
    const rival = level.creatures.get(other);
    return rival?.isAlive === true && !sameEncounter(rival, creature) && !sameCase(rival, creature, tick);
  }

  private engagedRival(creature: Creature, level: LevelInstance, tick: number): Player | undefined {
    if (creature.engagedWith === null || creature.engagedWith === creature.targetId || tick >= creature.engagedUntilTick) return undefined;
    if (this.isMultiCombat(level, creature.position)) return undefined;
    const rival = level.players.get(creature.engagedWith);
    if (!rival || rival.isIncapacitated || rival.isRidingTram || level.isSafe(rival.position) || !level.isInterestOf(rival, creature.position)) return undefined;
    return this.playerBusyElsewhere(rival, creature, level, tick) ? undefined : rival;
  }

  private engageBoth(player: Player, creature: Creature, tick: number): void {
    this.relist(player, SPOTTED);
    player.engagedWith = creature.entityId;
    player.engagedUntilTick = tick + ENGAGEMENT_TICKS;
    creature.engagedWith = player.entityId;
    creature.engagedUntilTick = tick + ENGAGEMENT_TICKS;
  }

  private findAggroTarget(creature: Creature, level: LevelInstance, tick: number): Player | undefined {
    let closest: Player | undefined;
    let closestDistance = Infinity;
    const creatureBusy = creature.engagedWith !== null && tick < creature.engagedUntilTick && !this.isMultiCombat(level, creature.position);
    for (const player of level.players.values()) {
      if (player.isIncapacitated || player.isRidingTram || level.isSafe(player.position)) continue;
      if (player.unlisted && !ignoresForms(creature.definition)) continue;
      if (!creature.definition.relentless && ignoresOutclassedPlayer(creature.definition.level, combatLevel(player.record.skills))) continue;
      if (creatureBusy && creature.engagedWith !== player.entityId) continue;
      if (this.playerBusyElsewhere(player, creature, level, tick)) continue;
      const body = { position: player.position, size: 1 };
      const distance = bodyDistance(creature, body);
      if (distance > creature.definition.aggroRadius || distance >= closestDistance) continue;
      const sight = facingTiles(creature, body);
      if (!hasLineOfSight(level.layout, sight.from, sight.to)) continue;
      closest = player;
      closestDistance = distance;
    }
    return closest;
  }

  private regenerate(level: LevelInstance, tick: number): void {
    for (const player of level.players.values()) {
      if (player.incapacitatedAtTick !== null || player.integrity >= player.maxIntegrity || tick - player.lastCombatTick < OUT_OF_COMBAT_TICKS) continue;
      player.setIntegrity(Math.min(player.maxIntegrity, player.integrity + regenerationPerInterval(player.maxIntegrity)));
    }
  }
}
