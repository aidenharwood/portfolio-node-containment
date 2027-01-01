import { Frustum, Matrix4, Vector3, type Box3, type Camera } from 'three';

export interface ShadowReach {
  readonly centre: Vector3;
  readonly axes: readonly [right: Vector3, up: Vector3, toLight: Vector3];
  readonly across: number;
  readonly along: number;
}

export class Sight {
  private readonly frustum = new Frustum();
  private readonly view = new Matrix4();
  private shadow: ShadowReach | null = null;

  aim(camera: Camera, shadow: ShadowReach | null): this {
    camera.updateMatrixWorld();
    this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.view, camera.coordinateSystem, camera.reversedDepth);
    this.shadow = shadow;
    return this;
  }

  holds(box: Box3): boolean {
    return this.frustum.intersectsBox(box) || (this.shadow !== null && shadowHolds(this.shadow, box));
  }
}

export function shadowHolds({ centre, axes, across, along }: ShadowReach, { min, max }: Box3): boolean {
  const x = (min.x + max.x) / 2 - centre.x;
  const y = (min.y + max.y) / 2 - centre.y;
  const z = (min.z + max.z) / 2 - centre.z;
  const halfX = (max.x - min.x) / 2;
  const halfY = (max.y - min.y) / 2;
  const halfZ = (max.z - min.z) / 2;
  for (let index = 0; index < axes.length; index++) {
    const axis = axes[index]!;
    const extent = (index === 2 ? along : across) + halfX * Math.abs(axis.x) + halfY * Math.abs(axis.y) + halfZ * Math.abs(axis.z);
    if (Math.abs(x * axis.x + y * axis.y + z * axis.z) > extent) return false;
  }
  return true;
}
