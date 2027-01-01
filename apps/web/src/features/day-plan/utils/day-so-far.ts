import { type Commitment, type Instant, mealSchema } from "@planner/planning-engine";
import type { DaySoFar } from "@/features/recommendations/utils/whats-next.ts";
import type { Booking } from "@/features/trips/utils/trip.ts";
import { ridePlaces } from "@/services/themeparks/catalog/ride-places.ts";
import type { Performance } from "@/services/themeparks/performances.ts";
import { type DayEntry, doneRideIds } from "../state/my-day.ts";
import { dayPlan, plannedMinutes } from "./day-plan.ts";
import type { NextStop } from "./next-stop.ts";

const ARRIVE_EARLY_MINUTES = 10;

const commitmentKinds: Record<DayEntry["kind"], Commitment["kind"]> = {
  meal: "meal",
  show: "show",
  ride: "premier-access",
  other: "character-meet",
};

function toCommitment(entry: DayEntry, performances: Performance[]): Commitment[] {
  const { id, name, kind, at, placeId } = entry;
  return at === null
    ? []
    : [
        {
          id,
          title: name,
          kind: commitmentKinds[kind],
          placeId: placeId ?? "unknown",
          areaId: ridePlaces.get(placeId ?? "")?.areaId ?? "unknown",
          startsAt: at,
          durationMinutes: plannedMinutes(entry, performances),
          arrivalBufferMinutes: ARRIVE_EARLY_MINUTES,
        },
      ];
}

export function daySoFar(
  entries: DayEntry[],
  bookings: Booking[],
  day: string,
  now: Instant,
  { entryId, finishedBookingIds }: Pick<NextStop, "entryId" | "finishedBookingIds">,
  performances: Performance[],
): DaySoFar {
  const { done, ahead } = dayPlan(entries, bookings, finishedBookingIds, day, now, performances);
  const chosen = ahead.find(({ entry }) => entry?.id === entryId)?.entry;
  const lastRide = done.findLast(({ entry, at }) => entry?.kind === "ride" && at !== null);
  return {
    doneRideIds: doneRideIds(entries, day),
    plannedIds: ahead.flatMap(({ kind, at, entry }) => {
      if (kind === "ride") return entry?.placeId ? [entry.placeId] : [];
      return kind === "meal" && at === null ? mealSchema.options : [];
    }),
    ateAt: done.flatMap(({ kind, at }) => (kind === "meal" && at ? [at] : [])),
    plans: ahead.flatMap(({ entry, booking }) =>
      entry ? toCommitment(entry, performances) : [booking],
    ),
    lastRideId: lastRide?.entry?.placeId ?? null,
    chosen: chosen
      ? { entryId: chosen.id, id: chosen.at === null ? chosen.placeId : chosen.id }
      : null,
  };
}
