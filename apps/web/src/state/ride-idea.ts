import {
  explain,
  type Instant,
  type Preferences,
  recommend,
  type Snapshot,
  toMs,
} from "@planner/planning-engine";
import { rideFacts, UNCHECKED_RIDE } from "../data/ride-facts.ts";
import { usualQueueMinutes } from "../data/usual-queues.ts";
import type { ParkHours } from "./park-hours.ts";
import type { Queue, QueuesNow } from "./queues.ts";

export type RideIdea = {
  ride: Queue;
  parkName: string;
  headline: string;
  body: string;
  checkedAt: Instant;
  /** What to pass over next time to see a different ride. Empty starts again, null means no other. */
  passOverNext: string[] | null;
};

const anyone: Preferences = {
  favouriteIds: [],
  dislikedIds: [],
  excludedIds: [],
  maxWaitMinutes: 60,
  tired: false,
  avoidThrills: false,
  avoidOutdoors: false,
};

function openParks(hours: ParkHours, now: Instant): Snapshot["parks"] {
  if (hours.status !== "known") return [];
  return hours.parks.flatMap(({ park, days }) => {
    const today = days.find(
      ({ opensAt, closesAt }) => toMs(opensAt) <= toMs(now) && toMs(now) < toMs(closesAt),
    );
    return today ? [{ ...park, hours: today, earlyAccessFrom: null }] : [];
  });
}

function toSnapshot(
  rides: Queue[],
  checkedAt: number,
  parks: Snapshot["parks"],
  now: Instant,
  passedOver: string[],
  done: string[],
): Snapshot {
  const isOurs = ({ id, parkId }: Queue) =>
    usualQueueMinutes.has(id) && parks.some((park) => park.id === parkId);
  const candidates = rides.filter(isOurs);
  return {
    now,
    currentAreaId: null,
    parks,
    ticketedParkIds: parks.map(({ id }) => id),
    areas: parks.map(({ id, name }) => ({ id, name, parkId: id })),
    activities: candidates.flatMap(({ id, name, parkId }) => {
      const { minHeightCm, kind } = rideFacts.get(id) ?? UNCHECKED_RIDE;
      return parkId === null
        ? []
        : [
            {
              id,
              name,
              areaId: parkId,
              durationMinutes: null,
              exposure: "unknown" as const,
              intensity: kind === "thrill" ? ("thrill" as const) : ("gentle" as const),
              minHeightCm,
              usualWaitMinutes: usualQueueMinutes.get(id) ?? null,
            },
          ];
    }),
    waitsObservedAt: new Date(Math.min(checkedAt, toMs(now))).toISOString(),
    conditions: Object.fromEntries(
      candidates.map(({ id, status, waitMinutes }) => [
        id,
        { status: status === "refurbishment" ? "closed" : status, waitMinutes },
      ]),
    ),
    travel: [],
    party: [],
    commitments: [],
    completedCommitmentIds: [],
    completedActivityIds: done,
    skippedActivityIds: passedOver,
    weather: { status: "unknown" },
  };
}

/** A ride for anyone in the parks now, with no trip: only live queues, real hours and usual waits. */
export function rideIdea(
  queues: QueuesNow,
  hours: ParkHours,
  now: Instant,
  passedOver: string[],
  /** Rides already done today, by the live feed's ids. */
  done: string[] = [],
): RideIdea | null {
  if (queues.status !== "known") return null;
  const parks = openParks(hours, now);
  const snapshot = toSnapshot(queues.rides, queues.checkedAt, parks, now, passedOver, done);
  const result = recommend(snapshot, anyone);
  if (result.decision.kind !== "activity")
    return passedOver.length > 0 ? rideIdea(queues, hours, now, [], done) : null;
  const [{ activity }, ...others] = result.decision.ranked;
  const ride = queues.rides.find(({ id }) => id === activity.id);
  if (!ride) return null;
  const isOnlyRide = others.length === 0 && passedOver.length === 0;
  return {
    ride,
    parkName: parks.find(({ id }) => id === ride.parkId)?.name ?? "",
    ...explain(result, snapshot),
    checkedAt: new Date(queues.checkedAt).toISOString(),
    passOverNext: isOnlyRide ? null : others.length === 0 ? [] : [...passedOver, activity.id],
  };
}
