import type { SkillId } from '../../../character/skills.ts';
import type { DialogueDefinition, DialogueNode, DialogueOption } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition, QuestObjective, QuestStepDefinition } from '../../../quests/questDefinition.ts';
import type { Condition } from '../../../rules/conditions.ts';
import type { GameEffect } from '../../../rules/effects.ts';
import { active, bye, completed, handingOver, holding, say, type Goods } from '../../catalog/dialogueKit.ts';
import type { QuestPay } from '../../catalog/questPay.ts';

export const scrip = (count: number): QuestPay => ({ effect: { type: 'giveItem', itemId: 'meridian-scrip', count }, line: `${count} Scrip` });

export const paid = (pays: readonly QuestPay[], extra: readonly GameEffect[] = [], lines: readonly string[] = []): Pick<QuestDefinition, 'rewards' | 'rewardSummary'> => ({
  rewards: [...pays.map((pay) => pay.effect), ...extra],
  rewardSummary: [...pays.map((pay) => pay.line), ...lines],
});

export const flag = (name: string): GameEffect => ({ type: 'setFlag', flag: name });
export const note = (text: string): GameEffect => ({ type: 'notify', text });
export const give = (itemId: string, count = 1): GameEffect => ({ type: 'giveItem', itemId, count });
export const take = (itemId: string, count = 1): GameEffect => ({ type: 'takeItem', itemId, count });
export const trained = (skill: SkillId, amount: number): GameEffect => ({ type: 'grantExperience', skill, amount });

export const hasFlag = (name: string): Condition => ({ type: 'hasFlag', flag: name });
export const atLeast = (skill: SkillId, level: number): Condition => ({ type: 'skillLevel', skill, atLeast: level });
export const fighting = (level: number): Condition => ({ type: 'combatLevel', atLeast: level });
export const points = (count: number): Condition => ({ type: 'questPoints', atLeast: count });

export const talkTo = (npcId: string, label: string): QuestObjective => ({ type: 'talkTo', npcId, label });
export const use = (objectId: string, label: string, count = 1): QuestObjective => ({ type: 'interactWith', objectId, label, ...(count > 1 ? { count } : {}) });
export const handTo = (signal: string, npcId: string, label: string): QuestObjective => ({ type: 'signal', signal, npcId, label });
export const fetch = (itemId: string, count: number, label: string, from?: readonly string[]): QuestObjective => ({ type: 'obtainItem', itemId, count, label, ...(from ? { from } : {}) });
export const beat = (creatureId: string, count: number, label: string): QuestObjective => ({ type: 'defeat', creatureId, count, label });
export const reach = (districtId: string, areaId: string, label: string): QuestObjective => ({ type: 'enterArea', districtId, areaId, label });

export const step = (id: string, journal: string, objectives: readonly QuestObjective[], extra: Omit<QuestStepDefinition, 'id' | 'journal' | 'objectives'> = {}): QuestStepDefinition => ({ id, journal, objectives, ...extra });

const chained = (prefix: string, lines: readonly string[], last: DialogueNode): Record<string, DialogueNode> =>
  Object.fromEntries(lines.map((text, index) => [`${prefix}${index}`, index === lines.length - 1 ? { ...last, text } : say(text, `${prefix}${index + 1}`)]));

export interface Telling {
  readonly effects?: readonly GameEffect[];
}

export const tell = (npc: string, questId: string, stepId: string, lines: readonly string[], { effects }: Telling = {}): DialogueDefinition => {
  const nodes = chained('line', lines, say(''));
  return { id: npc, entries: [{ node: 'line0', conditions: [active(questId, stepId)] }], nodes: effects ? { ...nodes, line0: { ...nodes.line0!, effects } } : nodes };
};

export interface Answer {
  readonly say: string;
  readonly reply: string;
  readonly signal?: string;
  readonly effects?: readonly GameEffect[];
  readonly goods?: Goods;
}

const answering = (answers: readonly Answer[], question: string, prefix = 'reply'): { readonly options: DialogueOption[]; readonly nodes: Record<string, DialogueNode> } => ({
  options: answers.map((answer, index) => ({
    text: answer.say,
    next: `${prefix}${index}`,
    ...(answer.goods ? { conditions: holding(answer.goods) } : {}),
    effects: [...handingOver(answer.goods ?? []), ...(answer.effects ?? []), ...(answer.signal ? [{ type: 'emitSignal' as const, signal: answer.signal }] : [])],
  })),
  nodes: Object.fromEntries(answers.map((answer, index) => [`${prefix}${index}`, say(answer.reply, answer.signal ? null : question)])),
});

export function ask(npc: string, questId: string, stepId: string, lines: readonly string[], answers: readonly Answer[], leave = 'Let me think.'): DialogueDefinition {
  const question = `line${lines.length - 1}`;
  const { options, nodes } = answering(answers, question);
  return { id: npc, entries: [{ node: 'line0', conditions: [active(questId, stepId)] }], nodes: { ...chained('line', lines, { speaker: 'npc', text: '', options: [...options, { text: leave, next: null }] }), ...nodes } };
}

export interface Stage {
  readonly text: string;
  readonly right: string;
  readonly wrong: readonly (readonly [say: string, reply: string])[];
}

export function trial(npc: string, questId: string, stepId: string, stages: readonly Stage[], signal: string, ending: string): DialogueDefinition {
  const nodes: Record<string, DialogueNode> = { ending: say(ending) };
  stages.forEach(({ text, right, wrong }, index) => {
    const last = index === stages.length - 1;
    const correct: DialogueOption = { text: right, next: last ? 'ending' : `stage${index + 1}`, ...(last ? { effects: [{ type: 'emitSignal', signal }] } : {}) };
    const others = wrong.map(([line, reply], order): DialogueOption => {
      nodes[`wrong${index}-${order}`] = say(reply, `stage${index}`);
      return { text: line, next: `wrong${index}-${order}` };
    });
    const at = (index * 2 + 1) % (others.length + 1);
    nodes[`stage${index}`] = { speaker: 'npc', text, options: [...others.slice(0, at), correct, ...others.slice(at), { text: 'Let me think.', next: null }] };
  });
  return { id: npc, entries: [{ node: 'stage0', conditions: [active(questId, stepId)] }], nodes };
}

export interface Afterword {
  readonly text: string;
  readonly when: readonly Condition[];
  readonly options?: readonly DialogueOption[];
}

export const afterwards = (npc: string, words: readonly Afterword[]): DialogueDefinition => ({
  id: npc,
  entries: words.map(({ when }, index) => ({ node: `after${index}`, conditions: when })),
  nodes: Object.fromEntries(words.map(({ text, options = [] }, index) => [`after${index}`, { speaker: 'npc', text, options: [...options, bye] }])),
});

export const after = (npc: string, questId: string, text: string, options?: readonly DialogueOption[]): DialogueDefinition => afterwards(npc, [{ text, when: [completed(questId)], ...(options ? { options } : {}) }]);
