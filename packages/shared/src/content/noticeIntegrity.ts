import { SKILL_LEVEL_CAP } from '../character/skills.ts';
import { amend, amendedItemId } from '../psionics/amendments.ts';
import { isWrittenNotice, type AmendmentNotice } from '../psionics/notices.ts';
import type { GameContent } from './gameContent.ts';

const isShare = (value: number): boolean => value > 0 && value <= 1;

function findAmendmentIssues(content: GameContent, notice: AmendmentNotice): string[] {
  const clauses = Object.entries(notice.clauses);
  const base = [...content.items.values()].filter((item) => !item.amends);
  return [
    ...(clauses.length === 0 ? ['has no clause to add'] : []),
    ...clauses.flatMap(([slot, clause]) => [
      ...(isShare(clause.kind === 'reply' ? clause.share : clause.chance) ? [] : [`the ${slot} clause must be above 0 and at most 1`]),
      ...(base.some((item) => item.equipment?.slot === slot) ? [] : [`nothing is worn in the ${slot} slot`]),
    ]),
    ...base.filter((item) => amend(notice, item) && item.maxStack > 1).map((item) => `"${item.id}" stacks, so one of it cannot be amended`),
    ...base.filter((item) => amend(notice, item) && !content.items.has(amendedItemId(item.id))).map((item) => `"${item.id}" has no amended version`),
  ];
}

export function findNoticeIssues(content: GameContent): string[] {
  const issues: string[] = [];
  const kinds = new Set<string>();
  for (const notice of content.notices.values()) {
    const report = (problem: string) => issues.push(`notice ${notice.id}: ${problem}`);
    if (kinds.has(notice.kind)) report(`there is already a "${notice.kind}" notice`);
    kinds.add(notice.kind);
    if (!Number.isInteger(notice.level) || notice.level < 1 || notice.level > SKILL_LEVEL_CAP) report(`level ${notice.level} is outside 1-${SKILL_LEVEL_CAP}`);
    if (notice.cost.length === 0) report('a notice must cost something');
    for (const { itemId, count } of notice.cost) {
      if (!content.items.has(itemId)) report(`unknown item "${itemId}"`);
      if (count < 1) report(`must cost at least one "${itemId}"`);
    }
    if (notice.kind === 'stay' && (notice.range < 1 || notice.holdTicks < 1)) report('a stay needs a range and a length');
    if (notice.kind === 'downgrade' && (notice.range < 1 || notice.holdTicks < 1 || !isShare(notice.defenceCut))) report('a downgrade needs a range, a length and a cut');
    if (notice.kind === 'liability' && (notice.range < 1 || notice.holdTicks < 1 || notice.radius < 1 || notice.parties < 1 || !isShare(notice.share))) report('a liability needs a range, a length, a radius, parties and a share');
    if (notice.kind === 'final' && (notice.range < 1 || notice.hitScale <= 0 || !isShare(notice.threshold))) report('a final notice needs a range, a threshold and a hit');
    if (notice.kind === 'repossession' && notice.range < 1) report('a repossession needs a range');
    if (notice.kind === 'unlisted' && notice.holdTicks < 1) report('must hide somebody for at least a tick');
    if (notice.kind === 'amendment') findAmendmentIssues(content, notice).forEach(report);
    if (isWrittenNotice(notice) && notice.castTicks < 1) report('must take at least a tick to write');
    if (notice.kind === 'address' && notice.slotLevels[0] !== notice.level) report('its first address must open at its own level');
    if (notice.kind === 'address' && notice.slotLevels.some((level, index, levels) => level > SKILL_LEVEL_CAP || (index > 0 && level <= levels[index - 1]!))) report('addresses must open at rising levels');
    if (notice.kind === 'rush' && (notice.batch < 1 || ![...content.recipes.values()].some((recipe) => recipe.station === notice.station))) report(`nothing is made at the ${notice.station}`);
  }
  return issues;
}
