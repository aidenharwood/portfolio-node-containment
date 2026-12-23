import { Matrix4, Vector3 } from 'three';
import type { Skeleton } from '../../src/lowpoly/animation.ts';
import { sculpt } from '../body/body.ts';
import type { ModelBuilder, Paint } from '../kit/builder.ts';
import { colourOf } from '../../src/lowpoly/colour.ts';
import type { Row } from '../body/frame.ts';
import { barrel, cross, dot, less, middleOf, pipe, slab, sum, times, unit, type SlabLook } from '../kit/hardware.ts';
import { UNITS_PER_TILE, type ModelData, type Point } from '../../src/lowpoly/model.ts';
import { addShift, addTurn, jointMatrix, Pose } from '../../src/lowpoly/pose.ts';

export const FULL = Math.PI * 2;
export const wave = (turns: number): number => Math.sin(turns * FULL);
export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));
export const ease = (value: number): number => {
  const share = clamp(value);
  return share * share * (3 - 2 * share);
};
export const between = (from: number, to: number, share: number): number => from + (to - from) * share;

export const IDLE_SECONDS = 12;
const SECONDS_PER_TILE = 0.3;
export const turning = (time: number, rounds = 1): number => (time / IDLE_SECONDS) * FULL * rounds;

const WINDUP = -0.25;
const STRIKE_KEYS = [[0, 0], [0.35, WINDUP], [0.45, 1], [0.6, 1], [1, 0]] as const;

export function strikeAt(progress: number | null): number {
  if (progress === null) return 0;
  const at = clamp(progress);
  const next = STRIKE_KEYS.findIndex(([time], index) => index > 0 && at <= time);
  const [[from, low], [to, high]] = [STRIKE_KEYS[next - 1]!, STRIKE_KEYS[next]!];
  return between(low, high, ease((at - from) / (to - from)));
}

export interface Moment {
  readonly time: number;
  readonly travelled: number;
  readonly pace: number;
  readonly strike: number;
  readonly hurt: number;
  readonly dying: number;
}

export interface CreatureDesign {
  readonly skeleton: Skeleton;
  readonly height: number;
  readonly reach: number;
  readonly airborne: boolean;
  readonly spirit: boolean;
  readonly accent: number | null;
  readonly muzzle: { readonly joint: number; readonly at: Point } | null;
  readonly model: () => ModelData;
  readonly stride: number;
  readonly tempo: number;
  readonly pose: (pose: Pose, moment: Moment) => void;
}

export type Bones<K extends string> = Readonly<Record<K, readonly [parent: NoInfer<K> | null, pivot: Point]>>;

export interface Stride {
  readonly forward: number;
  readonly lift: number;
}

export function strideAt(cycle: number, share: number, reach: number, lift: number): Stride {
  const at = cycle - Math.floor(cycle);
  if (at < share) return { forward: reach * (0.5 - at / share), lift: 0 };
  const swing = (at - share) / (1 - share);
  return { forward: reach * (ease(swing) - 0.5), lift: lift * Math.sin(swing * Math.PI) };
}

const flat = ([, y, z]: Point): readonly [number, number] => [y, z];
const turnOf = ([y, z]: readonly [number, number]): number => Math.atan2(z, y);
const wrapped = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

export class Act<K extends string> implements Moment {
  time = 0;
  travelled = 0;
  pace = 0;
  strike = 0;
  hurt = 0;
  dying = 0;
  private readonly bones: Bones<K>;
  private readonly joints: ReadonlyMap<string, number>;
  private readonly skeleton: Skeleton;
  private readonly frame = new Matrix4();
  private readonly step = new Matrix4();
  private readonly goal = new Vector3();
  private pose: Pose;

  constructor(bones: Bones<K>, joints: ReadonlyMap<string, number>, skeleton: Skeleton) {
    this.bones = bones;
    this.joints = joints;
    this.skeleton = skeleton;
    this.pose = new Pose(skeleton.joints.length);
  }

