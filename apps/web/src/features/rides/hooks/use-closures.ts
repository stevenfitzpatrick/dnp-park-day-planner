import { type Instant, parisDate, toMs } from "@planner/planning-engine";
import { useCallback, useSyncExternalStore } from "react";
import { parkByFeedId } from "@/services/themeparks/catalog/ride-feed.ts";
import type { Queue, QueuesNow } from "@/services/themeparks/queues.ts";
import { type RideHours, rideHours } from "@/services/themeparks/ride-hours.ts";
import { usualQueueMinutes } from "../data/usual-queues.ts";
import { isBigRide, parkBusyness } from "../utils/busyness.ts";

export type ClosureReason =
  | { kind: "stopped" | "refurbishment" | "closed-today" | "not-opened-today" }
  | { kind: "long-term"; since: Instant };
export type Closure = { id: string; name: string; reason: ClosureReason };

const DAY = 24 * 60 * 60_000;
const LONG_TERM_AFTER = 7 * DAY;

function reasonFor({ status, statusSince }: Queue, now: Instant): ClosureReason | null {
  if (status === "down") return { kind: "stopped" };
  if (status === "refurbishment") return { kind: "refurbishment" };
  if (status !== "closed") return null;
  if (statusSince === null) return { kind: "closed-today" };
  if (toMs(now) - statusSince > LONG_TERM_AFTER)
    return { kind: "long-term", since: new Date(statusSince).toISOString() };
  const since = parisDate(new Date(statusSince).toISOString());
  return { kind: since === parisDate(now) ? "closed-today" : "not-opened-today" };
}

export const isLongClosed = (ride: Queue, now: Instant): boolean => {
  const reason = reasonFor(ride, now);
  return reason !== null && isLasting(reason);
};

const isLasting = ({ kind }: ClosureReason) => kind === "long-term" || kind === "refurbishment";

const mayBePlanned = ({ kind }: ClosureReason) =>
  kind === "closed-today" || kind === "not-opened-today";

const usualMinutes = (id: string) => usualQueueMinutes.get(id) ?? 0;

export function closuresWorthKnowing(queues: QueuesNow, parkId: string, now: Instant): Closure[] {
  if (queues.status !== "known") return [];
  return queues.rides
    .filter((ride) => ride.parkId === parkId)
    .flatMap((ride): Closure[] => {
      const reason = reasonFor(ride, now);
      if (!reason || (isLasting(reason) && !isBigRide(ride.id))) return [];
      return [{ id: ride.id, name: ride.name, reason }];
    })
    .toSorted(
      (a, b) =>
        Number(isLasting(a.reason)) - Number(isLasting(b.reason)) ||
        usualMinutes(b.id) - usualMinutes(a.id) ||
        a.name.localeCompare(b.name, "en"),
    );
}

export function isOutsidePlannedHours(hours: RideHours, now: Instant): boolean {
  if (hours.status !== "known") return hours.status === "checking";
  const isRunning = hours.periods.some(
    ({ opensAt, closesAt }) => toMs(opensAt) <= toMs(now) && toMs(now) < toMs(closesAt),
  );
  return !isRunning && hours.periods.some(({ opensAt }) => parisDate(opensAt) === parisDate(now));
}

const SEPARATOR = " ";

export type ParkClosures = { byPark: ReadonlyMap<string, Closure[]>; isChecking: boolean };

export function useClosures(queues: QueuesNow, now: Instant): ParkClosures {
  const found = [...parkByFeedId.values()].map(({ id }) => ({
    parkId: id,
    closures:
      parkBusyness(queues, id).status === "rides-closed"
        ? []
        : closuresWorthKnowing(queues, id, now),
  }));
  const idsToCheck = found
    .flatMap(({ closures }) => closures.filter(({ reason }) => mayBePlanned(reason)))
    .map(({ id }) => id)
    .join(SEPARATOR);
  const subscribe = useCallback(
    (listener: () => void) => {
      const stops = idsToCheck
        .split(SEPARATOR)
        .filter(Boolean)
        .map((id) => rideHours(id).subscribe(listener));
      return () => {
        for (const stop of stops) stop();
      };
    },
    [idsToCheck],
  );
  const idsWithHours = (accepts: (hours: RideHours) => boolean) =>
    idsToCheck
      .split(SEPARATOR)
      .filter((id) => id && accepts(rideHours(id).current()))
      .join(SEPARATOR);
  const planned = useSyncExternalStore(subscribe, () =>
    idsWithHours((hours) => isOutsidePlannedHours(hours, now)),
  ).split(SEPARATOR);
  const beingChecked = useSyncExternalStore(subscribe, () =>
    idsWithHours(({ status }) => status === "checking"),
  );
  return {
    byPark: new Map(
      found.map(({ parkId, closures }) => [
        parkId,
        closures.filter(({ id }) => !planned.includes(id)),
      ]),
    ),
    isChecking: queues.status === "checking" || beingChecked !== "",
  };
}
