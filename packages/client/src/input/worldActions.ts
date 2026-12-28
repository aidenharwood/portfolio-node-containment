import { CONTAIN_INTERACTION, GAME_CONTENT, isCreatureNotice, isPasserBy, type ClientMessageOf, type CreatureDefinition, type TilePoint } from '@containment/shared';
import type { MenuAction } from '../hud/contextMenu.ts';
import type { GameConnection } from '../net/gameConnection.ts';
import type { PickTarget } from '../render/pickTarget.ts';
import type { Capture } from '../state/capture.ts';
import type { AimedNotice } from '../state/notices.ts';
import type { ClientEntity } from '../state/worldState.ts';

export interface ActionContext {
  readonly connection: GameConnection;
  readonly selfEntityId: string | null;
  examine(text: string): void;
  markClick(tile: TilePoint, tone: 'walk' | 'interact'): void;
  whisper(name: string): void;
  captureOf(entity: ClientEntity): Capture;
  readonly inHand: AimedNotice | null;
  refusalOf(notice: AimedNotice, on: ClientEntity | TilePoint): string | null;
  refuse(text: string): void;
}

export function actionsForTarget(target: PickTarget | null, context: ActionContext): MenuAction[] {
  if (!target) return [];
  switch (target.kind) {
    case 'tile':
      return [walkHere(target.tile, context)];

    case 'entity': {
      const { entity } = target;
      if (entity.id === context.selfEntityId) return [walkHere(entity.to, context)];
      if (entity.kind === 'creature') {
        const creature = entity.creatureId ? GAME_CONTENT.creatures.get(entity.creatureId) : undefined;
        const instanceId = entity.id.replace(/^creature:/, '');
        const subject = creature ? `${entity.name} (level ${creature.level})` : entity.name;
        const strike = (verb: string, interactionIndex: number): MenuAction => ({
          verb,
          subject,
          subjectTone: 'creature',
          run: () => {
            context.markClick(entity.to, 'interact');
            context.connection.send({ type: 'world.interact', targetKind: 'creature', instanceId, interactionIndex });
          },
        });
        const attack = strike('Attack', 0);
        const contain = strike('Contain', CONTAIN_INTERACTION);
        const examine: MenuAction = { verb: 'Examine', subject: entity.name, subjectTone: 'creature', run: () => context.examine(creature ? creatureExamine(creature) : entity.name) };
        const capture = context.captureOf(entity);
        const { inHand } = context;
        const serving = inHand && isCreatureNotice(inHand)
          ? [serve(inHand, { kind: 'creature', instanceId }, { name: entity.name, tone: 'creature', tile: entity.to }, context.refusalOf(inHand, entity), context)]
          : [];
        const fight = capture === 'ready' ? [contain, attack] : capture === 'wanted' ? [attack, contain] : [attack];
        return [...serving, ...fight, examine];
      }
      if (entity.kind === 'player') {
        return [
          walkHere(entity.to, context),
          { verb: 'Whisper', subject: entity.name, subjectTone: 'player', run: () => context.whisper(entity.name) },
          { verb: 'Invite to party', subject: entity.name, subjectTone: 'player', run: () => context.connection.send({ type: 'party.invite', name: entity.name }) },
          { verb: 'Add contact', subject: entity.name, subjectTone: 'player', run: () => context.connection.send({ type: 'friends.add', name: entity.name }) },
          { verb: 'Examine', subject: entity.name, subjectTone: 'player', run: () => context.examine(`${entity.name}, a fellow operative.`) },
        ];
      }
      const npc = entity.npcId ? GAME_CONTENT.npcs.get(entity.npcId) : undefined;
      const instanceId = entity.id.replace(/^npc:/, '');
      const actions: MenuAction[] = [];
      if (npc?.dialogueId || isPasserBy(npc)) {
        actions.push({
          verb: isPasserBy(npc) ? 'Greet' : 'Talk-to',
          subject: entity.name,
          subjectTone: 'npc',
          run: () => {
            context.markClick(entity.to, 'interact');
            context.connection.send({ type: 'world.interact', targetKind: 'npc', instanceId, interactionIndex: 0 });
          },
        });
      }
      if (npc?.shopId) {
        actions.push({
          verb: 'Trade',
          subject: entity.name,
          subjectTone: 'npc',
          run: () => {
            context.markClick(entity.to, 'interact');
            context.connection.send({ type: 'world.interact', targetKind: 'npc', instanceId, interactionIndex: 1 });
          },
        });
      }
      actions.push({ verb: 'Examine', subject: entity.name, subjectTone: 'npc', run: () => context.examine(npc?.examine ?? entity.name) });
      return actions;
    }

    case 'groundItem': {
      const item = GAME_CONTENT.items.get(target.item.itemId);
      const name = `${item?.name ?? target.item.itemId}${target.item.quantity > 1 ? ` (${target.item.quantity})` : ''}`;
      const take: MenuAction = {
        verb: 'Take',
        subject: name,
        subjectTone: 'item',
        run: () => {
          context.markClick(target.item.position, 'interact');
          context.connection.send({ type: 'world.pickup', groundItemId: target.item.id });
        },
      };
      const { inHand } = context;
      const claiming = inHand?.kind === 'repossession'
        ? [serve(inHand, { kind: 'groundItem', groundItemId: target.item.id }, { name, tone: 'item', tile: target.item.position }, context.refusalOf(inHand, target.item.position), context)]
        : [];
      return [
        ...claiming,
        take,
        walkHere(target.item.position, context),
        { verb: 'Examine', subject: name, subjectTone: 'item', run: () => context.examine(item?.examine ?? name) },
      ];
    }

    case 'object': {
      const { definition, instanceId, placement } = target;
      return [
        ...definition.interactions.map((interaction, interactionIndex) => ({
          verb: interaction.verb,
          subject: definition.name,
          subjectTone: 'object' as const,
          run: () => {
            context.markClick(placement.position, 'interact');
            context.connection.send({ type: 'world.interact', targetKind: 'object', instanceId, interactionIndex });
          },
        })),
        { verb: 'Examine', subject: definition.name, subjectTone: 'object' as const, run: () => context.examine(definition.examine) },
      ];
    }
  }
}

const creatureExamine = ({ designation, examine }: CreatureDefinition): string => (designation ? `${designation}. ${examine}` : examine);

interface ServedTarget {
  readonly name: string;
  readonly tone: NonNullable<MenuAction['subjectTone']>;
  readonly tile: TilePoint;
}

function serve(notice: AimedNotice, on: ClientMessageOf<'psionics.serve'>['on'], { name, tone, tile }: ServedTarget, blocked: string | null, context: ActionContext): MenuAction {
  return {
    verb: `Serve ${notice.name}`,
    subject: `› ${name}`,
    subjectTone: tone,
    ...(blocked === null ? {} : { blocked }),
    run: () => {
      if (blocked !== null) {
        context.refuse(`${notice.name}: ${blocked}.`);
        return;
      }
      context.markClick(tile, 'interact');
      context.connection.send({ type: 'psionics.serve', noticeId: notice.id, on });
    },
  };
}

function walkHere(tile: TilePoint, context: ActionContext): MenuAction {
  return {
    verb: 'Walk here',
    run: () => {
      context.markClick(tile, 'walk');
      context.connection.send({ type: 'world.walk', target: tile });
    },
  };
}
