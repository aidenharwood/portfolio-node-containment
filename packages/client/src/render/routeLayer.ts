import type { TilePoint } from '@containment/shared';
import { BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, MeshBasicMaterial, Object3D } from 'three';

const MAX_CHEVRONS = 240;
const ROUTE_HEIGHT = 0.035;
const PIN_COLOR = new Color(0x56ffff);
const ROUTE_COLOR = new Color(0xffbc55);
const MIN_GLOW = 0.69;
const WAVE_SPEED = 6;
const WAVE_LENGTH = 7;
const FADE_IN_TILES = 2;

function chevronGeometry(): BufferGeometry {
  const points: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const chevron = (width: number, tip: number, thickness: number, tint: number) => {
    const base = points.length / 3;
    const color = new Color(tint);
    for (const x of [-width, 0, width]) {
      const z = Math.abs(x) * 0.76 - tip;
      points.push(x, 0, z, x, 0, z + thickness);
      colors.push(...color.toArray(), ...color.toArray());
    }
    for (const i of [base, base + 2]) indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  };
  chevron(0.29, 0.215, 0.218, 0x1f1b2d);
  chevron(0.245, 0.164, 0.115, 0xffffff);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

export class RouteLayer {
  readonly mesh: InstancedMesh;
  private readonly placement = new Object3D();
  private readonly tint = new Color();
  private pinned = false;
  private path: readonly TilePoint[] = [];

  constructor() {
    const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
    this.mesh = new InstancedMesh(chevronGeometry(), material, MAX_CHEVRONS);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.name = 'guidance-route';
    for (let index = 0; index < MAX_CHEVRONS; index++) this.mesh.setColorAt(index, ROUTE_COLOR);
    this.mesh.count = 0;
  }

  update(path: readonly TilePoint[], time: number, ground: (x: number, y: number) => number = () => 0, pinned = false): void {
    if (path !== this.path || this.pinned !== pinned) {
      this.pinned = pinned;
      this.placement.scale.setScalar(pinned ? 1.5 : 1);
      this.place(path, ground);
    }
    const count = this.mesh.count;
    for (let index = 0; index < count; index++) {
      const wave = 0.5 + 0.5 * Math.sin((index / WAVE_LENGTH) * Math.PI * 2 - time * WAVE_SPEED);
      const fadeIn = Math.min(1, (index + 1) / (FADE_IN_TILES + 1));
      this.tint.copy(pinned ? PIN_COLOR : ROUTE_COLOR).multiplyScalar((MIN_GLOW + (1 - MIN_GLOW) * wave) * fadeIn);
      this.mesh.setColorAt(index, this.tint);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private place(path: readonly TilePoint[], ground: (x: number, y: number) => number): void {
    this.path = path;
    const count = Math.min(MAX_CHEVRONS, Math.max(0, path.length - 1));
    for (let index = 0; index < count; index++) {
      const from = path[index] as TilePoint;
      const to = path[index + 1] as TilePoint;
      this.placement.position.set((from.x + to.x) / 2, ROUTE_HEIGHT + Math.max(ground(from.x, from.y), ground(to.x, to.y)), (from.y + to.y) / 2);
      this.placement.rotation.set(0, Math.atan2(-(to.x - from.x), -(to.y - from.y)), 0);
      this.placement.updateMatrix();
      this.mesh.setMatrixAt(index, this.placement.matrix);
    }
    this.mesh.count = count;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
