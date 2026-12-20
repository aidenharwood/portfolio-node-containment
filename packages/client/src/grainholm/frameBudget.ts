export interface GovernorLimits {
  readonly lowest: number;
  readonly highest: number;
  readonly targetMs: number;
}

const WINDOW_MS = 500;
const SLOW_RATIO = 1.35;
const FAST_RATIO = 0.8;

export class ResolutionGovernor {
  resolution: number;
  private readonly limits: GovernorLimits;
  private spent = 0;
  private frames = 0;

  constructor(start: number, limits: GovernorLimits) {
    this.limits = limits;
    this.resolution = Math.max(limits.lowest, Math.min(limits.highest, start));
  }

  record(frameMs: number): boolean {
    this.spent += Math.min(frameMs, 250);
    this.frames++;
    if (this.spent < WINDOW_MS) return false;
    const average = this.spent / this.frames;
    this.spent = 0;
    this.frames = 0;
    const before = this.resolution;
    if (average > this.limits.targetMs * SLOW_RATIO) this.resolution *= Math.max(0.6, this.limits.targetMs / average);
    else if (average < this.limits.targetMs * FAST_RATIO) this.resolution *= 1.08;
    this.resolution = Math.max(this.limits.lowest, Math.min(this.limits.highest, this.resolution));
    return this.resolution !== before;
  }
}

const SCALES: readonly [number, string][] = [
  [1e18, 'quintillion'],
  [1e15, 'quadrillion'],
  [1e12, 'trillion'],
  [1e9, 'billion'],
  [1e6, 'million'],
];

export function formatCount(value: number): string {
  for (const [size, name] of SCALES) {
    if (value >= size) return `${(value / size).toFixed(value / size >= 100 ? 0 : 1)} ${name}`;
  }
  return Math.round(value).toLocaleString('en-GB');
}

export function formatScale(scale: number): string {
  if (scale >= 1) return `${scale >= 10 ? Math.round(scale) : Math.round(scale * 10) / 10}×`;
  return `1/${Math.round(1 / scale)}`;
}
