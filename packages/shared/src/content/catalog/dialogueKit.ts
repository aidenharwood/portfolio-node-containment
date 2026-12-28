import type { DialogueDefinition, DialogueNode, DialogueOption } from '../../dialogue/dialogue.ts';
import type { Condition } from '../../rules/conditions.ts';
import type { GameEffect } from '../../rules/effects.ts';

export const active = (questId: string, stepId?: string): Condition => ({ type: 'questActive', questId, ...(stepId ? { stepId } : {}) });
export const completed = (questId: string): Condition => ({ type: 'questCompleted', questId });

export const say = (text: string, next: string | null = null): DialogueNode => ({ speaker: 'npc', text, next });
export const bye: DialogueOption = { text: 'Goodbye.', next: null };
export const shop = (shopId: string): DialogueOption => ({ text: 'Show me what you have.', effects: [{ type: 'openShop', shopId }], next: null });

export type Goods = readonly (readonly [itemId: string, count: number])[];

export const holding = (goods: Goods): Condition[] => goods.map(([itemId, count]): Condition => ({ type: 'hasItem', itemId, count }));
export const handingOver = (goods: Goods): GameEffect[] => goods.map(([itemId, count]): GameEffect => ({ type: 'takeItem', itemId, count }));

interface Hand {
  readonly stepId: string;
  readonly text: string;
  readonly option: string;
  readonly goods: Goods;
  readonly signal: string;
  readonly thanks: string;
}

export interface QuestTalk {
  readonly npc: string;
  readonly questId: string;
  readonly offer?: { readonly text: string; readonly accept: string; readonly requires?: readonly string[]; readonly conditions?: readonly Condition[]; readonly notReady?: string; readonly gives?: readonly GameEffect[]; readonly reply?: string };
  readonly waiting: string;
  readonly hand?: Hand;
  readonly report?: { readonly stepId: string; readonly text: string };
  readonly notes?: readonly { readonly stepId: string; readonly text: string }[];
  readonly done: string;
  readonly chat?: string;
  readonly chatOptions?: readonly DialogueOption[];
}

export function questTalk(talk: QuestTalk, defaultRequires: readonly string[] = []): DialogueDefinition {
  const extra = talk.chatOptions ?? [];
  const nodes: Record<string, DialogueNode> = {
    waiting: say(talk.waiting),
    done: { speaker: 'npc', text: talk.done, options: [...extra, bye] },
    ...(talk.chat ? { chat: { speaker: 'npc' as const, text: talk.chat, options: [...extra, bye] } } : {}),
  };
  const entries: { node: string; conditions?: readonly Condition[] }[] = [];
  if (talk.report) {
    nodes.report = say(talk.report.text);
    entries.push({ node: 'report', conditions: [active(talk.questId, talk.report.stepId)] });
  }
  if (talk.hand) {
    const hand = talk.hand;
    nodes.hand = {
      speaker: 'npc',
      text: hand.text,
      options: [
        {
          text: hand.option,
          conditions: holding(hand.goods),
          effects: [...handingOver(hand.goods), { type: 'emitSignal', signal: hand.signal }],
          next: 'thanks',
        },
        { text: 'Not yet.', next: null },
      ],
    };
    nodes.thanks = say(hand.thanks);
    entries.push({ node: 'hand', conditions: [active(talk.questId, hand.stepId)] });
  }
  if (talk.offer) {
    nodes.offer = { speaker: 'npc', text: talk.offer.text, options: [{ text: talk.offer.accept, effects: [...(talk.offer.gives ?? []), { type: 'startQuest', questId: talk.questId }], next: talk.offer.reply ? 'accepted' : null }, { text: 'Not now.', next: null }] };
    if (talk.offer.reply) nodes.accepted = say(talk.offer.reply);
    const ready: Condition[] = [...(talk.offer.requires ?? defaultRequires).map(completed), { type: 'questNotStarted', questId: talk.questId }];
    entries.push({ node: 'offer', conditions: [...ready, ...(talk.offer.conditions ?? [])] });
    if (talk.offer.notReady && talk.offer.conditions) {
      nodes['not-ready'] = say(talk.offer.notReady);
      entries.push({ node: 'not-ready', conditions: ready });
    }
  }
  for (const note of talk.notes ?? []) {
    nodes[`note-${note.stepId}`] = say(note.text);
    entries.push({ node: `note-${note.stepId}`, conditions: [active(talk.questId, note.stepId)] });
  }
  if (talk.waiting) entries.push({ node: 'waiting', conditions: [active(talk.questId)] });
  entries.push({ node: 'done', conditions: [completed(talk.questId)] });
  if (talk.chat) entries.push({ node: 'chat' });
  return { id: talk.npc, entries, nodes };
}

