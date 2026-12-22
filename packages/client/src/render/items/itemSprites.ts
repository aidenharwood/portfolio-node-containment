import type { ItemDefinition } from '@containment/shared';
import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type Object3D,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { ItemView } from '../../lowpoly/items/index.ts';
import { itemPicture } from './itemPicture.ts';

const SPRITE_PIXELS = 128;
const FRAME_PADDING = 1.06;
const DISTANCE = 10;

interface Angle {
  readonly from: Vector3;
  readonly roll: number;
}

const ANGLES: Readonly<Record<ItemView, Angle>> = {
  front: { from: new Vector3(0.5, 0.46, 1).normalize(), roll: 0 },
  back: { from: new Vector3(-0.44, 0.3, -1).normalize(), roll: 0 },
  swung: { from: new Vector3(-1, 0.34, 0.3).normalize(), roll: -0.78 },
  aimed: { from: new Vector3(-1, -0.24, 0.42).normalize(), roll: -2.36 },
};

const MATERIALS = {
  solid: new MeshLambertMaterial({ vertexColors: true }),
  glow: new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  glass: new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
} as const;

class ItemSpriteStudio {
  private renderer: WebGLRenderer | null = null;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, DISTANCE * 2);
  private readonly lights = [new DirectionalLight(0xfff3e3, 3.2), new DirectionalLight(0x41ccff, 1.7)] as const;
  private readonly cache = new Map<string, string>();

  constructor() {
    this.scene.add(...this.lights, new HemisphereLight(0xc2d7ff, 0x6a4a7c, 1.35));
  }

  spriteFor(item: ItemDefinition): string {
    const cached = this.cache.get(item.id);
    if (cached !== undefined) return cached;
    const picture = itemPicture(item, { castShadow: false, receiveShadow: false, materials: MATERIALS });
    const url = picture ? this.photograph(picture.object, ANGLES[picture.view]) : '';
    this.cache.set(item.id, url);
    return url;
  }

  private photograph(object: Object3D, angle: Angle): string {
    const renderer = this.ensureRenderer();
    this.scene.add(object);
    this.frame(object, angle);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    const url = renderer.domElement.toDataURL('image/png');
    this.scene.remove(object);
    object.traverse((child) => {
      if (child instanceof Mesh) child.geometry.dispose();
    });
    return url;
  }

  private frame(object: Object3D, { from, roll }: Angle): void {
    const centre = new Box3().setFromObject(object).getCenter(new Vector3());
    this.camera.position.copy(centre).addScaledVector(from, DISTANCE);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(centre);
    this.camera.rotateZ(roll);
    this.camera.updateMatrixWorld();
    for (const [light, offset] of [[this.lights[0], new Vector3(-2, 4, 3)], [this.lights[1], new Vector3(3, 0.5, -2)]] as const) {
      light.position.copy(offset.applyQuaternion(this.camera.quaternion)).add(centre);
      light.target.position.copy(centre);
      light.target.updateMatrixWorld();
    }
    const seen = new Box3();
    const point = new Vector3();
    object.updateMatrixWorld(true);
    object.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      const positions = child.geometry.getAttribute('position');
      for (let index = 0; index < positions.count; index++) seen.expandByPoint(point.fromBufferAttribute(positions, index).applyMatrix4(child.matrixWorld).applyMatrix4(this.camera.matrixWorldInverse));
    });
    const half = (Math.max(seen.max.x - seen.min.x, seen.max.y - seen.min.y) / 2) * FRAME_PADDING;
    const [x, y] = [(seen.min.x + seen.max.x) / 2, (seen.min.y + seen.max.y) / 2];
    this.camera.left = x - half;
    this.camera.right = x + half;
    this.camera.top = y + half;
    this.camera.bottom = y - half;
    this.camera.updateProjectionMatrix();
  }

  private ensureRenderer(): WebGLRenderer {
    if (!this.renderer) {
      this.renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(SPRITE_PIXELS, SPRITE_PIXELS, false);
      this.renderer.outputColorSpace = SRGBColorSpace;
      this.renderer.toneMapping = ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.2;
      this.renderer.setClearColor(0x000000, 0);
    }
    return this.renderer;
  }
}

const studio = new ItemSpriteStudio();

export const itemIconUrl = (item: ItemDefinition): string => studio.spriteFor(item);
