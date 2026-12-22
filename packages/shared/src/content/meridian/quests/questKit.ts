import type { DialogueDefinition, DialogueNode, DialogueOption } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition, QuestObjective } from '../../../quests/questDefinition.ts';
import type { Condition } from '../../../rules/conditions.ts';
import type { GameEffect } from '../../../rules/effects.ts';
import { active, bye, questTalk, say, type QuestTalk } from '../../catalog/dialogueKit.ts';
import type { QuestPay } from '../../catalog/questPay.ts';

export type Counted = readonly (readonly [itemId: string, count: number])[];

export const scrip = (count: number): QuestPay => ({ effect: { type: 'giveItem', itemId: 'meridian-scrip', count }, line: `${count} Scrip` });

export const paid = (pays: readonly QuestPay[], extra: readonly GameEffect[] = [], lines: readonly string[] = []): Pick<QuestDefinition, 'rewards' | 'rewardSummary'> => ({
  rewards: [...pays.map((pay) => pay.effect), ...extra],
  rewardSummary: [...pays.map((pay) => pay.line), ...lines],
});

export const handTo = (signal: string, npcId: string, label: string): QuestObjective => ({ type: 'signal', signal, npcId, label });

const has = (items: Counted): Condition[] => items.map(([itemId, count]): Condition => ({ type: 'hasItem', itemId, count }));
const take = (items: Counted): GameEffect[] => items.map(([itemId, count]): GameEffect => ({ type: 'takeItem', itemId, count }));

export interface Choice {
  readonly text: string;
  readonly effects: readonly GameEffect[];
  readonly reply: string;
}

export interface ChoiceHand {
  readonly stepId: string;
  readonly text: string;
  readonly signal: string;
  readonly items: Counted;
  readonly choices: readonly Choice[];
}

export function choiceTalk(talk: QuestTalk, hand: ChoiceHand, flagLines: readonly (readonly [flag: string, text: string])[] = []): DialogueDefinition {
  const dialogue = questTalk(talk);
  const nodes: Record<string, DialogueNode> = { ...dialogue.nodes };
  const options: DialogueOption[] = hand.choices.map((choice, index) => {
    nodes[`choice-${index}`] = say(choice.reply);
    return { text: choice.text, conditions: has(hand.items), effects: [...take(hand.items), ...choice.effects, { type: 'emitSignal', signal: hand.signal }], next: `choice-${index}` };
  });
  nodes.decide = { speaker: 'npc', text: hand.text, options: [...options, { text: 'Not yet.', next: null }] };
  const entries = [{ node: 'decide', conditions: [active(talk.questId, hand.stepId)] }, ...dialogue.entries];
  return withFlagLines({ ...dialogue, entries, nodes }, flagLines, talk.chatOptions ?? []);
}

function withFlagLines(dialogue: DialogueDefinition, lines: readonly (readonly [flag: string, text: string])[], options: readonly DialogueOption[] = []): DialogueDefinition {
  if (lines.length === 0) return dialogue;
  const nodes: Record<string, DialogueNode> = { ...dialogue.nodes };
  const flagged = lines.map(([flag, text], index) => {
    nodes[`flag-${index}`] = { speaker: 'npc', text, options: [...options, bye] };
    return { node: `flag-${index}`, conditions: [{ type: 'hasFlag' as const, flag }] };
  });
  const doneAt = dialogue.entries.findIndex((entry) => entry.node === 'done');
  const entries = doneAt < 0 ? [...dialogue.entries, ...flagged] : [...dialogue.entries.slice(0, doneAt), ...flagged, ...dialogue.entries.slice(doneAt)];
  return { ...dialogue, entries, nodes };
}
