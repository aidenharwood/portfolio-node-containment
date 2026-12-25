const WINDOW_MS = 1000;
const LONGEST_GAP_MS = 100;
const BEHIND = 1.2;
const CUT = { most: 0.8, least: 0.9 } as const;
const WORTHWHILE = 0.97;
const RISE = 1.1;
const FIRST_WAIT_MS = 8000;
const LONGEST_WAIT_MS = 120_000;
const GIVE_UP_MS = 20_000;

export class ResolutionPace {
  private shown = 1;
  private spent = 0;
  private frames = 0;
  private settling = true;
  private cut: { readonly from: number; readonly gap: number } | null = null;
  private rose = false;
  private late = false;
  private steady = 0;
  private wait = FIRST_WAIT_MS;
  private idle = 0;

  get share(): number {
    return this.shown;
  }

  reset(): void {
    this.shown = 1;
    this.cut = null;
    this.rose = this.late = false;
    this.steady = this.idle = 0;
    this.wait = FIRST_WAIT_MS;
    this.startWindow(true);
  }

  sample(gap: number, target: number, least: number): boolean {
    if (gap >= LONGEST_GAP_MS) return false;
    this.spent += gap;
    this.frames++;
    if (this.spent < WINDOW_MS) return false;
    const mean = this.spent / this.frames;
    const settling = this.settling;
    this.startWindow(false);
    return !settling && this.judge(mean, target, Math.min(1, least));
  }

  private judge(gap: number, target: number, least: number): boolean {
    const { cut } = this;
    this.cut = null;
    if (cut && gap > cut.gap * WORTHWHILE) {
      this.idle = GIVE_UP_MS;
      return this.show(cut.from);
    }
    if (this.idle > 0) {
      this.idle -= WINDOW_MS;
      return false;
    }
    if (gap > target * BEHIND) {
      if (!this.late) {
        this.late = true;
        return false;
      }
      this.late = false;
      if (this.rose) this.wait = Math.min(LONGEST_WAIT_MS, this.wait * 2);
      else this.cut = { from: this.shown, gap };
      this.rose = false;
      this.steady = 0;
      return this.show(Math.max(least, this.shown * Math.min(CUT.least, Math.max(CUT.most, Math.sqrt(target / gap)))));
    }
    this.rose = this.late = false;
    this.steady += WINDOW_MS;
    if (this.shown === 1 || this.steady < this.wait) return false;
    this.steady = 0;
    this.rose = true;
    return this.show(Math.min(1, this.shown * RISE));
  }

  private show(share: number): boolean {
    if (share === this.shown) {
      this.cut = null;
      return false;
    }
    this.shown = share;
    this.startWindow(true);
    return true;
  }

  private startWindow(settling: boolean): void {
    this.spent = this.frames = 0;
    this.settling = settling;
  }
}
