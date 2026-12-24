import { storeyIndexOf, type ResolvedArea, type ResolvedLevel, type TilePoint } from '@containment/shared';
import { placeName } from '../ui/placeName.ts';

export interface LabelFrame {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly scale: number;
}

export interface MapLabel {
  readonly lines: readonly string[];
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly safe: boolean;
  readonly centre: TilePoint;
}

export const LABEL_LINE = 12;

const WHOLE_DISTRICTS: ReadonlySet<string> = new Set(['district', 'central', 'spill', 'sleep-floor', 'reservoir']);
const LEVEL_NUMBER = /^Level \d+$/;
const SIDE_PADDING = 4;
const EDGE_PADDING = 1;
const ABOVE_THE_TRACKS = 12;
const NUDGES = [0, 1, -1, 2, -2];

const linesOf = (full: string, aloft: boolean): string[] => {
  const { building, name } = aloft ? placeName(full) : { building: null, name: full };
  const lines = building === null ? [name] : LEVEL_NUMBER.test(name) ? [building] : [building, name];
  return lines.map((line) => line.toUpperCase());
};

const overlap = (a: MapLabel, b: MapLabel): boolean =>
  Math.abs(a.x - b.x) * 2 < a.width + b.width && Math.abs(a.y - b.y) * 2 < a.height + b.height;

function labelFor({ id, name, rect, safe }: ResolvedArea, aloft: boolean, frame: LabelFrame, measure: (text: string) => number): MapLabel {
  const lines = linesOf(name, aloft);
  const top = frame.offsetY + rect.y * frame.scale;
  return {
    lines,
    x: frame.offsetX + (rect.x + rect.width / 2) * frame.scale,
    y: id === 'tram-terminal' ? top - ABOVE_THE_TRACKS : top + (rect.height * frame.scale) / 2,
    width: Math.max(...lines.map(measure)) + SIDE_PADDING * 2,
    height: lines.length * LABEL_LINE + EDGE_PADDING * 2,
    safe: safe !== false,
    centre: { x: rect.x + Math.floor(rect.width / 2), y: rect.y + Math.floor(rect.height / 2) },
  };
}

export function mapLabels(level: ResolvedLevel, frame: LabelFrame, measure: (text: string) => number, wanted: (area: ResolvedArea) => boolean = () => true): MapLabel[] {
  const aloft = storeyIndexOf(level) > 0;
  const named = new Map<string, ResolvedArea>();
  for (const area of level.areas) if (!WHOLE_DISTRICTS.has(area.id) && !named.has(area.name) && wanted(area)) named.set(area.name, area);
  const placed: MapLabel[] = [];
  const tiles = ({ rect }: ResolvedArea): number => rect.width * rect.height;
  for (const area of [...named.values()].sort((a, b) => tiles(a) - tiles(b))) {
    const label = labelFor(area, aloft, frame, measure);
    const free = NUDGES.map((step) => ({ ...label, y: label.y + step * label.height })).find((moved) => placed.every((other) => !overlap(moved, other)));
    if (free) placed.push(free);
  }
  return placed;
}
