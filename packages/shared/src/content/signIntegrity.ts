import { storeyIndexOf } from '../world/storeys.ts';
import type { GameContent } from './gameContent.ts';

export function findSignIssues(content: Pick<GameContent, 'levels'>): string[] {
  const issues: string[] = [];
  const hung = new Map<string, string>();
  for (const level of content.levels.values()) {
    for (const { id, districtId, sign } of level.areas) {
      if (!sign) continue;
      const where = `area ${districtId}/${id}`;
      if (level.definition.depth !== 0 || storeyIndexOf(level) !== 0) issues.push(`${where}: "${sign}" hangs off the street; give a building its sign on the ground floor`);
      const other = hung.get(sign);
      if (other) issues.push(`${where}: "${sign}" already hangs on ${other}; every building has a sign of its own`);
      hung.set(sign, where);
    }
  }
  return issues;
}
