import type { CreatureModel } from '@containment/shared';
import { Color, Group, type Matrix4, Sphere, SRGBColorSpace, Vector3 } from 'three';
import { library } from '../../cache/library.ts';
import type { Creature } from '../../cache/records.ts';
import type { Skeleton } from '../../lowpoly/animation.ts';
import { linearOf } from '../../lowpoly/colour.ts';
import { faceCountOf, UNITS_PER_TILE, type ModelData } from '../../lowpoly/model.ts';
import { jointMatrices, layPose, Pose, sampleClip, type Clip } from '../../lowpoly/pose.ts';
import { STEP_PHASE_PER_TILE, type EntityPose, type EntityRig } from './entityRig.ts';
import { JointSkeleton, skinLayers, SkinnedModel, type SkinnedLayer } from './skinnedModel.ts';

const PACE_EASE = 9;
const LONGEST_STEP = 0.25;
const PALETTE_COLOURS = 6;
const SWAY_SPREAD = 2.4;
const SWAY_SPAN = 11;

interface Pelt {
  readonly layers: readonly SkinnedLayer[];
  readonly palette: readonly number[];
}

const pelts = new Map<string, Pelt>();
let born = 0;

function paletteOf(model: ModelData): readonly number[] {
  const area = new Map<number, number>();
  const [from, across, along] = [new Vector3(), new Vector3(), new Vector3()];
  const at = (vertex: number, into: Vector3): Vector3 => into.set(model.x[vertex]!, model.y[vertex]!, model.z[vertex]!);
  for (let face = 0; face < faceCountOf(model); face++) {
    at(model.a[face]!, from);
    const size = at(model.b[face]!, across).sub(from).cross(at(model.c[face]!, along).sub(from)).length();
    area.set(model.colour[face]!, (area.get(model.colour[face]!) ?? 0) + size);
  }
  const colour = new Color();
  return [...area].sort(([, left], [, right]) => right - left).slice(0, PALETTE_COLOURS).map(([packed]) => linearOf(packed, colour).getHex(SRGBColorSpace));
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

function peltOf({ name, model: id, height, reach }: Creature, skeleton: Skeleton): Pelt {
  let pelt = pelts.get(name);
  if (!pelt) {
    const model = library().model(id);
    const rest = sampleClip(library().clip(name, 'idle'), 0, new Pose(skeleton.joints.length));
    pelt = { layers: skinLayers(model, jointMatrices(skeleton, rest, []), new Sphere(new Vector3(0, height / 2, 0), reach + height / 2)), palette: paletteOf(model) };
    pelts.set(name, pelt);
  }
  return pelt;
}

export class CreatureRig implements EntityRig {
  readonly root = new Group();
  readonly height: number;
  readonly spirit: boolean;
  readonly accent?: number;
  private readonly creature: Creature;
  private readonly bones: Skeleton;
  private readonly pelt: Pelt;
  private readonly body: SkinnedModel;
  private readonly skeleton: JointSkeleton;
  private readonly pose: Pose;
  private readonly layer: Pose;
  private readonly matrices: Matrix4[] = [];
  private readonly sway = (born++ * SWAY_SPREAD) % SWAY_SPAN;
  private pace = 0;
  private lastTime: number | null = null;

  constructor(name: CreatureModel) {
    this.creature = library().creature(name);
    this.bones = library().skeleton(name);
    const { height, spirit, accent } = this.creature;
    this.height = height;
    this.spirit = spirit;
    if (accent !== null) this.accent = accent;
    this.pelt = peltOf(this.creature, this.bones);
    const joints = this.bones.joints.length;
    this.skeleton = new JointSkeleton(joints);
    this.pose = new Pose(joints);
    this.layer = new Pose(joints);
    this.body = new SkinnedModel(this.pelt.layers, this.skeleton);
    this.root.add(this.body.root);
    this.animate({ moving: false, walkPhase: 0, time: 0, attackProgress: null, hurtProgress: null });
    this.lastTime = null;
  }

  animate({ moving, walkPhase, time, attackProgress, hurtProgress, dying = 0 }: EntityPose): void {
    const elapsed = this.lastTime === null ? LONGEST_STEP : Math.min(LONGEST_STEP, Math.max(0, time - this.lastTime));
    this.lastTime = time;
    const goal = moving && dying === 0 ? 1 : 0;
    this.pace += (goal - this.pace) * clamp(elapsed * PACE_EASE);
    const strides = walkPhase / STEP_PHASE_PER_TILE / this.creature.stride;
    sampleClip(this.clip('idle'), (time + this.sway) * 1000, this.pose);
    this.lay('walk', strides - Math.floor(strides), this.pace);
    if (dying > 0) this.lay('death', dying);
    else {
      if (attackProgress !== null) this.lay('strike', attackProgress);
      if (hurtProgress !== null) this.lay('hurt', hurtProgress);
    }
    this.skeleton.place(jointMatrices(this.bones, this.pose, this.matrices));
  }

  private clip(name: string): Clip {
    return library().clip(this.creature.name, name);
  }

  private lay(name: string, share: number, weight = 1): void {
    const clip = this.clip(name);
    layPose(this.pose, sampleClip(clip, clamp(share) * clip.length, this.layer), weight);
  }

  muzzle(out: Vector3): boolean {
    const { muzzle } = this.creature;
    if (!muzzle) return false;
    this.root.updateMatrixWorld(true);
    out.fromArray(muzzle.at).divideScalar(UNITS_PER_TILE).applyMatrix4(this.matrices[muzzle.joint]!).applyMatrix4(this.root.matrixWorld);
    return true;
  }

  palette(): readonly number[] {
    return this.pelt.palette;
  }

  flash(on: boolean): void {
    this.body.flash(on);
  }

  dispose(): void {
    this.skeleton.dispose();
  }
}
