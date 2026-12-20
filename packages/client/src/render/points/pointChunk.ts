import type { TilePoint, TileRect } from '@containment/shared';
import { BufferAttribute, BufferGeometry, Group, Mesh, Vector4, type DataTexture, type Material } from 'three';
import type { Fadeable } from '../world/fadeBatch.ts';
import type { RoofBox } from '../world/roofs.ts';
import { ZONE_MESH_ORIGIN, ZONE_VOXEL_SIZE } from '../world/worldScale.ts';
import { brickCount, BRICK_STRIDE, PASS_EMISSIVE, PASS_FADE, PASS_GLASS, PASS_SOLID, passBox, type PointSet } from './pointBricks.ts';
import { createPointMaterials, fadeTexture, nodeTexture, pointUniformsOf, type PointMaterials } from './pointMaterials.ts';
import type { PointStructure } from './pointStructure.ts';

const INFLATE = ZONE_VOXEL_SIZE;
const BOX_INDEX = [0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6];

export function proxyGeometry(set: PointSet, pass: number): BufferGeometry | null {
  const boxes: { readonly brick: number; readonly box: readonly number[] }[] = [];
  for (let brick = 0; brick < brickCount(set); brick++) {
    const box = passBox(set, brick, pass);
    if (box) boxes.push({ brick, box });
  }
  if (boxes.length === 0) return null;
  const vertices = boxes.length * 8;
  const positions = new Float32Array(vertices * 3);
  const bricks = new Float32Array(vertices * 4);
  const mins = new Float32Array(vertices * 3);
  const maxes = new Float32Array(vertices * 3);
  const index = vertices > 65535 ? new Uint32Array(boxes.length * 36) : new Uint16Array(boxes.length * 36);
  boxes.forEach(({ brick, box }, at) => {
    const record = brick * BRICK_STRIDE;
    for (let corner = 0; corner < 8; corner++) {
      const vertex = at * 8 + corner;
      for (let axis = 0; axis < 3; axis++) {
        const high = (corner >> axis) & 1;
        const voxel = high ? box[axis + 3]! : box[axis]!;
        positions[vertex * 3 + axis] = ZONE_MESH_ORIGIN[axis]! + voxel * ZONE_VOXEL_SIZE + (high ? INFLATE : -INFLATE);
        mins[vertex * 3 + axis] = box[axis]!;
        maxes[vertex * 3 + axis] = box[axis + 3]!;
      }
      bricks.set([set.bricks[record]!, set.bricks[record + 1]!, set.bricks[record + 2]!, set.bricks[record + 3]!], vertex * 4);
    }
    for (let corner = 0; corner < 36; corner++) index[at * 36 + corner] = at * 8 + BOX_INDEX[corner]!;
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('pointBrick', new BufferAttribute(bricks, 4));
  geometry.setAttribute('pointBoxMin', new BufferAttribute(mins, 3));
  geometry.setAttribute('pointBoxMax', new BufferAttribute(maxes, 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

interface SetMeshes {
  readonly group: Group;
  readonly solid: Mesh | null;
  readonly emissive: Mesh | null;
  readonly glass: Mesh | null;
}

function setMeshes(set: PointSet, materials: PointMaterials, name: string): SetMeshes {
  const group = new Group();
  group.name = name;
  const make = (pass: number, material: Material, cast: boolean, receive: boolean, label: string): Mesh | null => {
    const geometry = proxyGeometry(set, pass);
    if (!geometry) return null;
    const mesh = new Mesh(geometry, material);
    mesh.name = label;
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    if (cast) mesh.customDepthMaterial = materials.depth;
    group.add(mesh);
    return mesh;
  };
  return {
    group,
    solid: make(PASS_SOLID, materials.solid, true, true, 'solid'),
    emissive: make(PASS_EMISSIVE, materials.emissive, false, false, 'emissive'),
    glass: make(PASS_GLASS, materials.glass, false, true, 'glass'),
  };
}

class WallFade implements Fadeable {
  private readonly tiles: readonly TilePoint[];
  private readonly texture: DataTexture;
  private readonly region: TileRect;
  private readonly mesh: Mesh | null;
  private readonly faded = new Set<number>();
  private dirty = false;

  constructor(tiles: readonly TilePoint[], texture: DataTexture, region: TileRect, mesh: Mesh | null) {
    this.tiles = tiles;
    this.texture = texture;
    this.region = region;
    this.mesh = mesh;
    if (mesh) mesh.visible = false;
  }

  setFaded(index: number, faded: boolean): void {
    const tile = this.tiles[index];
    if (!tile || this.faded.has(index) === faded) return;
    if (faded) this.faded.add(index);
    else this.faded.delete(index);
    const data = this.texture.image.data as Uint8Array;
    data[(tile.y - this.region.y) * this.region.width + tile.x - this.region.x] = faded ? 255 : 0;
    this.dirty = true;
  }

  setHidden(): void {}

  flush(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.texture.needsUpdate = true;
    if (this.mesh) this.mesh.visible = this.faded.size > 0;
  }
}

interface RoofEntry {
  readonly meshes: SetMeshes;
  faded: boolean;
  hidden: boolean;
}

class RoofFade implements Fadeable {
  private readonly roofs: readonly RoofEntry[];
  private readonly materials: PointMaterials;

  constructor(roofs: readonly RoofEntry[], materials: PointMaterials) {
    this.roofs = roofs;
    this.materials = materials;
  }

  setFaded(index: number, faded: boolean): void {
    const roof = this.roofs[index];
    if (!roof || roof.faded === faded) return;
    roof.faded = faded;
    const { solid, emissive, glass } = roof.meshes;
    if (solid) {
      solid.material = faded ? this.materials.fadedAll : this.materials.solid;
      solid.castShadow = !faded;
    }
    if (emissive) emissive.visible = !faded;
    if (glass) glass.visible = !faded;
  }

  setHidden(index: number, hidden: boolean): void {
    const roof = this.roofs[index];
    if (!roof || roof.hidden === hidden) return;
    roof.hidden = hidden;
    roof.meshes.group.visible = !hidden;
  }

  flush(): void {}
}

export interface PointRoofPiece {
  readonly building: number;
  readonly box: RoofBox;
}

export class PointChunk {
  readonly root = new Group();
  readonly walls: Fadeable;
  readonly wallTiles: readonly TilePoint[];
  readonly roofs: Fadeable;
  readonly roofPieces: readonly PointRoofPiece[];
  private readonly nodes: DataTexture;
  private readonly fade: DataTexture;
  private readonly materials: PointMaterials;

  constructor(structure: PointStructure, region: TileRect) {
    this.root.name = 'points';
    this.nodes = nodeTexture(structure.nodes, structure.rows);
    this.fade = fadeTexture(region.width, region.height);
    this.materials = createPointMaterials(pointUniformsOf(this.nodes, this.fade, new Vector4(region.x, region.y, region.width, region.height)));
    const main = setMeshes(structure.main, this.materials, 'pointStructure');
    this.root.add(main.group);
    const fadedGeometry = proxyGeometry(structure.main, PASS_FADE);
    const faded = fadedGeometry ? new Mesh(fadedGeometry, this.materials.faded) : null;
    if (faded) {
      faded.name = 'faded';
      faded.receiveShadow = true;
      this.root.add(faded);
    }
    this.wallTiles = structure.wallTiles;
    this.walls = new WallFade(structure.wallTiles, this.fade, region, faded);
    const roofs = structure.roofs.map((roof): RoofEntry => {
      const meshes = setMeshes(roof.set, this.materials, 'pointRoof');
      this.root.add(meshes.group);
      return { meshes, faded: false, hidden: false };
    });
    this.roofs = new RoofFade(roofs, this.materials);
    this.roofPieces = structure.roofs.map(({ building, box }) => ({ building, box }));
  }

  dispose(): void {
    this.nodes.dispose();
    this.fade.dispose();
    this.materials.dispose();
  }
}
