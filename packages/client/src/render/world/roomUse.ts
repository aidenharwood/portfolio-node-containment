import { rectContains, type DressedRoom, type GameContent, type ResolvedLevel, type TilePoint, type TileRect } from '@containment/shared';
import type { RoomUse } from '../../lowpoly/wallSet.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { roofPlanOf, type RoofBuilding } from './roofs.ts';
import { exposureAt, OUTWARD, SIDES, type Side } from './wallFaces.ts';

type DressingTheme = NonNullable<DressedRoom['theme']>;

const TRADES: ReadonlySet<DressingTheme> = new Set(['shop', 'canteen']);
const HOMES: ReadonlySet<DressingTheme> = new Set(['home', 'dormitory']);

interface UsedRoom {
  readonly rect: TileRect;
  readonly use: RoomUse;
}

export interface RoomTrade {
  readonly theme: DressingTheme;
  readonly also?: readonly DressingTheme[];
  readonly keeper: boolean;
}

export function useOf({ theme, also = [], keeper }: RoomTrade): RoomUse {
  if (TRADES.has(theme) || (keeper && also.some((other) => TRADES.has(other)))) return 'trade';
  return HOMES.has(theme) ? 'home' : 'work';
}

export function roomUses({ districts }: ResolvedLevel, content: Pick<GameContent, 'districts' | 'npcs'>): (point: TilePoint) => RoomUse | null {
  const used = districts.flatMap(({ districtId, rect: { x, y } }): UsedRoom[] => {
    const { rooms = {}, npcs = [], dressingLog = [] } = content.districts.get(districtId) ?? {};
    return dressingLog.flatMap(({ room, theme, also }) => {
      const rect = rooms[room];
      if (!rect || !theme || theme === 'street') return [];
      const keeper = npcs.some(({ npcId, position }) => content.npcs.get(npcId)?.shopId !== undefined && rectContains(rect, position));
      return [{ rect: { ...rect, x: rect.x + x, y: rect.y + y }, use: useOf({ theme, keeper, ...(also ? { also } : {}) }) }];
    });
  });
  return (point) => used.find(({ rect }) => rectContains(rect, point))?.use ?? null;
}

const FRONTS = new WeakMap<RoofBuilding, ReadonlySet<Side>>();

function frontsOf(layout: OwnedLayout, building: RoofBuilding): ReadonlySet<Side> {
  const known = FRONTS.get(building);
  if (known) return known;
  const doors = building.walls.filter(({ kind }) => kind === 'door');
  const fronts = new Set(SIDES.filter((side) => doors.some(({ x, y }) => exposureAt(layout, x + OUTWARD[side][0], y + OUTWARD[side][1]) === 'air')));
  FRONTS.set(building, fronts);
  return fronts;
}

export function useThrough(layout: OwnedLayout, tx: number, ty: number, side: Side): RoomUse {
  const [dx, dy] = OUTWARD[side];
  const inward = exposureAt(layout, tx + dx, ty + dy) === 'room';
  const way = inward ? 1 : -1;
  const use = layout.useAt?.({ x: tx + dx * way, y: ty + dy * way }) ?? 'home';
  if (use !== 'trade') return use;
  const building = layout.aloft ? null : roofPlanOf(layout).buildingAt({ x: tx, y: ty });
  const faces = inward ? SIDES[(SIDES.indexOf(side) + 2) % 4]! : side;
  return building && frontsOf(layout, building).has(faces) ? 'trade' : 'work';
}
