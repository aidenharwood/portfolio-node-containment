const BATCH_STEPS = 10_000;
const WARM_UP_BATCHES = 5;
const TIMED_RUNS = 3;
const TIMED_STEPS = 20_000;
const SORTED_NUMBERS = 4096;
const SORT_MS = 3;
const SORT_LIMIT = 400;
const QUICK_STEP_NS = 40;
const SLOW_SHARE = 0.6;
const NS_PER_MS = 1e6;

export interface ScriptPace {
  readonly stepNs: number;
  readonly sortNs: () => number;
}

const turned = (value: number): number => (value << 5) | (value >>> 27);
const mixed = (value: number, by: number): number => turned(value ^ by) + by;
const folded = (value: number): number => mixed(value, value >>> 3) | 0;
const step = (value: number, by: number): number => folded(mixed(value, by));

function walked(from: number, steps: number): number {
  let value = from;
  for (let index = 0; index < steps; index++) value = step(value, index);
  return value;
}

export function timeSteps(clock: () => number): number {
  let value = walked(1, BATCH_STEPS);
  for (let batch = 1; batch < WARM_UP_BATCHES; batch++) value = walked(value, BATCH_STEPS);
  let quickest = Infinity;
  for (let run = 0; run < TIMED_RUNS; run++) {
    const from = clock();
    value = walked(value, TIMED_STEPS);
    quickest = Math.min(quickest, clock() - from);
  }
  return Number.isInteger(value) ? (quickest * NS_PER_MS) / TIMED_STEPS : 0;
}

export function timeSort(clock: () => number): number {
  const shuffled = Float64Array.from({ length: SORTED_NUMBERS }, (_, index) => (index * 7919) % SORTED_NUMBERS);
  const numbers = new Float64Array(SORTED_NUMBERS);
  const from = clock();
  let sorts = 0;
  let elapsed = 0;
  while (elapsed < SORT_MS && sorts < SORT_LIMIT) {
    numbers.set(shuffled);
    numbers.sort();
    sorts++;
    elapsed = clock() - from;
  }
  return (elapsed * NS_PER_MS) / (sorts * SORTED_NUMBERS);
}

export const isInterpretedPace = ({ stepNs, sortNs }: ScriptPace): boolean => stepNs > QUICK_STEP_NS && stepNs > sortNs() * SLOW_SHARE;

const now = (): number => performance.now();

export const runsInterpreted = (): boolean => typeof WebAssembly === 'undefined' || isInterpretedPace({ stepNs: timeSteps(now), sortNs: () => timeSort(now) });
