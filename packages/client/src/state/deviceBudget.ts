import { runsInterpreted } from './scriptPace.ts';

export interface DeviceTraits {
  readonly userAgent: string;
  readonly maxTouchPoints: number;
  readonly coarsePointer: boolean;
  readonly finePointer: boolean;
  readonly deviceMemory: number | undefined;
  readonly interpreted: boolean;
}

const LOW_MEMORY_GB = 4;
const MOBILE_AGENT = /iPhone|iPad|iPod|Android|Mobile/i;
const MAX_WORKERS = 3;
const CONSTRAINED_WORKERS = 2;

export const hasLittleMemory = ({ deviceMemory }: DeviceTraits): boolean => deviceMemory !== undefined && deviceMemory <= LOW_MEMORY_GB;

export function isConstrainedDevice(traits: DeviceTraits): boolean {
  if (traits.interpreted || hasLittleMemory(traits)) return true;
  if (MOBILE_AGENT.test(traits.userAgent)) return true;
  if (/Macintosh/.test(traits.userAgent) && traits.maxTouchPoints > 1) return true;
  return traits.coarsePointer && !traits.finePointer;
}

export function workerCountFor(cores: number, constrained: boolean): number {
  const available = Math.max(1, Math.min(MAX_WORKERS, (cores || 4) - 1));
  return constrained ? Math.min(available, CONSTRAINED_WORKERS) : available;
}

function readTraits(): DeviceTraits | null {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return null;
  const matches = (query: string): boolean => typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  const memory = (navigator as Navigator & { readonly deviceMemory?: number }).deviceMemory;
  return {
    userAgent: navigator.userAgent ?? '',
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    coarsePointer: matches('(pointer: coarse)'),
    finePointer: matches('(any-pointer: fine)'),
    deviceMemory: typeof memory === 'number' ? memory : undefined,
    interpreted: runsInterpreted(),
  };
}

export const prefersStillness = (): boolean => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface DeviceVerdict {
  readonly constrained: boolean;
  readonly shortOnMemory: boolean;
  readonly interpreted: boolean;
}

let verdict: DeviceVerdict | undefined;

function judged(): DeviceVerdict {
  if (!verdict) {
    const traits = readTraits();
    verdict = { constrained: traits !== null && isConstrainedDevice(traits), shortOnMemory: traits !== null && hasLittleMemory(traits), interpreted: traits?.interpreted ?? false };
  }
  return verdict;
}

export const isConstrained = (): boolean => judged().constrained;

export const isShortOnMemory = (): boolean => judged().shortOnMemory;

export const isInterpreted = (): boolean => judged().interpreted;

export const restWhenInterpreted = (ms: number): number => (isInterpreted() ? ms : 0);