  begin(pose: Pose, { time, travelled, pace, strike, hurt, dying }: Moment): this {
    this.pose = pose.rest();
    this.time = time;
    this.travelled = travelled;
    this.pace = pace;
    this.strike = strike;
    this.hurt = hurt;
    this.dying = dying;
    return this;
  }

  turn(joint: K, rx: number, ry = 0, rz = 0): this {
    addTurn(this.pose, this.joints.get(joint)!, rx, ry, rz);
    return this;
  }

  shift(joint: K, x: number, y: number, z: number): this {
    addShift(this.pose, this.joints.get(joint)!, x, y, z);
    return this;
  }

  private carried(joint: number): number {
    let root = joint;
    this.frame.identity();
    for (let index = this.skeleton.joints[joint]!.parent; index >= 0; index = this.skeleton.joints[index]!.parent) {
      this.frame.premultiply(jointMatrix(this.skeleton, this.pose, index, this.step));
      root = index;
    }
    return root;
  }

  leg([hip, knee, foot]: readonly [K, K, K], forward: number, lift: number): this {
    const [from, middle, end] = [flat(this.bones[hip][1]), flat(this.bones[knee][1]), flat(this.bones[foot][1])];
    const root = this.carried(this.joints.get(hip)!);
    const drift = this.pose.shifts.subarray(root * 3, root * 3 + 3);
    this.goal.set(this.bones[foot][1][0], end[0] + lift, end[1] + forward).divideScalar(UNITS_PER_TILE);
    this.goal.x += drift[0]!;
    this.goal.z += drift[2]!;
    const pitch = Math.atan2(this.frame.elements[6]!, this.frame.elements[5]!);
    this.goal.applyMatrix4(this.step.copy(this.frame).invert()).multiplyScalar(UNITS_PER_TILE);
    const [upper, lower] = [[middle[0] - from[0], middle[1] - from[1]] as const, [end[0] - middle[0], end[1] - middle[1]] as const];
    const [long, short] = [Math.hypot(...upper), Math.hypot(...lower)];
    const goal = [this.goal.y - from[0], this.goal.z - from[1]] as const;
    const reach = clamp(Math.hypot(...goal), Math.abs(long - short) + 0.1, long + short - 0.1);
    const bend = Math.acos(clamp((long * long + reach * reach - short * short) / (2 * long * reach), -1, 1));
    const side = Math.sign(wrapped(turnOf(upper) - turnOf([end[0] - from[0], end[1] - from[1]]))) || 1;
    const thigh = turnOf(goal) + side * bend;
    const joint = [Math.cos(thigh) * long, Math.sin(thigh) * long] as const;
    const aim = turnOf(goal);
    const shin = turnOf([Math.cos(aim) * reach - joint[0], Math.sin(aim) * reach - joint[1]]);
    const [first, both] = [wrapped(thigh - turnOf(upper)), wrapped(shin - turnOf(lower))];
    return this.turn(hip, first).turn(knee, both - first).turn(foot, -both - pitch);
  }
}

export interface CreatureSpec<K extends string> {
  readonly bones: Bones<K>;
  readonly height: number;
  readonly reach?: number;
  readonly airborne?: boolean;
  readonly spirit?: boolean;
  readonly accent?: number;
  readonly muzzle?: readonly [joint: NoInfer<K>, at: Point];
  readonly stride: number;
  readonly tempo?: number;
  readonly build: (b: ModelBuilder, on: (joint: NoInfer<K>, build: () => void) => void, joint: (name: NoInfer<K>) => number) => void;
  readonly act: (act: Act<NoInfer<K>>) => void;
}

