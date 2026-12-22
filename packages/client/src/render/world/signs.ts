import type { TilePoint } from '@containment/shared';
import { library } from '../../cache/library.ts';
import { spaced } from '../../lowpoly/lettering.ts';
import { SIGN_LETTER } from '../../lowpoly/wallSet.ts';
import type { Turn } from './batchSheet.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { roofPlanOf, type RoofBuilding } from './roofs.ts';
import { exposureAt, OUTWARD, SIDES, type Side } from './wallFaces.ts';

export const SIGN_LIGHTS = { cyan: 0x12daff, pink: 0xff217d, amber: 0xff9c26, violet: 0x9c52ff } as const;

export type SignNeon = keyof typeof SIGN_LIGHTS;

export interface NameSign {
  readonly lines: readonly string[];
  readonly neon: SignNeon;
  readonly turn: Turn;
  readonly door: TilePoint;
  readonly x: number;
  readonly z: number;
  readonly width: number;
}

interface Front {
  readonly turn: Turn;
  readonly door: TilePoint;
  readonly width: number;
}

const NEONS = Object.keys(SIGN_LIGHTS) as readonly SignNeon[];
const MARGIN = 0.3;
const BORDER = 0.4;

export const signWidth = (text: string): number => spaced(text, SIGN_LETTER).width + BORDER;

const widestOf = (lines: readonly string[]): number => Math.max(...lines.map(signWidth));

function linesWithin(text: string, room: number): readonly string[] | null {
  const words = text.split(' ');
  const splits = words.slice(1).map((_, at) => [words.slice(0, at + 1).join(' '), words.slice(at + 1).join(' ')]);
  const best = splits.reduce<readonly string[]>((narrowest, lines) => (widestOf(lines) < widestOf(narrowest) ? lines : narrowest), [text]);
  return [[text], best].find((lines) => widestOf(lines) <= room) ?? null;
}

function nameOf({ places = [] }: OwnedLayout, { bounds }: RoofBuilding): string | null {
  let name: string | null = null;
  let largest = 0;
  for (const { name: called, rect } of places) {
    const within = rect.x >= bounds.x && rect.y >= bounds.y && rect.x + rect.width <= bounds.x + bounds.width && rect.y + rect.height <= bounds.y + bounds.height;
    if (!within || rect.width * rect.height <= largest) continue;
    largest = rect.width * rect.height;
    name = called;
  }
  return name;
}

function frontOf(layout: OwnedLayout, { walls }: RoofBuilding): Front | null {
  let best: Front | null = null;
  const isDoor = (x: number, y: number): boolean => layout.tileAt({ x, y }) === 'door';
  for (const { x, y, kind } of walls) {
    if (kind !== 'door') continue;
    SIDES.forEach((side, index) => {
      const [dx, dy] = OUTWARD[side];
      const [ax, ay] = [Math.abs(dy), Math.abs(dx)];
      if (isDoor(x - ax, y - ay) || exposureAt(layout, x + dx, y + dy) !== 'air') return;
      let width = 1;
      while (isDoor(x + ax * width, y + ay * width)) width++;
      const facesStreet = index === 0 && best?.turn !== 0;
      if (!best || facesStreet || (width > best.width && (index === 0 || best.turn !== 0))) best = { turn: index as Turn, door: { x, y }, width };
    });
  }
  return best;
}

function lettered(name: string): string {
  const known = new Set(library().font.letters.map(({ char }) => char));
  return [...name.toUpperCase()].filter((char) => char === ' ' || known.has(char)).join('').replace(/ +/g, ' ').trim();
}

export function signOf(layout: OwnedLayout, building: RoofBuilding): NameSign | null {
  if (layout.aloft) return null;
  const text = lettered(nameOf(layout, building) ?? '');
  const front = text ? frontOf(layout, building) : null;
  if (!text || !front) return null;
  const { bounds } = building;
  const { turn, door, width } = front;
  const alongX = turn % 2 === 0;
  const [from, length] = alongX ? [bounds.x - 0.5, bounds.width] : [bounds.y - 0.5, bounds.height];
  const lines = linesWithin(text, length - MARGIN * 2);
  if (!lines) return null;
  const half = widestOf(lines) / 2 + MARGIN;
  const middle = Math.min(from + length - half, Math.max(from + half, (alongX ? door.x : door.y) + (width - 1) / 2));
  return { lines, neon: NEONS[building.id % NEONS.length]!, turn, door, x: alongX ? middle : door.x, z: alongX ? door.y : middle, width: widestOf(lines) };
}

const SIGNS = new WeakMap<RoofBuilding, NameSign | null>();

export function behindSign({ beneath, storey }: OwnedLayout, tx: number, ty: number, side: Side): boolean {
  const building = storey === 1 && beneath ? roofPlanOf(beneath).buildingAt({ x: tx, y: ty }) : null;
  if (!building || !beneath) return false;
  if (!SIGNS.has(building)) SIGNS.set(building, signOf(beneath, building));
  const sign = SIGNS.get(building);
  if (!sign || SIDES[sign.turn] !== side) return false;
  return Math.abs(sign.turn % 2 === 0 ? tx - sign.x : ty - sign.z) < sign.width / 2 + 0.5;
}
