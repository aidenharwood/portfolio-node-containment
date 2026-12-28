import type { ChargeDefinition, TraceGrade } from '../../psionics/charges.ts';
import { MATERIAL_LADDER } from './items.ts';

export const PSIONIC_CHARGES: readonly ChargeDefinition[] = [
  {
    id: 'citation',
    kind: 'citation',
    name: 'Citation',
    level: 1,
    summary: 'Every attack carries a formal complaint. It hits harder, and that is all it does.',
    damageScale: 1,
  },
  {
    id: 'late-fees',
    kind: 'fees',
    name: 'Late Fees',
    level: 25,
    summary: 'Every hit is billed again afterwards, in instalments. The interest is unreasonable.',
    damageScale: 0.72,
    feeScale: 0.7,
    everyTicks: 4,
  },
  {
    id: 'garnishment',
    kind: 'garnishment',
    name: 'Garnishment',
    level: 40,
    summary: 'Part of whatever the creature loses is paid straight to you.',
    damageScale: 0.76,
    healScale: 0.45,
  },
  {
    id: 'contempt',
    kind: 'contempt',
    name: 'Contempt',
    level: 60,
    summary: 'Holds the creature in contempt. It cannot concentrate, and it misses everybody more.',
    damageScale: 0.84,
    cutScale: 1.2,
    holdTicks: 30,
  },
];

const STRENGTHS: readonly Pick<TraceGrade, 'force' | 'power'>[] = [
  { force: 10, power: 0.1 },
  { force: 22, power: 0.15 },
  { force: 38, power: 0.2 },
  { force: 57, power: 0.25 },
  { force: 77, power: 0.3 },
  { force: 100, power: 0.35 },
];

export const TRACE_GRADES: readonly TraceGrade[] = STRENGTHS.map((strength, index) => {
  const { trace, level } = MATERIAL_LADDER[index]!;
  return { itemId: trace, level, ...strength };
});