export function creature<K extends string>(spec: CreatureSpec<K>): CreatureDesign {
  const names = Object.keys(spec.bones) as K[];
  const joints = new Map<string, number>(names.map((name, index) => [name, index]));
  const jointOf = (name: K): number => {
    const index = joints.get(name);
    if (index === undefined) throw new Error(`no joint named ${name}`);
    return index;
  };
  const skeleton: Skeleton = { joints: names.map((name, index) => ({ parent: spec.bones[name][0] === null ? -1 : jointOf(spec.bones[name][0] as K), pivot: spec.bones[name][1] })) };
  skeleton.joints.forEach(({ parent }, index) => {
    if (parent >= index) throw new Error(`${names[index]} must come after the joint it hangs from`);
  });
  const act = new Act<K>(spec.bones, joints, skeleton);
  return {
    skeleton,
    height: spec.height,
    reach: spec.reach ?? spec.height,
    airborne: spec.airborne ?? false,
    spirit: spec.spirit ?? false,
    accent: spec.accent ?? null,
    muzzle: spec.muzzle ? { joint: jointOf(spec.muzzle[0]), at: spec.muzzle[1] } : null,
    stride: spec.stride,
    tempo: spec.tempo ?? SECONDS_PER_TILE,
    model: () => sculpt((b) => spec.build(b, (name, build) => void b.part(jointOf(name), build), jointOf)),
    pose: (pose, moment) => spec.act(act.begin(pose, moment)),
  };
}

export const each = <N extends string, V>(names: readonly N[], build: (name: N, index: number) => V): Record<N, V> => Object.fromEntries(names.map((name, index) => [name, build(name, index)])) as Record<N, V>;

export const tint = (hex: string, extra: Omit<Paint, 'colour'> = {}): Paint => ({ colour: colourOf(hex), ...extra });
export const shine = (hex: string): Paint => ({ colour: colourOf(hex), glow: true });
export const clear = (hex: string, opacity: number, extra: Omit<Paint, 'colour'> = {}): Paint => ({ colour: colourOf(hex), opacity, ...extra });
export const crisp = (paint: Paint): Paint => ({ ...paint, flat: true });
export const over = (paint: Paint, priority: number): Paint => ({ ...paint, priority });

export interface Slice {
  readonly at: Point;
  readonly wide: number;
  readonly up: number;
  readonly down?: number;
  readonly joint?: number;
  readonly facing?: Point;
}

export interface LoftOptions {
  readonly paint: Paint | ((band: number, sector: number, side: number) => Paint | null);
  readonly sides?: number;
  readonly upward?: Point;
  readonly turn?: number;
  readonly square?: number;
  readonly start?: Paint | null;
  readonly end?: Paint | null;
}

export function ringOf({ at, wide, up, down = up, facing }: Slice, along: Point, options: Pick<LoftOptions, 'sides' | 'upward' | 'turn' | 'square'>): Row {
  const sides = options.sides ?? 8;
  const upward = options.upward ?? [0, 1, 0];
  const way = unit(facing ?? along);
  const normal = unit(less(upward, times(way, dot(upward, way))));
  const across = cross(way, normal);
  const boxed = (value: number): number => Math.sign(value) * Math.abs(value) ** (options.square ?? 1);
  return Array.from({ length: sides }, (_, side): Point => {
    const angle = ((side + (options.turn ?? 0)) / sides) * FULL;
    const [rise, spread] = [boxed(Math.cos(angle)), boxed(Math.sin(angle))];
    return sum(at, sum(times(normal, rise * (rise >= 0 ? up : down)), times(across, spread * wide)));
  });
}

export function loft(b: ModelBuilder, slices: readonly Slice[], options: LoftOptions): readonly Row[] {
  const rings = slices.map((slice, index) => ringOf(slice, less(slices[Math.min(slices.length - 1, index + 1)]!.at, slices[Math.max(0, index - 1)]!.at), options));
  const sides = rings[0]!.length;
  const { paint } = options;
  const jointed = slices.some(({ joint }) => joint !== undefined);
  let last = slices.find(({ joint }) => joint !== undefined)?.joint ?? 0;
  const groups = slices.map(({ joint }) => (last = joint ?? last));
  b.newSurface();
  b.sheet({ rows: rings, closed: true, ...(jointed ? { groups } : {}), paint: typeof paint === 'function' ? (band, side) => paint(band, Math.min(side, sides - 1 - side), side) : paint });
  const cap = (ring: Row, outward: Point, look: Paint | null | undefined, joint: number): void => {
    if (!look) return;
    b.newSurface();
    const cover: Paint = { flat: true, ...look };
    const seal = (): void => void b.lined(cover, () => b.facet(ring, outward, cover));
    if (jointed) b.part(joint, seal);
    else seal();
  };
  cap(rings[0]!, less(slices[0]!.at, slices[1]!.at), options.start, groups[0]!);
  cap(rings.at(-1)!, less(slices.at(-1)!.at, slices.at(-2)!.at), options.end, groups.at(-1)!);
  b.newSurface();
  return rings;
}

