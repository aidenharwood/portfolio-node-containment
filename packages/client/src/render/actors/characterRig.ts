import type { BodyType, CharacterAppearance, ItemId, Physique, WeaponKind } from '@containment/shared';
import { Group, Matrix4, Vector3 } from 'three';
import { library } from '../../cache/library.ts';
import { FAMILY_OF, PROBE_REACH } from '../../lowpoly/handling.ts';
import { JOINT, JOINT_COUNT } from '../../lowpoly/joints.ts';
import { UNITS_PER_TILE } from '../../lowpoly/model.ts';
import { jointMatrices, Pose, sampleClip } from '../../lowpoly/pose.ts';
import { attireFor, serviceToolModel } from '../../lowpoly/wardrobe.ts';
import type { PoseMotion } from '../../state/attackTiming.ts';
import { STEP_PHASE_PER_TILE, type EntityRig } from './entityRig.ts';
import { gripOfWeapon, idleClip, Performer } from './performer.ts';
import { disposeLayers, JointSkeleton, skinLayers, SkinnedModel, type SkinnedLayer } from './skinnedModel.ts';

const HEAD_TOP = 230 / UNITS_PER_TILE;
const SPARE_LOOKS = 48;

const GIRTH: Readonly<Record<BodyType, readonly [across: number, deep: number]>> = { slight: [0.92, 0.94], average: [1, 1], broad: [1.1, 1.08] };

interface Look {
  readonly body: readonly SkinnedLayer[];
  readonly weapon: readonly SkinnedLayer[];
  readonly weaponKind: WeaponKind | null;
  wearers: number;
  usedAt: number;
}

const looks = new Map<string, Look>();
const tools = new Map<Physique, readonly SkinnedLayer[]>();
let uses = 0;

function stanceOf(weapon: WeaponKind | null): Matrix4[] {
  const pose = sampleClip(idleClip(gripOfWeapon(weapon)), 0, new Pose(JOINT_COUNT));
  return jointMatrices(library().skeleton('humanoid'), pose, []);
}

function takeLook(key: string, appearance: CharacterAppearance, gear: readonly ItemId[]): Look {
  let look = looks.get(key);
  if (!look) {
    const { body, weapon, weaponKind } = attireFor(appearance, gear);
    const stance = stanceOf(weaponKind);
    look = { body: skinLayers(body, stance), weapon: weapon ? skinLayers(weapon, stance) : [], weaponKind, wearers: 0, usedAt: 0 };
    looks.set(key, look);
  }
  look.wearers++;
  look.usedAt = ++uses;
  return look;
}

function returnLook(key: string): void {
  const look = looks.get(key);
  if (!look) return;
  look.wearers--;
  const spare = [...looks].filter(([, entry]) => entry.wearers <= 0).sort(([, left], [, right]) => left.usedAt - right.usedAt);
  for (const [name, { body, weapon }] of spare.slice(0, Math.max(0, spare.length - SPARE_LOOKS))) {
    disposeLayers(body);
    disposeLayers(weapon);
    looks.delete(name);
  }
}

function toolFor(physique: Physique): readonly SkinnedLayer[] {
  let tool = tools.get(physique);
  if (!tool) tools.set(physique, (tool = skinLayers(serviceToolModel(physique), stanceOf(null))));
  return tool;
}

const lookKey = (appearance: CharacterAppearance, gear: readonly ItemId[]): string => {
  const { uniform, physique, skinTone, hairStyle, hairColor, eyeColor, faceMark, augment } = appearance;
  return JSON.stringify([uniform, physique, skinTone, hairStyle, hairColor, eyeColor, faceMark, augment, [...gear].sort()]);
};

export interface CharacterPose {
  readonly moving: boolean;
  readonly walkPhase: number;
  readonly time: number;
  readonly attackProgress?: number | null;
  readonly attackMotion?: PoseMotion | null;
  readonly hurtProgress?: number | null;
  readonly dying?: number;
  readonly studying?: boolean;
}

