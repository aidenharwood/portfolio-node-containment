import { Group } from 'three';

export class SettledGroup extends Group {
  private settled = false;

  stir(): void {
    this.settled = false;
  }

  override updateMatrixWorld(force?: boolean): void {
    if (this.settled && !force && !this.matrixWorldNeedsUpdate) return;
    super.updateMatrixWorld(force);
    this.settled = true;
  }
}
