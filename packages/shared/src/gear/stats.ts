export const STAT_IDS = ['armor', 'deflection', 'cognitiveWard', 'power', 'accuracy', 'focus'] as const;

export type StatId = (typeof STAT_IDS)[number];

export type StatBlock = Readonly<Partial<Record<StatId, number>>>;

export const STAT_INFO: Readonly<Record<StatId, { name: string; summary: string }>> = {
  armor: { name: 'Armor', summary: 'Turns aside melee strikes, claws and teeth.' },
  deflection: { name: 'Deflection', summary: 'Turns aside ranged fire, shrapnel and spat things.' },
  cognitiveWard: { name: 'Cognitive Ward', summary: 'Shields the mind from psionic attack and cognitohazards.' },
  power: { name: 'Power', summary: 'Raw force delivered by your equipped armament.' },
  accuracy: { name: 'Accuracy', summary: 'How reliably your shots land.' },
  focus: { name: 'Focus', summary: 'How reliably your psionic attacks land. The charge decides how hard.' },
};

export function sumStats(blocks: readonly StatBlock[]): Readonly<Record<StatId, number>> {
  const totals = Object.fromEntries(STAT_IDS.map((id) => [id, 0])) as Record<StatId, number>;
  for (const block of blocks) {
    for (const id of STAT_IDS) totals[id] += block[id] ?? 0;
  }
  return totals;
}
