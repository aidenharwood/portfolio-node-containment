export class Beat {
  private readonly intervalMs: number;
  private last = -Infinity;

  constructor(intervalMs: number) {
    this.intervalMs = intervalMs;
  }

  due(now: number): boolean {
    if (now - this.last < this.intervalMs) return false;
    this.last = now;
    return true;
  }
}
