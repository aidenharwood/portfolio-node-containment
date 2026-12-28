import type { ChargeDefinition, TraceGrade } from '../../../src/psionics/charges.ts';
import type { NoticeDefinition } from '../../../src/psionics/notices.ts';

export const FIXTURE_CHARGES: readonly ChargeDefinition[] = [
  { id: 'test-citation', kind: 'citation', name: 'Test Citation', level: 1, summary: 'Hits a test creature harder.', damageScale: 1 },
  { id: 'test-fees', kind: 'fees', name: 'Test Fees', level: 4, summary: 'Bills a test creature twice.', damageScale: 0.5, feeScale: 2, everyTicks: 3 },
  { id: 'test-garnishment', kind: 'garnishment', name: 'Test Garnishment', level: 5, summary: 'Pays the tester.', damageScale: 0.5, healScale: 1 },
  { id: 'test-contempt', kind: 'contempt', name: 'Test Contempt', level: 6, summary: 'Puts a test creature off.', damageScale: 0.5, cutScale: 1, holdTicks: 10 },
];

export const FIXTURE_TRACE_GRADES: readonly TraceGrade[] = [
  { itemId: 'gel-sac', level: 1, force: 20, power: 0.5 },
  { itemId: 'alloy-plate', level: 8, force: 40, power: 1 },
];

export const FIXTURE_NOTICES: readonly NoticeDefinition[] = [
  { id: 'test-stay', kind: 'stay', name: 'Test Stay', level: 3, summary: 'Holds a test creature still.', cost: [{ itemId: 'gel-sac', count: 1 }], experience: 5, range: 5, holdTicks: 12, immuneTicks: 8 },
  { id: 'test-repossession', kind: 'repossession', name: 'Test Repossession', level: 4, summary: 'Fetches a test item.', cost: [{ itemId: 'gel-sac', count: 1 }], experience: 4, range: 5 },
  { id: 'test-downgrade', kind: 'downgrade', name: 'Test Downgrade', level: 5, summary: 'Softens a test creature.', cost: [{ itemId: 'gel-sac', count: 1 }], experience: 6, range: 5, holdTicks: 20, defenceCut: 0.5 },
  { id: 'test-address', kind: 'address', name: 'Test Address', level: 6, summary: 'Takes a tester home.', cost: [{ itemId: 'gel-sac', count: 2 }], experience: 14, castTicks: 6, slotLevels: [6, 20] },
  { id: 'test-rush', kind: 'rush', name: 'Test Rush', level: 9, summary: 'Refines in the hand.', cost: [{ itemId: 'gel-sac', count: 1 }], experience: 30, castTicks: 5, station: 'refinery', batch: 3 },
  { id: 'test-unlisting', kind: 'unlisted', name: 'Test Unlisting', level: 10, summary: 'Hides a tester.', cost: [{ itemId: 'gel-sac', count: 1 }], experience: 20, castTicks: 4, holdTicks: 40 },
  {
    id: 'test-amendment', kind: 'amendment', name: 'Amended Test', level: 11, summary: 'Staples a clause to a test item.', cost: [{ itemId: 'gel-sac', count: 1 }], experience: 40, castTicks: 5,
    clauses: { implant: { kind: 'reply', name: 'Test Reply', share: 0.5 }, utility: { kind: 'copy', name: 'Test Copy', chance: 1 } },
  },
  { id: 'test-liability', kind: 'liability', name: 'Test Liability', level: 12, summary: 'Names the neighbours.', cost: [{ itemId: 'gel-sac', count: 1 }], experience: 20, range: 5, holdTicks: 60, radius: 3, share: 0.5, parties: 3 },
  { id: 'test-final', kind: 'final', name: 'Test Final', level: 13, summary: 'Ends a test.', cost: [{ itemId: 'gel-sac', count: 1 }], experience: 20, range: 5, threshold: 0.25, hitScale: 3 },
];
