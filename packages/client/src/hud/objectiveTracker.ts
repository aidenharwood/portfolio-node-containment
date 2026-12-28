import { fieldNote } from './fieldNote.ts';
import { combatLevel, countItem, experienceForLevel, GAME_CONTENT, SKILL_INFO, type QuestObjective, levelForExperience, salvageSourceOf, objectiveDistricts, storyLead, trackedQuest, type ActiveQuest, type SelfState, type WorldObjectId } from '@containment/shared';
import { lineIcon } from './skillIcons.ts';
import type { GuidanceTracking } from '../state/guidanceTracking.ts';
import { h, replaceChildren } from '../ui/dom.ts';

interface RouteStatus {
  readonly via: string | null;
  readonly exhausted: boolean;
  readonly unreachable: boolean;
}

const showsExperience = (objective: QuestObjective, progress: number, goal: number): boolean =>
  objective.type === 'reach' && objective.measure in SKILL_INFO && progress < goal;

const placeOf = ({ objectives }: ActiveQuest): string => {
  const [first] = objectiveDistricts(objectives, GAME_CONTENT);
  return (first && GAME_CONTENT.districts.get(first)?.name) ?? '';
};

export class ObjectiveTracker {
  readonly element = h('aside', { className: 'hud-objectives' });
  private collapsed = false;
  private openHint: string | null = null;
  private self: SelfState | null = null;
  private route: RouteStatus = { via: null, exhausted: false, unreachable: false };
  private readonly tracking: GuidanceTracking;

  constructor(tracking: GuidanceTracking) {
    this.tracking = tracking;
    tracking.onChange(() => this.render());
  }

  update(self: SelfState): void {
    this.self = self;
    this.render();
  }

  setRoute(via: string | null, exhausted: boolean, unreachable: boolean): void {
    const route = this.route;
    if (route.via === via && route.exhausted === exhausted && route.unreachable === unreachable) return;
    this.route = { via, exhausted, unreachable };
    this.render();
  }

  private render(): void {
    const self = this.self;
    const resourceId = this.tracking.resourceId;
    const block = !self ? null : resourceId ? this.resourceBlock(self, resourceId) : this.questBlock(self);
    if (!block) {
      replaceChildren(this.element);
      return;
    }
    const toggle = h('button', { className: 'objectives-toggle', type: 'button', ariaExpanded: String(!this.collapsed), onclick: () => {
      this.collapsed = !this.collapsed;
      this.render();
    } },
      lineIcon(['M12 2l10 10-10 10L2 12z', 'M12 8l4 4-4 4-4-4z'], 'objective-icon'),
      'Objectives',
      lineIcon([this.collapsed ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6'], 'objective-caret'),
    );
    replaceChildren(this.element, toggle, !this.collapsed && h('div', { className: 'objectives-list' }, block));
  }

  private questBlock(self: SelfState): HTMLElement | null {
    const tracked = trackedQuest(self.quests, GAME_CONTENT.quests, this.tracking.questId, GAME_CONTENT.npcs);
    if (!tracked) return h('p', { className: 'objective-idle' }, 'Nobody is waiting on you. Gold marks show who could use a favour, and the Journal lists every quest you can start.');
    const { quest, step, objectives } = tracked;
    const lead = quest.category === 'side' ? storyLead(self.quests, GAME_CONTENT.quests, GAME_CONTENT.npcs) : undefined;
    const hintId = quest.id + '/' + step.id;
    const optionalHint = quest.category === 'side' && step.fieldNote;
    const yours = combatLevel(self.skills);
    const underLevel = quest.recommendedLevel !== undefined && yours < quest.recommendedLevel;
    return h('div', { className: `objective-quest category-${quest.category}` },
      h('p', { className: 'objective-quest-name' }, quest.name),
      underLevel && h('p', { className: 'objective-level' }, `Recommended combat level ${quest.recommendedLevel} · yours ${yours}`),
      step.either && h('p', { className: 'objective-either' }, 'Either of these:'),
      h('ul', {},
        ...objectives.map(({ objective, progress, goal, done }) =>
          h('li', { className: done ? 'done' : '' },
            h('span', { className: 'objective-check' }, done ? '✓' : '◇'),
            h('span', { className: 'objective-label' }, objective.label),
            goal > 1 && h('span', { className: `objective-count${showsExperience(objective, progress, goal) ? ' objective-experience' : ''}` }, ` ${this.countOf(self, objective, progress, goal)}`),
          ),
        ),
      ),
      !optionalHint && step.fieldNote && fieldNote(step.fieldNote),
      !self.quests[quest.id] && placeOf(tracked) && h('p', { className: 'objective-lead' }, `In ${placeOf(tracked)}`),
      this.route.via && h('p', { className: 'objective-via' }, `Next: ${this.route.via}`),
      optionalHint && h('details', {
        className: 'objective-hint', open: this.openHint === hintId,
        ontoggle: event => {
          const details = event.currentTarget as HTMLDetailsElement;
          if (details.isConnected) this.openHint = details.open ? hintId : null;
        },
      }, h('summary', {}, 'Hint'), fieldNote(optionalHint)),
      lead && lead.quest.id !== quest.id && h('p', { className: 'objective-lead' }, `Story: ${lead.quest.name}. ${lead.step.journal} (${placeOf(lead)})`),
    );
  }

  private countOf(self: SelfState, objective: QuestObjective, progress: number, goal: number): string {
    if (!showsExperience(objective, progress, goal) || objective.type !== 'reach') return `${progress}/${goal}`;
    return `${experienceForLevel(goal).toLocaleString('en-GB')} XP`;
  }

  private resourceBlock(self: SelfState, resourceId: WorldObjectId): HTMLElement | null {
    const definition = GAME_CONTENT.worldObjects.get(resourceId);
    const source = definition && salvageSourceOf(definition);
    if (!definition || !source) return null;
    const locked = levelForExperience(self.skills.salvage) < source.level;
    const item = GAME_CONTENT.items.get(source.itemId);
    const { via, exhausted, unreachable } = this.route;
    const status = unreachable ? 'No known route' : exhausted ? 'All nearby nodes respawning' : via ? `Next: ${via}` : null;
    return h('div', { className: 'objective-quest objective-resource' },
      h('p', { className: 'objective-quest-name' },
        definition.name,
        h('span', { className: `objective-resource-level${locked ? ' objective-locked' : ''}` }, ` Lv ${source.level}`),
        h('button', { className: 'objectives-untrack', type: 'button', ariaLabel: 'Stop tracking', onclick: () => this.tracking.untrack() }, '×'),
      ),
      h('ul', {},
        h('li', {},
          h('span', { className: 'objective-check' }, '◇'),
          h('span', { className: 'objective-label' }, item?.name ?? source.itemId),
          h('span', { className: 'objective-count' }, ` ×${countItem(self.inventory, source.itemId)}`),
        ),
      ),
      status && h('p', { className: 'objective-via' }, status),
    );
  }
}
