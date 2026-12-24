import type { ObjectInteraction } from '../world/entities.ts';
import type { GameContent } from './gameContent.ts';

const onlyTalks = ({ gather, effects }: ObjectInteraction): boolean => !gather && effects.every(({ type }) => type === 'notify');

const waitsOnStory = ({ conditions = [] }: ObjectInteraction): boolean =>
  conditions.some(({ type }) => type === 'questActive' || type === 'questCompleted' || type === 'questNotStarted' || type === 'hasFlag' || type === 'lacksFlag');

const objectsInQuests = (content: GameContent): Set<string> =>
  new Set(
    [...content.quests.values()]
      .flatMap(({ steps }) => steps.flatMap(({ objectives }) => objectives))
      .flatMap((objective) => (objective.type === 'interactWith' ? [objective.objectId] : objective.type === 'signal' ? (objective.searchObjects ?? []) : [])),
  );

export function findInteractionIssues(content: GameContent): string[] {
  const storied = objectsInQuests(content);
  return [...content.worldObjects.values()]
    .filter((object) => !object.door && !storied.has(object.countsAs ?? object.id) && !object.interactions.some(waitsOnStory))
    .flatMap(({ id, interactions }) => interactions.filter(onlyTalks).map(({ verb }) => `object ${id}: "${verb}" only shows a line of text, so nobody should be able to click it`));
}