export class CharacterRig implements EntityRig {
  readonly root = new Group();
  private readonly frame = new Group();
  private readonly skeleton = new JointSkeleton(JOINT_COUNT);
  private readonly performer = new Performer();
  private readonly matrices: Matrix4[] = [];
  private appearance: CharacterAppearance;
  private key = '';
  private body: SkinnedModel | null = null;
  private weapon: SkinnedModel | null = null;
  private tool: SkinnedModel | null = null;
  private weaponKind: WeaponKind | null = null;
  private walkPhase: number | null = null;
  private flashing = false;

  constructor(appearance: CharacterAppearance, gear: readonly ItemId[]) {
    this.appearance = appearance;
    this.root.add(this.frame);
    this.setLook(appearance, gear);
    this.animate({ moving: false, walkPhase: 0, time: 0 });
    this.walkPhase = null;
  }

  setLook(appearance: CharacterAppearance, gear: readonly ItemId[]): void {
    this.appearance = appearance;
    const [across, deep] = GIRTH[appearance.bodyType];
    this.frame.scale.set(across * appearance.height, appearance.height, deep * appearance.height);
    const key = lookKey(appearance, gear);
    if (key === this.key) return;
    const look = takeLook(key, appearance, gear);
    if (this.key) returnLook(this.key);
    this.key = key;
    this.frame.clear();
    this.tool = null;
    this.body = this.dress(look.body);
    this.weapon = look.weapon.length > 0 ? this.dress(look.weapon) : null;
    if (look.weaponKind !== this.weaponKind) this.performer.arm(look.weaponKind);
    this.weaponKind = look.weaponKind;
  }

  private dress(layers: readonly SkinnedLayer[]): SkinnedModel {
    const model = new SkinnedModel(layers, this.skeleton);
    if (this.flashing) model.flash(true);
    this.frame.add(model.root);
    return model;
  }

  animate(pose: CharacterPose): void {
    const travelled = this.walkPhase === null ? 0 : (pose.walkPhase - this.walkPhase) / STEP_PHASE_PER_TILE;
    this.walkPhase = pose.walkPhase;
    const shown = this.performer.perform({
      time: pose.time,
      moving: pose.moving,
      travelled,
      attackProgress: pose.attackProgress ?? null,
      attackMotion: pose.attackMotion ?? null,
      hurtProgress: pose.hurtProgress ?? null,
      dying: pose.dying ?? 0,
      studying: pose.studying ?? false,
    });
    jointMatrices(library().skeleton('humanoid'), shown, this.matrices);
    this.skeleton.place(this.matrices);
    this.showTool(this.performer.studying || (this.performer.working && FAMILY_OF[this.weaponKind ?? 'unarmed'] !== 'heavy'));
  }

  private showTool(shown: boolean): void {
    if (shown && !this.tool) this.tool = this.dress(toolFor(this.appearance.physique));
    if (this.tool) this.tool.root.visible = shown;
    if (this.weapon) this.weapon.root.visible = !shown;
  }

  private at(joint: number, [x, y, z]: readonly [number, number, number], out: Vector3): Vector3 {
    this.root.updateMatrixWorld(true);
    return out.set(x, y, z).divideScalar(UNITS_PER_TILE).applyMatrix4(this.matrices[joint]!).applyMatrix4(this.frame.matrixWorld);
  }

  muzzle(out: Vector3): boolean {
    this.at(JOINT.handR, library().tip(this.weaponKind, this.appearance.physique), out);
    return true;
  }

  probe(out: Vector3): Vector3 {
    const [x, y, z] = library().grip(this.appearance.physique);
    return this.at(JOINT.handR, [x, y, z + PROBE_REACH], out);
  }

  hand(side: 'left' | 'right', out: Vector3): boolean {
    const [x, y, z] = library().grip(this.appearance.physique);
    this.at(side === 'left' ? JOINT.handL : JOINT.handR, [side === 'left' ? -x : x, y, z], out);
    return true;
  }

  joint(joint: number, point: readonly [number, number, number], out: Vector3): Vector3 {
    return this.at(joint, point, out);
  }

  get weaponShown(): boolean {
    return this.weapon?.root.visible ?? false;
  }

  flash(on: boolean): void {
    this.flashing = on;
    for (const model of [this.body, this.weapon, this.tool]) model?.flash(on);
  }

  get height(): number {
    return HEAD_TOP * this.appearance.height;
  }

  dispose(): void {
    this.skeleton.dispose();
    if (this.key) returnLook(this.key);
    this.key = '';
  }
}
