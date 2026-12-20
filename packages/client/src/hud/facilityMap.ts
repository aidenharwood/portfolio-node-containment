import { CITY_ID, GAME_CONTENT, innermostArea, npcQuestMarker, type PointOfInterest, type QuestLog, type ResolvedLevel, type RouteGoal, type TileKindId, type TilePoint } from '@containment/shared';
import { MAP_AMBER, MAP_CYAN, MAP_TILES } from './mapPalette.ts';

const FLOORS: Record<string, string> = {
  records: '#405584', intake: '#224b70', isolation: '#683951',
  concourse: '#493e79', botany: '#186358', cryo: '#20607b',
  pumps: '#554264', reactor: '#81452f', signal: '#702c49',
};

const CITY_STREETS: Record<string, string> = {
  'calder-central': '#2a517b', 'low-rows': '#6e3057', 'glass-mile': '#1d5b57', 'kiln-belt': '#614043',
};

export function facilityTile(level: ResolvedLevel, point: TilePoint, kind: TileKindId): string {
  if (kind === 'water') return '#091327';
  if (kind === 'wall') return '#7faaca';
  if (kind === 'grate') return '#426180';
  const area = innermostArea(level.areas, point);
  if (level.id === CITY_ID) {
    if (kind === 'track') return '#67cbef';
    if (kind === 'cladding') return '#83a6cf';
    if (area?.safe === false) return '#8c482e';
    if (kind === 'asphalt') return '#141e36';
    if (area?.id === 'tram-terminal') return '#5277aa';
    return CITY_STREETS[area?.districtId ?? ''] ?? MAP_TILES[kind];
  }
  if (area?.id === 'threshold') return '#226277';
  if (area?.id === 'vault') return '#783b44';
  if (kind === 'hazard') return '#c17c45';
  return FLOORS[area?.id ?? ''] ?? MAP_TILES[kind];
}

// A vendor can also offer a case. Give new cases the first icon at their
// location on the overview, and keep the shop icon once the case is taken.
export function facilityPoints(level: ResolvedLevel, log: QuestLog, points: readonly PointOfInterest[]): PointOfInterest[] {
  const offers: PointOfInterest[] = [];
  for (const { npcId, position } of level.npcs) {
    if (npcQuestMarker(npcId, log, GAME_CONTENT.quests, null) !== 'available') continue;
    offers.push({ kind: 'quest', position, name: GAME_CONTENT.npcs.get(npcId)?.name ?? npcId });
  }
  return [...offers, ...points.filter(p => p.kind !== 'quest' && !offers.some(o => o.position.x === p.position.x && o.position.y === p.position.y))];
}

interface Frame {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly scale: number;
}

export function paintFacilityRoute(context: CanvasRenderingContext2D, frame: Frame, goals: readonly RouteGoal[], route: readonly TilePoint[] | null): void {
  const x = (point: TilePoint) => frame.offsetX + (point.x + 0.5) * frame.scale;
  const y = (point: TilePoint) => frame.offsetY + (point.y + 0.5) * frame.scale;
  context.save();
  context.lineJoin = 'round';
  context.strokeStyle = '#070b18';
  if (route) {
    context.beginPath();
    for (const point of route) context.lineTo(x(point), y(point));
    context.lineWidth = 5;
    context.stroke();
    context.lineWidth = 2.5;
    context.strokeStyle = MAP_CYAN;
    context.stroke();
    const end = route.at(-1)!;
    context.beginPath();
    context.arc(x(end), y(end), 6, 0, Math.PI * 2);
    context.fillStyle = '#070b18';
    context.fill();
    context.stroke();
  }
  context.strokeStyle = '#070b18';
  context.lineWidth = 2;
  context.fillStyle = MAP_AMBER;
  const marked: TilePoint[] = [];
  for (const { point } of goals) {
    if (marked.some(p => Math.hypot(x(p) - x(point), y(p) - y(point)) < 12)) continue;
    marked.push(point);
    context.beginPath();
    context.moveTo(x(point), y(point) - 8);
    context.lineTo(x(point) + 7, y(point));
    context.lineTo(x(point), y(point) + 8);
    context.lineTo(x(point) - 7, y(point));
    context.closePath();
    context.fill();
    context.stroke();
  }
  context.restore();
}
