import { Box3, Mesh, Sphere, Vector3, type InstancedMesh, type Matrix4, type Object3D } from 'three';

const meshBox = new Box3();
const meshSphere = new Sphere();
const middle = new Vector3();
const reach = new Vector3();

export function widenByBall(box: Box3, centre: Vector3, radius: number): void {
  reach.setScalar(radius);
  box.expandByPoint(middle.copy(centre).sub(reach)).expandByPoint(middle.copy(centre).add(reach));
}

function widenByMesh(box: Box3, mesh: Mesh): void {
  const { boundingSphere } = mesh as Partial<InstancedMesh>;
  const { geometry, matrixWorld } = mesh;
  if (!boundingSphere && geometry.boundingBox) {
    box.union(meshBox.copy(geometry.boundingBox).applyMatrix4(matrixWorld));
    return;
  }
  if (!boundingSphere && !geometry.boundingSphere) geometry.computeBoundingSphere();
  meshSphere.copy(boundingSphere ?? geometry.boundingSphere!).applyMatrix4(matrixWorld);
  widenByBall(box, meshSphere.center, meshSphere.radius);
}

export function widenByTree(box: Box3, root: Object3D, skip: (object: Object3D) => boolean = () => false): void {
  if (skip(root)) return;
  if (root instanceof Mesh) widenByMesh(box, root);
  for (const child of root.children) widenByTree(box, child, skip);
}

export function reachAbout(origin: Vector3, object: Object3D): number {
  let furthest = 0;
  object.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    if (!child.geometry.boundingSphere) child.geometry.computeBoundingSphere();
    const { center, radius } = child.geometry.boundingSphere as Sphere;
    furthest = Math.max(furthest, center.distanceTo(origin) + radius);
  });
  return furthest;
}

export const scaleOf = ({ elements }: Matrix4): number => Math.hypot(elements[4], elements[5], elements[6]);
