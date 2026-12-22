import { fixed, list, record, row, signed, type Codec, type ValueOf } from '../cache/schema.ts';

export const ANGLE_STEPS = 4096;

export const SHIFT_STEPS = 8;

const units = fixed(SHIFT_STEPS);
export const SKELETON = record({ joints: list(record({ parent: signed, pivot: row(units, units, units) })) });
export type Skeleton = ValueOf<typeof SKELETON>;

export type JointPose = readonly [number, number, number, number, number, number];

export interface Keyframe {
  readonly duration: number;
  readonly joints: ReadonlyMap<number, JointPose>;
}

export interface Animation {
  readonly loop: boolean;
  readonly frames: readonly Keyframe[];
}

const CHANNELS = [0, 1, 2, 3, 4, 5] as const;
const SCALES = [1, 1, 1, SHIFT_STEPS, SHIFT_STEPS, SHIFT_STEPS] as const;

export const turnsToSteps = (turns: number): number => Math.round(turns * ANGLE_STEPS);

export const ANIMATION: Codec<Animation> = {
  write: (writer, { loop, frames }) => {
    writer.byte(loop ? 1 : 0);
    writer.varint(frames.length);
    for (const { duration, joints } of frames) {
      writer.varint(duration);
      const moved = [...joints].filter(([, pose]) => pose.some((value) => value !== 0)).sort(([left], [right]) => left - right);
      writer.varint(moved.length);
      for (const [joint, pose] of moved) {
        writer.varint(joint);
        writer.byte(CHANNELS.reduce<number>((mask, channel) => mask | (pose[channel] === 0 ? 0 : 1 << channel), 0));
        for (const channel of CHANNELS) if (pose[channel] !== 0) writer.signed(Math.round(pose[channel] * SCALES[channel]));
      }
    }
  },
  read: (reader) => {
    const loop = reader.byte() === 1;
    const frames = Array.from({ length: reader.varint() }, (): Keyframe => {
      const duration = reader.varint();
      const moved = Array.from({ length: reader.varint() }, (): readonly [number, JointPose] => {
        const joint = reader.varint();
        const mask = reader.byte();
        return [joint, CHANNELS.map((channel) => (mask & (1 << channel) ? reader.signed() / SCALES[channel] : 0)) as unknown as JointPose];
      });
      return { duration, joints: new Map(moved) };
    });
    return { loop, frames };
  },
};
