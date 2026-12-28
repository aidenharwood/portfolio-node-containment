import { SKILL_LEVEL_CAP } from '../character/skills.ts';
import { WEAPON_KIND_INFO } from '../combat/weapons.ts';
import type { ChargeDefinition } from '../psionics/charges.ts';
import type { GameContent } from './gameContent.ts';

const isLevel = (level: number): boolean => Number.isInteger(level) && level >= 1 && level <= SKILL_LEVEL_CAP;

function effectIssues(charge: ChargeDefinition): string[] {
  switch (charge.kind) {
    case 'citation':
      return [];
    case 'fees':
      return charge.feeScale > 0 && charge.everyTicks >= 1 ? [] : ['fees need a scale and a number of ticks between them'];
    case 'garnishment':
      return charge.healScale > 0 ? [] : ['a garnishment needs a scale'];
    case 'contempt':
      return charge.cutScale > 0 && charge.holdTicks >= 1 ? [] : ['contempt needs a scale and a length'];
  }
}

export function findChargeIssues(content: GameContent): string[] {
  const issues: string[] = [];
  const kinds = new Set<string>();
  for (const charge of content.charges.values()) {
    const report = (problem: string) => issues.push(`charge ${charge.id}: ${problem}`);
    if (kinds.has(charge.kind)) report(`there is already a "${charge.kind}" charge`);
    kinds.add(charge.kind);
    if (!isLevel(charge.level)) report(`level ${charge.level} is outside 1-${SKILL_LEVEL_CAP}`);
    if (charge.damageScale <= 0) report('a charge must add some damage');
    effectIssues(charge).forEach(report);
  }
  content.traceGrades.forEach((grade, index, grades) => {
    const report = (problem: string) => issues.push(`trace ${grade.itemId}: ${problem}`);
    const weaker = grades[index - 1];
    if (!content.items.has(grade.itemId)) report('unknown item');
    if (!isLevel(grade.level)) report(`level ${grade.level} is outside 1-${SKILL_LEVEL_CAP}`);
    if (grade.power <= 0 || grade.force <= 0) report('must have some force and power');
    if (weaker && (grade.level <= weaker.level || grade.power <= weaker.power || grade.force <= weaker.force)) report('must need a higher level and hit harder than the grade below it');
  });
  for (const { id, equipment } of content.items.values()) {
    const weapon = equipment?.weapon;
    if (!weapon) continue;
    const psionic = WEAPON_KIND_INFO[weapon.kind].style === 'psionic';
    if (psionic && !(weapon.charge && weapon.charge.force > 0)) issues.push(`item ${id}: a psionic weapon needs a built-in charge with some force`);
    if (!psionic && weapon.charge) issues.push(`item ${id}: only a psionic weapon has a built-in charge`);
  }
  if (content.charges.size > 0 && content.traceGrades.length === 0) issues.push('charges: there is no trace to write them in');
  return issues;
}
