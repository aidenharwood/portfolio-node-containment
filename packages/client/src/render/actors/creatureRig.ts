import type { CreatureModel } from '@containment/shared';
import { Color, Group, type Matrix4, Sphere, SRGBColorSpace, Vector3 } from 'three';
import { BESTIARY } from '../../lowpoly/bestiary/index.ts';
import { clamp, strikeAt, type CreatureDesign, type Moment } from '../../lowpoly/bestiary/kit.ts';
import { linearOf } from '../../lowpoly/colour.ts';
import { faceCountOf, UNITS_PER_TILE, type ModelData } from '../../lowpoly/model.ts';
import { jointMatrices, Pose } from '../../lowpoly/pose.ts';
import { STEP_PHASE_PER_TILE, swingCurve, type EntityPose, type EntityRig } from './entityRig.ts';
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

const pelts = new Map<CreatureModel, Pelt>();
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

const STILL: Moment = { time: 0, travelled: 0, pace: 0, strike: 0, hurt: 0, dying: 0 };

function peltOf(name: CreatureModel, design: CreatureDesign): Pelt {
  let pelt = pelts.get(name);
  if (!pelt) {
    const model = design.model();
    const rest = new Pose(design.skeleton.joints.length);
    design.pose(rest, STILL);
    pelt = { layers: skinLayers(model, jointMatrices(design.skeleton, rest, []), new Sphere(new Vector3(0, design.height / 2, 0), design.reach + design.height / 2)), palette: paletteOf(model) };
    pelts.set(name, pelt);
  }
  return pelt;
}

export class CreatureRig implements EntityRig {
  readonly root = new Group();
  readonly height: number;
  readonly spirit: boolean;
  readonly accent?: number;
  private readonly design: CreatureDesign;
  private readonly pelt: Pelt;
  private readonly body: SkinnedModel;
  private readonly skeleton: JointSkeleton;
  private readonly pose: Pose;
  private readonly matrices: Matrix4[] = [];
  private readonly sway = (born++ * SWAY_SPREAD) % SWAY_SPAN;
  private pace = 0;
  private lastTime: number | null = null;

  constructor(name: CreatureModel) {
    this.design = BESTIARY[name];
    const { height, spirit, accent, skeleton } = this.design;
    this.height = height;
    this.spirit = spirit;
    if (accent !== null) this.accent = accent;
    this.pelt = peltOf(name, this.design);
    this.skeleton = new JointSkeleton(skeleton.joints.length);
    this.pose = new Pose(skeleton.joints.length);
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
    this.design.pose(this.pose, {
      time: time + this.sway,
      travelled: walkPhase / STEP_PHASE_PER_TILE,
      pace: this.pace,
      strike: dying > 0 ? 0 : strikeAt(attackProgress),
      hurt: dying > 0 ? 0 : swingCurve(hurtProgress),
      dying,
    });
    this.skeleton.place(jointMatrices(this.design.skeleton, this.pose, this.matrices));
  }

  muzzle(out: Vector3): boolean {
    const { muzzle } = this.design;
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
