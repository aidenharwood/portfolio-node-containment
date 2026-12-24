interface Range {
  at: number;
  size: number;
}

export class RangeShelf {
  private readonly free: Range[] = [];
  end = 0;

  take(size: number): number {
    const index = this.free.findIndex((range) => range.size >= size);
    const range = this.free[index];
    if (!range) {
      const at = this.end;
      this.end += size;
      return at;
    }
    const { at } = range;
    range.at += size;
    range.size -= size;
    if (range.size === 0) this.free.splice(index, 1);
    return at;
  }

  give(at: number, size: number): void {
    if (size === 0) return;
    const next = this.free.findIndex((range) => range.at > at);
    const index = next < 0 ? this.free.length : next;
    this.free.splice(index, 0, { at, size });
    this.join(index);
    this.join(index - 1);
    const last = this.free[this.free.length - 1];
    if (last && last.at + last.size === this.end) {
      this.end = last.at;
      this.free.pop();
    }
  }

  private join(index: number): void {
    const [range, after] = [this.free[index], this.free[index + 1]];
    if (!range || !after || range.at + range.size !== after.at) return;
    range.size += after.size;
    this.free.splice(index + 1, 1);
  }
}