type Entry = DialogueDefinition['entries'][number];

const offeredQuest = (node: DialogueNode | undefined): string | undefined =>
  (node?.options ?? []).flatMap((option) => option.effects ?? []).find((effect) => effect.type === 'startQuest')?.questId;

const activeQuest = (entry: Entry): string | undefined => (entry.conditions ?? []).find((condition) => condition.type === 'questActive')?.questId;

const isStepEntry = (entry: Entry): boolean => {
  const conditions = entry.conditions ?? [];
  return conditions.some((condition) => condition.type === 'questActive') && (conditions.length > 1 || conditions.some((condition) => condition.type === 'questActive' && condition.stepId !== undefined));
};

const rank = (entry: Entry, node: DialogueNode | undefined): number => {
  const types = (entry.conditions ?? []).map((condition) => condition.type);
  if (isStepEntry(entry)) return 0;
  if (offeredQuest(node)) return 1;
  if (types.includes('questActive')) return 2;
  if (types.includes('questNotStarted')) return 3;
  if (types.length > 0) return 4;
  return 5;
};

interface Topic {
  readonly questId: string;
  readonly entry: Entry;
}

function endOf(nodes: Readonly<Record<string, DialogueNode>>, start: string): string {
  const seen = new Set<string>();
  let at = start;
  for (;;) {
    const node = nodes[at];
    if (!node || (node.options?.length ?? 0) > 0 || !node.next || seen.has(at)) return at;
    seen.add(at);
    at = node.next;
  }
}

function withTopics(nodes: Record<string, DialogueNode>, topics: readonly Topic[], questName: (questId: string) => string): void {
  const extra = new Map<string, DialogueOption[]>();
  for (const topic of topics) {
    const end = endOf(nodes, topic.entry.node);
    const options = extra.get(end) ?? [];
    for (const other of topics) {
      if (other.questId === topic.questId) continue;
      if (options.some((option) => option.next === other.entry.node && JSON.stringify(option.conditions) === JSON.stringify(other.entry.conditions ?? []))) continue;
      options.push({ text: `About ${questName(other.questId)}...`, conditions: other.entry.conditions ?? [], next: other.entry.node });
    }
    extra.set(end, options);
  }
  for (const [name, options] of extra) {
    const node = nodes[name];
    if (!node || options.length === 0) continue;
    const own = node.options ?? [];
    const leaves = own.filter((option) => option.next === null && !option.effects);
    nodes[name] = own.length > 0 ? { ...node, options: [...own.filter((option) => !leaves.includes(option)), ...options, ...leaves] } : { ...node, next: null, options: [...options, bye] };
  }
}

export function combineDialogues(dialogues: readonly DialogueDefinition[], questName: (questId: string) => string = (questId) => questId): DialogueDefinition[] {
  const byId = new Map<string, DialogueDefinition[]>();
  for (const dialogue of dialogues) byId.set(dialogue.id, [...(byId.get(dialogue.id) ?? []), dialogue]);
  return [...byId.entries()].map(([id, group]) => {
    if (group.length === 1) return group[0] as DialogueDefinition;
    const nodes: Record<string, DialogueNode> = {};
    const ranked: { readonly entry: Entry; readonly rank: number; readonly order: number }[] = [];
    const topics: Topic[] = [];
    const lastFallback = group.findLastIndex((dialogue) => dialogue.entries.some((entry) => rank(entry, dialogue.nodes[entry.node]) === 5));
    group.forEach((dialogue, index) => {
      const rename = (node: string | null | undefined): string | null | undefined => (node === null || node === undefined ? node : `q${index}-${node}`);
      for (const [name, node] of Object.entries(dialogue.nodes)) {
        nodes[`q${index}-${name}`] = {
          ...node,
          ...(node.next !== undefined ? { next: rename(node.next) ?? null } : {}),
          ...(node.options ? { options: node.options.map((option) => ({ ...option, next: rename(option.next) ?? null })) } : {}),
        };
      }
      for (const entry of dialogue.entries) {
        const entryRank = rank(entry, dialogue.nodes[entry.node]);
        if (entryRank === 5 && index < lastFallback) continue;
        const renamed = { ...entry, node: `q${index}-${entry.node}` };
        ranked.push({ entry: renamed, rank: entryRank, order: entryRank === 4 ? -index : index });
        const questId = entryRank === 0 ? activeQuest(entry) : entryRank === 1 ? offeredQuest(dialogue.nodes[entry.node]) : undefined;
        if (questId) topics.push({ questId, entry: renamed });
      }
    });
    ranked.sort((a, b) => a.rank - b.rank || a.order - b.order);
    withTopics(nodes, topics, questName);
    return { id, entries: ranked.map((item) => item.entry), nodes };
  });
}
