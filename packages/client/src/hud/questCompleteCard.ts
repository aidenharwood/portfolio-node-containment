import { GAME_CONTENT, QUEST_TIER_INFO, questPointsAvailable, questPointsEarned, questPointsOf, type CharacterId, type QuestDefinition, type QuestLog, type SelfState } from '@containment/shared';
import { h, replaceChildren } from '../ui/dom.ts';

const SHOWN_FOR_MS = 14_000;

export const justFinished = (before: QuestLog, after: QuestLog, quests: ReadonlyMap<string, QuestDefinition> = GAME_CONTENT.quests): QuestDefinition[] =>
  Object.values(after).flatMap(({ questId, status }) => {
    const quest = quests.get(questId);
    return quest && status === 'completed' && before[questId]?.status === 'active' ? [quest] : [];
  });

const pointsLine = (quest: QuestDefinition, log: QuestLog): string | null => {
  const gained = questPointsOf(quest);
  if (gained === 0) return null;
  return `+${gained} quest ${gained === 1 ? 'point' : 'points'} · ${questPointsEarned(log, GAME_CONTENT.quests)} of ${questPointsAvailable(GAME_CONTENT.quests.values())}`;
};

export class QuestCompleteCard {
  readonly element = h('section', { className: 'quest-complete panel', hidden: true, role: 'status', ariaLabel: 'Quest complete' });
  private known: { readonly characterId: CharacterId; readonly quests: QuestLog } | null = null;
  private readonly waiting: QuestDefinition[] = [];
  private timer = 0;

  update(self: SelfState): void {
    const { characterId, quests } = self;
    const before = this.known?.characterId === characterId ? this.known.quests : null;
    this.known = { characterId, quests };
    if (!before || before === quests) return;
    this.waiting.push(...justFinished(before, quests));
    if (this.element.hidden) this.next();
  }

  dismiss(): boolean {
    if (this.element.hidden) return false;
    this.next();
    return true;
  }

  dispose(): void {
    clearTimeout(this.timer);
  }

  private next(): void {
    clearTimeout(this.timer);
    const quest = this.waiting.shift();
    this.element.hidden = quest === undefined;
    if (!quest || !this.known) return;
    const points = pointsLine(quest, this.known.quests);
    replaceChildren(this.element,
      h('p', { className: 'quest-complete-kicker' }, quest.tier ? `${QUEST_TIER_INFO[quest.tier].name} quest complete` : 'Released'),
      h('h2', {}, quest.name),
      points && h('p', { className: 'quest-complete-points' }, points),
      h('ul', { className: 'quest-complete-rewards' }, ...quest.rewardSummary.map((line) => h('li', {}, line))),
      ...(quest.unlocks?.length ? [h('p', { className: 'quest-section-label' }, 'Now open to you'), h('ul', { className: 'quest-complete-unlocks' }, ...quest.unlocks.map((line) => h('li', {}, line)))] : []),
      h('button', { className: 'button', type: 'button', onclick: () => this.next() }, 'Carry on'),
    );
    this.timer = window.setTimeout(() => this.next(), SHOWN_FOR_MS);
  }
}