export const limb = (b: ModelBuilder, path: Row, radii: readonly number[], paint: Paint | ((segment: number) => Paint), options: { readonly sides?: number; readonly groups?: readonly number[]; readonly caps?: Paint | null; readonly turn?: number } = {}): void =>
  pipe(b, path, { radius: radii, paint, sides: options.sides ?? 5, ...(options.groups ? { groups: options.groups } : {}), ...(options.caps === undefined ? {} : { caps: options.caps }), ...(options.turn === undefined ? {} : { turn: options.turn }) });

export const spike = (b: ModelBuilder, from: Point, to: Point, radius: number, paint: Paint, sides = 4, squash = 1, upward?: Point): void =>
  barrel(b, from, to, [[0, radius, paint], [1, 0, paint]], { sides, squash, flat: true, ...(upward ? { upward } : {}) });

export function gem(b: ModelBuilder, centre: Point, [wide, tall, deep]: Point, paint: Paint, sides = 6): void {
  b.newSurface();
  const ring = (share: number, y: number): Row => Array.from({ length: sides }, (_, side): Point => {
    const angle = (side / sides) * FULL;
    return [centre[0] + Math.cos(angle) * wide * share, centre[1] + y * tall, centre[2] + Math.sin(angle) * deep * share];
  });
  const [low, high] = [ring(0.86, -0.4), ring(0.86, 0.4)];
  const [bottom, top]: readonly [Point, Point] = [[centre[0], centre[1] - tall, centre[2]], [centre[0], centre[1] + tall, centre[2]]];
  for (let side = 0; side < sides; side++) {
    const next = (side + 1) % sides;
    const outward = (points: Row): Point => less(middleOf(points), centre);
    for (const points of [[low[side]!, low[next]!, high[next]!, high[side]!], [high[side]!, high[next]!, top], [low[side]!, low[next]!, bottom]]) b.facet(points, outward(points), paint);
  }
  b.newSurface();
}

export function card(b: ModelBuilder, points: Row, outward: Point, front: Paint, back: Paint = front): void {
  b.newSurface();
  b.facet(points, outward, crisp(front));
  b.newSurface();
  b.facet(points, times(outward, -1), crisp(back));
  b.newSurface();
}

export const cube = (b: ModelBuilder, [x, y, z]: Point, [wide, tall, deep]: Point, bevel: number, look: Paint | SlabLook): void =>
  slab(b, [x - wide / 2, y - tall / 2, z - deep / 2], [x + wide / 2, y + tall / 2, z + deep / 2], bevel, look);

export interface Knock {
  readonly lunge?: number;
  readonly rise?: number;
  readonly recoil?: number;
  readonly sink?: number;
  readonly roll?: number;
  readonly pitch?: number;
  readonly tilt?: number;
}

export function knock<K extends string>(act: Act<K>, root: K, { lunge = 0, rise = 0, recoil = 5, sink = 0, roll = 0, pitch = 0, tilt = 1 }: Knock): void {
  const fallen = ease(act.dying * 1.25);
  act.shift(root, 0, Math.max(0, act.strike) * rise - fallen * sink, act.strike * lunge - act.hurt * recoil);
  act.turn(root, -0.16 * act.hurt * tilt + fallen * pitch, 0, 0.1 * act.hurt * tilt + fallen * roll);
}
