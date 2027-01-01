import { Box3, Sphere, Vector3, type BufferGeometry } from 'three';

export function measure(geometry: BufferGeometry): void {
  const positions = geometry.getAttribute('position').array;
  const { length } = positions;
  let west = Infinity;
  let low = Infinity;
  let north = Infinity;
  let east = -Infinity;
  let high = -Infinity;
  let south = -Infinity;
  for (let at = 0; at < length; at += 3) {
    const x = positions[at]!;
    const y = positions[at + 1]!;
    const z = positions[at + 2]!;
    if (x < west) west = x;
    if (x > east) east = x;
    if (y < low) low = y;
    if (y > high) high = y;
    if (z < north) north = z;
    if (z > south) south = z;
  }
  const box = new Box3(new Vector3(west, low, north), new Vector3(east, high, south));
  const centre = box.getCenter(new Vector3());
  let furthest = 0;
  for (let at = 0; at < length; at += 3) {
    const x = positions[at]! - centre.x;
    const y = positions[at + 1]! - centre.y;
    const z = positions[at + 2]! - centre.z;
    const reach = x * x + y * y + z * z;
    if (reach > furthest) furthest = reach;
  }
  geometry.boundingBox = box;
  geometry.boundingSphere = new Sphere(centre, Math.sqrt(furthest));
}
