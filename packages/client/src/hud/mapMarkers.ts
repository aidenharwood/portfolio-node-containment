import {
  GAME_CONTENT,
  innermostArea,
  POINT_OF_INTEREST_KINDS,
  stackOf,
  storeyIndexOf,
  type PointOfInterest,
  type PointOfInterestKind,
  type ResolvedArea,
  type ResolvedLevel,
  type TilePoint,
} from '@containment/shared';

export type MarkerChoices = ReadonlyMap<PointOfInterestKind, boolean>;

const DETAIL: ReadonlySet<PointOfInterestKind> = new Set(['vending', 'gathering']);
const SERVICES: ReadonlySet<PointOfInterestKind> = new Set(['tram', 'market', 'storage', 'crafting', 'medical', 'quest']);
const MERGE_TILES = 10;
const OPEN_GROUND_TILES = 200;

const DRAW_ORDER: readonly PointOfInterestKind[] = ['quest', 'tram', 'market', 'storage', 'crafting', 'medical', 'shop', 'passage', 'vending', 'gathering'];

export const isCityStreet = (level: ResolvedLevel): boolean => storeyIndexOf(level) === 0 && stackOf(GAME_CONTENT.levels, level.id).length > 1;

export const isShownAtFirst = (kind: PointOfInterestKind, level: ResolvedLevel): boolean => !DETAIL.has(kind) && (kind !== 'passage' || !isCityStreet(level));

export const isShown = (kind: PointOfInterestKind, level: ResolvedLevel, choices: MarkerChoices): boolean => choices.get(kind) ?? isShownAtFirst(kind, level);

export const kindsOn = (points: readonly PointOfInterest[]): PointOfInterestKind[] => POINT_OF_INTEREST_KINDS.filter((kind) => points.some((point) => point.kind === kind));

const apart = (a: TilePoint, b: TilePoint): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export function mapMarkers(points: readonly PointOfInterest[], level: ResolvedLevel, choices: MarkerChoices, closeUp: boolean): PointOfInterest[] {
  const shown = points.filter(({ kind }) => isShown(kind, level, choices)).sort((a, b) => DRAW_ORDER.indexOf(a.kind) - DRAW_ORDER.indexOf(b.kind));
  if (closeUp) return shown;
  const kept: PointOfInterest[] = [];
  for (const point of shown) if (DETAIL.has(point.kind) || !kept.some((other) => other.kind === point.kind && apart(other.position, point.position) <= MERGE_TILES)) kept.push(point);
  return kept;
}

export function namedAtAGlance(level: ResolvedLevel, points: readonly PointOfInterest[], goals: readonly TilePoint[]): (area: ResolvedArea) => boolean {
  if (!isCityStreet(level)) return () => true;
  const places = [...points.filter(({ kind }) => SERVICES.has(kind)).map(({ position }) => position), ...goals];
  const useful = new Set(places.map((point) => innermostArea(level.areas, point)));
  return (area) => area.id === 'tram-terminal' || area.rect.width * area.rect.height >= OPEN_GROUND_TILES || useful.has(area);
}
