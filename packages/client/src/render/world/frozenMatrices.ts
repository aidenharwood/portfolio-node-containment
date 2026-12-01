import type { Object3D } from 'three';

export function freezeMatrices(root: Object3D): void {
  root.traverse((object) => {
    if (!object.matrixAutoUpdate) return;
    object.updateMatrix();
    object.matrixAutoUpdate = false;
  });
}
