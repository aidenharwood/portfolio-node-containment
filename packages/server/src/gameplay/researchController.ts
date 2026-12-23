import {
  deriveCombatProfile,
  hasLineOfSight,
  isWithinStudyReach,
  REPEAT_STUDY_COOLDOWN_TICKS,
  samePoint,
  STUDY_TICKS,
  studiedFlag,
  studyBlocker,
  studyExperience,
  weaknessOf,
  COMBAT_STYLE_INFO,
  type EntityCue,
  type GameContent,
  type InstanceId,
  type NoticeTone,
} from '@containment/shared';
import type { Creature } from '../world/creature.ts';
import type { LevelInstance } from '../world/levelInstance.ts';
import type { Player } from '../world/player.ts';
import type { World } from '../world/world.ts';
import type { EffectRunner } from './effectRunner.ts';

const NOTES_SETTLING = 'Your notes need half a minute to settle.';

export interface ResearchHost {
  cue(player: Player, cue: EntityCue): void;
  notify(player: Player, tone: NoticeTone, text: string): void;
  sendActivity(player: Player, label: string | null, ticksPerAction?: number, remaining?: number | null): void;
}

export class ResearchController {
  private readonly content: GameContent;
  private readonly world: World;
  private readonly effects: EffectRunner;
  private readonly host: ResearchHost;
  private currentTick = 0;

  constructor(content: GameContent, world: World, effects: EffectRunner, host: ResearchHost) {
    this.content = content;
    this.world = world;
    this.effects = effects;
    this.host = host;
  }

  study(player: Player, instanceId: InstanceId): void {
    const level = this.world.levelOf(player);
    const creature = level.creatureByInstance(instanceId);
    if (!creature?.isAlive || !level.isInterestOf(player, creature.position)) return;
    const blocker = studyBlocker(creature.definition, this.analysisOf(player));
    if (blocker) {
      this.host.notify(player, 'warning', blocker);
      return;
    }
    if (player.hasFlag(studiedFlag(creature.definition.id)) && creature.notedBy.has(player.record.id)) {
      this.host.notify(player, 'info', 'You already have notes on this one. Find another.');
      return;
    }
    if (this.noteCoolingDown(player, creature.definition.id)) {
      this.host.notify(player, 'info', NOTES_SETTLING);
      return;
    }
    player.pendingInteraction = null;
    player.activity = { kind: 'study', creatureEntityId: creature.entityId, dueTick: null, lastApproach: null };
  }

  private noteCoolingDown(player: Player, creatureId: string): boolean {
    return player.hasFlag(studiedFlag(creatureId)) && this.currentTick - player.lastNoteTick < REPEAT_STUDY_COOLDOWN_TICKS;
  }

  tick(tick: number): void {
    this.currentTick = tick;
    for (const level of this.world.instances()) {
      for (const player of level.players.values()) {
        if (player.activity?.kind === 'study') this.advance(player, level, tick);
      }
    }
  }

  stop(player: Player): void {
    if (player.activity?.kind !== 'study') return;
    const started = player.activity.dueTick !== null;
    player.activity = null;
    if (started) this.host.sendActivity(player, null);
  }

  private advance(player: Player, level: LevelInstance, tick: number): void {
    const activity = player.activity;
    if (activity?.kind !== 'study') return;
    const creature = level.creatures.get(activity.creatureEntityId);
    if (!creature?.isAlive) {
      this.host.notify(player, 'info', 'Your subject is gone. The study is abandoned.');
      return this.stop(player);
    }
    const sightline = (from: { x: number; y: number }, to: { x: number; y: number }) => hasLineOfSight(level.layout, from, to);
    if (!isWithinStudyReach(player.position, creature.position, sightline)) {
      if (activity.dueTick !== null) {
        player.activity = { ...activity, dueTick: null };
        this.host.sendActivity(player, null);
      }
      this.approach(player, creature);
      return;
    }
    if (activity.dueTick === null) {
      player.path = [];
      this.world.faceBody(player, creature);
      player.activity = { ...activity, dueTick: tick + STUDY_TICKS, lastApproach: null };
      this.host.sendActivity(player, `Studying ${creature.definition.name}`, STUDY_TICKS);
      return;
    }
    if (tick < activity.dueTick) return;
    this.stop(player);
    this.complete(player, creature);
  }

  private approach(player: Player, creature: Creature): void {
    const activity = player.activity;
    if (activity?.kind !== 'study') return;
    const stale = !activity.lastApproach || !samePoint(activity.lastApproach, creature.position);
    if (player.path.length > 0 && !stale) return;
    if (!this.world.approach(player, creature.position)) {
      this.host.notify(player, 'warning', "You can't get a clear look at that.");
      return this.stop(player);
    }
    player.activity = { ...activity, lastApproach: creature.position };
  }

  private complete(player: Player, instance: Creature): void {
    const creature = instance.definition;
    const blocker = studyBlocker(creature, this.analysisOf(player));
    if (blocker) {
      this.host.notify(player, 'warning', blocker);
      return;
    }
    if (this.noteCoolingDown(player, creature.id)) {
      this.host.notify(player, 'info', NOTES_SETTLING);
      return;
    }
    instance.notedBy.add(player.record.id);
    this.host.cue(player, 'studied');
    const firstStudy = player.addFlag(studiedFlag(creature.id));
    if (!firstStudy) player.lastNoteTick = this.currentTick;
    const label = creature.designation ? `${creature.designation} (${creature.name})` : creature.name;
    const weakness = weaknessOf(creature);
    const finding = weakness ? `Its weakness to ${COMBAT_STYLE_INFO[weakness].name.toLowerCase()} attacks is now in your bestiary.` : 'It has no particular weakness.';
    if (firstStudy) this.host.notify(player, 'success', `${label} catalogued. ${finding}`);
    else this.host.notify(player, 'info', `You add field notes on ${creature.name}.`);
    this.effects.awardExperience(player, 'research', studyExperience(creature, firstStudy), true);
  }

  private analysisOf(player: Player): number {
    return deriveCombatProfile(player.record.skills, player.combatStats(this.content.items)).analysis;
  }
}
