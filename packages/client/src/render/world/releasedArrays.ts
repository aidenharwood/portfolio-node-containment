import { Mesh, type BufferAttribute, type BufferGeometry, type InterleavedBufferAttribute, type Object3D } from 'three';

export interface ReleaseRules {
  readonly keepsSubtree: (object: Object3D) => boolean;
  readonly keepsGeometry: (geometry: BufferGeometry) => boolean;
}

const isPlainAttribute = (attribute: BufferAttribute | InterleavedBufferAttribute): attribute is BufferAttribute => !('isInterleavedBufferAttribute' in attribute && attribute.isInterleavedBufferAttribute);

function releaseOnUpload(attribute: BufferAttribute): void {
  attribute.onUpload(() => {
    attribute.array = attribute.array.slice(0, 0);
    attribute.onUpload(() => undefined);
  });
}

export function releaseArraysOnUpload(root: Object3D, rules: ReleaseRules): void {
  const armed = new Set<BufferAttribute>();
  const visit = (object: Object3D): void => {
    if (rules.keepsSubtree(object)) return;
    if (object instanceof Mesh && !rules.keepsGeometry(object.geometry)) {
      const geometry = object.geometry as BufferGeometry;
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      for (const attribute of Object.values(geometry.attributes)) {
        if (!isPlainAttribute(attribute) || armed.has(attribute)) continue;
        armed.add(attribute);
        releaseOnUpload(attribute);
      }
    }
    for (const child of object.children) visit(child);
  };
  visit(root);
}
