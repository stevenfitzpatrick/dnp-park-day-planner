import type { TravelLeg } from "./model.ts";

export type Place = {
  id: string;
  areaId: string;
};

export const placeOfArea = (areaId: string | null): Place | null =>
  areaId === null ? null : { id: areaId, areaId };

/**
 * Prefer a measured leg for the exact places, then fall back to the area-to-area matrix.
 * Returns null, never zero, when the route is missing.
 */
export function walkMinutes(legs: TravelLeg[], from: Place | null, to: Place): number | null {
  if (from === null) return null;
  const find = (a: string, b: string) =>
    legs.find((leg) => leg.from === a && leg.to === b) ??
    legs.find((leg) => leg.from === b && leg.to === a);
  const leg =
    find(from.id, to.id) ??
    find(from.areaId, to.id) ??
    find(from.id, to.areaId) ??
    find(from.areaId, to.areaId);
  return leg?.minutes ?? null;
}
