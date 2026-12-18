import type { ItemDefinition, ItemIconShape } from '@containment/shared';
import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  type Object3D,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { createVoxelObject } from '../voxel/voxelMaterials.ts';
import { buildItemModel } from './itemModels.ts';

const SPRITE_PIXELS = 96;
const ITEM_VOXEL_SIZE = 1 / 16;
const FRAME_PADDING = 1.08;
const VIEW_DIRECTION = new Vector3(0.56, 0.45, 1).normalize();
const PROFILE_DIRECTION = new Vector3(0.31, 0.31, 1).normalize();
const FIREARMS = new Set<ItemIconShape>(['pistol', 'carbine', 'rifle', 'scattergun']);

class ItemSpriteStudio {
  private renderer: WebGLRenderer | null = null;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 50);
  private readonly cache = new Map<string, string>();

  constructor() {
    const key = new DirectionalLight(0xfff3e3, 3.1);
    key.position.set(-2, 4, 3);
    const rim = new DirectionalLight(0x41ccff, 1.55);
    rim.position.set(3, 0, -2);
    this.scene.add(key, rim, new HemisphereLight(0xc2d7ff, 0x8d5e92, 1.1));
  }

  spriteFor(item: ItemDefinition): string {
    const cached = this.cache.get(item.id);
    if (cached) return cached;
    const renderer = this.ensureRenderer();
    const object = createVoxelObject(buildItemModel(item).mesh(ITEM_VOXEL_SIZE), { castShadow: false, receiveShadow: false });
    this.scene.add(object);

    this.frame(object, item.icon);

    renderer.clear();
    renderer.render(this.scene, this.camera);
    const url = renderer.domElement.toDataURL('image/png');
    this.scene.remove(object);
    object.traverse((child) => {
      if ('geometry' in child && child.geometry && typeof (child.geometry as { dispose?: () => void }).dispose === 'function') {
        (child.geometry as { dispose: () => void }).dispose();
      }
    });
    this.cache.set(item.id, url);
    return url;
  }

  private frame(object: Object3D, icon: ItemIconShape): void {
    const profile = FIREARMS.has(icon);
    const bounds = new Box3().setFromObject(object);
    const center = bounds.getCenter(new Vector3());
    this.camera.position.copy(center).addScaledVector(profile ? PROFILE_DIRECTION : VIEW_DIRECTION, 10);
    this.camera.lookAt(center);
    if (profile) this.camera.rotateZ(icon === 'pistol' ? -0.32 : -0.81);
    this.camera.updateMatrixWorld();
    const projected = new Box3();
    const point = new Vector3();
    object.updateMatrixWorld(true);
    object.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      const positions = child.geometry.getAttribute('position');
      for (let index = 0; index < positions.count; index++) {
        projected.expandByPoint(point.fromBufferAttribute(positions, index).applyMatrix4(child.matrixWorld).applyMatrix4(this.camera.matrixWorldInverse));
      }
    });
    const halfExtent = (Math.max(projected.max.x - projected.min.x, projected.max.y - projected.min.y) / 2) * FRAME_PADDING;
    const centerX = (projected.min.x + projected.max.x) / 2;
    const centerY = (projected.min.y + projected.max.y) / 2;
    this.camera.left = centerX - halfExtent;
    this.camera.right = centerX + halfExtent;
    this.camera.top = centerY + halfExtent;
    this.camera.bottom = centerY - halfExtent;
    this.camera.updateProjectionMatrix();
  }

  private ensureRenderer(): WebGLRenderer {
    if (!this.renderer) {
      this.renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(SPRITE_PIXELS, SPRITE_PIXELS, false);
      this.renderer.outputColorSpace = SRGBColorSpace;
      this.renderer.toneMapping = ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.25;
      this.renderer.setClearColor(0x000000, 0);
    }
    return this.renderer;
  }
}

const studio = new ItemSpriteStudio();

export const itemIconUrl = (item: ItemDefinition): string => studio.spriteFor(item);
