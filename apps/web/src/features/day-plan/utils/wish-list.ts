import { listDays } from "@planner/planning-engine";
import type { Plan } from "@planner/trip";
import { parkIdOfArea } from "@/features/recommendations/utils/whats-next.ts";
import type { ListedTrip } from "@/features/trips/state/trip-store.ts";
import { parkIdsOn } from "@/features/trips/utils/trip.ts";
import { ridePlaces } from "@/services/themeparks/catalog/ride-places.ts";
import type { DayEntry } from "../state/my-day.ts";
import type { Wish } from "../state/wishes.ts";

export type Hope = {
  wish: Wish;
  /** The day it is hoped for, which is today once an earlier day has passed. Null means any day. */
  day: string | null;
  missedOn: string | null;
};

/** The days of a trip that a ride can still be hoped for. */
export function daysLeft({ dates }: Plan, today: string): string[] {
  return dates ? listDays(dates.first, dates.last).filter((day) => day >= today) : [];
}

/** What someone still hopes to ride on a trip. Anything missed moves on by itself. */
export function hopesFor(wishes: Wish[], { id, trip }: ListedTrip, today: string): Hope[] {
  const { dates } = trip.plan;
  if (dates && dates.last < today) return [];
  const isInTrip = (day: string) => !dates || (day >= dates.first && day <= dates.last);
  return wishes
    .filter(({ tripId }) => tripId === id)
    .map((wish) => {
      const day = wish.day !== null && isInTrip(wish.day) ? wish.day : null;
      const missedOn = day !== null && day < today ? day : null;
      return { wish, day: missedOn ? today : day, missedOn };
    });
}

/** What could be ridden on one day: what was hoped for then, and any-day rides in that day's parks. */
export function hopesOn(hopes: Hope[], plan: Plan, entries: DayEntry[], day: string): Hope[] {
  const planned = new Set(
    entries
      .filter(({ kind, status, day: on }) => kind === "ride" && status === "planned" && on === day)
      .map(({ placeId }) => placeId),
  );
  const parkIds = parkIdsOn(plan, day);
  return hopes.filter(({ wish, day: hopedFor }) => {
    if (planned.has(wish.rideId)) return false;
    if (hopedFor !== null) return hopedFor === day;
    const parkId = parkIdOfArea(ridePlaces.get(wish.rideId)?.areaId ?? "");
    return parkId === undefined || parkIds.includes(parkId);
  });
}
