import { MathUtils } from 'three';

export type StageShot = 'figure' | 'head';

export interface FreeArea {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface StageFrame {
  readonly fov: number;
  readonly shiftX: number;
  readonly shiftY: number;
  readonly aim: number;
  readonly distance: number;
}

interface ShotSpan {
  readonly aim: number;
  readonly tall: number;
  readonly wide: number;
  readonly nearest: number;
}

const SHOTS: Readonly<Record<StageShot, ShotSpan>> = {
  figure: { aim: 0.5, tall: 1.2, wide: 0.72, nearest: 0 },
  head: { aim: 0.87, tall: 0.31, wide: 0.34, nearest: 1.9 },
};

const FOV = { least: 8, most: 78 } as const;
const SMALLEST_AREA = 40;

export function frameSubject(view: { readonly width: number; readonly height: number }, free: FreeArea, subjectHeight: number, distance: number, shot: StageShot): StageFrame {
  const { aim, tall, wide, nearest } = SHOTS[shot];
  const from = nearest > 0 ? Math.min(distance, nearest) : distance;
  const freeWidth = Math.max(SMALLEST_AREA, free.right - free.left);
  const freeHeight = Math.max(SMALLEST_AREA, free.bottom - free.top);
  const pixelsPerTile = Math.min(freeHeight / (tall * subjectHeight), freeWidth / (wide * subjectHeight));
  const visible = Math.max(1, view.height) / pixelsPerTile;
  return {
    fov: MathUtils.clamp(MathUtils.radToDeg(2 * Math.atan(visible / (2 * from))), FOV.least, FOV.most),
    shiftX: view.width / 2 - (free.left + free.right) / 2,
    shiftY: view.height / 2 - (free.top + free.bottom) / 2,
    aim: aim * subjectHeight,
    distance: from,
  };
}
