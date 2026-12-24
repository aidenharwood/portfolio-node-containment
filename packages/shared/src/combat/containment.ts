import { nearestFootprintTile } from '../world/footprint.ts';
import { chebyshevDistance, type TilePoint } from '../world/geometry.ts';

export const CONTAIN_INTERACTION = 1;

export const CONTAINMENT_THRESHOLD = 0.25;

export const CONTAINMENT_REACH = 2;

export const containmentThreshold = (maxIntegrity: number): number => Math.max(1, Math.floor(maxIntegrity * CONTAINMENT_THRESHOLD));

export const isWeakened = (integrity: number, maxIntegrity: number): boolean => integrity > 0 && integrity <= containmentThreshold(maxIntegrity);

export function isWithinContainmentReach(
  from: TilePoint,
  to: { readonly position: TilePoint; readonly size: number },
  hasSightline: (from: TilePoint, to: TilePoint) => boolean,
): boolean {
  const nearest = nearestFootprintTile(to.position, to.size, from);
  return chebyshevDistance(from, nearest) <= CONTAINMENT_REACH && hasSightline(from, nearest);
}
