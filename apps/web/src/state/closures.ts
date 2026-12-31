import { type Instant, parisDate, toMs } from "@planner/planning-engine";
import { useCallback, useSyncExternalStore } from "react";
import { usualQueues } from "../data/usual-queues.ts";
import { isBigRide } from "./busyness.ts";
import type { Queue, QueuesNow } from "./queues.ts";
import { type RideHours, rideHours } from "./ride-hours.ts";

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

const isLasting = ({ kind }: ClosureReason) => kind === "long-term" || kind === "refurbishment";

const mayBePlanned = ({ kind }: ClosureReason) =>
  kind === "closed-today" || kind === "not-opened-today";

const usualMinutes = (id: string) => usualQueues.get(id)?.minutes ?? 0;

export function closuresWorthKnowing(queues: QueuesNow, parkId: string, now: Instant): Closure[] {
  if (queues.status !== "known") return [];
  return queues.rides
    .filter((ride) => ride.parkId === parkId)
    .flatMap((ride): Closure[] => {
      const reason = reasonFor(ride, now);
      if (!reason || (isLasting(reason) && !isBigRide(ride.id))) return [];
      return [{ id: ride.id, name: usualQueues.get(ride.id)?.name ?? ride.name, reason }];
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

export function useUnplannedClosures(closures: Closure[], now: Instant): Closure[] {
  const idsToCheck = closures
    .filter(({ reason }) => mayBePlanned(reason))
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
  const planned = useSyncExternalStore(subscribe, () =>
    idsToCheck
      .split(SEPARATOR)
      .filter((id) => id && isOutsidePlannedHours(rideHours(id).current(), now))
      .join(SEPARATOR),
  ).split(SEPARATOR);
  return closures.filter(({ id }) => !planned.includes(id));
}
